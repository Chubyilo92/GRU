"""Task done: Mark washes Gary (day 3). Two frame sets: dirty and clean, crossfaded by the screen while he rinses."""
import math, re, os, sys
from multiprocessing import Pool
sys.path.insert(0, "/home/claude/grumani"); sys.path.insert(0, "/home/claude/grumani/anim")
from studio2 import avatar, REST
from recovery import DAYS
from done_gary import flies_smell, render, clamp, ease_io, ease_back, lerp
FPS, DUR, OUT = 30, 7.5, "/home/claude/grumani/anim/washf"
_, _, (H, Y, B, F), FX0 = DAYS[3]
N = {"hunger": 0, "hygiene": Y, "brain": B, "fitness": F}
def frame(job):
    kind, i = job
    t = i / FPS
    dirty = kind == "d"
    fx = dict(FX0, flies=0, stink=False, washed=not dirty)
    # hair gets wet under the water, then springs back when he shakes off
    fx["wet"] = clamp((t - .6) / .5) * (1 - ease_back(clamp((t - 3.35) / .45), 2.0) if t > 3.35 else clamp((t - .6) / .5))
    avatar("f", -1, "p", needs=N, fx=fx); RL, RR = REST["L"], REST["R"]
    # scrub: hands up on his head 0.6-3.0, rubbing back and forth
    up = ease_back((t - .55) / .3) if t < 3.0 else 1 - ease_io((t - 3.0) / .35)
    rub = math.sin(2 * math.pi * 3 * (t - .85)) if .85 < t < 3.0 else 0
    pose = {"L": (lerp(RL[0], 98 + 10 * rub, up), lerp(RL[1], 96 + 4 * rub, up), up > .4),
            "R": (lerp(RR[0], 202 + 10 * rub, up), lerp(RR[1], 96 - 4 * rub, up), up > .4),
            "head": (2 * rub * up, 2 + 1.5 * math.sin(2 * math.pi * t / 4), 3 * rub * up)}
    expr = "Disgusted" if t < 1.0 else ("Happy" if t > 3.1 else None)
    blink = 0 <= t - 5.6 < .12
    inner, defs = avatar("f", -1, f"{kind}{i}", needs=N, fx=dict(fx, blink=blink or (1.0 <= t <= 3.0)), pose=pose, expr=expr)
    inner = re.sub(r'^<rect[^>]*></rect>', '', inner)
    extra = ""
    # flies and smell: on the dirty set; the clean set sends the flies off screen
    if dirty:
        extra += flies_smell(t, 3, 6, RL, RR, i)
    elif 3.0 < t < 4.6:
        u = (t - 3.0) / 1.6
        for k, (ex, ey) in enumerate(((-260, -320), (520, -260), (-200, 420))):
            x = 150 + 150 * math.cos(k * 2.1) + (ex - 150 * math.cos(k * 2.1)) * u * u
            y = 220 + 125 * math.sin(k * 2.1) + (ey - 125 * math.sin(k * 2.1)) * u * u + 10 * math.sin(t * 30 + k)
            w = 3.5 if (i + k) % 2 else 6.5
            extra += (f'<g transform="translate({x:.1f} {y:.1f}) scale(1.9)"><ellipse cx="-1" cy="-4" rx="5.5" ry="{w/2}" fill="#E8F4FF" opacity=".9" stroke="#8a8a8a" stroke-width=".6"/>'
                      f'<ellipse cx="-1" cy="4" rx="5.5" ry="{w/2}" fill="#E8F4FF" opacity=".9" stroke="#8a8a8a" stroke-width=".6"/><ellipse cx="0" cy="0" rx="6" ry="4" fill="#1d1d1d"/><circle cx="5" cy="0" r="2.6" fill="#111"/></g>')
    # foam builds on his head while he scrubs, then rinses off
    nf = int(clamp((t - .9) / 1.4) * 16)
    rinse = clamp((t - 2.5) / .7)
    for k in range(nf):
        fxp = 104 + (k * 37) % 92; fyp = 100 + (k * 23) % 42
        r = 9 + (k * 7) % 8
        extra += (f'<circle cx="{fxp}" cy="{fyp + rinse * (120 + k * 9):.1f}" r="{r * (1 - .5 * rinse):.1f}" fill="#FFFFFF" opacity="{(1 - rinse) * .95:.2f}"/>'
                  f'<circle cx="{fxp - r*.3:.1f}" cy="{fyp - r*.3 + rinse * (120 + k * 9):.1f}" r="{r*.25:.1f}" fill="#CFEFFF" opacity="{1 - rinse:.2f}"/>')
    # shower head drops in, water streams, then it leaves
    sh = clamp((t - .3) / .3) * (1 - clamp((t - 3.2) / .3))
    if sh > 0:
        sy = -60 + 60 * ease_io(sh) - 40
        extra += f'<g opacity="{sh:.2f}"><rect x="146" y="{sy-60:.0f}" width="8" height="62" fill="#9CA1AA"/><path d="M112 {sy+14:.0f} Q150 {sy-4:.0f} 188 {sy+14:.0f} L180 {sy+26:.0f} L120 {sy+26:.0f} Z" fill="#B9BDC4"/></g>'
        if .5 < t < 3.2:
            for k in range(12):
                x0 = 116 + k * 6.2
                ph = (t * 3.2 + k * .37) % 1
                for j in range(3):
                    y0 = sy + 30 + ((ph + j / 3) % 1) * 300
                    extra += f'<line x1="{x0 + (x0 - 150) * .4 * ((ph + j/3) % 1):.1f}" y1="{y0:.0f}" x2="{x0 + (x0 - 150) * .4 * ((ph + j/3) % 1):.1f}" y2="{y0 + 22:.0f}" stroke="#8FD3FF" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>'
    # shake off the water when he's done (little wiggle)
    wig = 4 * math.sin((t - 3.3) * 40) * math.exp(-(t - 3.3) * 4) if t > 3.3 else 0
    breath = .012 * math.sin(2 * math.pi * t / 4)
    g = f'<g transform="translate(150 620) rotate({wig:.2f}) scale(1 {1 + breath:.4f}) translate(-150 -620)">{inner}</g>{extra}'
    render(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -100 380 740" width="380" height="740"><defs>{defs}</defs>{g}</svg>', f"{OUT}/{kind}{i:04d}", 560)
if __name__ == "__main__":
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, [("d", i) for i in range(int(FPS * 3.6))] + [("c", i) for i in range(int(FPS * 2.4), n)])
