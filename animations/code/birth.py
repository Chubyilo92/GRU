import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from multiprocessing import Pool
DUR, OUT = 9.0, "/home/claude/grumani/anim/birth"
RL0, RR0 = rest(0)
LAND = 3.45
def goal(i):
    t = i / FPS
    gary(f"{OUT}/goal{i:04d}", 0, t, i, level=1, expr="Happy", extra=sparkles(t, 8, col="#FFE680"), blink=0 <= t - 1.9 < .12, width=420)
def bottom(i):
    t = i / FPS
    u = (t - 3.0) / (LAND - 3.0)
    drop = -700 * (1 - clamp(u)) ** 2 if t < LAND else 0
    land = t - LAND
    sq = .16 * math.exp(-land * 7) * math.cos(land * 20) if land > 0 else 0
    if -.08 < t - LAND < 0: sq = -.06
    k = ease_back(clamp(land / .7), 1.2) if land > 0 else 0
    n, fx = day_state(0)
    fs = ""
    if land > 0:
        fs += f'<g transform="translate(150 230) scale({max(.05, k):.3f}) translate(-150 -230)">' + flies_smell(t, 6, 0, RL0, RR0, i) + '</g>'
        fs += f'<g opacity="{clamp((land - .3) / .8):.2f}">' + flies_smell(t, 0, 8, RL0, RR0, i) + '</g>'
        if land < .6:   # dust puff on landing
            for s in (-1, 1):
                for j in range(3):
                    fs += f'<circle cx="{150 + s * (90 + 120 * land + j * 26):.0f}" cy="{612 - j * 10 - 30 * land:.0f}" r="{14 + j * 5 + 30 * land:.0f}" fill="#B9A98A" opacity="{.55 * (1 - land / .6):.2f}"/>'
    expr = "Confused" if 0 < land < 1.4 else "Sad"
    pose = {"L": (RL0[0], RL0[1], False), "R": (RR0[0], RR0[1], False), "head": (0, 2 * math.sin(2 * math.pi * t / 4.5), 3 * math.sin(2 * math.pi * t / 6))}
    gary(f"{OUT}/b{i:04d}", 0, t, i, pose=pose, expr=expr, extra=fs, sq=sq, hop=drop, blink=0 <= t - 7.4 < .12, vb="-40 -160 380 800", width=560)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p:
        p.map(goal, range(int(FPS * 3.1)))
        p.map(bottom, range(int(FPS * 2.95), n))
    body = ('<div id="glow" class="a" style="left:45px;top:150px;width:300px;height:420px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,102,.45),transparent);"></div>'
            '<div id="card" class="a" style="left:70px;top:160px;width:250px;height:420px;border-radius:26px;background:linear-gradient(160deg,#4A3F7E,#2A2450);border:3px solid #F2C14E;box-shadow:0 0 40px rgba(242,193,78,.45);overflow:hidden;transform-origin:50% 50%;z-index:4">'
            '<span class="a" style="left:12px;top:12px;background:#F2C14E;color:#1E1C33;font-size:13px;font-weight:800;padding:4px 10px;border-radius:12px;z-index:2">Your goal · day 30</span>'
            '<img id="gg" class="a" style="left:5px;top:24px;width:240px"></div>'
            '<div id="intro" class="a" style="left:0;right:0;top:108px;text-align:center;z-index:6"><p class="fr" style="margin:0;font-size:22px;color:#fff">This is the Gary you built.</p></div>'
            '<div id="stage" class="a" style="left:80px;top:142px;width:230px;height:484px;z-index:3"><img id="gb" class="a" style="left:0;top:0;width:230px"></div>'
            '<div id="title" class="a" style="left:0;right:0;top:100px;text-align:center;z-index:6"><p class="fr" style="margin:0;font-size:32px;color:#fff">Meet Gary. Day 0.</p></div>'
            '<div id="bub" class="a bub" style="left:22px;top:628px;width:346px;z-index:6;transform-origin:20% 0">“This is me now. Get me back to that 👆 Normal by day 10, your look by day 30.”</div>'
            '<div id="path" class="a" style="left:22px;right:22px;top:704px;z-index:6;display:flex;gap:8px">'
            '<div style="flex:1;background:rgba(255,255,255,.07);border-radius:14px;padding:8px 10px"><p style="margin:0;font-size:12px;font-weight:700;color:#7FD39B">Day 10</p><p style="margin:1px 0 0;font-size:13px;font-weight:600;color:#fff">Back to normal</p></div>'
            '<div style="flex:1;background:rgba(242,193,78,.12);border:1px solid rgba(242,193,78,.5);border-radius:14px;padding:8px 10px"><p style="margin:0;font-size:12px;font-weight:700;color:#F2C14E">Day 30</p><p style="margin:1px 0 0;font-size:13px;font-weight:600;color:#fff">The look you built</p></div></div>'
            '<div id="btn" class="a" style="left:22px;right:22px;top:762px;height:48px;border-radius:24px;background:#7FD39B;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;color:#1E1C33;z-index:6">Start day 1 →</div>')
    script = '''
async function setFrame(t,i){const gg=$("gg"),gb=$("gb");
 if(t<3.1)gg.src=`birth/goal${pf(Math.min(i,92))}.png`; if(t>=2.95)gb.src=`birth/b${pf(i)}.png`;
 // goal card flips in, holds, then shrinks into the corner as a thumbnail
 const f=io((t-.3)/.8), s=io((t-2.4)/.6), c=$("card");
 c.style.opacity=t<.3?0:1;
 c.style.transform=`translate(${lerp(0,118,s)}px,${lerp(0,-56,s)}px) scale(${lerp(1,.34,s)}) perspective(800px) rotateY(${(1-f)*90}deg)`;
 $("glow").style.opacity=cl((t-.6)/.5)*(1-s);
 $("intro").style.opacity=cl((t-1.0)/.3)*(1-cl((t-2.3)/.3));
 $("stage").style.opacity=t>=3.0?1:0;
 const land=t-3.45; const sh=land>0&&land<.5?9*Math.sin(land*70)*(1-land/.5):0; $("ph").style.transform=`translate(${sh}px,${-Math.abs(sh)/2}px)`;
 pop($("title"),t,4.0); pop($("bub"),t,4.7); rise($("path"),t,5.8); rise($("btn"),t,6.5);
 await imgs(gg,gb);}'''
    page("/home/claude/grumani/anim/birth.html", "radial-gradient(120% 70% at 50% 35%,#3B3470 0%,#1E1C33 55%,#121219 100%)", body, script, sub="The Lads")
    record("/home/claude/grumani/anim/birth.html", n, OUT, "/home/claude/grumani/Grumani-birth-reveal.mp4")
    sheet(OUT, [12, 30, 60, 80, 92, 100, 104, 108, 118, 130, 150, 175, 200, 260], "/tmp/birthsheet.png", cols=7, w=240)
