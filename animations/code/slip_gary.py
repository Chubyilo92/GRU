"""Slipped back: Gary slumps on day 5, then steps back to day 4 (more flies, smell, grime return)."""
import math, re, os, sys
from multiprocessing import Pool
sys.path.insert(0, "/home/claude/grumani"); sys.path.insert(0, "/home/claude/grumani/anim")
from studio2 import avatar, REST
from recovery import DAYS
from done_gary import flies_smell, render, clamp, ease_io, lerp
FPS, DUR, OUT = 30, 7.5, "/home/claude/grumani/anim/slip"
def frame(job):
    day, i = job
    t = i / FPS
    _, _, (h, y, b, f), fx = DAYS[day]
    n = {"hunger": h, "hygiene": y, "brain": b, "fitness": f}
    fx = dict(fx, flies=0, stink=False, washed=False)
    avatar("m", -1, "p", needs=n, fx=fx); RL, RR = REST["L"], REST["R"]
    sl = ease_io((t - .6) / .9) * (1 - .35 * ease_io((t - 3.6) / .8))       # slump down, then lift the head a little
    sigh = clamp((t - 1.1) / .2) * (1 - clamp((t - 1.9) / .4))
    pose = {"L": (RL[0] + 10 * sl, RL[1] + 6 * sl, False), "R": (RR[0] - 10 * sl, RR[1] + 6 * sl, False),
            "head": (0, 10 * sl + 1.5 * math.sin(2 * math.pi * t / 4.5), 9 * sl + 1.5 * math.sin(2 * math.pi * t / 7))}
    blink = 0 <= t - 6.2 < .14
    inner, defs = avatar("m", -1, f"s{day}{i}", needs=n, fx=dict(fx, blink=blink), pose=pose, expr="Sad")
    inner = re.sub(r'^<rect[^>]*></rect>', '', inner)
    extra = flies_smell(t, fx_fl := (1 if day == 5 else 2), round(8 * (1 - day / 10)), RL, RR, i)
    if sigh > 0:   # a sigh puff from his mouth
        extra += f'<g opacity="{sigh*.8:.2f}"><ellipse cx="{196 + 30*sigh:.0f}" cy="{262 - 10*sigh:.0f}" rx="{10 + 8*sigh:.0f}" ry="{7 + 5*sigh:.0f}" fill="#DDE6F5"/><ellipse cx="{214 + 40*sigh:.0f}" cy="{250 - 14*sigh:.0f}" rx="{6 + 5*sigh:.0f}" ry="{5 + 3*sigh:.0f}" fill="#DDE6F5"/></g>'
    sq = .03 * sl
    breath = .01 * math.sin(2 * math.pi * t / 4.5)
    g = f'<g transform="translate(150 620) scale({1 + sq:.4f} {1 - sq + breath:.4f}) translate(-150 -620)">{inner}</g>{extra}'
    render(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -60 380 700" width="380" height="700"><defs>{defs}</defs>{g}</svg>', f"{OUT}/d{day}_{i:04d}", 480)
if __name__ == "__main__":
    with Pool(os.cpu_count()) as p:
        p.map(frame, [(5, i) for i in range(int(FPS * 2.9))] + [(4, i) for i in range(int(FPS * 1.7), int(FPS * DUR))])
