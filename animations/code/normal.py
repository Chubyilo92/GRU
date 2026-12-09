import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from multiprocessing import Pool
DUR, OUT = 9.5, "/home/claude/grumani/anim/normal"
def frame(job):
    kind, i = job; t = i / FPS
    if kind == "a":
        gary(f"{OUT}/a{i:04d}", 9, t, i, expr=None, flies=0, smell=0, blink=0 <= t - 1.0 < .12, washed=True, hunger=0, brain=0, width=520)
        return
    RL, RR = rest(0, level=0)
    up = ease_back((t - 2.6) / .3) * (1 - ease_io((t - 4.1) / .4)) if t > 2.6 else 0
    hop, sq = 0, 0
    for s0 in (2.9, 3.4):
        u = (t - s0) / .42
        if 0 <= u <= 1: hop = -70 * 4 * u * (1 - u)
        land = t - (s0 + .42)
        if 0 <= land < .3: sq = .08 * math.exp(-land * 12) * math.cos(land * 26)
    qb = lambda a, c, b, k: (1 - k) ** 2 * a + 2 * (1 - k) * k * c + k * k * b   # hands travel up the front of the body
    kk = max(0.0, min(1.0, up))
    pose = {"L": (qb(RL[0], RL[0] + 34, 78, kk), qb(RL[1], 330, 214, kk), up > .3), "R": (qb(RR[0], RR[0] - 34, 222, kk), qb(RR[1], 330, 214, kk), up > .3),
            "head": (0, 1.5 * math.sin(2 * math.pi * t / 4), 2 * math.sin(2 * math.pi * t / 6))}
    gary(f"{OUT}/b{i:04d}", 0, t, i, level=0, pose=pose, expr="Happy", hop=hop, sq=sq, blink=0 <= t - 7.2 < .12, width=520)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    if not os.path.exists(f"{OUT}/b0100.png"):
      with Pool(os.cpu_count()) as p: p.map(frame, [("a", i) for i in range(int(FPS * 2.2))] + [("b", i) for i in range(int(FPS * 1.2), n)])
    chips = [("🪰", "0 flies", "was 10"), ("💪", "Fitness 100%", "was 0%"), ("✨", "Skin clear", "acne gone"), ("🦷", "Teeth back", "and white again")]
    ch = "".join(f'<div id="st{k}" style="height:52px;border-radius:15px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);display:flex;align-items:center;gap:9px;padding:0 11px"><span style="font-size:21px">{e}</span><div><div class="fr" style="font-size:17px;color:#7FD39B">{a}</div><div style="font-size:11px;color:#B9BEC8">{b}</div></div></div>' for k, (e, a, b) in enumerate(chips))
    segs30 = "".join(f'<div style="flex:1;height:8px;border-radius:4px;background:{"#7FD39B" if k < 10 else "rgba(255,255,255,.14)"}"></div>' for k in range(30))
    body = ('<div id="stage" class="a" style="left:70px;top:150px;width:250px;height:487px"><img id="ga" class="a" style="left:0;top:0;width:250px"><img id="gb" class="a" style="left:0;top:0;width:250px">'
            '<div id="band" class="a" style="top:-10px;bottom:-10px;width:56px;background:linear-gradient(90deg,transparent,rgba(170,255,200,.9),transparent);filter:blur(2px)"></div></div>'
            '<div id="title" class="a" style="left:0;right:0;top:98px;text-align:center;z-index:7"><p class="fr" style="margin:0;font-size:34px;color:#7FD39B">Back to normal! 🎉</p>'
            '<p style="margin:4px 0 0;font-size:14px;font-weight:600;color:#fff">10 days ago he was at rock bottom</p></div>'
            '<div id="cmp" class="a" style="left:20px;right:20px;top:160px;height:290px;display:flex;gap:12px;z-index:5">'
            '<div style="flex:1;position:relative;border-radius:20px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);overflow:hidden"><span class="a pill" style="left:8px;top:8px;font-size:12px;padding:3px 9px;z-index:2">Day 0</span><img id="g0" class="a" style="left:8px;top:14px;width:150px"></div>'
            '<div style="flex:1;position:relative;border-radius:20px;background:rgba(127,211,155,.1);border:2px solid #7FD39B;overflow:hidden"><span class="a" style="right:8px;top:8px;background:#7FD39B;color:#1E1C33;font-size:12px;font-weight:800;padding:3px 9px;border-radius:10px;z-index:2">Day 10</span><img id="g10" class="a" style="left:8px;top:14px;width:150px"></div></div>'
            f'<div id="stats" class="a" style="left:20px;right:20px;top:464px;display:grid;grid-template-columns:1fr 1fr;gap:8px;z-index:6">{ch}</div>'
            '<div id="next" class="a" style="left:20px;right:20px;top:590px;z-index:6;background:rgba(242,193,78,.1);border:1px solid rgba(242,193,78,.55);border-radius:16px;padding:10px 12px;display:flex;gap:12px;align-items:center">'
            '<div style="width:46px;height:62px;border-radius:8px;border:2px solid #F2C14E;overflow:hidden;position:relative;flex:none"><img id="gt" class="a" style="left:-2px;top:2px;width:50px"></div>'
            f'<div style="flex:1"><p style="margin:0;font-size:14px;font-weight:800;color:#FFE680">Next: the glow-up</p><p style="margin:1px 0 6px;font-size:12px;color:#D5D8DF">20 days to the look you built</p><div style="display:flex;gap:2px">{segs30}</div></div></div>'
            '<div id="btns" class="a" style="left:22px;right:22px;top:700px;z-index:6"><div style="height:50px;border-radius:25px;background:#7FD39B;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;color:#1E1C33">Share: Gary is back</div></div>'
            '<canvas id="cf" class="a" width="780" height="1688" style="left:0;top:0;width:390px;height:844px;z-index:8;pointer-events:none"></canvas>')
    script = '''
const R=n=>{let x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)};
const P=[];for(let i=0;i<100;i++)P.push({x:195+(R(i)-.5)*60,y:140,vx:(R(i+1)-.5)*440,vy:-260-R(i+2)*360,c:["#7FD39B","#78B8F0","#FFFFFF","#F2C14E"][i%4],r:R(i+3)*6,w:6+R(i+4)*5,d:R(i+5)*.3});
const ctx=$("cf").getContext("2d");
async function setFrame(t,i){const ga=$("ga"),gb=$("gb"),g0=$("g0"),g10=$("g10"),gt=$("gt");
 if(t<2.2)ga.src=`normal/a${pf(i)}.png`; if(t>=1.2)gb.src=`normal/b${pf(i)}.png`; g0.src=`loops/z${pf(i)}.png`; g10.src=`loops/n${pf(i)}.png`; gt.src=`loops/g${pf(i)}.png`;
 const w=io((t-.4)/1.3); gb.style.clipPath=`inset(0 ${100-w*100}% 0 0)`; gb.style.opacity=t>=1.2?1:0; ga.style.opacity=(t<2.2&&w<.999)?1:0;
 $("band").style.left=(w*250-28)+"px"; $("band").style.opacity=t>.4&&t<1.75?1:0;
 pop($("title"),t,2.4);
 $("stage").style.opacity=1-io((t-4.6)/.4);
 const k=io((t-4.8)/.5); $("cmp").style.opacity=k; $("cmp").style.transform=`translateY(${(1-k)*20}px)`;
 for(let j=0;j<4;j++)rise($("st"+j),t,5.4+j*.3);
 pop($("next"),t,6.8); rise($("btns"),t,7.5);
 ctx.setTransform(2,0,0,2,0,0); ctx.clearRect(0,0,390,844);
 for(const p of P){const u=t-2.45-p.d; if(u<0||u>3.2) continue;
   const x=p.x+p.vx*u, y=p.y+p.vy*u+330*u*u, a=cl(1-(u-2.4)/.8);
   ctx.save();ctx.globalAlpha=a;ctx.translate(x,y);ctx.rotate(p.r+u*(4+p.r));ctx.scale(1,Math.cos(u*9+p.r));ctx.fillStyle=p.c;ctx.fillRect(-p.w/2,-2.5,p.w,5);ctx.restore();}
 await imgs(ga,gb,g0,g10,gt);}'''
    page("/home/claude/grumani/anim/normal.html", "radial-gradient(120% 70% at 50% 30%,#2F5A55 0%,#1D2A33 55%,#121219 100%)", body, script, sub="The Lads · Day 10")
    record("/home/claude/grumani/anim/normal.html", n, OUT, "/home/claude/grumani/Grumani-back-to-normal.mp4")
    sheet(OUT, [10, 30, 50, 80, 95, 120, 160, 190, 210, 260], "/tmp/normalsheet.png", cols=5, w=240)
