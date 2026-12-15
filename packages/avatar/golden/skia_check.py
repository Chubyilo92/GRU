"""Checks the phone's drawing path: Skia's own SVG module (skia-python, the library react-native-skia is built on)
against the golden drawings rendered by rsvg. Not in CI (it needs Python, skia-python and rsvg-convert); run by hand
whenever the Skia preparation (src/skiaSvg.ts) or the Skia version changes:

    pip install skia-python numpy pillow      # and rsvg-convert (librsvg)
    python3 packages/avatar/golden/skia_check.py

It applies the same two changes as toSkiaSvg (ellipses as paths, the SVG sized to the canvas), draws every day
at full size and at half size, and fails if more than 0.5% of pixels differ by more than 24 levels (edge anti-aliasing
differs a little between Skia and rsvg). Result on 15 Dec 2026 with skia-python 144: worst 0.24%.
"""
import glob, os, re, subprocess, sys, tempfile
import numpy as np, skia
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'design', 'golden', 'days')
ELLIPSE = re.compile(r'<ellipse cx="([^"]+)" cy="([^"]+)" rx="([^"]+)" ry="([^"]+)" style="([^"]*)"></ellipse>')

def to_skia(svg, w, h):
    def arc(m):
        cx, cy, rx, ry = map(float, m.groups()[:4])
        if not (rx > 0 and ry > 0): return ''
        return f'<path d="M{cx-rx} {cy} A{rx} {ry} 0 1 0 {cx+rx} {cy} A{rx} {ry} 0 1 0 {cx-rx} {cy} Z" style="{m.group(5)}"></path>'
    svg = re.sub(r'^(<svg [^>]*?)width="[^"]*" height="[^"]*"', rf'\1width="{w}" height="{h}"', svg, count=1)
    return ELLIPSE.sub(arc, svg)

def skia_png(svg, w, h):
    dom = skia.SVGDOM.MakeFromStream(skia.MemoryStream(svg.encode()))
    surf = skia.Surface(w, h)
    with surf as c:
        c.clear(skia.ColorWHITE); dom.setContainerSize(skia.Size(w, h)); dom.render(c)
    return np.array(Image.fromarray(surf.makeImageSnapshot().toarray()[..., [2, 1, 0, 3]]).convert('RGB')).astype(int)

def rsvg_png(path, w, h):
    out = tempfile.mktemp(suffix='.png')
    subprocess.run(['rsvg-convert', '-b', 'white', '-w', str(w), '-h', str(h), path, '-o', out], check=True)
    return np.array(Image.open(out).convert('RGB')).astype(int)

worst = (0.0, '')
for f in sorted(glob.glob(os.path.join(ROOT, '*.svg'))):
    for w, h in ((300, 640), (150, 320)):
        a = skia_png(to_skia(open(f).read(), w, h), w, h)
        share = float((np.abs(a - rsvg_png(f, w, h)).max(axis=2) > 24).mean())
        worst = max(worst, (share, f'{os.path.basename(f)} at {w}x{h}'))
print(f'worst: {worst[0]*100:.2f}% of pixels ({worst[1]})')
sys.exit(0 if worst[0] <= 0.005 else 1)
