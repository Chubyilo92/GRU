import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from gen import R as RECT
from multiprocessing import Pool
DUR, OUT = 7.5, "/home/claude/grumani/anim/gym"
RL, RR = rest(3, washed=True, hunger=0, brain=0)
REPS = [.75 + k * .36 for k in range(6)]
def dumbbell(x, y, rot=0):
    return (f'<g transform="translate({x:.1f} {y:.1f}) rotate({rot:.0f})">' + RECT(-22, -3, 44, 6, 3, fill="#55575F")
            + RECT(-27, -13, 11, 26, 3, fill="#2A2B30") + RECT(16, -13, 11, 26, 3, fill="#2A2B30") + '</g>')
def frame(i):
    t = i / FPS
    grab = ease_io((t - .35) / .35)
    curl = 0
    for r in REPS:
        u = (t - r) / .36
        if 0 <= u < 1: curl = math.sin(math.pi * u)
    lo_l, hi_l = (RL[0] + 8, 372), (100, 296)
    lo_r, hi_r = (RR[0] - 8, 372), (200, 296)
    lx, ly = lerp(lo_l[0], hi_l[0], curl), lerp(lo_l[1], hi_l[1], curl)
    rx, ry = lerp(lo_r[0], hi_r[0], curl), lerp(lo_r[1], hi_r[1], curl)
    lx, ly = lerp(RL[0], lx, grab), lerp(RL[1], ly, grab); rx, ry = lerp(RR[0], rx, grab), lerp(RR[1], ry, grab)
    extra = ""
    drop = t - 2.95
    if t < 2.95 and t > .35:
        extra += dumbbell(lx, ly) + dumbbell(rx, ry)
    elif drop >= 0:   # weights fall to the floor with a bounce
        for x0, y0, sgn in ((lo_l[0], lo_l[1], -1), (lo_r[0], lo_r[1], 1)):
            u = clamp(drop / .35); yy = lerp(y0, 612, u * u)
            if drop > .35: yy = 612 - 14 * abs(math.sin(math.pi * clamp((drop - .35) / .25))) * (drop < .6)
            extra += dumbbell(x0 + sgn * 18 * clamp(drop / .5), yy, sgn * 60 * clamp(drop / .4))
    # flex after the set
    fl = ease_back((t - 3.15) / .35) * (1 - ease_io((t - 4.7) / .4))
    if t > 3.0:
        lx, ly = lerp(RL[0], 10, fl), lerp(RL[1], 230, fl); rx, ry = lerp(RR[0], 290, fl), lerp(RR[1], 230, fl)
    for k in range(4):   # sweat drops flick off his head
        u = ((t - 1.3 - k * .4) % 1.6) / .7
        if t > 1.3 and t < 3.4 and 0 <= u < 1:
            sgn = 1 if k % 2 else -1
            sx, sy = 150 + sgn * (70 + 70 * u), 150 - 40 * u + 160 * u * u
            extra += f'<path d="M{sx} {sy-9} Q{sx+6} {sy+1} {sx} {sy+5} Q{sx-6} {sy+1} {sx} {sy-9} Z" fill="#8FD3FF" opacity="{1-u:.2f}"/>'
    sq = .035 * curl if t < 2.95 else 0
    pose = {"L": (lx, ly, True), "R": (rx, ry, True), "head": (0, 2 * curl + 1.5 * math.sin(2 * math.pi * t / 4), 0)}
    expr = None if t < 3.1 else "Smug"
    blink = 0 <= t - 5.9 < .12
    gary(f"{OUT}/g{i:04d}", 3, t, i, pose=pose, expr=expr, extra=extra, sq=sq, blink=blink, washed=True, hunger=0, brain=0)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, range(n))
    body = ('<img id="g" class="a" style="left:65px;top:150px;width:260px">'
            '<div id="who" class="a" style="left:0;right:0;top:110px;text-align:center;z-index:6"><span class="pill">💪 John is training Gary</span></div>'
            '<div id="reps" class="a fr" style="left:0;right:0;text-align:center;top:146px;font-size:28px;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.5);z-index:7">0</div>'
            '<div id="bub" class="a bub" style="left:26px;top:100px;width:338px;z-index:6;transform-origin:15% 100%">“John made me do 12 curls. I felt a muscle. It was scared.”</div>'
            '<div id="pts" class="a fr" style="right:40px;top:330px;font-size:34px;color:#F2C14E;text-shadow:0 2px 10px rgba(0,0,0,.5);z-index:7">+12</div>'
            f'<div class="a" style="left:22px;right:22px;top:690px"><p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#fff">Today <span id="cnt" style="color:#7FD39B">3/5</span></p>{tiles({0, 1, 2}, 3)}</div>'
            '<div class="a" style="left:22px;right:22px;top:786px"><div style="display:flex;gap:4px" id="sg"></div></div>')
    script = '''segs("sg",3,.6);
const R=[.75,1.11,1.47,1.83,2.19,2.55];
async function setFrame(t,i){const g=$("g"); g.src=`gym/g${pf(i)}.png`;
 $("who").style.opacity=cl((t-.15)/.2)*(1-cl((t-3.0)/.3));
 const n=R.filter(r=>t>r+.18).length*2; $("reps").textContent=n+" reps"; $("reps").style.opacity=t>.7&&t<3.3?1:0;
 const last=R.filter(r=>t>r+.18).pop(); $("reps").style.transform=`scale(${last!==undefined&&t-last-.18<.15?1.2:1})`;
 pop($("bub"),t,4.3,7.2);
 const p=t-3.4; $("pts").style.opacity=p>0?cl(p/.15)*(1-cl((p-.6)/.4)):0; $("pts").style.transform=`translateY(${-90*io(p)}px) scale(${.6+.6*back(p/.3)})`;
 $("okT").style.transform=`scale(${t>3.5?Math.max(.01,back((t-3.5)/.3,2.5)):0})`; $("tkT").style.borderColor=t>3.5?"rgba(127,211,155,.7)":"rgba(255,255,255,.1)";
 $("cnt").textContent=t>3.5?"4/5":"3/5"; $("sgf").style.transform=`scaleX(${.6+.2*io((t-3.8)/.45)})`;
 await imgs(g);}'''
    page("/home/claude/grumani/anim/gym.html", "radial-gradient(120% 70% at 50% 30%,#3B3470 0%,#1E1C33 55%,#121219 100%)", body, script)
    record("/home/claude/grumani/anim/gym.html", n, OUT, "/home/claude/grumani/Grumani-task-done-gym.mp4")
    sheet(OUT, [10, 28, 34, 45, 60, 80, 92, 110, 135, 200], "/tmp/gymsheet.png", cols=5)
