import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from multiprocessing import Pool
DUR, OUT = 9.0, "/home/claude/grumani/anim/bed"
RL, RR = rest(0, level=0)
def stand(i):
    t = i / FPS
    up = ease_io((t - .5) / .5) * (1 - ease_io((t - 1.7) / .4))
    pose = {"L": (lerp(RL[0], 40, up), lerp(RL[1], 70, up), up > .3), "R": (lerp(RR[0], 260, up), lerp(RR[1], 70, up), up > .3),
            "head": (0, 1.5 * math.sin(2 * math.pi * t / 4), -4 * up)}
    hop = -60 * 4 * clamp((t - 2.3) / .5) * (1 - clamp((t - 2.3) / .5)) if 2.3 < t < 2.8 else 0
    sq = .06 * math.sin(math.pi * clamp((t - 2.15) / .15)) if 2.15 < t < 2.3 else 0
    gary(f"{OUT}/s{i:04d}", 0, t, i, level=0, pose=pose, expr="Sleepy" if .4 < t < 2.0 else None, hop=hop, sq=sq, width=360)
def head(i):
    t = i / FPS
    gary(f"{OUT}/h{i:04d}", 0, t, i, level=0, blink=True, vb="40 30 220 240", width=300,
         pose={"head": (0, 0, 0)})
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    if not os.path.exists(f"{OUT}/h0000.png"):
        with Pool(os.cpu_count()) as p:
            p.map(stand, range(int(FPS * 3.0)))
            p.map(head, range(1))
    S = 560 / 780
    body = ('<div id="room" class="a" style="left:-85px;top:112px;width:780px;height:780px;transform:scale(%.4f);transform-origin:0 0">' % S
            + '<img src="bed/room.png" class="a" style="left:0;top:0;width:780px">'
            '<img id="hd" src="bed/h0000.png" class="a" style="left:174px;top:409px;width:113px;opacity:0">'
            '<svg id="duvet" class="a" viewBox="0 0 780 780" style="left:0;top:0;width:780px;height:780px;opacity:0"><g id="dvg">'
            '<path d="M176 506 Q240 496 304 506 L264 588 L132 588 Z" fill="#9AA6C6"/><path d="M176 506 Q240 496 304 506 L300 520 Q240 510 172 520 Z" fill="#C9D2EA"/>'
            '<path d="M132 588 L264 588 L264 604 L132 604 Z" fill="#707C9E"/></g></svg>'
            '<div id="night" class="a" style="left:0;top:0;width:780px;height:780px;background:radial-gradient(60% 50% at 38% 32%,rgba(30,40,90,.3),rgba(6,8,24,.86));opacity:0"></div>'
            '<div id="moon" class="a fr" style="left:262px;top:186px;font-size:56px;opacity:0">🌙</div></div>'
            '<img id="gs" class="a" style="left:175px;top:330px;width:140px;z-index:3">'
            '<div id="zz" class="a" style="inset:0;z-index:5;pointer-events:none"></div>'
            '<div id="title" class="a" style="left:0;right:0;top:100px;text-align:center;z-index:7"><p class="fr" style="margin:0;font-size:32px;color:#fff">Goodnight, Gary 🌙</p>'
            '<p style="margin:3px 0 0;font-size:14px;font-weight:500;color:#C9CDD6">Jobs closed at 9pm · 8/8 done today</p></div>'
            '<div id="card" class="a" style="left:22px;right:22px;top:700px;z-index:7;background:rgba(20,20,40,.75);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:11px 14px;display:flex;gap:12px;align-items:center">'
            '<span style="font-size:24px">✨</span><div><p style="margin:0;font-size:14px;font-weight:700;color:#fff">He wakes at 7am with tonight&#39;s change</p><p style="margin:2px 0 0;font-size:12px;color:#B9BEC8">Open Grumani in the morning to see it</p></div></div>')
    script = '''
async function setFrame(t,i){const gs=$("gs");
 if(t<3.0)gs.src=`bed/s${pf(i)}.png`;
 // hops towards the bed and disappears into it
 const j=cl((t-2.3)/.5), je=io(j), land=t>=2.8;
 gs.style.transformOrigin="50% 36%";
 gs.style.transform=`translate(${-165*je}px,${28*je-70*Math.sin(Math.PI*j)}px) rotate(${-25*je}deg)`; gs.style.opacity=land?0:1;
 const hd=$("hd"), dv=$("duvet"); hd.style.opacity=land?1:0; dv.style.opacity=land?1:0;
 $("dvg").setAttribute("transform",`translate(0 ${(1-io((t-2.8)/.18))*-40 - 1.5*Math.sin(t*2.2)})`);
 hd.style.transform=`rotate(-10deg) translateY(${1.5*Math.sin(t*2.2)}px)`;
 // a soft puff hides the moment he drops under the duvet
 let pf2=""; const pa=t-2.78; if(pa>0&&pa<.5) for(let k=0;k<7;k++){const an=k*.9; pf2+=`<div style="position:absolute;left:${80+Math.cos(an)*(20+pa*90)}px;top:${470+Math.sin(an)*(8+pa*30)}px;width:${26-pa*30}px;height:${26-pa*30}px;border-radius:50%;background:rgba(255,255,255,${.85*(1-pa/.5)});transform:translate(-50%,-50%)"></div>`;}
 // lights off
 const d=io((t-3.4)/.7); $("night").style.opacity=d; $("moon").style.opacity=d; $("ph").style.filter="";
 // Zzz floating up from the pillow
 let z=""; for(let k=0;k<6;k++){const a=t-3.9-k*.55; if(a<0||a>2.2)continue; const x=130+18*Math.sin(a*2+k)+a*22, y=430-a*70;
   z+=`<div class="fr" style="position:absolute;left:${x}px;top:${y}px;font-size:${16+a*8}px;color:#CFE0FF;opacity:${(1-a/2.2)*.9}">z</div>`;} $("zz").innerHTML=z+pf2;
 pop($("title"),t,4.2); rise($("card"),t,5.0);
 await imgs(gs,hd);}'''
    page("/home/claude/grumani/anim/bed.html", "radial-gradient(120% 70% at 50% 30%,#2E2A55 0%,#171530 55%,#0C0B18 100%)", body, script, sub="The Lads · 9:02pm")
    record("/home/claude/grumani/anim/bed.html", n, OUT, "/home/claude/grumani/Grumani-going-to-bed.mp4")
    sheet(OUT, [10, 30, 50, 70, 80, 88, 100, 130, 170, 260], "/tmp/bedsheet.png", cols=5, w=240)
