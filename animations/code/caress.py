import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from multiprocessing import Pool
DUR, OUT = 10.0, "/home/claude/grumani/anim/caress"
RL, RR = rest(3, washed=True, hunger=0, brain=0)
S0, SP, NS = 1.2, .7, 8          # strokes start, length of one stroke, how many
def stroke_x(t):                 # 0 = left of his scalp, 1 = right; back and forth
    if t < S0 or t > S0 + SP * NS: return None
    u = (t - S0) / SP
    return (1 - math.cos(math.pi * u)) / 2
def frame(i):
    t = i / FPS
    sx = stroke_x(t)
    lean = (sx - .5) if sx is not None else 0
    bliss = clamp((t - 1.4) / .5) * (1 - clamp((t - 7.0) / .4))
    pose = {"L": (RL[0], RL[1], False), "R": (RR[0], RR[1], False),
            "head": (3 * lean * bliss, 1.5 * math.sin(2 * math.pi * t / 4) + 3 * bliss, 9 * lean * bliss)}
    joy = clamp((t - 7.0) / .3)
    hop = -26 * math.sin(math.pi * clamp((t - 7.05) / .4)) if 7.05 < t < 7.45 else 0
    expr = "Happy" if t > 1.3 else None
    blink = (bliss > .5) or (0 <= t - 9.0 < .12)
    gary(f"{OUT}/g{i:04d}", 3, t, i, pose=pose, expr=expr, blink=blink, hop=hop, washed=True, hunger=0, brain=0,
         blush=max(bliss, .6 * joy) * min(1, (t - 1.3) / 2.5 if t > 1.3 else 0))
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, range(n))
    M = [("Mark","🍔","#5E7BEA",1),("John","🍔","#E07A5F",0),("Amy","🍔","#3FAE68",0),("Leo","🚿","#C77DFF",1),("Sara","🚿","#F2A541",0),
         ("Tom","🧠","#4CC9F0",1),("Ella","💪","#F15BB5",0),("Raj","🧹","#9C6644",0),("You","💗","#FF8FB1",-1),("Ben","💗","#6D6875",1),("Zoe","💗","#2A9D8F",0),("Kai","💗","#E76F51",0)]
    def av(nm, e, c, st):
        ok = ('<span class="ok" style="right:-3px;top:-4px;width:14px;height:14px;font-size:8px;background:#7FD39B">✓</span>' if st == 1 else
              ('<span class="ok" id="okT" style="right:-3px;top:-4px;width:14px;height:14px;font-size:8px;background:#FF8FB1;transform:scale(0)">✓</span>' if st == -1 else ""))
        ring = "box-shadow:0 0 0 2px #FF8FB1;" if st == -1 else ""
        return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:2px;width:26px"><div style="position:relative;width:26px;height:26px;border-radius:13px;background:{c};{ring}'
                f'display:flex;align-items:center;justify-content:center;font:700 10px system-ui;color:#fff">{nm[0]}{ok}</div><span style="font-size:11px;line-height:1">{e}</span></div>')
    strip = ('<div style="display:flex;justify-content:space-between;align-items:flex-end">'
             '<div><p style="margin:0 0 5px;font-size:11px;font-weight:700;color:#C9CDD6">8 jobs · 3/8 done</p><div style="display:flex;gap:4px">' + "".join(av(*m) for m in M[:8]) + '</div></div>'
             '<div style="width:1px;height:46px;background:rgba(255,255,255,.15)"></div>'
             '<div><p style="margin:0 0 5px;font-size:11px;font-weight:700;color:#FF8FB1">4 caresses</p><div style="display:flex;gap:4px">' + "".join(av(*m) for m in M[8:]) + '</div></div></div>')
    body = ('<img id="g" class="a" style="left:75px;top:160px;width:240px">'
            '<div id="who" class="a" style="left:0;right:0;top:104px;text-align:center;z-index:6"><span class="pill">💗 No job for you today: give Gary some love</span></div>'
            '<div id="hint" class="a fr" style="left:0;right:0;top:142px;text-align:center;font-size:18px;color:#FFB3C7;z-index:6">Stroke his head 👆</div>'
            '<div id="fing" class="a" style="width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.55),rgba(255,255,255,.15) 60%,transparent 70%);border:2px solid rgba(255,255,255,.8);z-index:7"></div>'
            '<div id="hearts" class="a" style="inset:0;z-index:8;pointer-events:none"></div>'
            '<div id="bub" class="a bub" style="left:26px;top:100px;width:338px;z-index:6;transform-origin:15% 100%">“Okay… that was nice. Don&#39;t tell the others.”</div>'
            '<div id="pts" class="a fr" style="right:40px;top:330px;font-size:34px;color:#F2C14E;text-shadow:0 2px 10px rgba(0,0,0,.5);z-index:9">+5</div>'
            '<div class="a" style="left:22px;right:22px;top:640px;z-index:6"><div style="display:flex;justify-content:space-between;margin:0 0 6px"><span style="font-size:13px;font-weight:700;color:#fff">💗 Love meter</span><span id="lm" style="font-size:13px;font-weight:700;color:#FF8FB1">0%</span></div>'
            '<div style="height:14px;border-radius:7px;background:rgba(255,255,255,.12);overflow:hidden"><div id="lf" style="height:100%;width:100%;background:linear-gradient(90deg,#FF7A9A,#FFB3C7);transform-origin:left;transform:scaleX(0)"></div></div></div>'
            '<div class="a" style="left:22px;right:22px;top:690px"><p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#fff">Today · 12 in the group</p>' + strip + '</div>'
            '<div class="a" style="left:22px;right:22px;top:786px"><div style="display:flex;gap:4px" id="sg"></div></div>')
    script = '''segs("sg",3,.6);
const S0=1.2,SP=.7,NS=8, IMG={l:75,t:160,w:240,h:240*740/380};
const toScr=(x,y)=>[IMG.l+(x+40)/380*IMG.w, IMG.t+(y+100)/740*IMG.h];
const R=n=>{let x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)};
// hearts: a few each stroke from the finger, and a big burst when the meter fills
const H=[];for(let s=0;s<NS;s++)for(let k=0;k<3;k++)H.push({t:S0+s*SP+.25+k*.12,s,k,big:0});
for(let k=0;k<12;k++)H.push({t:7.0,s:-1,k,big:1});
async function setFrame(t,i){const g=$("g"); g.src=`caress/g${pf(i)}.png`;
 $("who").style.opacity=cl((t-.2)/.3)*(1-cl((t-7.0)/.3));
 $("hint").style.opacity=cl((t-.5)/.3)*(1-cl((t-1.6)/.3)); $("hint").style.transform=`translateY(${3*Math.sin(t*8)}px)`;
 // finger strokes across his scalp
 let u=(t-S0)/SP, sx=t<S0?0:(t>S0+SP*NS?1:(1-Math.cos(Math.PI*u))/2);
 const [fx,fy]=toScr(lerp(96,204,sx),118-26*Math.sin(Math.PI*sx));
 const fin=$("fing"); fin.style.left=fx+"px"; fin.style.top=(fy+(t<S0?40*(1-io((t-.8)/.4)):0))+"px";
 fin.style.opacity=cl((t-.8)/.3)*(1-cl((t-6.9)/.3));
 // vibration: a small ripple at each stroke end and a tiny jolt of the phone
 const ph=(t-S0)%SP, inS=t>S0&&t<S0+SP*NS; fin.style.boxShadow=inS&&ph<.18?`0 0 0 ${ph*60}px rgba(255,143,177,${.5-ph*2.5})`:"none";
 const jol=(inS&&ph<.06)?1.2:0, big=t>7&&t<7.35?3*Math.sin((t-7)*90):0; $("ph").style.transform=`translate(${jol+big}px,0)`;
 // love meter
 const m=Math.min(1,Math.max(0,(t-S0)/(SP*NS))); $("lf").style.transform=`scaleX(${m})`; $("lm").textContent=Math.round(m*100)+"%";
 // hearts
 let hh=""; for(const h of H){const a=t-h.t; if(a<0||a>1.6)continue;
   let x0,y0; if(h.big){const an=-Math.PI*(.1+.8*h.k/11);[x0,y0]=toScr(150,70); x0+=Math.cos(an)*(30+a*170); y0+=Math.sin(an)*(20+a*130);}
   else{const su=(h.s%2==0)?1:0;[x0,y0]=toScr(su?204:96,110); x0+=(R(h.s*7+h.k)-.5)*40+Math.sin(a*6+h.k)*8; y0-=a*110;}
   const sc=(h.big?1.3:.9)*(.6+.4*back(a/.3)), op=1-cl((a-1.0)/.6);
   hh+=`<div style="position:absolute;left:${x0}px;top:${y0}px;font-size:${h.big?26:20}px;opacity:${op};transform:translate(-50%,-50%) scale(${sc})">${["💗","❤️","💕"][(h.k+h.s+3)%3]}</div>`;}
 $("hearts").innerHTML=hh;
 const p=t-7.1; $("pts").style.opacity=p>0?cl(p/.15)*(1-cl((p-.7)/.4)):0; $("pts").style.transform=`translateY(${-90*io(p)}px) scale(${.6+.6*back(p/.3)})`;
 $("okT").style.transform=`scale(${t>7.1?Math.max(.01,back((t-7.1)/.3,2.5)):0})`;
 pop($("bub"),t,7.6);
 await imgs(g);}'''
    page("/home/claude/grumani/anim/caress.html", "radial-gradient(120% 70% at 50% 30%,#46336E 0%,#231C3A 55%,#131220 100%)", body, script)
    record("/home/claude/grumani/anim/caress.html", n, OUT, "/home/claude/grumani/Grumani-caress.mp4")
    sheet(OUT, [15, 36, 50, 70, 100, 150, 205, 212, 222, 280], "/tmp/caresssheet.png", cols=5)
