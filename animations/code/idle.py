"""Finch-style idle test: looks around, holds, hair trails, body follows a little."""
import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from multiprocessing import Pool
DUR, OUT = 8.0, "/home/claude/grumani/anim/idle"
RL, RR = rest(0, level=1)
# (time, head tilt deg, turn -1..1, head dy)  key poses; each move eases in and lands with a little overshoot
KEYS = [(0, 0, 0, 0), (.9, -11, -.85, 2), (2.6, -11, -.85, 2), (3.15, 13, .9, -2), (4.9, 13, .9, -2), (5.4, 0, 0, 0), (8, 0, 0, 0)]
def ease_back_out(x, s=1.4):
    x = clamp(x) - 1; return 1 + (s + 1) * x ** 3 + s * x ** 2
def head_at(t):
    for (t0, r0, u0, y0), (t1, r1, u1, y1) in zip(KEYS, KEYS[1:]):
        if t0 <= t <= t1:
            if (r0, u0) == (r1, u1): return r0, u0, y0
            k = ease_back_out((t - t0) / (t1 - t0) if (t1 - t0) < .7 else (t - t0) / .55)
            return lerp(r0, r1, k), lerp(u0, u1, k), lerp(y0, y1, k)
    return KEYS[-1][1:]
def frame(i):
    t = i / FPS
    rot, turn, dy = head_at(t)
    prev, _, _ = head_at(max(0, t - .12))
    lag = (prev - rot) * .9                                    # hair trails behind the head
    breath = math.sin(2 * math.pi * t / 3.6)
    # happy little bounce at 6.3s: anticipation squash, stretch up, settle
    b = t - 6.3
    sq = .05 * math.sin(math.pi * clamp(b / .18)) if 0 <= b < .18 else (-.04 * math.sin(math.pi * clamp((b - .18) / .3)) if .18 <= b < .48 else (.03 * math.exp(-(b - .48) * 8) * math.cos((b - .48) * 30) if b >= .48 else 0))
    hop = -22 * math.sin(math.pi * clamp((b - .18) / .3)) if .18 <= b < .48 else 0
    sw = rot * .7
    pose = {"L": (RL[0] + sw, RL[1] + 2 * breath, False), "R": (RR[0] + sw, RR[1] - 2 * breath, False),
            "head": (rot * .35, dy + 1.5 * breath, rot, turn, lag)}
    gary(f"{OUT}/g{i:04d}", 0, t, i, level=1, pose=pose, expr="Happy" if 6.1 < t < 7.4 else None, rot=rot * .12, sq=sq + .012 * breath, hop=hop,
         blink=(0 <= t - 5.55 < .1) or (0 <= t - 1.7 < .1))
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, range(n))
    body = ('<div class="a" style="left:-85px;top:112px;width:780px;height:780px;transform:scale(.718);transform-origin:0 0"><img src="bed/room.png" style="width:780px"></div>'
            '<img id="g" class="a" style="left:95px;top:205px;width:240px;z-index:3">'
            '<div class="a" style="left:22px;right:22px;top:690px;z-index:7;background:rgba(20,20,40,.75);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:11px 14px;text-align:center">'
            '<p style="margin:0;font-size:14px;font-weight:700;color:#fff">Idle test · looks around, hair trails, settles</p></div>')
    script = 'async function setFrame(t,i){const g=$("g"); g.src=`idle/g${pf(i)}.png`; await imgs(g);}'
    page("/home/claude/grumani/anim/idle.html", "#1B2138", body, script, sub="The Lads · Day 30")
    record("/home/claude/grumani/anim/idle.html", n, OUT, "/home/claude/grumani/Grumani-idle-test.mp4")
    sheet(OUT, [0, 20, 30, 60, 85, 95, 120, 160, 166, 190, 196, 205], "/tmp/idlesheet.png", cols=6, w=230)
