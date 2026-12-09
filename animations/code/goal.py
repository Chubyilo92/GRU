import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from multiprocessing import Pool
DUR, OUT = 10.0, "/home/claude/grumani/anim/goal"
def frame(job):
    kind, i = job; t = i / FPS
    if kind == "a":     # day 29, the night before
        gary(f"{OUT}/a{i:04d}", 0, t, i, level=.9, expr="Smug", blink=0 <= t - 1.0 < .12, width=520)
        return
    RL, RR = rest(0, level=1)
    up = ease_back((t - 3.3) / .3) * (1 - ease_io((t - 5.0) / .4)) if t > 3.3 else 0
    hop, sq = 0, 0
    for s0 in (3.6, 4.1):
        u = (t - s0) / .42
        if 0 <= u <= 1: hop = -80 * 4 * u * (1 - u)
        land = t - (s0 + .42)
        if 0 <= land < .3: sq = .08 * math.exp(-land * 12) * math.cos(land * 26)
    qb = lambda a, c, b, k: (1 - k) ** 2 * a + 2 * (1 - k) * k * c + k * k * b   # hands travel up the front of the body
    kk = max(0.0, min(1.0, up))
    pose = {"L": (qb(RL[0], RL[0] + 34, 78, kk), qb(RL[1], 330, 214, kk), up > .3), "R": (qb(RR[0], RR[0] - 34, 222, kk), qb(RR[1], 330, 214, kk), up > .3),
            "head": (0, 1.5 * math.sin(2 * math.pi * t / 4), 2 * math.sin(2 * math.pi * t / 6))}
    expr = "Happy" if t < 6.5 else "Smug"
    gary(f"{OUT}/b{i:04d}", 0, t, i, level=1, pose=pose, expr=expr, hop=hop, sq=sq, extra=sparkles(t, 9, col="#FFE680"),
         blink=0 <= t - 7.8 < .12, width=520)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    if not os.path.exists(f"{OUT}/b0100.png"):
      with Pool(os.cpu_count()) as p: p.map(frame, [("a", i) for i in range(int(FPS * 2.4))] + [("b", i) for i in range(int(FPS * 1.4), n)])
    body = ('<div id="rays" class="a" style="left:-200px;top:-100px;width:790px;height:790px;background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,214,102,.16) 0deg 9deg,transparent 9deg 22deg);border-radius:50%"></div>'
            '<div id="stage" class="a" style="left:70px;top:150px;width:250px;height:487px">'
            '<img id="ga" class="a" style="left:0;top:0;width:250px"><img id="gb" class="a" style="left:0;top:0;width:250px">'
            '<div id="band" class="a" style="top:-10px;bottom:-10px;width:60px;background:linear-gradient(90deg,transparent,rgba(255,230,140,.95),transparent);filter:blur(2px)"></div></div>'
            '<div id="goal" class="a" style="width:120px;height:200px;border-radius:16px;background:linear-gradient(160deg,#4A3F7E,#2A2450);border:3px solid #F2C14E;box-shadow:0 0 24px rgba(242,193,78,.6);overflow:hidden;z-index:6">'
            '<span class="a" style="left:6px;top:6px;background:#F2C14E;color:#1E1C33;font-size:10px;font-weight:800;padding:2px 6px;border-radius:8px;z-index:2">Your goal</span><img id="gg" class="a" style="left:0;top:14px;width:120px"></div>'
            '<div id="match" class="a fr" style="left:0;right:0;top:330px;text-align:center;z-index:7"><span style="display:inline-block;background:#7FD39B;color:#1E1C33;font-size:30px;padding:8px 20px;border-radius:20px;transform:rotate(-6deg);box-shadow:0 6px 20px rgba(0,0,0,.4)">It&#39;s a match ✓</span></div>'
            '<div id="title" class="a" style="left:0;right:0;top:98px;text-align:center;z-index:7"><p class="fr" style="margin:0;font-size:34px;color:#FFE680;text-shadow:0 2px 14px rgba(242,193,78,.6)">Goal reached! 🏆</p>'
            '<p style="margin:4px 0 0;font-size:14px;font-weight:600;color:#fff">The Lads got Gary here in 30 days</p></div>'
            '<div id="cmp" class="a" style="left:20px;right:20px;top:160px;height:300px;display:flex;gap:12px;z-index:5">'
            '<div style="flex:1;position:relative;border-radius:20px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);overflow:hidden"><span class="a pill" style="left:8px;top:8px;font-size:12px;padding:3px 9px;z-index:2">Day 0</span><img id="g0" class="a" style="left:8px;top:16px;width:150px"></div>'
            '<div style="flex:1;position:relative;border-radius:20px;background:rgba(242,193,78,.12);border:2px solid #F2C14E;overflow:hidden"><span class="a" style="right:8px;top:8px;background:#F2C14E;color:#1E1C33;font-size:12px;font-weight:800;padding:3px 9px;border-radius:10px;z-index:2">Day 30</span><img id="g30" class="a" style="left:8px;top:16px;width:150px"></div></div>'
            '<div id="stats" class="a" style="left:20px;right:20px;top:476px;display:grid;grid-template-columns:1fr 1fr;gap:8px;z-index:6">'
            + "".join(f'<div id="st{k}" style="height:52px;border-radius:15px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);display:flex;align-items:center;gap:9px;padding:0 11px"><span style="font-size:21px">{e}</span><div><div class="fr" id="sn{k}" style="font-size:18px;color:#FFE680"></div><div style="font-size:11px;color:#B9BEC8">{s}</div></div></div>'
                      for k, (e, s) in enumerate((("📅", "days"), ("✅", "jobs done"), ("⭐", "points earned"), ("👥", "people helped"))))
            + '</div>'
            '<div id="unlock" class="a" style="left:20px;right:20px;top:600px;z-index:6;display:flex;align-items:center;gap:12px;background:linear-gradient(90deg,rgba(242,193,78,.25),rgba(255,230,128,.1));border:1px solid rgba(242,193,78,.7);border-radius:16px;padding:10px 14px">'
            '<span style="font-size:26px">🎨</span><div><p style="margin:0;font-size:15px;font-weight:800;color:#FFE680">Gold unlocked</p><p style="margin:1px 0 0;font-size:12px;color:#D5D8DF">A special colour for any of Gary&#39;s items</p></div></div>'
            '<div id="btns" class="a" style="left:22px;right:22px;top:690px;display:flex;flex-direction:column;gap:10px;z-index:6">'
            '<div style="height:50px;border-radius:25px;background:#F2C14E;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;color:#1E1C33">Share the glow-up</div>'
            '<div style="height:44px;border-radius:22px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;color:#fff">See what&#39;s next: his room 🛋️</div></div>'
            '<canvas id="cf" class="a" width="780" height="1688" style="left:0;top:0;width:390px;height:844px;z-index:8;pointer-events:none"></canvas>')
    script = '''
const R=n=>{let x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)};
const P=[];for(let i=0;i<160;i++)P.push({x:195+(R(i)-.5)*80,y:140,vx:(R(i+1)-.5)*520,vy:-280-R(i+2)*420,c:["#F2C14E","#FFE680","#FFFFFF","#FF7AD9","#7FD39B"][i%5],r:R(i+3)*6,w:6+R(i+4)*6,d:R(i+5)*.4});
const ctx=$("cf").getContext("2d");
async function setFrame(t,i){const ga=$("ga"),gb=$("gb"),gg=$("gg"),g0=$("g0"),g30=$("g30");
 if(t<2.4)ga.src=`goal/a${pf(i)}.png`; if(t>=1.4)gb.src=`goal/b${pf(i)}.png`; gg.src=`loops/g${pf(i)}.png`;
 g0.src=`loops/z${pf(i)}.png`; g30.src=`loops/g${pf(i)}.png`;
 // gold light sweeps across him: the last overnight step
 const w=io((t-.5)/1.3); gb.style.clipPath=`inset(0 ${100-w*100}% 0 0)`; gb.style.opacity=t>=1.4?1:0; ga.style.opacity=(t<2.4&&w<.999)?1:0;
 $("band").style.left=(w*250-30)+"px"; $("band").style.opacity=t>.5&&t<1.85?1:0;
 $("rays").style.opacity=cl((t-1.6)/.6)*(1-cl((t-5.6)/.5))*.9; $("rays").style.transform=`rotate(${t*14}deg)`;
 // the goal card they built flies in from the corner and lands on him
 const c=$("goal"), f=io((t-1.9)/.7), m=io((t-2.9)/.45);
 c.style.left=lerp(250,135,f)+"px"; c.style.top=lerp(120,230,f)+"px"; c.style.opacity=t<1.9?0:(1-m);
 c.style.transform=`scale(${lerp(.6,1,f)*(1+m*.6)}) rotate(${lerp(12,0,f)}deg)`;
 pop($("match"),t,2.9,3.6);
 $("stage").style.opacity=1-io((t-5.4)/.4); $("stage").style.transform=`scale(${1+.04*Math.sin(Math.max(0,t-2.9)*3)*(t<3.4?1:0)})`;
 pop($("title"),t,3.4);
 const k=io((t-5.6)/.5); $("cmp").style.opacity=k; $("cmp").style.transform=`translateY(${(1-k)*20}px)`;
 const S=[[30,v=>v],[142,v=>v],[1840,v=>v.toLocaleString("en-GB")],[12,v=>v]];
 for(let j=0;j<4;j++){const a=6.3+j*.3;rise($("st"+j),t,a);$("sn"+j).textContent=S[j][1](Math.round(S[j][0]*io((t-a)/.6)));}
 pop($("unlock"),t,7.7); rise($("btns"),t,8.3);
 ctx.setTransform(2,0,0,2,0,0); ctx.clearRect(0,0,390,844);
 for(const p of P){for(const burst of [3.35,5.6]){const u=t-burst-p.d; if(u<0||u>3.2) continue;
   const x=p.x+p.vx*u, y=p.y+p.vy*u+330*u*u, a=cl(1-(u-2.4)/.8);
   ctx.save();ctx.globalAlpha=a;ctx.translate(x,y);ctx.rotate(p.r+u*(4+p.r));ctx.scale(1,Math.cos(u*9+p.r));ctx.fillStyle=p.c;ctx.fillRect(-p.w/2,-2.5,p.w,5);ctx.restore();}}
 await imgs(ga,gb,gg,g0,g30);}'''
    page("/home/claude/grumani/anim/goal.html", "radial-gradient(120% 70% at 50% 30%,#4A3F7E 0%,#241F44 55%,#141322 100%)", body, script, sub="The Lads · Day 30")
    record("/home/claude/grumani/anim/goal.html", n, OUT, "/home/claude/grumani/Grumani-goal-reached.mp4")
    sheet(OUT, [10, 35, 60, 80, 95, 110, 130, 165, 200, 235, 260, 295], "/tmp/goalsheet.png", cols=6, w=240)
