import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from poses import burger
from multiprocessing import Pool
DUR, OUT = 7.5, "/home/claude/grumani/anim/feed"
RL, RR = rest(3)
BITES = (1.1, 1.75, 2.4)
def frame(job):
    kind, i = job; t = i / FPS
    hungry = kind == "b"
    # right hand: lift the burger 0.5-0.9, three bites, then pat the belly
    hold = (lerp(RR[0], 196, ease_io((t - .5) / .4)), lerp(RR[1], 312, ease_io((t - .5) / .4)))
    hx, hy = hold
    for b in BITES:
        u = t - b
        if 0 <= u < .5:
            k = math.sin(math.pi * clamp(u / .5))
            hx, hy = lerp(196, 164, k), lerp(312, 262, k)
    if t > 2.95:   # burger gone: hand goes to the belly and pats it
        u = ease_io((t - 2.95) / .35)
        pat = 6 * math.sin(2 * math.pi * 3 * (t - 3.3)) if 3.3 < t < 4.3 else 0
        hx, hy = lerp(196, 200, u), lerp(312, 418 + pat, u)
    if t > 4.6:
        u = ease_io((t - 4.6) / .45); hx, hy = lerp(200, RR[0], u), lerp(418, RR[1], u)
    pose = {"L": (RL[0], RL[1], False), "R": (hx, hy, .5 < t < 4.9), "head": (0, 1.5 * math.sin(2 * math.pi * t / 4), 0)}
    chewing = any(0 <= t - b - .25 < .5 for b in BITES)
    expr = "Starving" if t < 1.0 else ("Happy" if (t > 2.9 or (chewing and (i // 4) % 2)) else None)
    bites_done = sum(t > b + .25 for b in BITES)
    scale = [1.0, .72, .42, 0][bites_done]
    extra = ""
    if .5 < t < 2.95 and scale > 0:
        extra += f'<g transform="translate({hx+8:.1f} {hy-10:.1f}) scale({3.1*scale:.2f})">{burger(0, 0)}</g>'
    for b in BITES:   # crumbs fall after each bite
        u = t - b - .25
        if 0 <= u < .8:
            for c in range(5):
                extra += f'<circle cx="{150 + (c - 2) * 7 + c * 3 * u:.1f}" cy="{250 + 240 * u * u + c * 3:.1f}" r="2.4" fill="#D9A04A" opacity="{1 - u/.8:.2f}"/>'
    blink = 0 <= t - 5.8 < .12
    gary(f"{OUT}/{kind}{i:04d}", 3, t, i, pose=pose, expr=expr, flies=3, smell=6, extra=extra, blink=blink,
         hunger=(None if hungry else 0) if not hungry else DAYS[3][2][0])
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, [("b", i) for i in range(int(FPS * 3.4))] + [("a", i) for i in range(int(FPS * 2.6), n)])
    body = ('<img id="gb" class="a" style="left:65px;top:150px;width:260px"><img id="ga" class="a" style="left:65px;top:150px;width:260px">'
            '<div id="who" class="a" style="left:0;right:0;top:110px;text-align:center;z-index:6"><span class="pill">🍔 You are feeding Gary</span></div>'
            '<div id="bub" class="a bub" style="left:26px;top:100px;width:318px;z-index:6;transform-origin:15% 100%">“Finally. I can think about something other than food.”</div>'
            '<div id="pts" class="a fr" style="right:40px;top:330px;font-size:34px;color:#F2C14E;text-shadow:0 2px 10px rgba(0,0,0,.5);z-index:7">+12</div>'
            f'<div class="a" style="left:22px;right:22px;top:690px"><p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#fff">Today <span id="cnt" style="color:#7FD39B">0/5</span></p>{tiles(set(), 0)}</div>'
            '<div class="a" style="left:22px;right:22px;top:786px"><div style="display:flex;gap:4px" id="sg"></div></div>')
    script = '''segs("sg",3,0);
async function setFrame(t,i){const gb=$("gb"),ga=$("ga");const B=t<3.4,A=t>=2.6;
 if(B)gb.src=`feed/b${pf(i)}.png`; if(A)ga.src=`feed/a${pf(i)}.png`;
 const m=io((t-2.75)/.5); gb.style.opacity=B?1-m:0; ga.style.opacity=A?m:0;
 $("who").style.opacity=cl((t-.2)/.2)*(1-cl((t-3.0)/.3));
 pop($("bub"),t,4.3,7.2);
 const p=t-3.4; $("pts").style.opacity=p>0?cl(p/.15)*(1-cl((p-.6)/.4)):0; $("pts").style.transform=`translateY(${-90*io(p)}px) scale(${.6+.6*back(p/.3)})`;
 $("okT").style.transform=`scale(${t>3.5?Math.max(.01,back((t-3.5)/.3,2.5)):0})`; $("tkT").style.borderColor=t>3.5?"rgba(127,211,155,.7)":"rgba(255,255,255,.1)";
 $("cnt").textContent=t>3.5?"1/5":"0/5"; $("sgf").style.transform=`scaleX(${.2*io((t-3.8)/.45)})`;
 await imgs(gb,ga);}'''
    page("/home/claude/grumani/anim/feed.html", "radial-gradient(120% 70% at 50% 30%,#3B3470 0%,#1E1C33 55%,#121219 100%)", body, script)
    record("/home/claude/grumani/anim/feed.html", n, OUT, "/home/claude/grumani/Grumani-task-done-feed.mp4")
    sheet(OUT, [10, 30, 40, 55, 75, 95, 105, 125, 140, 200], "/tmp/feedsheet.png", cols=5)
