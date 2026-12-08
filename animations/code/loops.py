"""Calm idle loops for the before/after comparison cards (no poses, no hops)."""
import math, os, re, sys
sys.path.insert(0, "/home/claude/grumani/anim"); sys.path.insert(0, "/home/claude/grumani")
from kit import *
from done_gary import flies_smell
from studio2 import avatar, REST
from recovery import DAYS
from multiprocessing import Pool
OUT, N = "/home/claude/grumani/anim/loops", 330
def one(job):
    kind, i = job; t = i / FPS
    breath = .014 * math.sin(2 * math.pi * t / 4.5)
    blink = any(0 <= (t % 5.0) - bt < .12 for bt in (3.4,))
    if kind == "z":
        _, _, (h, y, b, f), fx = DAYS[0]
        n = {"hunger": h, "hygiene": y, "brain": b, "fitness": f}; fx = dict(fx, flies=0, stink=False)
        avatar("m", -1, "q", needs=n, fx=fx); RL, RR = REST["L"], REST["R"]
        pose = {"L": (RL[0], RL[1], False), "R": (RR[0], RR[1], False), "head": (0, 2 * math.sin(2 * math.pi * t / 4.5), 3 + 2 * math.sin(2 * math.pi * t / 7))}
        inner, defs = avatar("m", -1, f"z{i}", needs=n, fx=fx, pose=pose, expr="Sad")
        inner = re.sub(r'^<rect[^>]*></rect>', '', inner) + flies_smell(t, 5, 8, RL, RR, i)
    else:
        lvl, ex = (1, "Smug") if kind == "g" else (0, "Happy")
        avatar("m", lvl, "q"); RL, RR = REST["L"], REST["R"]
        pose = {"L": (RL[0], RL[1], False), "R": (RR[0], RR[1], False), "head": (0, 1.5 * math.sin(2 * math.pi * t / 4.5), 2 * math.sin(2 * math.pi * t / 7))}
        inner, defs = avatar("m", lvl, f"{kind}{i}", fx={"blink": blink}, pose=pose, expr=ex)
        inner = re.sub(r'^<rect[^>]*></rect>', '', inner)
    g = f'<g transform="translate(150 620) scale(1 {1 + breath:.4f}) translate(-150 -620)">{inner}</g>'
    render(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -60 380 700" width="380" height="700"><defs>{defs}</defs>{g}</svg>', f"{OUT}/{kind}{i:04d}", 400)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    with Pool(os.cpu_count()) as p: p.map(one, [(k, i) for k in "zgn" for i in range(N)])
