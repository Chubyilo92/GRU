"""Draws the Grumani logo as pictures (owner, 16 Dec 2026: option 2, a thin black outline round the lime "gr" and
full stop). Phones cannot outline normal text, so the logo is a picture everywhere in the app.

Writes packages/ui/assets/logo/: logo.png (the whole logo) and gr.png, umani.png, dot.png (the same canvas with only
that piece drawn, so the pieces stack exactly for the opening animation), and packages/ui/src/logoArt.ts with the
measurements. Development tool only (needs Python, Playwright and Chrome); the pictures are committed.
Run from the repo root: python3 scripts/make-logo.py
"""
import asyncio, json, os, shutil, tempfile
from playwright.async_api import async_playwright

SIZE = 256            # font size the pictures are drawn at (4x the biggest use, 64)
STROKE = 0.0625       # outline width as a share of the font size (3.5 px at 56 px); half of it shows outside
LIME, BLACK = '#B8E62E', '#111111'
OUT = 'packages/ui/assets/logo'
FONT = 'node_modules/@expo-google-fonts/archivo-black/400Regular/ArchivoBlack_400Regular.ttf'

HTML = """<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:AB;src:url(ab.ttf)}
html,body{margin:0;background:transparent}
#w{position:absolute;left:40px;top:40px;font-family:AB;font-size:%(size)spx;line-height:1;letter-spacing:-0.02em;white-space:nowrap;color:%(black)s}
.o{color:%(lime)s;-webkit-text-stroke:%(stroke)spx %(black)s;paint-order:stroke fill}
.hide{color:transparent!important;-webkit-text-stroke-color:transparent!important}
</style></head><body><div id="w"><span id="gr" class="o">gr</span><span id="um">umani</span><span id="dot" class="o">.</span></div></body></html>
""" % dict(size=SIZE, black=BLACK, lime=LIME, stroke=SIZE * STROKE)

async def main():
    tmp = tempfile.mkdtemp()
    shutil.copy(FONT, os.path.join(tmp, 'ab.ttf'))
    open(os.path.join(tmp, 'logo.html'), 'w').write(HTML)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=shutil.which('google-chrome') or None)
        p = await (await b.new_context(viewport={'width': 1600, 'height': 600}, device_scale_factor=1)).new_page()
        await p.goto('file://' + os.path.join(tmp, 'logo.html'))
        await p.evaluate('document.fonts.ready'); await p.wait_for_timeout(300)
        r = await p.evaluate("""() => { const b = id => document.getElementById(id).getBoundingClientRect();
            return {w: b('w'), gr: b('gr'), um: b('um'), dot: b('dot')} }""")
        # Find the drawn pixels (the outline reaches past the text boxes), then crop every picture the same way.
        await p.screenshot(path=os.path.join(tmp, 'full.png'), omit_background=True)
        from PIL import Image
        full = Image.open(os.path.join(tmp, 'full.png'))
        box = full.getbbox()
        pad = 2
        box = (box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad)
        os.makedirs(OUT, exist_ok=True)
        full.crop(box).save(os.path.join(OUT, 'logo.png'))
        for piece in ('gr', 'um', 'dot'):
            hide = [x for x in ('gr', 'um', 'dot') if x != piece]
            await p.evaluate("ids => { for (const x of ['gr','um','dot']) document.getElementById(x).classList.toggle('hide', ids.includes(x)) }", hide)
            await p.screenshot(path=os.path.join(tmp, piece + '.png'), omit_background=True)
            Image.open(os.path.join(tmp, piece + '.png')).crop(box).save(os.path.join(OUT, {'um': 'umani'}.get(piece, piece) + '.png'))
        await b.close()
    w, h = box[2] - box[0], box[3] - box[1]
    meta = dict(
        drawnAt=SIZE, width=w, height=h,
        # where "umani" starts and ends, measured from the picture's left edge (the "gr" ends where "umani" starts)
        umaniStart=round(r['um']['x'] - box[0], 2), umaniEnd=round(r['um']['x'] + r['um']['width'] - box[0], 2),
    )
    ts = ('/** Made by scripts/make-logo.py: do not edit by hand. Measurements of the logo pictures, in pixels at drawnAt. */\n'
          'export const LOGO_ART = ' + json.dumps(meta) + ' as const;\n')
    open('packages/ui/src/logoArt.ts', 'w').write(ts)
    print(meta)

asyncio.run(main())
