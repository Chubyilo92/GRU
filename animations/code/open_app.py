"""Opening the app, drawn frame by frame: drop-in with squash, smooth wave, breathing, blinks, flies, bubble pop."""
import math, re, subprocess, os, sys
from multiprocessing import Pool
sys.path.insert(0, "/home/claude/grumani")
from PIL import Image
from studio2 import avatar, REST, fly
from recovery import DAYS
FPS, DUR = 30, 6.6
OUT = "/home/claude/grumani/anim/open"
_, _, (h, y, b, f), FX = DAYS[3]
N = {"hunger": h, "hygiene": y, "brain": b, "fitness": f}
FX = dict(FX, flies=0, stink=False)
DAY = 3
STINK = round(8 * (1 - DAY / 10))   # plumes: 8 at rock bottom, fewer each day, none once washed
avatar("m", -1, "probe", needs=N, fx=FX)
RL, RR = REST["L"], REST["R"]
def clamp(x): return max(0.0, min(1.0, x))
def ease_io(x): x = clamp(x); return x * x * (3 - 2 * x)
def ease_back(x, s=1.7): x = clamp(x) - 1; return x * x * ((s + 1) * x + s) + 1
def lerp(a, b, t): return a + (b - a) * t
def frame(i):
    t = i / FPS
    # wave: raise 0.6-1.0, wave 1.0-2.2, lower 2.2-2.65
    up = ease_back((t - .6) / .4) if t < 2.2 else 1 - ease_io((t - 2.2) / .45)
    wav = math.sin(2 * math.pi * 2.6 * (t - 1.0)) if 1.0 <= t <= 2.2 else 0
    rx = lerp(RR[0], 320 + 20 * wav, up); ry = lerp(RR[1], 162 + 8 * abs(wav), up)
    pose = {"L": (RL[0] - 1.5 * math.sin(2 * math.pi * t / 4), RL[1], False), "R": (rx, ry, up > .2),
            "head": (1.2 * math.sin(2 * math.pi * t / 5), 1.5 * math.sin(2 * math.pi * t / 4 + .6), -4 * up + 1.5 * math.sin(2 * math.pi * t / 6))}
    expr = "Happy" if .55 <= t <= 2.75 else "Starving"
    blink = any(0 <= t - bt < .12 for bt in (3.5, 5.7))
    inner, defs = avatar("m", -1, f"o{i}", needs=N, fx=dict(FX, blink=blink), pose=pose, expr=expr)
    inner = re.sub(r'^<rect[^>]*></rect>', '', inner)
    # flies buzzing round his head
    fl = ""
    def path(k, tt):   # each fly circles round him (never through his face), with a wobble
        tt = tt * .5
        ang = tt * (1.6 + k * .35) * (1 if k % 2 == 0 else -1) + k * 2.1
        r = 1 + .12 * math.sin(tt * (3.1 + k)) + .05 * math.sin(tt * 13 + k)
        x = 150 + 150 * r * math.cos(ang)
        yy = 220 + 125 * r * math.sin(ang) + 10 * math.sin(tt * 7 + k)
        return x, yy
    for k in range(3):
        x, yy = path(k, t); px, py = path(k, t - .06)
        ang = math.degrees(math.atan2(yy - py, x - px))
        for j in range(1, 4):   # short fading trail
            qx, qy = path(k, t - j * .05)
            fl += f'<circle cx="{qx:.1f}" cy="{qy:.1f}" r="{3.6 - j*.8:.1f}" fill="#1d1d1d" opacity="{.35 - j*.1:.2f}"/>'
        wing = 3.5 if (i + k) % 2 else 6.5   # wings flap every frame
        fl += (f'<g transform="translate({x:.1f} {yy:.1f}) rotate({ang:.0f}) scale(1.9)">'
               f'<ellipse cx="-1" cy="-4" rx="5.5" ry="{wing/2:.1f}" fill="#E8F4FF" opacity=".9" stroke="#8a8a8a" stroke-width=".6"/>'
               f'<ellipse cx="-1" cy="4" rx="5.5" ry="{wing/2:.1f}" fill="#E8F4FF" opacity=".9" stroke="#8a8a8a" stroke-width=".6"/>'
               f'<ellipse cx="0" cy="0" rx="6" ry="4" fill="#1d1d1d"/><circle cx="5" cy="0" r="2.6" fill="#111"/></g>')
    # smell: wavy green lines rise off him, sway and fade; more of them the worse he is
    ORIG = [(RL[0] - 14, 330), (RR[0] + 14, 330), (52, 235), (248, 235), (112, 70), (188, 70), (40, 590), (260, 590)]
    sm = ""
    for k in range(STINK):
        ox, oy = ORIG[k]
        per = 2.4 + (k % 3) * .35
        p = ((t + k * .53) / per) % 1
        yb = oy - p * 120
        xb = ox + 12 * math.sin(2 * math.pi * (p * 1.2 + k * .3))
        op = math.sin(math.pi * p) * .9
        wig = 2 * math.pi * (t * 1.6 + k * .4)
        d_ = f"M{xb:.1f} {yb:.1f}"
        for s_ in range(1, 9):
            d_ += f" L{xb + 6 * math.sin(wig + s_ * .9):.1f} {yb - s_ * 6.5:.1f}"
        sm += (f'<path d="{d_}" fill="none" stroke="#C9E89B" stroke-width="10" stroke-linecap="round" opacity="{op*.25:.2f}"/>'
               f'<path d="{d_}" fill="none" stroke="#86B83F" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" opacity="{op:.2f}"/>')
    fl = sm + fl
    # drop in, land with squash, then breathe
    drop = -60 * (1 - ease_io(t / .32)) if t < .32 else 0
    land = t - .32
    sq = .07 * math.exp(-land * 9) * math.cos(land * 22) if land > 0 else 0
    breath = .012 * math.sin(2 * math.pi * t / 4)
    sx, sy = 1 + sq, 1 - sq + breath
    sway = 2 * math.sin(2 * math.pi * t / 9)
    g = f'<g transform="translate({150 + sway:.2f} {620 + drop:.2f}) scale({sx:.4f} {sy:.4f}) translate(-150 -620)">{inner}{fl}</g>'
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 0 380 640" width="684" height="1152"><defs>{defs}</defs>{g}</svg>'
    open(f"{OUT}/g{i:04d}.svg", "w").write(svg)
    subprocess.run(["rsvg-convert", f"{OUT}/g{i:04d}.svg", "-o", f"{OUT}/g{i:04d}.png"], check=True)
    base = Image.open("/home/claude/grumani/anim/base.png").convert("RGBA")
    gary = Image.open(f"{OUT}/g{i:04d}.png")
    op = clamp(t / .25) * (1 - clamp((t - 6.25) / .35))
    if op < 1: gary.putalpha(gary.getchannel("A").point(lambda v: int(v * op)))
    base.alpha_composite(gary, (2 * (20 + 24), 2 * (20 + 176)))
    # bubble pops after the wave
    bt = t - 2.0
    if bt > 0 and t < 6.3:
        sc = ease_back(bt / .3, 2.2) if bt < .3 else 1
        al = 1 - clamp((t - 5.95) / .3)
        bub = Image.open("/home/claude/grumani/anim/bubble.png")
        w, hh = bub.size
        if sc > .02:
            bb = bub.resize((max(1, int(w * sc)), max(1, int(hh * sc))), Image.LANCZOS)
            if al < 1: bb.putalpha(bb.getchannel("A").point(lambda v: int(v * al)))
            ox, oy = 2 * (20 + 26) - 20, 2 * (20 + 100) - 20 + int(hh * (1 - sc))
            base.alpha_composite(bb, (ox, oy))
    base.convert("RGB").save(f"{OUT}/f{i:04d}.png")
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    with Pool(os.cpu_count()) as p:
        p.map(frame, range(int(FPS * DUR)))
