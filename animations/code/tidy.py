import math, os, sys, json
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from gen import P, E as ELL
from multiprocessing import Pool
DUR, OUT = 7.5, "/home/claude/grumani/anim/tidy"
RL, RR = rest(3, washed=True, hunger=0, brain=0)
CATCH = [.8 + k * .38 + .45 for k in range(5)]
def frame(i):
    t = i / FPS
    up = ease_io((t - .35) / .35) * (1 - ease_io((t - 3.3) / .4))
    bob = sum(8 * math.sin(math.pi * clamp((t - c) / .25)) for c in CATCH)
    hx, hy = lerp(RR[0], 232, up), lerp(RR[1], 380 + bob, up)
    pose = {"L": (RL[0], RL[1], False), "R": (hx, hy, False), "head": (0, 1.5 * math.sin(2 * math.pi * t / 4), 4 * up)}
    n = sum(t > c for c in CATCH)
    extra = ""
    if up > .05:
        s = 1 + .07 * n
        x, y = hx, hy
        bag = (f"M{x-4:.0f} {y:.0f} Q{x-30*s:.0f} {y+30*s:.0f} {x-22*s:.0f} {y+70*s:.0f} Q{x:.0f} {y+86*s:.0f} {x+22*s:.0f} {y+70*s:.0f} "
               f"Q{x+30*s:.0f} {y+30*s:.0f} {x+4:.0f} {y:.0f} Z")
        extra += f'<g opacity="{min(1, up*2):.2f}">' + P(bag, fill="#2A2B30") + P(f"M{x-6:.0f} {y+2:.0f} l6 -10 l6 10", fill="none", stroke="#2A2B30", stroke_width=4)
        extra += ELL(x - 8 * s, y + 34 * s, 5 * s, 14 * s, fill="#FFFFFF", opacity=".15") + "</g>"
    expr = "Disgusted" if t < .8 else ("Happy" if t > 2.9 or any(0 <= t - c < .25 for c in CATCH) else None)
    blink = 0 <= t - 5.7 < .12
    gary(f"{OUT}/g{i:04d}", 3, t, i, pose=pose, expr=expr, extra=extra, blink=blink, washed=True, hunger=0, brain=0)
if __name__ == "__main__":
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, range(n))
    ITEMS = [
      '<svg width="26" height="34" viewBox="0 0 26 34"><rect x="3" y="2" width="20" height="30" rx="4" fill="#3A7BD5"/><rect x="3" y="12" width="20" height="8" fill="#fff" opacity=".8"/></svg>',
      '<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="12" fill="#F4F1E6"/><path d="M6 12 L14 16 L10 22 M18 6 L16 14 L24 18" stroke="#B9B4A2" stroke-width="2" fill="none"/></svg>',
      '<svg width="40" height="26" viewBox="0 0 40 26"><path d="M4 8 Q14 26 36 14 Q38 10 34 10 Q18 18 8 4 Z" fill="#E2C44A"/><path d="M8 4 Q4 2 3 6" stroke="#5A3A20" stroke-width="2" fill="none"/></svg>',
      '<svg width="34" height="34" viewBox="0 0 34 34"><path d="M4 6 L30 6 L17 32 Z" fill="#E6B25A"/><path d="M4 6 L30 6" stroke="#C47A2C" stroke-width="5"/><circle cx="14" cy="13" r="3" fill="#C8323C"/><circle cx="20" cy="18" r="2.5" fill="#C8323C"/></svg>',
      '<svg width="34" height="34" viewBox="0 0 34 34"><path d="M10 2 L22 2 L22 20 Q22 28 30 28 L30 32 L12 32 Q8 32 8 26 L10 2 Z" fill="#9CA1AA"/><rect x="10" y="2" width="12" height="5" fill="#6E737C"/></svg>']
    POS = [(20, 470), (66, 496), (300, 462), (338, 490), (262, 512)]
    items = "".join(f'<div id="it{k}" class="a" style="left:{x}px;top:{y}px;z-index:4">{s}</div>' for k, ((x, y), s) in enumerate(zip(POS, ITEMS)))
    body = ('<div id="rm" class="a" style="left:-40px;top:118px;width:470px;height:470px;-webkit-mask-image:linear-gradient(180deg,#000 90%,transparent);mask-image:linear-gradient(180deg,#000 90%,transparent)">'
            '<img id="r0" class="a" src="tidy/room_messy.png" style="left:0;top:0;width:470px"><img id="r1" class="a" src="tidy/room_tidy.png" style="left:0;top:0;width:470px;opacity:0"></div>'
            '<img id="g" class="a" style="left:88px;top:160px;width:215px;z-index:3">' + items +
            '<div id="who" class="a" style="left:0;right:0;top:110px;text-align:center;z-index:6"><span class="pill">🧹 You are tidying Gary&#39;s room</span></div>'
            '<div id="clean" class="a" style="left:0;right:0;top:600px;text-align:center;z-index:6"><span class="pill" style="background:#7FD39B;color:#1E1C33">✨ Room tidied for today</span></div>'
            '<div id="bub" class="a bub" style="left:26px;top:100px;width:338px;z-index:6;transform-origin:15% 100%">“You tidied my room 🧹 I found a sandwich from 2019.”</div>'
            '<div id="pts" class="a fr" style="right:40px;top:300px;font-size:34px;color:#F2C14E;text-shadow:0 2px 10px rgba(0,0,0,.5);z-index:7">+12</div>'
            f'<div class="a" style="left:22px;right:22px;top:690px"><p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#fff">Today <span id="cnt" style="color:#7FD39B">2/5</span></p>{tiles({0, 1}, 4)}</div>'
            '<div class="a" style="left:22px;right:22px;top:786px"><div style="display:flex;gap:4px" id="sg"></div></div>')
    script = f'''segs("sg",3,.4);
const POS={json.dumps(POS)}, BAG=[88+(232+40)*215/380, 160+(380+100)*419/740];
async function setFrame(t,i){{const g=$("g"); g.src=`tidy/g${{pf(i)}}.png`;
 $("who").style.opacity=cl((t-.15)/.2)*(1-cl((t-3.0)/.3));
 for(let k=0;k<5;k++){{const a=.8+k*.38,u=cl((t-a)/.45),el=$("it"+k);const[x,y]=POS[k];
   const tx=BAG[0]-14,ty=BAG[1]-10; el.style.left=lerp(x,tx,io(u))+"px"; el.style.top=(lerp(y,ty,u)-110*Math.sin(Math.PI*u))+"px";
   el.style.transform=`rotate(${{u*400}}deg) scale(${{1-.45*u}})`; el.style.opacity=u>=1?0:1;}}
 const m=io((t-2.7)/.6); $("r1").style.opacity=m; pop($("clean"),t,3.0,4.2);
 pop($("bub"),t,4.3,7.2);
 const p=t-3.4; $("pts").style.opacity=p>0?cl(p/.15)*(1-cl((p-.6)/.4)):0; $("pts").style.transform=`translateY(${{-90*io(p)}}px) scale(${{.6+.6*back(p/.3)}})`;
 $("okT").style.transform=`scale(${{t>3.5?Math.max(.01,back((t-3.5)/.3,2.5)):0}})`; $("tkT").style.borderColor=t>3.5?"rgba(127,211,155,.7)":"rgba(255,255,255,.1)";
 $("cnt").textContent=t>3.5?"3/5":"2/5"; $("sgf").style.transform=`scaleX(${{.4+.2*io((t-3.8)/.45)}})`;
 await imgs(g);}}'''
    page("/home/claude/grumani/anim/tidy.html", "radial-gradient(120% 70% at 50% 30%,#3B3470 0%,#1E1C33 55%,#121219 100%)", body, script)
    record("/home/claude/grumani/anim/tidy.html", n, OUT, "/home/claude/grumani/Grumani-task-done-tidy.mp4")
    sheet(OUT, [10, 26, 36, 47, 58, 70, 90, 105, 135, 200], "/tmp/tidysheet.png", cols=5)
