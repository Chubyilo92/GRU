"""Gary frames for the Day complete animation: today (day 3, clean, celebrating) and day 0 (flies + smell, for the comparison)."""
import math, re, subprocess, os, sys
from multiprocessing import Pool
sys.path.insert(0, "/home/claude/grumani")
from studio2 import avatar, REST
from recovery import DAYS
FPS, DUR = 30, 9.0
OUT = "/home/claude/grumani/anim/done"
def clamp(x): return max(0.0, min(1.0, x))
def ease_io(x): x = clamp(x); return x * x * (3 - 2 * x)
def ease_back(x, s=1.7): x = clamp(x) - 1; return x * x * ((s + 1) * x + s) + 1
def lerp(a, b, t): return a + (b - a) * t
def state(d, clean):
    _, _, (h, y, b, f), fx = DAYS[d]
    fx = dict(fx, flies=0, stink=False)
    if clean: fx.update(washed=True)
    return {"hunger": 0 if clean else h, "hygiene": y, "brain": b, "fitness": f}, fx
def flies_smell(t, n_fly, n_smell, RL, RR, i):
    o = ""
    ORIG = [(RL[0] - 14, 330), (RR[0] + 14, 330), (52, 235), (248, 235), (112, 70), (188, 70), (40, 590), (260, 590)]
    for k in range(n_smell):
        ox, oy = ORIG[k]; per = 2.4 + (k % 3) * .35; p = ((t + k * .53) / per) % 1
        yb = oy - p * 120; xb = ox + 12 * math.sin(2 * math.pi * (p * 1.2 + k * .3)); op = math.sin(math.pi * p) * .9
        wig = 2 * math.pi * (t * 1.6 + k * .4); d_ = f"M{xb:.1f} {yb:.1f}"
        for s_ in range(1, 9): d_ += f" L{xb + 6 * math.sin(wig + s_ * .9):.1f} {yb - s_ * 6.5:.1f}"
        o += (f'<path d="{d_}" fill="none" stroke="#C9E89B" stroke-width="10" stroke-linecap="round" opacity="{op*.25:.2f}"/>'
              f'<path d="{d_}" fill="none" stroke="#86B83F" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" opacity="{op:.2f}"/>')
    def path(k, tt):
        tt = tt * .5; ang = tt * (1.6 + k * .35) * (1 if k % 2 == 0 else -1) + k * 2.1
        r = 1 + .12 * math.sin(tt * (3.1 + k)) + .05 * math.sin(tt * 13 + k)
        return 150 + 150 * r * math.cos(ang), 220 + 125 * r * math.sin(ang) + 10 * math.sin(tt * 7 + k)
    for k in range(n_fly):
        x, yy = path(k, t); px, py = path(k, t - .06); ang = math.degrees(math.atan2(yy - py, x - px))
        for j in range(1, 4):
            qx, qy = path(k, t - j * .05); o += f'<circle cx="{qx:.1f}" cy="{qy:.1f}" r="{3.6 - j*.8:.1f}" fill="#1d1d1d" opacity="{.35 - j*.1:.2f}"/>'
        wing = 3.5 if (i + k) % 2 else 6.5
        o += (f'<g transform="translate({x:.1f} {yy:.1f}) rotate({ang:.0f}) scale(1.9)">'
              f'<ellipse cx="-1" cy="-4" rx="5.5" ry="{wing/2:.1f}" fill="#E8F4FF" opacity=".9" stroke="#8a8a8a" stroke-width=".6"/>'
              f'<ellipse cx="-1" cy="4" rx="5.5" ry="{wing/2:.1f}" fill="#E8F4FF" opacity=".9" stroke="#8a8a8a" stroke-width=".6"/>'
              f'<ellipse cx="0" cy="0" rx="6" ry="4" fill="#1d1d1d"/><circle cx="5" cy="0" r="2.6" fill="#111"/></g>')
    return o
def render(svg, path, w):
    open(path + ".svg", "w").write(svg)
    subprocess.run(["rsvg-convert", "-w", str(w), path + ".svg", "-o", path + ".png"], check=True)
    os.remove(path + ".svg")
def today(i):
    t = i / FPS
    n, fx = state(3, True)
    avatar("m", -1, "p", needs=n, fx=fx); RL, RR = REST["L"], REST["R"]
    up = ease_back((t - .3) / .3) if t < 1.5 else 1 - ease_io((t - 1.5) / .35)
    pose = {"L": (lerp(RL[0], -8, up), lerp(RL[1], 105, up), up > .3), "R": (lerp(RR[0], 308, up), lerp(RR[1], 105, up), up > .3),
            "head": (0, 1.5 * math.sin(2 * math.pi * t / 4), 1.5 * math.sin(2 * math.pi * t / 6))}
    # two hops with squash on each landing
    hop, sq = 0, 0
    for s0 in (.55, 1.0):
        u = (t - s0) / .42
        if 0 <= u <= 1: hop = -70 * 4 * u * (1 - u)
        land = t - (s0 + .42)
        if 0 <= land < .3: sq = max(sq, .09 * math.exp(-land * 12) * math.cos(land * 26))
    pre = (t - .45) / .1
    if 0 <= pre < 1: sq = .06 * math.sin(math.pi * pre)      # crouch before the first hop
    breath = .012 * math.sin(2 * math.pi * t / 4)
    blink = any(0 <= t - bt < .12 for bt in (4.1, 7.3))
    inner, defs = avatar("m", -1, f"td{i}", needs=n, fx=dict(fx, blink=blink), pose=pose, expr="Happy")
    inner = re.sub(r'^<rect[^>]*></rect>', '', inner)
    g = f'<g transform="translate(150 {620 + hop:.1f}) scale({1 + sq:.4f} {1 - sq + breath:.4f}) translate(-150 -620)">{inner}</g>'
    render(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -60 380 700" width="380" height="700"><defs>{defs}</defs>{g}</svg>', f"{OUT}/t{i:04d}", 640)
def day0(i):
    t = i / FPS
    _, _, (h, y, b, f), fx = DAYS[0]
    n = {"hunger": h, "hygiene": y, "brain": b, "fitness": f}
    fx = dict(fx, flies=0, stink=False)
    avatar("m", -1, "q", needs=n, fx=fx); RL, RR = REST["L"], REST["R"]
    pose = {"L": (RL[0], RL[1], False), "R": (RR[0], RR[1], False), "head": (0, 2 * math.sin(2 * math.pi * t / 4.5), 3 + 2 * math.sin(2 * math.pi * t / 7))}
    inner, defs = avatar("m", -1, f"z{i}", needs=n, fx=fx, pose=pose, expr="Sad")
    inner = re.sub(r'^<rect[^>]*></rect>', '', inner)
    inner += flies_smell(t, 5, 8, RL, RR, i)
    breath = .014 * math.sin(2 * math.pi * t / 4.5)
    g = f'<g transform="translate(150 620) scale(1 {1 + breath:.4f}) translate(-150 -620)">{inner}</g>'
    render(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -60 380 700" width="380" height="700"><defs>{defs}</defs>{g}</svg>', f"{OUT}/z{i:04d}", 400)
def job(k):
    kind, i = k
    (today if kind == "t" else day0)(i)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    jobs = [("t", i) for i in range(int(FPS * DUR))] + [("z", i) for i in range(int(FPS * DUR))]
    with Pool(os.cpu_count()) as p: p.map(job, jobs)
