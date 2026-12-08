import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from multiprocessing import Pool
DUR, OUT = 7.8, "/home/claude/grumani/anim/brain"
RL, RR = rest(3)
ANS = (1.2, 1.9, 2.6)
def frame(job):
    kind, i = job; t = i / FPS
    up = ease_io((t - .45) / .35) * (1 - ease_io((t - 2.95) / .4))
    nod = sum(4 * math.sin(math.pi * clamp((t - a) / .3)) for a in ANS)
    pose = {"L": (RL[0], RL[1], False), "R": (lerp(RR[0], 184, up), lerp(RR[1], 304, up), up > .3),
            "head": (0, 1.5 * math.sin(2 * math.pi * t / 4) + nod, -7 * up + 1.5 * math.sin(2 * math.pi * t / 6))}
    if t < .8: expr = None
    elif t < 1.2: expr = "Confused"
    elif t < 3.0: expr = "Happy" if any(0 <= t - a < .35 for a in ANS) else None
    else: expr = "Smug"
    extra = sparkles(t, 7) if t > 3.0 else ""
    blink = 0 <= t - 6.0 < .12
    gary(f"{OUT}/{kind}{i:04d}", 3, t, i, pose=pose, expr=expr, extra=extra, blink=blink, washed=True, hunger=0,
         brain=DAYS[3][2][2] if kind == "b" else 0)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, [("b", i) for i in range(int(FPS * 3.4))] + [("a", i) for i in range(int(FPS * 2.6), n)])
    body = ('<img id="gb" class="a" style="left:65px;top:190px;width:260px"><img id="ga" class="a" style="left:65px;top:190px;width:260px">'
            '<div id="who" class="a" style="left:0;right:0;top:104px;text-align:center;z-index:6"><span class="pill">🧠 Mark is quizzing Gary</span></div>'
            '<div id="qc" class="a" style="left:50px;right:50px;top:142px;z-index:6;background:#fff;border-radius:18px;padding:10px 14px;box-shadow:0 8px 20px rgba(0,0,0,.35);text-align:center">'
            '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#5E7BEA"><span id="qn">Question 1 of 3</span><span id="dots">○○○</span></div>'
            '<p id="qt" class="fr" style="margin:4px 0 0;font-size:24px;color:#1E1C33">7 × 8 = ?</p></div>'
            '<div id="perf" class="a" style="left:0;right:0;top:150px;text-align:center;z-index:7"><span class="fr" style="display:inline-block;background:linear-gradient(90deg,#F2C14E,#FFE680);color:#1E1C33;font-size:24px;padding:8px 18px;border-radius:18px;box-shadow:0 6px 18px rgba(242,193,78,.5)">Perfect! 3/3 ⭐</span></div>'
            '<div id="bub" class="a bub" style="left:26px;top:100px;width:338px;z-index:6;transform-origin:15% 100%">“Mark made me do maths. Perfect score. I&#39;m basically a genius now.”</div>'
            '<div id="pts" class="a" style="right:30px;top:360px;z-index:7;text-align:right"><div class="fr" style="font-size:34px;color:#F2C14E;text-shadow:0 2px 10px rgba(0,0,0,.5)">+18</div><div style="font-size:12px;font-weight:700;color:#FFE680">+50% perfect bonus</div></div>'
            f'<div class="a" style="left:22px;right:22px;top:690px"><p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#fff">Today <span id="cnt" style="color:#7FD39B">2/5</span></p>{tiles({0, 1}, 2)}</div>'
            '<div class="a" style="left:22px;right:22px;top:786px"><div style="display:flex;gap:4px" id="sg"></div></div>')
    script = '''segs("sg",3,.4);
const Q=[["7 × 8 = ?","56 ✓"],["Capital of Italy?","Rome ✓"],["12 − 5 = ?","7 ✓"]], A=[1.2,1.9,2.6];
async function setFrame(t,i){const gb=$("gb"),ga=$("ga");const B=t<3.4,Af=t>=2.6;
 if(B)gb.src=`brain/b${pf(i)}.png`; if(Af)ga.src=`brain/a${pf(i)}.png`;
 const m=io((t-2.75)/.5); gb.style.opacity=B?1-m:0; ga.style.opacity=Af?m:0;
 $("who").style.opacity=cl((t-.15)/.2)*(1-cl((t-3.0)/.3));
 const q=t<1.45?0:(t<2.15?1:2); const ans=t>A[q];
 $("qn").textContent=`Question ${q+1} of 3`; $("qt").textContent=ans?Q[q][1]:Q[q][0]; $("qt").style.color=ans?"#3FAE68":"#1E1C33";
 $("dots").textContent=[0,1,2].map(k=>t>A[k]?"●":"○").join("");
 $("qc").style.opacity=cl((t-.4)/.2)*(1-cl((t-2.85)/.2)); $("qc").style.transform=`scale(${.9+.1*back((t-.4)/.3)}) translateY(${ans&&t-A[q]<.15?-3:0}px)`;
 pop($("perf"),t,2.95,4.0); pop($("bub"),t,4.3,7.5);
 const p=t-3.3; $("pts").style.opacity=p>0?cl(p/.15)*(1-cl((p-.9)/.4)):0; $("pts").style.transform=`translateY(${-80*io(p/1.2)}px)`;
 $("okT").style.transform=`scale(${t>3.5?Math.max(.01,back((t-3.5)/.3,2.5)):0})`; $("tkT").style.borderColor=t>3.5?"rgba(127,211,155,.7)":"rgba(255,255,255,.1)";
 $("cnt").textContent=t>3.5?"3/5":"2/5"; $("sgf").style.transform=`scaleX(${.4+.2*io((t-3.8)/.45)})`;
 await imgs(gb,ga);}'''
    page("/home/claude/grumani/anim/brain.html", "radial-gradient(120% 70% at 50% 30%,#3B3470 0%,#1E1C33 55%,#121219 100%)", body, script)
    record("/home/claude/grumani/anim/brain.html", n, OUT, "/home/claude/grumani/Grumani-task-done-brain.mp4")
    sheet(OUT, [8, 25, 38, 50, 62, 75, 92, 105, 140, 200], "/tmp/brainsheet.png", cols=5)
