import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from multiprocessing import Pool
DUR, OUT = 7.5, "/home/claude/grumani/anim/morning"
def frame(job):
    day, i = job; t = i / FPS
    RL, RR = rest(day)
    look = ease_io((t - 2.3) / .3) * (1 - ease_io((t - 3.3) / .3))      # glances up at his new hair
    pose = {"L": (RL[0], RL[1], False), "R": (RR[0], RR[1], False),
            "head": (0, 1.5 * math.sin(2 * math.pi * t / 4) - 4 * look, 1.5 * math.sin(2 * math.pi * t / 6))}
    expr = "Happy" if 2.3 < t < 3.6 else ("Starving" if t > 3.6 else None)
    gary(f"{OUT}/d{day}_{i:04d}", day, t, i, pose=pose, expr=expr, flies=DAYS[day][3]["flies"], smell=round(8 * (1 - day / 10)),
         blink=0 <= t - 5.6 < .12, washed=False)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, [(3, i) for i in range(int(FPS * 2.4))] + [(4, i) for i in range(int(FPS * .4), n)])
    body = ('<div id="stage" class="a" style="left:65px;top:150px;width:260px;height:528px">'
            '<img id="g3" class="a" style="left:0;top:0;width:260px"><img id="g4" class="a" style="left:0;top:0;width:260px">'
            '<div id="band" class="a" style="top:-10px;bottom:-10px;width:46px;background:linear-gradient(90deg,transparent,rgba(255,240,180,.85),transparent);filter:blur(2px)"></div></div>'
            '<div id="title" class="a" style="left:0;right:0;top:100px;text-align:center;z-index:6"><p class="fr" style="margin:0;font-size:30px;color:#fff">Good morning ☀️</p></div>'
            '<div id="pill" class="a" style="left:0;right:0;top:146px;text-align:center;z-index:6"><span id="pt" class="pill">Overnight…</span></div>'
            '<div id="bub" class="a bub" style="left:26px;top:100px;width:338px;z-index:6;transform-origin:15% 100%">“My hair&#39;s coming back. Nobody touch anything. Just feed me, John.”</div>'
            '<div id="day" class="a" style="right:22px;top:600px;z-index:6"><span class="pill" style="background:#7FD39B;color:#1E1C33">Day 4 · 6 days to normal</span></div>'
            '<div id="tl" class="a" style="left:22px;right:22px;top:690px"><p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#fff">Today <span style="color:#7FD39B">0/5</span></p>'
            '<div style="display:flex;gap:8px"><div class="tk"><span class="e">🍔</span><span class="n">John</span></div><div class="tk"><span class="e">🚿</span><span class="n">You</span></div>'
            '<div class="tk"><span class="e">🧠</span><span class="n">Mark</span></div><div class="tk"><span class="e">💪</span><span class="n">You</span></div><div class="tk"><span class="e">🧹</span><span class="n">Mark</span></div></div></div>'
            '<div class="a" style="left:22px;right:22px;top:786px"><div style="display:flex;gap:4px" id="sg"></div></div>')
    script = '''segs("sg",3,0);
async function setFrame(t,i){const g3=$("g3"),g4=$("g4");
 if(t<2.4)g3.src=`morning/d3_${pf(i)}.png`; if(t>=.4)g4.src=`morning/d4_${pf(i)}.png`;
 // a light sweeps across him, revealing the overnight change
 const w=io((t-.7)/1.4); g4.style.clipPath=`inset(0 ${100-w*100}% 0 0)`; g4.style.opacity=t>=.4?1:0; g3.style.opacity=t<2.4?1:0;
 $("band").style.left=(w*260-23)+"px"; $("band").style.opacity=t>.7&&t<2.15?1:0;
 $("title").style.opacity=cl((t-.1)/.3)*(1-cl((t-3.9)/.3));
 $("pill").style.opacity=cl((t-.4)/.2)*(1-cl((t-3.9)/.3)); $("pt").textContent=t<2.2?"Overnight…":"✨ Overnight: hair growing back on top";
 $("pt").style.background=t<2.2?"rgba(0,0,0,.45)":"#F2C14E"; $("pt").style.color=t<2.2?"#fff":"#1E1C33";
 $("sgf").style.transform=`scaleX(${io((t-2.4)/.5)})`; pop($("day"),t,2.6); rise($("tl"),t,3.3); pop($("bub"),t,4.2);
 await imgs(g3,g4);}'''
    page("/home/claude/grumani/anim/morning.html", "radial-gradient(120% 70% at 50% 25%,#4B4386 0%,#26224A 55%,#141322 100%)", body, script, sub="The Lads · Day 4")
    record("/home/claude/grumani/anim/morning.html", n, OUT, "/home/claude/grumani/Grumani-morning-reveal.mp4")
    sheet(OUT, [6, 25, 40, 55, 68, 80, 95, 110, 130, 200], "/tmp/morningsheet.png", cols=5)
