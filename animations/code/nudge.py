import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from multiprocessing import Pool
DUR, OUT = 9.0, "/home/claude/grumani/anim/nudge"
RL, RR = rest(3)
POKES = (2.5, 3.0, 3.5)
def poke(t):
    up = clamp((t - 2.1) / .3) * (1 - clamp((t - 3.9) / .3))
    jab = sum(math.exp(-((t - p) / .07) ** 2) for p in POKES)
    return up, jab
def frame(i):
    t = i / FPS
    up, jab = poke(t)
    pose = {"L": (RL[0], RL[1], False), "R": (lerp(RR[0], 212, up), lerp(RR[1], 322 - 10 * jab, up), True),
            "head": (0, 1.5 * math.sin(2 * math.pi * t / 4) - 4 * up, 0)}
    expr = "Angry" if 1.5 < t < 5.6 else None
    gary(f"{OUT}/g{i:04d}", 3, t, i, pose=pose, expr=expr, flies=1, smell=1, blink=(0 <= t - 6.6 < .12))
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, range(n))
    body = ('<img id="g" class="a" style="left:75px;top:160px;width:240px;transform-origin:50% 92%">'
            '<div id="rip" class="a" style="inset:0;z-index:7;pointer-events:none"></div>'
            '<div id="note" class="a" style="left:10px;right:10px;top:10px;z-index:12;border-radius:22px;padding:11px 13px;display:flex;gap:10px;align-items:center;'
            'background:rgba(245,245,250,.72);backdrop-filter:blur(22px) saturate(1.6);-webkit-backdrop-filter:blur(22px) saturate(1.6);box-shadow:0 8px 30px rgba(0,0,0,.35)">'
            '<div style="width:38px;height:38px;border-radius:9px;background:linear-gradient(135deg,#FFB347,#F26B5B);display:flex;align-items:center;justify-content:center;font-size:20px">🧍</div>'
            '<div style="flex:1"><div style="display:flex;justify-content:space-between"><span style="font-size:13px;font-weight:700;color:#111">Grumani</span><span style="font-size:12px;color:#555">now</span></div>'
            '<p style="margin:1px 0 0;font-size:13px;color:#111;font-weight:600">👉 Mark nudged you</p><p style="margin:0;font-size:13px;color:#333">Gary still needs his shower. That&#39;s your job today.</p></div></div>'
            '<div id="bub" class="a bub" style="left:26px;top:100px;width:338px;z-index:8;transform-origin:50% 100%">“Mark says you owe me a shower. I can smell myself.”</div>'
            '<div id="card" class="a" style="left:22px;right:22px;top:660px;z-index:8;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:13px 14px;display:flex;gap:12px;align-items:center">'
            '<span style="font-size:30px">🚿</span><div style="flex:1"><p style="margin:0;font-size:15px;font-weight:700;color:#fff">Shower · your job</p><p style="margin:2px 0 0;font-size:12px;color:#B9BEC8">Do it before 9pm or he slips back</p></div>'
            '<div id="btn" style="padding:9px 14px;border-radius:12px;background:#7FD39B;font-size:14px;font-weight:800;color:#10331C">Do it now</div></div>'
            '<div id="tap" class="a" style="width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.85);z-index:9;left:330px;top:693px;opacity:0"></div>')
    script = '''const POKES=[2.5,3.0,3.5];
async function setFrame(t,i){const g=$("g"); g.src=`nudge/g${pf(i)}.png`;
 // notification drops in, then goes
 const nIn=back((t-.3)/.45), nOut=io((t-1.6)/.35); $("note").style.transform=`translateY(${-130*(1-nIn)-130*nOut}px)`;
 // he walks right up to the glass
 const L=io((t-1.6)/.5)*(1-io((t-5.8)/.6)); g.style.transform=`translateY(${60*L}px) scale(${1+.55*L})`;
 // each poke: ripple on the glass and a small phone jolt
 let r="", jol=0; for(const p of POKES){const a=t-p; if(a<-.02||a>.6)continue;
   r+=`<div style="position:absolute;left:298px;top:372px;width:${20+a*240}px;height:${20+a*240}px;transform:translate(-50%,-50%);border-radius:50%;border:${3-a*4}px solid rgba(255,255,255,${.7-a*1.1});background:rgba(255,255,255,${a<.08?.25:0})"></div>`;
   if(a>=0&&a<.12) jol+=3*Math.sin(a*120)*(1-a/.12);}
 for(const p of POKES){const a=t-p; if(a<0||a>.5)continue; r+=`<div class="fr" style="position:absolute;left:${318+a*40}px;top:${318-a*60}px;font-size:22px;color:#fff;opacity:${1-a*2};transform:rotate(-12deg)">knock</div>`;}
 $("rip").innerHTML=r; $("ph").style.transform=`translate(${jol}px,${jol*.4}px)`;
 pop($("bub"),t,3.9); $("bub").style.opacity=cl((t-3.9)/.2)*(1-cl((t-6.9)/.3));
 rise($("card"),t,4.6);
 const k=t-7.3; $("tap").style.opacity=k>-.4?cl((k+.4)/.2)*(1-cl((k-.4)/.2)):0; $("tap").style.transform=`scale(${k>0&&k<.15?.8:1})`;
 $("btn").style.transform=`scale(${k>0&&k<.15?.94:1})`;
 await imgs(g);}'''
    page("/home/claude/grumani/anim/nudge.html", "radial-gradient(120% 70% at 50% 30%,#4A3B2E 0%,#2A2119 55%,#161210 100%)", body, script)
    record("/home/claude/grumani/anim/nudge.html", n, OUT, "/home/claude/grumani/Grumani-getting-nudged.mp4")
    sheet(OUT, [15, 40, 60, 75, 90, 105, 130, 170, 225, 260], "/tmp/nudgesheet.png", cols=5, w=240)
