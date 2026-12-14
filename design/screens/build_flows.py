"""onboarding-web.html (Flow 1, creator on the web) and onboarding-invited.html (Flows 3 and 4, invited person)."""
import re
src = open("onboarding-1.html").read()
STYLE = src[src.index("<style>") + 7: src.index("</style>")]
STYLE = STYLE.replace("grid-template-columns:repeat(3,430px)", "grid-template-columns:repeat(4,430px)").replace("width:1490px", "width:1920px")
STYLE += "body{--n:4}\n"
STYLE += """
.saf{position:absolute;left:0;right:0;bottom:0;height:92px;background:rgba(248,248,248,.94);backdrop-filter:blur(20px);border-top:1px solid #E2E2E6;z-index:40;padding:10px 14px 0}
.saf .url{background:#E9E9EC;border-radius:14px;height:42px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:15px;color:#111;font-weight:500}
.wbar{display:flex;justify-content:space-between;align-items:center;padding:8px 22px}
.wlogo{font-family:"Archivo Black",Inter,sans-serif;font-size:24px;letter-spacing:-.5px;color:#111}.wlogo s{text-decoration:none;color:#9BC41F}
.code{display:flex;justify-content:space-between;align-items:center;background:#fff;border:1.5px dashed #C9C9D0;border-radius:16px;padding:12px 14px;font-weight:800;font-size:20px;letter-spacing:2px}
.code span{font-size:13px;font-weight:700;letter-spacing:0;background:#111;color:#fff;border-radius:10px;padding:6px 10px}
.store{display:flex;gap:10px}.store div{flex:1;background:#111;color:#fff;border-radius:14px;padding:10px;text-align:center;font-size:12px;line-height:1.2}.store b{display:block;font-size:16px}
.ini{width:36px;height:36px;border-radius:50%;background:#EDEDEF;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none}
"""
def phone(inner, t="9:41", web=False, bg="#F6F6F7"):
    saf = '<div class="saf"><div class="url"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#555" stroke-width="2.4"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>grumani.app</div></div>' if web else ""
    return f'<div class="ph"><div class="sc" style="background:{bg}"><div class="isl"></div><div class="sb"><span>{t}</span><i>●●● ◉ ▮</i></div>{inner}{saf}</div></div>'
def cell(cap, sub, ph): return f'<div><p class="cap">{cap}</p><p class="sub">{sub}</p>{ph}</div>'
def page(title, cells): return f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>{title}</title><style>{STYLE}</style></head><body>' + "".join(cells) + "</body></html>"
WBAR = '<div class="wbar"><span class="wlogo"><s>gr</s>umani<s>.</s></span><span style="font-size:13px;font-weight:700;color:#4b4b57">Get the app</span></div>'
FOOTW = 'style="bottom:112px"'
def code(c="K7Q-42M"): return f'<div class="code">{c}<span>Copy</span></div>'
from mystery import myst, grid
def half(height=330, img=None):   # nobody sees Sam while he is built: the silhouette (see mystery.py)
    return myst(height)
def _old_half(height=330, img="sam_build_b.png"):
    return (f'<div style="height:{height}px;border-radius:24px;background:#EDEDEF;position:relative;overflow:hidden;margin-bottom:14px">'
            f'<img src="{img}" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-4px;height:104%"></div>')

# ================= Flow 1: creator on the web =================
w1 = phone('<div class="room" style="position:absolute;inset:0;background:url(room_day0.png) center/cover"></div>'
    + '<img src="sam_d0_t.png" style="position:absolute;left:50%;transform:translateX(-50%);bottom:226px;height:478px;z-index:2">'
    + '<div style="position:absolute;top:56px;left:0;right:0;text-align:center;z-index:3"><span class="logo"><s>gr</s>umani<s>.</s></span></div>'
    + '<div style="position:absolute;left:12px;right:12px;bottom:104px;background:#fff;border-radius:30px;padding:22px 20px 18px;z-index:5;box-shadow:0 10px 30px rgba(0,0,0,.2)">'
    + '<div class="t" style="margin-top:0">Can your group chat build a human?</div><p class="lead" style="margin-bottom:14px">He is born at rock bottom, can your group get him back on track?</p>'
    + '<div class="btn">I\'m 13 or older · Start building</div><p class="hint" style="text-align:center;margin-top:10px">By continuing you agree to the Terms and Privacy Policy.</p></div>', web=True)
offer = phone(WBAR + '<div class="pg"><div class="t">Do you want to know when Sam is born?</div><p class="lead">Only the Grumani app can tell you the moment he arrives.</p>'
    + half(300, "sam_build_a.png") + '<div class="lab" style="margin-top:0">Your code</div>' + code() + '<p class="hint">If you get the app later, this code brings you back to your group.</p></div>'
    + f'<div class="foot" {FOOTW}><div class="btn">Yes, get the app</div><div class="lnk2">Not now</div></div>', web=True)
board = phone(WBAR + '<div class="pg"><div class="t" style="margin-top:2px">Sam is being built</div><p class="lead" style="margin-bottom:8px">7h 12m left</p><div class="prog" style="margin-bottom:12px"><div style="width:42%"></div></div>'
    + half(150) + '<b style="font-size:15px">4 of 12 parts picked · waiting for Jon and Luke</b><div style="margin-top:8px">' + grid({"Face": "You", "Hair": "Sara", "Top": "Mark", "Shoes": "Dan"}, ("Face",)) + '</div>'
    + '<div style="display:flex;gap:8px;margin-top:12px"><div class="btn" style="flex:1;padding:12px">Nudge the chat</div><div class="btn2" style="flex:1;padding:12px">Finish early</div></div>'
    + '<div style="display:flex;gap:8px;align-items:center;margin-top:12px"><div style="flex:1">' + code() + '</div></div></div>'
    + f'<div class="foot" {FOOTW}><div class="btn2" style="padding:12px">Get the Grumani app</div></div>', web=True)
status = phone(WBAR + '<div style="position:relative;height:330px;margin:0 16px;border-radius:26px;overflow:hidden;background:url(room_day0.png) center 70%/cover">'
    + '<img src="sam_d0_t.png" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-40px;height:390px"></div>'
    + '<div class="pg"><div class="t">Sam is at rock bottom.</div><p class="lead" style="margin-bottom:8px">Day 0. His jobs are waiting.</p>'
    + '<div class="lab" style="margin-top:4px">Who\'s looking after him</div>'
    + "".join(f'<div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid #EFEFF0"><div class="ini">{n[0]}</div><b style="flex:1;font-size:15px">{n}</b><span class="hint" style="margin:0">{j}</span></div>' for n, j in (("Sara", "Breakfast"), ("Mark", "Shower"), ("Jon", "Brain")))
    + f'</div><div class="foot" {FOOTW}><div class="btn">Download Grumani to start caring for Sam</div></div>', web=True)
web = page("Grumani onboarding: creator on the web", [
    cell("Web 1 · Start page", "Same start as the app, in the browser. From here the web uses the app's screens 2 to 7 (your group, who is he, parts, group type, name him, invite).", w1),
    cell("Web 8 · The offer", "Only the app can say when he's born. The code brings them back to the group if they install later.", offer),
    cell("Web 9 · Live board", "Same as the app's live board, plus the code and Get the app. Finish early is creator only.", board),
    cell("Web 11 · Status page", "After the reveal (same three screens as the app). Care is locked: one button to download.", status)])
open("onboarding-web.html", "w").write(web)

# ================= Flows 3 and 4: invited person =================
prows = open("/tmp/prows.html").read()
rows = re.findall(r'<div class="prow[^"]*">.*?</div>(?=<div class="prow)', prows + '<div class="prow', re.S)
def retake(row, who):   # make a row "taken by who"
    row = re.sub(r'<div class="prow[^"]*">', '<div class="prow tk">', row)
    row = re.sub(r'(<b>[^<]+</b>).*$', r'\1<span>' + who + '</span></div>', row, flags=re.S)
    return row
def openrow(row):
    row = re.sub(r'<div class="prow[^"]*">', '<div class="prow">', row)
    return re.sub(r'(<b>[^<]+</b>).*$', r'\1<span class="chev">›</span></div>', row, flags=re.S)
tick = re.search(r'<div class="tick">.*?</svg></div>', rows[0], re.S).group(0)
def mine(row, what):
    row = re.sub(r'<div class="prow[^"]*">', '<div class="prow ok">', row)
    return re.sub(r'(<b>[^<]+</b>).*$', r'\1<span>' + what + '</span>' + tick + '</div>', row, flags=re.S)
plist = (retake(rows[0], "Sara") + retake(rows[1], "Mark") + openrow(rows[2]) + retake(rows[3], "Mark") + mine(rows[4], "small, straight")
         + openrow(rows[5]) + retake(rows[6], "Sara") + openrow(rows[7]) + retake(rows[8], "Dan"))
inv = phone(WBAR + '<div class="pg"><div class="t">Sara invited you to build a Grumani</div>' + half(330)
    + '<b style="font-size:16px">4 of 12 parts picked · 7h 12m left</b><p class="hint" style="margin-top:4px">Takes a minute. No email, no sign-up.</p></div>'
    + f'<div class="foot" {FOOTW}><div class="btn">I\'m 13 or older · Let\'s build</div><p class="hint" style="text-align:center;margin-top:8px">By continuing you agree to the Terms and Privacy Policy.</p></div>', web=True)
nick = phone('<div class="pg"><span class="back">‹</span><div class="t">What\'s your nickname?</div><p class="lead">That\'s all we need.</p>'
    + '<div class="lab" style="margin-top:4px">Your nickname</div><div class="fld">Jon</div><p class="hint">This is you in the group, not his name. You\'ll name him later.</p></div>'
    + '<div class="foot"><div class="btn">Continue</div></div>')
pick = phone('<div class="pg"><span class="back">‹</span><div class="t">Pick your parts</div><p class="lead" style="margin-bottom:8px">You can add up to 2 parts. 1 chosen.</p>' + plist + '</div>'
    + '<div class="foot" style="bottom:24px"><div class="btn">Done</div></div>')
def state(title, body, btn, img="sam_goal_t.png", grey=False):
    st = "filter:grayscale(1);opacity:.45;" if grey else ""
    return phone('<div class="pg" style="padding-top:40px;text-align:center"><div style="height:330px;border-radius:24px;background:#EDEDEF;position:relative;overflow:hidden;margin-bottom:18px">'
        + f'<img src="{img}" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-4px;height:104%;{st}"></div>'
        + f'<div class="t">{title}</div><p class="lead">{body}</p></div>' + (f'<div class="foot"><div class="btn">{btn}</div></div>' if btn else ""))
alltaken = phone('<div class="pg"><span class="back">‹</span><div class="t">All parts are taken</div><p class="lead">The Lads were quick. You will see him at the reveal. You can still help name him.</p>' + half(380)
    + '</div><div class="foot"><div class="btn">Name him</div></div>')
full = phone('<div class="pg" style="padding-top:40px;text-align:center"><div style="height:330px;border-radius:24px;background:#EEF7CF;position:relative;overflow:hidden;margin-bottom:20px">'
    + '<img src="sam_goal_t.png" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-4px;height:104%">'
    + '<span style="position:absolute;right:14px;top:14px;background:#111;color:#B8E62E;font-weight:800;font-size:13px;border-radius:12px;padding:6px 11px">12 of 12 · full house</span></div>'
    + '<div class="t" style="font-size:30px;line-height:1.1">You\'re a bit late to this one.</div>'
    + '<p class="lead" style="margin-top:8px">The Lads have all 12 spots taken. Bring your friends and build your own Grumani.</p></div>'
    + '<div class="foot"><div class="btn">Start your own · +200</div></div>')
born = state("Sam was born.", "Join The Lads to help look after him. Your first job starts tomorrow.", "Join the group", img="sam_d0_t.png")
iboard = phone('<div class="pg"><div class="t" style="margin-top:10px">Sam is being built</div><p class="lead" style="margin-bottom:8px">7h 12m left</p><div class="prog" style="margin-bottom:12px"><div style="width:50%"></div></div>'
    + half(190) + '<b style="font-size:15px">5 of 12 parts picked · waiting for Luke</b><div style="margin-top:8px">' + grid({"Face": "Sara", "Hair": "Sara", "Brows": "Mark", "Nose": "You", "Top": "Dan"}, ("Nose",)) + '</div></div>'
    + '<div class="foot"><div class="btn">Nudge the chat</div></div>')
invited = page("Grumani onboarding: invited person", [
    cell("1 · Invite page", "The link from the group chat. Web (shown) and app look the same; in the app there's no address bar.", inv),
    cell("2 · Your nickname", "The only thing we ask. Then Pick your parts.", nick),
    cell("3 · Pick your parts", "Taken rows are greyed with who took them. Joiners get the smaller share when 12 doesn't divide evenly.", pick),
    cell("6 · Live board (app)", "Same as the creator's, without Finish early. On the web it also shows the code and Get the app.", iboard),
    cell("If all parts are taken", "They skip straight to naming him.", alltaken),
    cell("If the group has 12", "The only time anyone cannot join. It ends on Start your own, so it still grows the app. More people than the creator chose are never turned away.", full),
    cell("If he's already born (app)", "One tap joins; the rota starts tomorrow. On the web the button is Download Grumani, and the code joins them after installing.", born)])
open("onboarding-invited.html", "w").write(invited)
print("flows ok")
