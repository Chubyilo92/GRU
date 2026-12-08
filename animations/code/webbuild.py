import json
import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from multiprocessing import Pool
DUR, OUT = 11.0, "/home/claude/grumani/anim/webb"
RL, RR = rest(0, level=1)
def frame(i):
    t = i / FPS
    joy = clamp((t - 7.6) / .3)
    hop = -30 * math.sin(math.pi * clamp((t - 7.7) / .4)) if 7.7 < t < 8.1 else 0
    pose = {"L": (lerp(RL[0], 30, joy), lerp(RL[1], 120, joy), joy > .3), "R": (lerp(RR[0], 270, joy), lerp(RR[1], 120, joy), joy > .3),
            "head": (0, 1.5 * math.sin(2 * math.pi * t / 4), 0)}
    gary(f"{OUT}/g{i:04d}", 0, t, i, level=1, pose=pose, expr="Happy" if t > 7.5 else None, hop=hop, blink=(0 <= t - 5.0 < .12))
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, range(n))
    P = [("Hair", "Sara", "#F2A541", 0, 27, 1.0), ("Face", "Mark", "#5E7BEA", 27, 40, 2.1), ("Top", "John", "#E07A5F", 40, 62, 3.2),
         ("Trousers", "Amy", "#3FAE68", 62, 88, 4.3), ("Shoes", "You", "#FF8FB1", 88, 100, 5.4)]
    cards = "".join(f'<div class="pc" id="pc{k}" style="flex:1;border-radius:12px;padding:7px 4px;text-align:center;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)">'
                    f'<p style="margin:0;font-size:11px;font-weight:700;color:#fff">{nm}</p><p id="pw{k}" style="margin:2px 0 0;font-size:10px;font-weight:600;color:#8A8F9A">open</p></div>' for k, (nm, *_ ) in enumerate(P))
    tags = "".join(f'<div id="tg{k}" class="a" style="left:{282 if k % 2 == 0 else 22}px;top:{150 + (lo + hi) / 2 * 3.89 - 12:.0f}px;z-index:7;padding:4px 9px;border-radius:10px;background:{c};'
                   f'font-size:12px;font-weight:800;color:#fff;box-shadow:0 3px 10px rgba(0,0,0,.35);opacity:0">{nm} by {who}</div>' for k, (nm, who, c, lo, hi, _) in enumerate(P))
    bands = "".join(f'<img id="b{k}" class="a band" style="left:115px;top:150px;width:200px;clip-path:inset({lo}% 0 {100 - hi}% 0);opacity:0">' for k, (_, _, _, lo, hi, _) in enumerate(P))
    body = ('<div class="a" style="left:0;right:0;top:96px;text-align:center"><p class="fr" style="margin:0;font-size:26px;color:#fff">Build Gary together</p>'
            '<p id="cnt" style="margin:2px 0 0;font-size:13px;font-weight:600;color:#C9CDD6">The Lads · 0/5 parts picked</p></div>'
            '<img id="sil" class="a" style="left:115px;top:150px;width:200px;filter:brightness(0) invert(1);opacity:.13">' + bands + tags +
            '<div id="spark" class="a" style="inset:0;z-index:8;pointer-events:none"></div>'
            '<div class="a" style="left:16px;right:16px;top:560px;display:flex;gap:6px">' + cards + '</div>'
            '<div id="done" class="a" style="left:22px;right:22px;top:640px;z-index:8;text-align:center">'
            '<p class="fr" style="margin:0;font-size:20px;color:#fff">Gary is ready 🎉</p><p style="margin:3px 0 10px;font-size:12px;color:#C9CDD6">Born tonight at rock bottom. Raise him back to this.</p>'
            '<div style="display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:14px;background:#fff;color:#111;font-size:14px;font-weight:800">  Download Grumani</div></div>'
            '<div class="a" style="left:12px;right:12px;bottom:26px;height:44px;border-radius:22px;z-index:9;background:rgba(60,60,70,.75);backdrop-filter:blur(18px);display:flex;align-items:center;justify-content:center;gap:6px;font-size:15px;color:#fff">'
            '<span style="font-size:11px">🔒</span>grumani.app</div>')
    script = '''const P=%s;
async function setFrame(t,i){const src=`webb/g${pf(i)}.png`; $("sil").src=src; let c=0;
 P.forEach((p,k)=>{const a=t-p[5], b=$("b"+k); b.src=src; b.style.opacity=cl(a/.35);
   b.style.filter=a>0&&a<.5?`brightness(${1+1.2*(1-a/.5)})`:"none";
   const tg=$("tg"+k); tg.style.opacity=a>0?cl(a/.2)*(1-cl((t-7.3)/.3)):0; tg.style.transform=`scale(${a>0?Math.max(.01,back(a/.3)):0})`;
   if(a>0){c++; $("pw"+k).textContent=p[1]+" ✓"; $("pw"+k).style.color=p[2]; $("pc"+k).style.borderColor=p[2];}});
 $("cnt").textContent=`The Lads · ${c}/5 parts picked`;
 let s=""; P.forEach((p,k)=>{const a=t-p[5]; if(a<0||a>.6)return; const y=150+(p[3]+p[4])/2*3.89;
   for(let j=0;j<5;j++){const an=j*1.26+k; s+=`<div style="position:absolute;left:${215+Math.cos(an)*(40+a*120)}px;top:${y+Math.sin(an)*(15+a*40)}px;font-size:16px;opacity:${1-a/.6}">✨</div>`;}});
 if(t>7.6){const a=t-7.6; for(let j=0;j<10;j++){const an=j*.63; if(a<1.4) s+=`<div style="position:absolute;left:${215+Math.cos(an)*(60+a*150)}px;top:${340+Math.sin(an)*(80+a*160)}px;font-size:20px;opacity:${1-a/1.4}">🎉</div>`;}}
 $("spark").innerHTML=s; rise($("done"),t,8.2);
 await imgs($("sil"));}''' % json.dumps([list(p) for p in P])
    page("/home/claude/grumani/anim/webbuild.html", "radial-gradient(120% 70% at 50% 30%,#2F3B5E 0%,#1B2138 55%,#10131F 100%)", body, script, sub="Web link · no app")
    record("/home/claude/grumani/anim/webbuild.html", n, OUT, "/home/claude/grumani/Grumani-web-build.mp4")
    sheet(OUT, [20, 45, 80, 110, 145, 175, 215, 235, 260, 320], "/tmp/webbsheet.png", cols=5, w=240)
