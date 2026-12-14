# Builds the error / offline / never-blank boards from the REAL Home markup in sheets.html (room top half, jobs list below).
import re
from playwright.sync_api import sync_playwright
S=open("sheets.html").read()
CSS=S.split("<style>")[1].split("</style>")[0]
i=S.index("Already in 10 groups"); j=S.index('<div><p class="cap">',i); PH=S[i:j]
HOME=PH[PH.index('<div style="position:absolute;left:0;top:0px;width:402px'):PH.index('<div class="sheetbg">')]
TABS=PH[PH.index('<div class="tabs">'):].rsplit("</div></div></div>",1)[0]
def tabs(on):
    parts=TABS.split('<div class="tab')
    out=[parts[0]]
    names=["Home","Chat","Journey","Shop","Me"]
    for n,p in zip(names,parts[1:]):
        p=p.replace('class="tab on"','').replace('stroke="#111111"','stroke="#A3A3AE"')
        p=p.lstrip(' on"').lstrip('>') if False else p
        out.append(p)
    # rebuild cleanly
    res=TABS
    # turn all tabs off, then turn requested on
    res=res.replace('<div class="tab on">','<div class="tab">').replace('stroke="#111111"','stroke="#A3A3AE"')
    idx=[m.start() for m in re.finditer('<div class="tab">',res)][names.index(on)]
    seg_end=res.index('</div>',res.index('</svg>',idx))
    seg=res[idx:seg_end].replace('<div class="tab">','<div class="tab on">',1).replace('stroke="#A3A3AE"','stroke="#111111"')
    return res[:idx]+seg+res[seg_end:]
EXTRA="""
.off{position:absolute;left:12px;right:12px;top:98px;border-radius:12px;z-index:12;background:#4B4B4B;color:#fff;font-size:13px;font-weight:600;text-align:center;padding:7px}
.ban2{position:absolute;left:12px;right:12px;top:98px;z-index:9;background:#fff;border-radius:16px;padding:10px 12px;font-size:13px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,.14);display:flex;gap:10px;align-items:center;line-height:1.3}
.ban2 .bt{flex:none;background:#111;color:#fff;border-radius:10px;padding:7px 11px;font-size:12px;font-weight:700}.ban2 .cl{flex:none;color:#8a8a8a;font-size:17px}
.tst{position:absolute;left:24px;right:24px;bottom:104px;background:#111;color:#fff;border-radius:16px;padding:13px 16px;font-size:14px;font-weight:600;text-align:center;z-index:30}
.sh3{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:30px 30px 0 0;padding:14px 20px 34px;z-index:41}
.sh3 h4{font-size:24px;font-weight:800;letter-spacing:-.3px;margin:6px 0 8px}.sh3 p{font-size:15px;color:#6b6b78;line-height:1.4;margin-bottom:16px}
.ctr{text-align:center;padding:0 34px}.ctr h3{font-size:26px;font-weight:800;margin:14px 0 8px}.ctr p{font-size:15px;color:#6b6b78;line-height:1.4}
.err{color:#FF4D5E;font-size:13px;font-weight:600;margin:8px 2px}
.codebox{border:1.5px solid #E6E6E6;border-radius:14px;padding:14px;font-size:20px;letter-spacing:6px;font-weight:700;background:#fff}
.skl{background:linear-gradient(90deg,#E9E9EC,#F4F4F6,#E9E9EC);border-radius:10px}
.bk{padding:4px 18px;font-size:26px;color:#111;font-weight:300}.ttl{text-align:center;font-weight:700;font-size:17px;margin-top:-26px;margin-bottom:14px}.lbl{font-size:12px;font-weight:700;color:#6b6b78;margin:14px 18px 6px;text-transform:uppercase;letter-spacing:.5px}
"""
ISL='<div class="isl"></div><div class="sb"><span>9:41</span><i>●●● ◉ ▮</i></div>'
def ph(n,sub,body,bg="#F5F5F5"):
    return f'<div><p class="cap">{n}</p><p class="sub">{sub}</p><div class="ph"><div class="sc" style="background:{bg}">{ISL}{body}</div></div></div>'
def home(overlay="",dim=False,home_html=None,on="Home"):
    return (home_html or HOME)+overlay+('<div class="sheetbg"></div>' if dim else '')+tabs(on)
def ban(t,btn=None): return f'<div class="ban2"><span style="flex:1">{t}</span>'+(f'<span class="bt">{btn}</span>' if btn else '')+'<span class="cl">&times;</span></div>'
def sheet(h,p,btn): return f'<div class="sheetbg"></div><div class="sh3"><div class="grab"></div><h4>{h}</h4><p>{p}</p><div class="btn">{btn}</div></div>'
def center(h,p,btn=None): return f'<div class="ctr" style="padding-top:250px"><div style="font-family:\'Archivo Black\',sans-serif;font-size:20px;letter-spacing:2px;margin-bottom:34px">GRUMANI</div><h3>{h}</h3><p>{p}</p>'+(f'<div class="btn" style="margin:22px auto 0;width:220px">{btn}</div>' if btn else '')+'</div>'
# Home with skeleton instead of the jobs list (room and Sam from the last saved picture stay)
SK=re.sub(r'<div class="list".*?</div></div></div>\s*$','',HOME,flags=re.S)
pan=HOME.index('<div class="panel">')
LOADING=HOME[:pan]+'<div class="panel"><div class="my"><div style="flex:1"><div class="skl" style="height:15px;width:55%"></div><div class="skl" style="height:11px;width:75%;margin-top:8px"></div></div><div class="skl" style="width:64px;height:38px;border-radius:14px"></div></div><div class="lh"><span>Today\'s jobs</span><span></span></div>'+"".join('<div class="skl" style="height:36px;margin:8px 0"></div>' for _ in range(5))+'</div>'
CHAT='<div class="who">Sam</div><div class="msg them">Morning. Jon, I can still smell yesterday.</div>'
def err_screen(tab):
    return '<div class="ctr" style="padding-top:260px"><div style="width:74px;height:74px;border-radius:50%;background:#EEF7CF;margin:0 auto"></div><h3>Something went wrong</h3><p>That\'s on us. Try again.</p><div class="btn" style="margin:22px auto 0;width:200px">Try again</div></div>'+tabs(tab)
A=[
 ph("1 · No connection","Phone. Thin bar under the clock. Home keeps the saved room and jobs. A job done now is saved and sent later.",home('<div class="off">No connection</div>')),
 ph("2 · Server busy","Our side. Same bar, nothing blocked.",home('<div class="off">Lots of people are here right now. This may be slow.</div>')),
 ph("3 · Grumani is taking a break","Our side. Server down. Saved Home stays; retries by itself every 30 seconds.",home(ban("Grumani is taking a break. That's on us. Sam is fine and your jobs are saved.","Try again"))),
 ph("4 · Maintenance","Our side. Planned work.",home(ban("Back soon. We're doing some work on Grumani. Sam is fine."))),
 ph("5 · Notifications are off","Phone setting. Home banner, closes and hides 7 days.",home(ban("Turn on notifications or you'll miss Sam's SOS","Open settings"))),
 ph("6 · Phone clock is wrong","Phone setting. Home banner.",home(ban("Your phone's clock looks wrong. Set it to automatic so your jobs count on the right day.","Open settings"))),
 ph("7 · Phone is almost full","Phone. Home banner.",home(ban("Your phone is almost full, so Grumani can't save. Free some space."))),
 ph("8 · Loading","Never blank. Last saved room and Sam show at once; only the jobs shimmer.",home(home_html=LOADING)),
]
B=[
 ph("9 · Purchase waiting","Store. Needs approval or slow payment.",home(sheet("Waiting for approval","Your purchase will appear when it goes through.","OK"),home_html=HOME)),
 ph("10 · Purchase failed","Store. Not charged.",home(sheet("That didn't go through","The store couldn't complete that. You haven't been charged. Try again later.","Try again"))),
 ph("11 · Paid, not showing yet","Our webhook is late.",home(sheet("Your purchase went through","It can take a minute to show. If it doesn't, tell us.","Contact us"))),
 ph("12 · Nothing to restore","Store.",home(sheet("No purchases found","We couldn't find any purchases on this account.","OK"))),
 ph("13 · Slow down","Too many tries. A quiet toast over Home.",home('<div class="tst">Slow down a little. Try again in a minute.</div>')),
 ph("14 · One screen failed","Us. Only that screen shows this; tab bar keeps working.",err_screen("Shop"),"#fff"),
 ph("15 · GIFs not loading","Third party. Text and emoji still work.",CHAT+'<div class="sheetbg"></div><div class="sh3" style="height:560px"><div class="grab"></div><h4>GIFs</h4><div style="text-align:center;padding-top:90px"><b style="font-size:17px">GIFs aren\'t loading right now</b><div style="font-size:14px;color:#6b6b78;margin:6px 0 18px">Text and emoji still work.</div><div class="btn" style="width:180px;margin:0 auto">Try again</div></div></div>'),
 ph("16 · Couldn't send","Contact us failed. The message is kept.",'<div class="bk">‹</div><div class="ttl">Contact us</div><div class="lbl">Your message</div><div style="background:#fff;border:1.5px solid #E6E6E6;border-radius:16px;height:150px;padding:14px;font-size:15px;margin:6px 16px 10px">The shop is not showing my hoodie.</div><div class="err" style="margin:6px 18px">We couldn\'t send that. Your message is still here.</div><div style="position:absolute;left:18px;right:18px;bottom:40px" class="btn">Try again</div>'),
]
C=[
 ph("17 · Chat, offline","Messages can't send. The box says why. Reading still works.",'<div class="off" style="top:54px;left:0;right:0;border-radius:0">No connection</div><div style="height:54px"></div>'+CHAT+'<div class="inp"><div style="background:#EDEDEF;color:#9a9aa6">You\'re offline. Messages send when you\'re back.</div></div>'+tabs("Chat")),
 ph("18 · Invite link changed","After Reset invite link (Doc 1 3c).",center("This invite link has been changed","Ask the group for the new one.","Start your own · +200"),"#fff"),
 ph("19 · Group is full","12 of 12 (Doc 1 3c).",center("You're a bit late to this one.","The Lads have all 12 spots taken. Bring your friends and build your own Grumani.","Start your own · +200"),"#fff"),
 ph("20 · Code not found","Typed code is wrong.",'<div style="padding:150px 24px 0"><h1 style="padding:0 0 10px">Enter a code</h1><div class="codebox">K7M2Q9XA</div><div class="err">We can\'t find that code. Check it and try again.</div></div><div style="position:absolute;left:24px;right:24px;bottom:60px" class="btn">Join</div>',"#fff"),
 ph("21 · Account not found","New phone, nothing to restore yet.",center("We can't find your Grumani account on this phone","You can restore it with Apple or Google.","Restore my account"),"#fff"),
]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1980,"height":1000})
    for name,L in (("Grumani-messages-1.png",A),("Grumani-messages-2.png",B),("Grumani-messages-3.png",C)):
        open("_msg.html","w").write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}{EXTRA}</style></head><body style="grid-template-columns:repeat(4,430px);width:1980px">{"".join(L)}</body></html>')
        pg.goto("file:///home/claude/gru/design/screens/_msg.html"); pg.wait_for_timeout(900); pg.screenshot(path=name,full_page=True)
    b.close()
