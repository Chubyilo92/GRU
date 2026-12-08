import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from multiprocessing import Pool
DUR, OUT = 7.5, "/home/claude/grumani/anim/close"
RL, RR = rest(3)
def frame(job):
    kind, i = job; t = i / FPS
    sl = ease_io((t - 1.6) / .7)
    pose = {"L": (RL[0] + 6 * sl, RL[1] + 4 * sl, False), "R": (RR[0] - 6 * sl, RR[1] + 4 * sl, False),
            "head": (0, 6 * sl + 1.5 * math.sin(2 * math.pi * t / 4.5), 6 * sl)}
    expr = None if t < 1.6 else ("Sad" if t < 3.0 else "Angry")
    gary(f"{OUT}/{kind}{i:04d}", 3, t, i, pose=pose, expr=expr, blink=0 <= t - 6.1 < .12, washed=True, hunger=0,
         brain=DAYS[3][2][2] if kind == "b" else 0)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, [("a", i) for i in range(int(FPS * 2.4))] + [("b", i) for i in range(int(FPS * 1.6), n)])
    T = [(1, "🍔", "You"), (1, "🚿", "Mark"), (0, "🧠", "Mark"), (1, "💪", "John"), (1, "🧹", "You")]
    tl = "".join(f'<div id="r{k}" style="flex:1;height:54px;border-radius:15px;background:rgba(255,255,255,.07);border:1px solid {"rgba(127,211,155,.6)" if ok else "rgba(255,107,107,.7)"};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;position:relative">'
                 f'<span style="font-size:19px">{e}</span><span style="font-size:10.5px;font-weight:700;color:{"#B9BEC8" if ok else "#FF6B6B"}">{nm}</span>'
                 f'<span class="ok" style="right:-5px;top:-6px;background:{"#7FD39B" if ok else "#FF6B6B"}">{"✓" if ok else "✕"}</span></div>' for k, (ok, e, nm) in enumerate(T))
    body = ('<img id="ga" class="a" style="left:75px;top:150px;width:240px"><img id="gb" class="a" style="left:75px;top:150px;width:240px">'
            '<div id="title" class="a" style="left:0;right:0;top:96px;text-align:center;z-index:6"><p class="fr" style="margin:0;font-size:32px;color:#fff">So close 😤</p>'
            '<p style="margin:3px 0 0;font-size:14px;font-weight:500;color:#C9CDD6">4 of 5 tasks done yesterday</p></div>'
            '<div id="tag" class="a" style="left:0;right:0;top:560px;text-align:center;z-index:6"><span class="pill" style="background:#F2C14E;color:#1E1C33;font-weight:700">Still day 3 · no step forward</span></div>'
            '<div id="bub" class="a bub" style="left:22px;top:600px;width:346px;z-index:6;font-size:15px;transform-origin:15% 0">“So close. Mark skipped my brain, so I&#39;m stuck on day 3. Thanks, Mark.”</div>'
            f'<div id="tl" class="a" style="left:22px;right:22px;top:672px;display:flex;gap:8px">{tl}</div>'
            '<div class="a" style="left:22px;right:22px;top:738px"><div style="display:flex;gap:4px" id="sg"></div></div>'
            '<div id="btn" class="a" style="left:22px;right:22px;top:758px;display:flex;gap:10px"><div style="flex:1;height:48px;border-radius:24px;background:#FF8A5B;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;color:#1E1C33">Nudge Mark 👉</div>'
            '<div style="width:90px;height:48px;border-radius:24px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;color:#fff">OK</div></div>')
    script = '''segs("sg",3,0);
async function setFrame(t,i){const ga=$("ga"),gb=$("gb");
 if(t<2.4)ga.src=`close/a${pf(i)}.png`; if(t>=1.6)gb.src=`close/b${pf(i)}.png`;
 const m=io((t-1.7)/.6); ga.style.opacity=t<2.4?1-m:0; gb.style.opacity=t>=1.6?m:0;
 $("title").style.opacity=cl((t-.1)/.3);
 // the bar tries to fill, stalls at 80%, shakes and drains back
 const f=$("sgf"); let v=.8*io((t-.5)/.7); if(t>1.5)v=.8*(1-io((t-1.6)/.4)); f.style.transform=`scaleX(${v})`;
 const sh=t>1.25&&t<1.6?3*Math.sin((t-1.25)*80):0; f.parentElement.style.transform=`translateX(${sh}px)`;
 pop($("tag"),t,2.1); pop($("bub"),t,2.8);
 for(let k=0;k<5;k++)rise($("r"+k),t,3.6+k*.15); rise($("btn"),t,4.6);
 await imgs(ga,gb);}'''
    page("/home/claude/grumani/anim/close.html", "radial-gradient(120% 70% at 50% 25%,#3E3560 0%,#211D35 55%,#131220 100%)", body, script,
         right='<p style="margin:0;font-size:14px;font-weight:600;color:#F2C14E">🔥 3-day streak</p>')
    record("/home/claude/grumani/anim/close.html", n, OUT, "/home/claude/grumani/Grumani-so-close.mp4")
    sheet(OUT, [10, 30, 42, 52, 62, 75, 90, 110, 140, 200], "/tmp/closesheet.png", cols=5)
