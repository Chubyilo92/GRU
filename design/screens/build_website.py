"""Landing page (grumani.app): one short animated page, desktop + mobile. Copy: 01-WEB-AND-ONBOARDING.md Flow 1 screen 1 and the tagline rule."""
import re
ic = lambda n: re.search(r'<path d="([^"]+)"', open(f"/tmp/si/node_modules/simple-icons/icons/{n}.svg").read()).group(1)
APPLE, ANDROID = ic("apple"), ic("android")
CSS = """
@font-face{font-family:Archivo;font-display:swap;src:url(../brand/archivo-black-latin-400-normal.woff2) format('woff2')}
@property --day{syntax:'<integer>';initial-value:0;inherits:true}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,-apple-system,Helvetica,Arial,sans-serif;background:#F5F5F5;color:#111;-webkit-font-smoothing:antialiased;overflow-x:hidden}
.logo{font-family:Archivo;letter-spacing:-.045em;line-height:.9;color:#111;white-space:nowrap}
.logo i{font-style:normal;color:#B8E62E;-webkit-text-stroke:.06em #111;paint-order:stroke fill}
.logo u{text-decoration:none;color:#B8E62E}
.h{font-family:Archivo;letter-spacing:-.035em;line-height:1.0}
.lead{color:#555;line-height:1.45}
.cta{display:inline-flex;align-items:center;gap:18px;background:#111;color:#fff;font-weight:700;border-radius:22px;box-shadow:0 18px 40px -14px rgba(17,17,17,.55),0 0 0 1px #111}
.cta .ar{display:flex;align-items:center;justify-content:center;border-radius:50%;background:#B8E62E}
.cta .ar svg{stroke:#111;fill:none;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.fine{color:#777;font-size:13px}
.stage{position:relative;background:#0A0A0A;overflow:hidden;isolation:isolate;box-shadow:0 0 0 1px rgba(184,230,46,.25),0 40px 120px -20px rgba(184,230,46,.45),0 20px 60px -30px rgba(0,0,0,.6)}
.vig{position:absolute;inset:0;z-index:5;pointer-events:none;background:radial-gradient(ellipse at 50% 55%,transparent 55%,rgba(0,0,0,.65))}
.aura{position:absolute;left:50%;top:54%;width:120%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(184,230,46,.5),rgba(184,230,46,.14) 38%,transparent 66%);animation:pulse 3s ease-in-out infinite}
.ring{position:absolute;left:50%;top:54%;width:70%;aspect-ratio:1;border-radius:50%;border:1.5px solid rgba(184,230,46,.55);animation:ring 6s linear infinite;opacity:0}
.floor{position:absolute;left:50%;bottom:7%;width:62%;height:7%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(ellipse,rgba(184,230,46,.75),rgba(184,230,46,.2) 55%,transparent 72%);filter:blur(6px);animation:pulse2 3s ease-in-out infinite}
.layer{position:absolute;inset:0}
.layer img{width:auto;position:absolute;left:50%;bottom:1%;height:94%;transform:translateX(-50%);max-width:none;animation:float 3s ease-in-out infinite;filter:drop-shadow(0 30px 40px rgba(0,0,0,.5))}
.layer.d30{animation:wipe 6s ease-in-out infinite alternate}
.layer.d0{animation:wipe0 6s ease-in-out infinite alternate}
.beam{position:absolute;left:-5%;right:-5%;height:4px;z-index:4;top:0;border-radius:3px;animation:sweep 6s ease-in-out infinite alternate,flicker .16s steps(2) infinite;
 background:linear-gradient(90deg,rgba(255,255,255,0),#fff 14%,#fff 86%,rgba(255,255,255,0));
 box-shadow:0 0 6px 2px #fff,0 0 20px 7px #DFFF7A,0 0 50px 18px rgba(184,230,46,.9),0 0 130px 50px rgba(184,230,46,.45)}
.flare{position:absolute;left:50%;width:34%;height:2px;margin-left:-17%;background:#fff;filter:blur(1px);box-shadow:0 0 30px 14px rgba(255,255,255,.9);z-index:4;top:0;animation:sweep 6s ease-in-out infinite alternate}
.glowbar{position:absolute;left:0;right:0;height:240px;margin-top:-120px;z-index:3;top:0;background:linear-gradient(transparent,rgba(184,230,46,.3),transparent);animation:sweep 6s ease-in-out infinite alternate}
.spark{position:absolute;border-radius:50%;background:#EEFFB0;box-shadow:0 0 10px 3px #B8E62E;z-index:4;animation:rise 4s linear infinite;opacity:0}
.dayc{position:absolute;left:28px;top:26px;z-index:6;color:#fff;font-family:Archivo;line-height:1;letter-spacing:-.02em;animation:day 6s ease-in-out infinite alternate}
.dayc small{display:block;font-family:Inter;font-weight:800;font-size:12px;letter-spacing:.18em;color:#B8E62E;margin-bottom:8px}
.dayc:after{counter-reset:d var(--day);content:counter(d);font-size:64px}
.bar{position:absolute;right:28px;top:28px;bottom:28px;width:3px;border-radius:2px;background:rgba(255,255,255,.14);z-index:6}
.bar i{position:absolute;left:-5px;width:13px;height:13px;border-radius:50%;background:#B8E62E;box-shadow:0 0 14px 4px rgba(184,230,46,.8);animation:dot 6s ease-in-out infinite alternate;top:0;margin-top:-6px}
@keyframes dot{from{top:0}to{top:100%}}
@keyframes day{from{--day:0}to{--day:30}}
@keyframes sweep{from{top:0}to{top:100%}}
@keyframes wipe{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0 0 0 0)}}
@keyframes wipe0{from{clip-path:inset(0 0 0 0)}to{clip-path:inset(100% 0 0 0)}}
@keyframes pulse{0%,100%{opacity:.75;transform:translate(-50%,-50%) scale(.93)}50%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}}
@keyframes pulse2{0%,100%{opacity:.7}50%{opacity:1}}
@keyframes ring{0%{transform:translate(-50%,-50%) scale(.35);opacity:.0}12%{opacity:.7}100%{transform:translate(-50%,-50%) scale(1.5);opacity:0}}
@keyframes float{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-8px)}}
@keyframes flicker{from{opacity:1}to{opacity:.88}}
@keyframes rise{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-160px);opacity:0}}
.store{display:inline-flex;align-items:center;gap:14px;background:#fff;color:#111;border-radius:22px;text-align:left}
.store svg{fill:#111;flex:none}
.store small{display:block;font-size:12px;font-weight:600;color:#777;letter-spacing:.02em;margin-bottom:2px}
.store b{display:block;font-weight:800;letter-spacing:-.01em}
.roommate{position:relative;background:#0A0A0A;overflow:hidden;box-shadow:0 0 0 1px rgba(184,230,46,.25),0 30px 80px -30px rgba(184,230,46,.5)}
.roommate:before{content:"";position:absolute;right:-8%;top:-60%;width:60%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(184,230,46,.35),transparent 65%)}
.roommate>*{position:relative}
.foot{display:flex;gap:28px;color:#777;font-size:14px}
"""
def stage(w, h, r):
    sparks = "".join(f'<span class="spark" style="left:{x}%;bottom:{y}%;width:{s}px;height:{s}px;animation-delay:{d}s"></span>' for x, y, s, d in
        [(18,14,4,0),(74,26,3,.7),(36,48,5,1.4),(86,58,3,2.1),(12,66,4,.4),(60,10,3,1.8),(28,34,3,2.5),(80,40,5,3.1),(48,70,3,.9),(8,30,3,3.4),(66,64,4,2.8),(92,18,3,1.2)])
    rings = "".join(f'<span class="ring" style="animation-delay:{d}s"></span>' for d in (0, 2, 4))
    return (f'<div class="stage" style="width:{w};height:{h}px;border-radius:{r}px"><div class="aura"></div>{rings}<div class="floor"></div>'
            '<div class="layer d0"><img src="web_sam_d0.webp" width="640" height="975" fetchpriority="high" decoding="async"></div><div class="layer d30"><img src="web_sam_d30.webp" width="640" height="975" decoding="async"></div>'
            f'<div class="glowbar"></div><div class="beam"></div><div class="flare"></div>{sparks}<div class="vig"></div>'
            '<div class="dayc"><small>DAY</small></div><div class="bar"><i></i></div></div>')
LOGO = lambda s: f'<div class="logo" style="font-size:{s}px"><i>gr</i>umani<u>.</u></div>'
ARROW = '<svg width="{s}" height="{s}" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
def cta(pad, f, ar, block=False):
    return (f'<a class="cta" style="padding:{pad};font-size:{f}px;{"display:flex;justify-content:space-between;" if block else ""}">I\'m 13 or older · Start building'
            f'<span class="ar" style="width:{ar}px;height:{ar}px">{ARROW.format(s=int(ar*.5))}</span></a>'
            f'<div class="fine" style="margin-top:16px">By continuing you agree to the <u>Terms</u> and <u>Privacy Policy</u>.</div>')
def stores(pad, ic, fs):
    one = lambda p, a, b: f'<span class="store" style="padding:{pad}"><svg width="{ic}" height="{ic}" viewBox="0 0 24 24"><path d="{p}"/></svg><span><small>{a}</small><b style="font-size:{fs}px">{b}</b></span></span>'
    return one(APPLE, "Download for", "iPhone") + one(ANDROID, "Download for", "Android")
FOOT = '<div class="foot" style="{x}"><span>Terms</span><span>Privacy Policy</span><span>Child safety</span><span>© 2026 Grumani</span></div>'
desk = f"""<!doctype html><html><head><meta charset=utf-8><link rel=preload as=image href=web_sam_d0.webp><link rel=preload as=font type=font/woff2 href=../brand/archivo-black-latin-400-normal.woff2 crossorigin><style>{CSS}body{{width:1440px}}</style></head><body>
<div style="display:grid;grid-template-columns:1fr 640px;gap:72px;padding:32px 32px 32px 88px;align-items:center;height:860px">
 <div>{LOGO(132)}<div class="h" style="font-size:68px;margin-top:56px;max-width:660px">Can your group chat build a human?</div>
 <p class="lead" style="font-size:24px;margin:24px 0 40px;max-width:520px">He's born at rock bottom. Can your group get him back on track?</p>{cta("14px 14px 14px 34px", 20, 56)}</div>
 {stage("640px", 796, 44)}</div>
<div class="roommate" style="margin:8px 32px 28px;border-radius:44px;padding:56px 72px;display:flex;justify-content:space-between;align-items:center;gap:40px"><div class="h" style="font-size:52px;color:#fff;max-width:640px">Your group chat will have a new roommate.</div>
 <div style="display:flex;gap:16px">{stores("16px 30px 16px 24px", 34, 24)}</div></div>
<div style="padding:0 88px 40px">{FOOT.format(x="")}</div></body></html>"""
MCSS = """
.mhero{position:relative;height:calc(100vh - 100px);min-height:700px;background:#0A0A0A;overflow:hidden;isolation:isolate;border-radius:0 0 40px 40px;box-shadow:0 30px 80px -30px rgba(184,230,46,.55)}
.mhero .aura{top:58%;width:150%}.mhero .ring{top:58%;width:90%}
.mhero .layer img{height:54%;bottom:19%}
.mhero .floor{bottom:17.5%;width:80%}
.mhero .dayc{left:22px;top:auto;bottom:160px;z-index:6}
.mhero .dayc:after{font-size:46px}
.mhero .bar{top:60px;bottom:160px;right:22px}
.mhero .vig{background:radial-gradient(ellipse at 50% 70%,transparent 50%,rgba(0,0,0,.7))}
.mtxt{position:absolute;left:22px;right:22px;top:30px;z-index:7;color:#fff}
.mtxt .h{font-size:40px}
.mtxt p{font-size:16px;line-height:1.4;color:rgba(255,255,255,.78);margin-top:12px;max-width:310px}
.bub{position:absolute;z-index:7;right:14px;top:34%;background:#fff;color:#111;font-weight:800;font-size:15px;border-radius:18px 18px 4px 18px;padding:10px 14px;max-width:150px;opacity:0;box-shadow:0 10px 30px -8px rgba(0,0,0,.6)}
.bub.b0{animation:b0 12s ease-in-out infinite}.bub.b1{animation:b1 12s ease-in-out infinite;background:#B8E62E}
@keyframes b0{0%,14%{opacity:1;transform:translateY(0)}22%,78%{opacity:0;transform:translateY(-8px)}88%,100%{opacity:1;transform:translateY(0)}}
@keyframes b1{0%,32%{opacity:0;transform:translateY(8px)}40%,60%{opacity:1;transform:translateY(0)}68%,100%{opacity:0}}
.sticky{position:fixed;left:0;right:0;bottom:0;z-index:20;padding:14px 16px 20px;background:linear-gradient(transparent,rgba(10,10,10,.92) 38%)}
.sticky .cta{display:flex;justify-content:space-between;width:100%;background:#fff;color:#111;box-shadow:0 0 0 1px rgba(255,255,255,.2),0 0 40px 6px rgba(184,230,46,.55);animation:breathe 2.2s ease-in-out infinite}
.sticky .cta .ar{background:#111;animation:nudge 1.4s ease-in-out infinite}.sticky .cta .ar svg{stroke:#B8E62E}
.sticky .sub{color:rgba(255,255,255,.7);font-size:12.5px;text-align:center;margin-top:10px}.sticky .sub u{color:rgba(255,255,255,.9)}
@keyframes breathe{0%,100%{box-shadow:0 0 0 1px rgba(255,255,255,.2),0 0 26px 2px rgba(184,230,46,.4)}50%{box-shadow:0 0 0 1px rgba(255,255,255,.3),0 0 52px 12px rgba(184,230,46,.8)}}
@keyframes nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(5px)}}
"""
def mstage():
    sparks = "".join(f'<span class="spark" style="left:{x}%;bottom:{y}%;width:{sz}px;height:{sz}px;animation-delay:{d}s"></span>' for x, y, sz, d in [(18,10,4,0),(74,20,3,.7),(36,34,5,1.4),(86,40,3,2.1),(12,46,4,.4),(60,8,3,1.8),(28,24,3,2.5),(80,30,5,3.1),(48,44,3,.9)])
    rings = "".join(f'<span class="ring" style="animation-delay:{d}s"></span>' for d in (0, 2, 4))
    return (f'<div class="mhero"><div class="aura"></div>{rings}<div class="floor"></div>'
            '<div class="layer d0"><img src="web_sam_d0.webp" width="640" height="975" fetchpriority="high" decoding="async"></div><div class="layer d30"><img src="web_sam_d30.webp" width="640" height="975" decoding="async"></div>'
            f'<div class="glowbar"></div><div class="beam"></div><div class="flare"></div>{sparks}<div class="vig"></div>'
            '<div class="mtxt"><div class="h">Can your group chat build a human?</div><p>He\'s born at rock bottom. Can your group get him back on track?</p></div>'
            '<div class="bub b0">Please help me.</div><div class="bub b1">Look at me now.</div>'
            '<div class="dayc"><small>DAY</small></div><div class="bar"><i></i></div></div>')
mob = f"""<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=402"><style>{CSS}{MCSS}body{{width:402px}}</style></head><body>
<div style="padding:26px 22px 22px">{LOGO(60)}</div>
{mstage()}
<div class="sticky"><a class="cta" style="padding:10px 10px 10px 24px;font-size:17px">I'm 13 or older · Start building<span class="ar" style="width:48px;height:48px">{ARROW.format(s=24)}</span></a>
<div class="sub">Takes a minute. No sign-up. By continuing you agree to the <u>Terms</u> and <u>Privacy Policy</u>.</div></div>
<div class="roommate" style="margin:30px 14px 22px;border-radius:32px;padding:30px 22px"><div class="h" style="font-size:30px;color:#fff;margin-bottom:22px">Your group chat will have a new roommate.</div>
 <div style="display:grid;gap:12px">{stores("14px 20px", 30, 20)}</div></div>
<div style="padding:0 22px 150px">{FOOT.format(x="flex-wrap:wrap;gap:8px 18px")}</div></body></html>"""
open("website.html", "w").write(desk); open("website-mobile.html", "w").write(mob); print("ok")
