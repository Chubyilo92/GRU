import json, math, os, re, sys
sys.path.insert(0, "/home/claude/grumani/anim"); sys.path.insert(0, "/home/claude/grumani")
from kit import *
from studio2 import avatar, REST
from multiprocessing import Pool
import numpy as np
from PIL import Image
DUR, OUT = 22.0, "/home/claude/grumani/anim/webb"
VB, W = "-40 -100 380 740", 400
PARTS = [("Eyes", "Mark", "#5E7BEA", "👀"), ("Mouth", "Amy", "#3FAE68", "👄"), ("Hair", "Sara", "#F2A541", "💇"),
         ("Top", "John", "#E07A5F", "👕"), ("Trousers", "Leo", "#C77DFF", "👖"), ("Shoes", "You", "#FF8FB1", "👟")]
KEYS = ["eyes", "mouth", "hair", "top", "trousers", "shoes"]
TP = [1.0, 2.3, 3.6, 4.9, 6.2, 7.5]          # when each friend's part lands
TC, TX, TD = 8.6, 12.6, 15.6                 # complete, twist, explain
def state(k):
    avatar("m", 1, "q"); RL, RR = REST["L"], REST["R"]
    inner, defs = avatar("m", 1, f"s{k}", fx={"hide": KEYS[k:]}, pose={"L": (RL[0], RL[1], False), "R": (RR[0], RR[1], False)})
    inner = re.sub(r'^<rect[^>]*></rect>', '', inner)
    render(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB}" width="380" height="740"><defs>{defs}</defs>{inner}</svg>', f"{OUT}/s{k}", W)
def anim(job):
    kind, i = job; t = i / FPS
    if kind == "c":       # the finished Gary: a happy little hop, arms stay down
        u = (t - (TC + .15)) / .45
        hop = -55 * 4 * u * (1 - u) if 0 <= u <= 1 else 0
        land = t - (TC + .6); sq = .07 * math.exp(-land * 12) * math.cos(land * 26) if 0 <= land < .35 else 0
        gary(f"{OUT}/c{i:04d}", 0, t, i, level=1, expr="Happy", hop=hop, sq=sq, blink=0 <= t - 10.6 < .12, width=W)
    else:                 # rock bottom, born
        RL, RR = rest(0)
        pose = {"L": (RL[0], RL[1], False), "R": (RR[0], RR[1], False), "head": (0, 2 * math.sin(2 * math.pi * t / 4.5), 3)}
        land = t - (TX + 1.25); sq = .1 * math.exp(-land * 9) * math.cos(land * 22) if 0 <= land < .5 else 0
        gary(f"{OUT}/z{i:04d}", 0, t, i, pose=pose, expr="Sad", flies=6, smell=8, sq=sq, blink=0 <= t - 17.4 < .12, width=W)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    if not os.path.exists(f"{OUT}/z0600.png"):
      with Pool(os.cpu_count()) as p:
        p.map(state, range(7))
        p.map(anim, [("c", i) for i in range(int(FPS * (TC - .2)), int(FPS * (TX + 1.4)))] + [("z", i) for i in range(int(FPS * (TX + .8)), n)])
    for k in range(1, 7):   # each friend's part on its own: what state k adds to state k-1
        a = np.asarray(Image.open(f"{OUT}/s{k-1}.png").convert("RGBA")).astype(int); b = np.asarray(Image.open(f"{OUT}/s{k}.png").convert("RGBA"))
        m = (np.abs(a - b.astype(int)).sum(axis=2) > 24)
        out = b.copy(); out[..., 3] = np.where(m, b[..., 3], 0)
        Image.fromarray(out).save(f"{OUT}/p{k}.png")
    cards = "".join(f'<div id="pc{k}" style="flex:1;border-radius:12px;padding:6px 2px;text-align:center;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)">'
                    f'<div style="font-size:16px">{e}</div><p style="margin:1px 0 0;font-size:10px;font-weight:700;color:#fff">{nm}</p><p id="pw{k}" style="margin:1px 0 0;font-size:9.5px;font-weight:700;color:#8A8F9A">open</p></div>'
                    for k, (nm, who, c, e) in enumerate(PARTS))
    apple = '<svg width="20" height="24" viewBox="0 0 20 24"><path fill="#fff" d="M16.4 12.7c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 5.1c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z"/></svg>'
    play = '<svg width="22" height="24" viewBox="0 0 22 24"><path fill="#00D7FE" d="M1 1l11.5 11L1 23c-.4-.2-.6-.6-.6-1.1V2.1c0-.5.2-.9.6-1.1z"/><path fill="#FFCE00" d="M16.4 15.9L12.5 12l3.9-3.9 4.4 2.5c1.2.7 1.2 2.1 0 2.8z"/><path fill="#FF3A44" d="M16.4 15.9L12.5 12 1 23c.4.2 1 .2 1.6-.1z"/><path fill="#00F076" d="M16.4 8.1L2.6 .1C2 -.2 1.4-.2 1 1l11.5 11z"/></svg>'
    badge = lambda ic, small, big: (f'<div style="flex:1;display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:11px;background:#000;border:1px solid #8A8F9A">{ic}'
                                    f'<div style="line-height:1.05"><div style="font-size:9.5px;color:#fff">{small}</div><div style="font-size:17px;font-weight:600;color:#fff;letter-spacing:-.3px">{big}</div></div></div>')
    jobs = "".join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:2px;flex:1"><span style="font-size:22px">{e}</span><span style="font-size:10.5px;font-weight:700;color:#C9CDD6">{l}</span></div>'
                   for e, l in (("🍔", "Feed"), ("🚿", "Wash"), ("🧠", "Train brain"), ("💪", "Gym"), ("🧹", "Tidy")))
    body = ('<div id="dark" class="a" style="inset:0;background:#07080E;opacity:0;z-index:1"></div>'
            '<div id="rays" class="a" style="left:-180px;top:-60px;width:790px;height:790px;background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,214,102,.14) 0deg 9deg,transparent 9deg 22deg);border-radius:50%;opacity:0;z-index:1"></div>'
            '<div id="hd1" class="a" style="left:0;right:0;top:96px;text-align:center;z-index:6"><p id="h1" class="fr" style="margin:0;font-size:26px;color:#fff">Build Gary together</p>'
            '<p id="h2" style="margin:3px 0 0;font-size:13px;font-weight:600;color:#C9CDD6">The Lads · 0/6 parts picked</p></div>'
            '<div id="stage" class="a" style="left:115px;top:150px;width:200px;height:389px;z-index:3">'
            '<img id="base" class="a" style="left:0;top:0;width:200px"><img id="piece" class="a" style="left:0;top:0;width:200px;opacity:0">'
            '<img id="gc" class="a" style="left:0;top:0;width:200px;opacity:0"><img id="gz" class="a" style="left:0;top:0;width:200px;opacity:0"></div>'
            '<div id="tags" class="a" style="inset:0;z-index:7;pointer-events:none"></div>'
            '<div id="fx" class="a" style="inset:0;z-index:8;pointer-events:none"></div>'
            '<div id="goal" class="a" style="width:200px;height:389px;left:115px;top:150px;border-radius:18px;border:3px solid #F2C14E;box-shadow:0 0 26px rgba(242,193,78,.55);overflow:hidden;z-index:4;opacity:0;background:linear-gradient(160deg,#4A3F7E,#2A2450)">'
            '<img id="gg" class="a" style="left:0;top:0;width:100%"><span id="gl" class="a" style="left:8px;top:8px;background:#F2C14E;color:#1E1C33;font-size:11px;font-weight:800;padding:2px 7px;border-radius:8px">Your goal</span></div>'
            '<div id="arrow" class="a fr" style="left:250px;top:330px;font-size:34px;color:#F2C14E;z-index:6;opacity:0">↗</div>'
            '<div id="cards" class="a" style="left:14px;right:14px;top:560px;display:flex;gap:5px;z-index:5">' + cards + '</div>'
            '<div id="jobs" class="a" style="left:20px;right:20px;top:548px;z-index:6;opacity:0"><p style="margin:0 0 8px;text-align:center;font-size:13px;font-weight:600;color:#fff">Everyone gets a daily job. Miss it and he slips back.</p>'
            '<div style="display:flex">' + jobs + '</div></div>'
            '<div id="dl" class="a" style="left:18px;right:18px;top:650px;z-index:7;text-align:center;opacity:0"><p class="fr" style="margin:0 0 9px;font-size:19px;color:#fff">Download Grumani to save him</p>'
            '<div style="display:flex;gap:8px">' + badge(apple, "Download on the", "App Store") + badge(play, "GET IT ON", "Google Play") + '</div>'
            '<p style="margin:9px 0 0;font-size:12px;color:#C9CDD6">Your code <b style="color:#fff;letter-spacing:1px">GRU-4821</b> · tomorrow you feed him at breakfast</p></div>'
            '<div class="a" style="left:12px;right:12px;bottom:26px;height:44px;border-radius:22px;z-index:9;background:rgba(60,60,70,.75);backdrop-filter:blur(18px);display:flex;align-items:center;justify-content:center;gap:6px;font-size:15px;color:#fff">'
            '<span style="font-size:11px">🔒</span>grumani.app</div>')
    script = '''const P=__P__, TP=__TP__, TC=__TC__, TX=__TX__, TD=__TD__;
const R=n=>{let x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)};
const TAGY=[205,232,172,300,410,505];
function txt(el,s){if(el.textContent!==s)el.textContent=s;}
async function setFrame(t,i){
 const base=$("base"),pc=$("piece"),gc=$("gc"),gz=$("gz"),st=$("stage");
 // ---- build: each part flies in on its own, lands, flashes
 let k=0; for(let j=0;j<6;j++) if(t>=TP[j]+.45) k=j+1;
 base.src=`webb/s${k}.png`;
 let cur=-1; for(let j=0;j<6;j++){const a=t-TP[j]; if(a>=0&&a<.45) cur=j;}
 if(cur>=0){const a=(t-TP[cur])/.45; pc.src=`webb/p${cur+1}.png`; pc.style.opacity=cl(a/.25);
   pc.style.transform=`translateY(${-70*(1-io(a))}px) scale(${1.35-.35*back(a)})`; pc.style.filter=`drop-shadow(0 0 ${14*(1-a)}px #FFE680)`;}
 else pc.style.opacity=0;
 let land=0; for(let j=0;j<6;j++){const a=t-TP[j]-.45; if(a>=0&&a<.25) land=1-a/.25;}
 base.style.filter=land?`brightness(${1+.35*land})`:"none";
 let tg="",fx=""; P.forEach((p,j)=>{const a=t-TP[j]-.3; if(a<0) return; const left=j%2==0;
   const op=cl(a/.2)*(1-cl((t-TC+.2)/.3)); if(op<=0) return;
   tg+=`<div style="position:absolute;${left?"left:18px":"right:18px"};top:${TAGY[j]}px;padding:4px 9px;border-radius:10px;background:${p[2]};font-size:12px;font-weight:800;color:#fff;box-shadow:0 3px 10px rgba(0,0,0,.35);opacity:${op};transform:scale(${Math.max(.01,back(a/.3))})">${p[3]} ${p[0]} by ${p[1]}</div>`;
   const b=t-TP[j]-.45; if(b>0&&b<.6) for(let q=0;q<6;q++){const an=q*1.05+j; fx+=`<div style="position:absolute;left:${215+Math.cos(an)*(30+b*130)}px;top:${150+TAGY[j]*.55+60+Math.sin(an)*(20+b*60)}px;font-size:15px;opacity:${1-b/.6}">✨</div>`;}});
 P.forEach((p,j)=>{const on=t>=TP[j]; const pw=$("pw"+j),pcd=$("pc"+j); txt(pw,on?p[1]+" ✓":"open"); pw.style.color=on?p[2]:"#8A8F9A"; pcd.style.borderColor=on?p[2]:"rgba(255,255,255,.12)";
   const a=t-TP[j]; pcd.style.transform=a>0&&a<.3?`scale(${1+.12*Math.sin(Math.PI*a/.3)})`:"none";});
 // ---- complete: the Gary they built
 const c=t-TC; const done=c>=0;
 gc.style.opacity=done&&t<TX+.9?1:0; base.style.opacity=done?0:1; if(done&&t<TX+1.4) gc.src=`webb/c${pf(i)}.png`;
 $("rays").style.opacity=cl(c/.4)*(1-cl((t-TX)/.3))*1; $("rays").style.transform=`rotate(${t*6}deg)`;
 if(c>0&&c<1.6) for(let q=0;q<14;q++){const an=q*.45; fx+=`<div style="position:absolute;left:${215+Math.cos(an)*(50+c*170)}px;top:${330+Math.sin(an)*(70+c*190)}px;font-size:20px;opacity:${1-c/1.6}">🎉</div>`;}
 $("cards").style.opacity=1-cl(c/.3);
 if(t<TC){txt($("h1"),"Build Gary together"); txt($("h2"),`The Lads · ${k}/6 parts picked`);}
 else if(t<TX){txt($("h1"),"This is the Gary you built ✨"); txt($("h2"),"6 friends, one Gary. He is your goal.");}
 // ---- twist: dark, a dust cloud swallows him, rock bottom drops out
 const x=t-TX;
 $("dark").style.opacity=x>0?.55*cl(x/.4)*(1-cl((t-TD)/.6))+(x>.35&&x<.45?.4:0):0;
 if(x>0&&x<1.5){const r=x<.8?io(x/.8):1-io((x-.9)/.6)*(x>.9?1:0); for(let q=0;q<30;q++){const an=q*2.39, rr=Math.sqrt((q+1)/30);
   const cx=215+Math.cos(an)*rr*95, cy=345+Math.sin(an)*rr*190, sz=(95+R(q+9)*55)*r;
   fx+=`<div style="position:absolute;left:${cx}px;top:${cy}px;width:${sz}px;height:${sz}px;border-radius:50%;background:radial-gradient(circle at 35% 30%,${q%2?"#C2B9A5":"#D0C8B6"},${q%2?"#7E7666":"#8E8676"} 75%);opacity:${Math.min(1,1.3*r)};transform:translate(-50%,-50%)"></div>`;}}
 if(x>.3&&x<.45) fx+=`<div style="position:absolute;inset:0;background:#fff;opacity:${1-(x-.3)/.15}"></div>`;
 const shake=x>1.2&&x<1.6?6*Math.sin(x*80)*(1.6-x)/.4:0; $("ph").style.transform=`translate(${shake}px,${shake*.5}px)`;
 gz.style.opacity=x>.9?1:0; if(x>.8) gz.src=`webb/z${pf(i)}.png`;
 if(t>=TX&&t<TD){txt($("h1"),x<.9?"But…":"He's born at rock bottom 😬"); txt($("h2"),x<.9?"":"This is how Gary starts life.");}
 // ---- explain: the goal sits beside him, the jobs, the download
 const e=t-TD;
 if(e>=0){txt($("h1"),"Get him back to his best"); txt($("h2"),"Look after him together: back to your goal in 30 days");}
 const g=$("goal"); const gi=e>0?1:0, gp=e>0?Math.max(.01,back(e/.45)):0;
 g.style.opacity=e>0?cl(e/.35):(done&&x<.35?cl(c/.4):0);
 if(e<0){g.style.transform="none"; $("gl").style.opacity=cl((c-.6)/.3);}
 else{g.style.transform=`translate(118px,44px) scale(${.48*gp})`; g.style.transformOrigin="50% 0";}
 $("gg").src=`loops/g${pf(i%330)}.png`; $("gg").style.top="14px"; g.style.background=e>0?"linear-gradient(160deg,#4A3F7E,#2A2450)":"transparent";
 if(e<0&&done) $("gg").style.opacity=0; else $("gg").style.opacity=1;
 const sm=e>0?io(e/.5):0; st.style.transform=e>0?`translate(${-62*sm}px,${-10*sm}px) scale(${1-.08*sm})`:"none";
 $("arrow").style.opacity=cl((e-.6)/.3); $("arrow").style.transform=`translate(${3*Math.sin(t*6)}px,${-3*Math.sin(t*6)}px)`;
 rise($("jobs"),t,TD+1.3); $("jobs").style.opacity=cl((e-1.3)/.3);
 rise($("dl"),t,TD+3.3); $("dl").style.opacity=cl((e-3.3)/.3);
 $("tags").innerHTML=tg; $("fx").innerHTML=fx;
 await imgs(base,pc,gc,gz,$("gg"));}''' .replace('__P__',json.dumps(PARTS)).replace('__TP__',json.dumps(TP)).replace('__TC__',str(TC)).replace('__TX__',str(TX)).replace('__TD__',str(TD))
    page("/home/claude/grumani/anim/webbuild.html", "radial-gradient(120% 70% at 50% 30%,#2F3B5E 0%,#1B2138 55%,#10131F 100%)", body, script, sub="Web link · no app")
    record("/home/claude/grumani/anim/webbuild.html", n, OUT, "/home/claude/grumani/Grumani-web-build.mp4")
    sheet(OUT, [20, 36, 75, 115, 160, 200, 240, 275, 330, 385, 400, 420, 460, 500, 560], "/tmp/webbsheet.png", cols=5, w=240)
