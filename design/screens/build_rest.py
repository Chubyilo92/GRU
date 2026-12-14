"""Remaining app screens, drawn from 02-SCREENS-AND-NAVIGATION.md and 01-WEB-AND-ONBOARDING.md.
Outputs chat-more.html, sheets.html, arrival.html, states-more.html. Then run finish_rest.py."""
import re
from p1lib import *

hsrc = open("home/home.html").read()
a = hsrc.index('<div class="sc">') + len('<div class="sc">'); b = hsrc.index('<div class="panel">', a); b2 = hsrc.index('<div class="tabs">', b)
HOME = hsrc[a:b2].replace('src="../', 'src="').replace("url(c_d6.png)", "url(home/c_d6.png)").replace("url(../", "url(").replace("340", "620")
HOME = re.sub(r'<div class="isl"></div><div class="sb">.*?</div>', "", HOME, count=1, flags=re.S)
HCSS = hsrc[hsrc.index(".hdr{position:absolute"): hsrc.index("</style>", hsrc.index(".hdr{position:absolute"))].replace("../../brand", "../brand") + ".jr .st{white-space:nowrap;width:auto;min-width:64px}"
EXTRA = HCSS + """
@font-face{font-family:Archivo;src:url(../brand/archivo-black-latin-400-normal.woff2)}
.t1{font-family:Archivo;font-size:25px;letter-spacing:-.4px;line-height:1.1}
.b2{background:#fff;color:#111;border:1.5px solid #E6E6E6}
.xx{position:absolute;right:16px;top:14px;width:32px;height:32px;border-radius:50%;background:#EDEDED;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700}
.p{font-size:15px;line-height:1.45;color:#555;margin-top:8px}
.sysl{text-align:center;font-size:12.5px;color:#777;margin:12px 30px}
.cmenu{position:absolute;background:#fff;border-radius:16px;box-shadow:0 12px 36px rgba(0,0,0,.28);z-index:50;overflow:hidden;width:210px}
.cmenu div{padding:13px 16px;font-size:16px;font-weight:600;border-bottom:1px solid #F0F0F0}.cmenu div:last-child{border:0}
.fld{border:1.5px solid #E6E6E6;border-radius:14px;padding:14px 16px;font-size:17px;background:#fff;margin-top:12px}
.toast{position:absolute;left:18px;right:18px;z-index:60;background:#111;color:#fff;border-radius:16px;padding:13px 16px;font-size:14.5px;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.ban{position:absolute;left:12px;right:12px;top:98px;z-index:9;background:#fff;border-radius:16px;padding:10px 12px;font-size:13px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,.14);display:flex;justify-content:space-between;gap:10px;align-items:center}
.pk{display:inline-block;font-size:13px;font-weight:700;border-radius:12px;padding:7px 14px;background:#111;color:#fff}.pk.w{background:#fff;color:#111;border:1.5px solid #E6E6E6}
"""
def mkpage(title, cells, cols=3):
    css = (CSS + EXTRA).replace("repeat(4,430px)", f"repeat({cols},430px)").replace("width:1920px", f"width:{cols*480+50}px")
    return f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>{title}</title><style>{css}</style></head><body>' + "".join(cells) + "</body></html>"
def home(over="", tab="Home"): return phone(HOME + over + tabs(tab), bg="#F5F5F5")
def sheet(inner, info=True, pad=34):
    return f'<div class="sheetbg"></div><div class="sheet" style="z-index:50;padding-bottom:{pad}px"><div class="grab"></div>{"<div class=xx>&times;</div>" if info else ""}{inner}</div>'
BT = lambda t, k="": f'<div class="btn {k}" style="margin-top:16px;font-size:17px;padding:16px">{t}</div>'
TT = lambda t: f'<div class="t1" style="margin-right:40px">{t}</div>'
P = lambda t: f'<div class="p">{t}</div>'
GREY = "#F5F5F5"
# ================================================================== CHAT EXTRAS
def chat(msgs, bottom, hdr_invite=True, sub="Sam · Day 6 · 5 members", tab="Chat", over=""):
    inv = '<span style="margin-left:auto;background:#111;color:#fff;font-weight:700;font-size:13px;border-radius:14px;padding:7px 12px">Invite</span>' if hdr_invite else ""
    h = ('<div style="display:flex;align-items:center;gap:10px;padding:4px 16px 10px;border-bottom:1px solid #ECECEC"><span style="font-size:24px">&lsaquo;</span>'
         f'<div class="av" style="background-image:url(sam_d6_face.png)"></div><div><b>The Lads</b><div class="muted" style="font-size:12px">{sub}</div></div>{inv}</div>')
    return phone(h + '<div class="sysl" style="margin:8px 0 0">Messages disappear after 24 hours</div>' + msgs + bottom + over + tabs(tab), bg=GREY)
INP = '<div class="inp"><div>Message</div><span style="font-size:22px">&#128522;</span></div>'
M1 = '<div class="who">Sam</div><div class="msg them">Morning. Jon, I can still smell yesterday. That\'s on you.</div><div class="who">Big Tony</div><div class="msg them" id="tony">Day 0 and nobody fed me.</div><div class="msg me">done my gym, he\'s looking less tragic</div>'
c1 = chat(M1.replace('class="msg them" id="tony"', 'class="msg them" style="box-shadow:0 0 0 3px #B8E62E;position:relative;z-index:55"') , INP,
          over='<div class="sheetbg" style="z-index:51"></div><div class="cmenu" style="left:26px;top:340px"><div>Report</div><div>Block Big Tony</div></div>')
c2 = chat('<div class="who">Sam</div><div class="msg them">Morning. Jon, I can still smell yesterday. That\'s on you.</div><div class="sysl" style="background:#EDEDED;border-radius:14px;padding:9px 12px;margin:10px 40px">Reported. Thanks, we\'ll look at it.</div><div class="msg me">done my gym, he\'s looking less tragic</div>', INP)
VOTE = ('<div class="who">Sam</div><div class="msg them">Mark wants to buy the gold puffer with 400 group points.</div>'
        '<div class="card"><div style="display:flex;gap:12px;align-items:center"><div style="width:64px;height:64px;border-radius:14px;background:#EDEDED;display:flex;align-items:center;justify-content:center"><img src="sam_items/c_top_5.png" style="max-width:80%;max-height:80%"></div>'
        '<div><b style="font-size:16px">Gold puffer</b><div class="muted">Mark asks · 400 group points</div><div class="muted" style="font-size:12px">3 of 5 voted · closes in 7h</div></div></div>'
        '<div style="display:flex;gap:10px;margin-top:12px"><div class="btn" style="flex:1;padding:12px">Yes · 2</div><div class="btn b2" style="flex:1;padding:12px">No · 1</div></div></div>')
c3 = chat(VOTE, INP)
c4 = chat('<div class="who">Sam</div><div class="msg them">Mark wants to buy the gold puffer with 400 group points.</div><div class="sysl" style="background:#EDEDED;border-radius:14px;padding:9px 12px;margin:10px 40px">Gold puffer vote closed: No buy (tie)</div><div class="msg me">next time lads</div>', INP)
c5 = chat('<div class="who">Sam</div><div class="msg them">Jon, he is waiting for his shower.</div><div class="sysl" style="background:#EDEDED;border-radius:14px;padding:9px 12px;margin:10px 40px">A message you sent broke the rules and was removed.</div>',
          '<div class="inp"><div style="text-align:center;color:#555;font-weight:600;font-size:14px;line-height:1.35;background:#EDEDED;border-color:#EDEDED">You can\'t send messages until 21 Dec. You can still look after Sam.</div></div>')
c6 = chat('<div class="who">Sam</div><div class="msg them">Just you and me, Sara. Not that I\'m complaining.</div>',
          '<div class="inp"><div style="text-align:center;color:#555;font-weight:600;font-size:14px;background:#EDEDED;border-color:#EDEDED">Invite someone to chat.</div></div>', sub="Sam · Day 6 · 1 member")
c7 = phone('<div style="display:flex;align-items:center;gap:10px;padding:4px 16px 10px;border-bottom:1px solid #ECECEC"><div class="av" style="background:#EEF7CF"></div><div><b>Sunday football</b><div class="muted" style="font-size:12px">Being built</div></div></div>'
    '<div style="position:absolute;left:0;right:0;top:300px;text-align:center"><div class="t1">Opens when Sam is born</div><div class="muted" style="font-size:16px;margin-top:10px">3h 20m left</div>'
    '<div style="margin:34px 34px 0"><div style="width:52px;height:52px;margin:0 auto;border-radius:16px;background:#EEF7CF;display:flex;align-items:center;justify-content:center"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg></div><b style="display:block;margin-top:12px;font-size:17px">The group chat that never leaks.</b><div class="muted" style="font-size:14px;margin-top:6px">Messages are wiped every 24 hours.</div></div></div>' + tabs("Chat"), bg=GREY)
p1 = mkpage("Grumani chat extras", [
    cell("1 · Long-press a message", "Report or Block. Nothing else.", c1),
    cell("2 · After reporting", "Gone for you at once. Everyone else sees it unless the review finds a violation.", c2),
    cell("3 · Spending vote", "Group points only. Yes or No, live count, closes after 8 hours.", c3),
    cell("4 · Vote closed", "A tie means no buy. The card becomes one line.", c4),
    cell("5 · Chat muted", "After 3 strikes. The input is replaced; Sam can still be looked after.", c5),
    cell("6 · Solo group", "One member: only Sam's lines, no input, no vote.", c6),
    cell("7 · Before birth", "Chat, Journey and Shop show this one line with the countdown. Chat also carries the privacy line. Chat list rows say \"Chat opens at birth\".", c7)], 3)
open("chat-more.html", "w").write(p1)
# ================================================================== SHEETS OVER HOME
s1 = phone('<div style="position:absolute;left:0;top:0;width:402px;height:452px;background:url(home/c_d10.png) 0 0/402px 452px"></div>'
           '<div class="top"><div class="coin" style="margin-left:auto"><div class="c"></div>200</div></div>'
           '<div style="position:absolute;left:0;right:0;top:432px;bottom:84px;background:#F5F5F5;border-radius:24px 24px 0 0;z-index:7;padding:30px 22px;text-align:center"><div class="t1">No Grumani yet</div>'
           '<div class="btn" style="margin-top:22px;font-size:17px;padding:16px;display:flex;justify-content:space-between"><span>Start a Grumani</span><span style="color:#B8E62E">+200</span></div><div style="margin-top:18px;font-weight:700;color:#555">Have a link? Open it to join.</div></div>' + tabs("Home"), bg=GREY)
s2 = home(sheet(TT("You're in 10 groups") + P("That's the most allowed. Leave one to join The Lads.")))
s3 = home(sheet(TT("You're no longer in The Lads") + P("Your points are still yours.")))
s4 = home(sheet(TT("You're now in charge of The Lads") + P("You can now edit the group, remove people and reset the invite link.") + BT("OK")))
s5 = home(sheet(TT("Delete The Lads?") + P("Everyone loses Sam. Type the group name to confirm.") + '<div class="fld" style="color:#A0A0A0">The Lads</div>' + BT("Delete group", "") .replace('class="btn "', 'class="btn" style="background:#DADADA;color:#8A8A8A;margin-top:16px;font-size:17px;padding:16px"') + BT("Cancel", "b2"), info=False))
s6 = home(sheet(TT("Leave The Lads?") + P("Leaving passes the group to Mark, the longest-active member.") + BT("Leave") + BT("Cancel", "b2"), info=False))
s7 = home(sheet(TT("Change the group's time zone?") + P("You can only do this once, ever. The day then ends at 4am in the new time zone.") + BT("Change it") + BT("Not now", "b2"), info=False))
s8 = phone(HOME + '<div class="ban"><span>Jon has been away 14 days. Remove?</span><span style="display:flex;gap:8px"><span class="pk">Remove</span><span class="pk w">Keep</span></span></div>' + tabs("Home"), bg=GREY)
s9 = phone(HOME + '<div class="ban"><span>One more bad day and Sam slips back</span><span style="width:26px;height:26px;border-radius:50%;background:#EDEDED;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700">&times;</span></div>' + tabs("Home"), bg=GREY)
p2 = mkpage("Grumani sheets and banners", [
    cell("1 · No Grumani at all", "Left or removed from every group. Start one, or open a link.", s1),
    cell("2 · Already in 10 groups", "Opening an invite link at the limit.", s2),
    cell("3 · Removed or group deleted", "One-time, no reason given. Opens the next time the app is opened.", s3),
    cell("4 · New creator", "One-time card when the creator leaves.", s4),
    cell("5 · Delete group", "Creator only. Type the group name.", s5),
    cell("6 · Leave group", "Creator sees who gets the group.", s6),
    cell("7 · Change time zone", "Creator, once ever.", s7),
    cell("8 · Creator banner", "Someone away 14 days. Creator only.", s8),
    cell("9 · Goal warning banner", "At day 30. One banner at a time, in the priority order of section 9.", s9)], 3)
open("sheets.html", "w").write(p2)
print("rest ok part 1")

# ================================================================== ARRIVAL + SETTINGS
def full(inner, bg="#fff"): return phone(inner, bg=bg)
LOGO = '<div style="font-family:Archivo;font-size:44px;text-align:center;margin-top:70px;letter-spacing:-1px"><span style="color:#B8E62E;-webkit-text-stroke:2px #111">gr</span>umani</div>'
BK = '<div style="display:flex;align-items:center;gap:6px;padding:4px 16px 8px;font-size:24px">&lsaquo;</div>'
a1 = full(LOGO + '<div class="t1" style="text-align:center;margin:36px 30px 0">Build a human with your group chat.</div><div class="p" style="text-align:center;margin:10px 30px 0">He\'s born at rock bottom. Can you get him back on track?</div>'
          '<div style="position:absolute;left:22px;right:22px;bottom:70px"><div class="btn" style="font-size:17px;padding:17px">Start a new Grumani</div><div class="btn b2" style="margin-top:12px;font-size:17px;padding:17px">I was invited</div>'
          '<div class="muted" style="text-align:center;margin-top:18px;font-size:14px">Already backed up? <b style="color:#111">Sign in</b></div><div class="muted" style="text-align:center;margin-top:10px;font-size:14px">Built on the web already? <b style="color:#111">Enter your code</b></div></div>')
a2 = full(BK + TT("Your code").replace('margin-right:40px', 'margin:14px 22px 0') + '<div style="padding:0 22px">' + P("Type the code from the web page. Your web parts will join this phone.") + '<div class="fld" style="letter-spacing:6px;font-weight:700;text-align:center;font-size:24px;padding:18px">K7Q2M</div>' + BT("Continue") + '</div>')
a3 = full(BK + TT("Is this you?").replace('margin-right:40px', 'margin:14px 22px 0') + '<div style="padding:0 22px">' + P("The Lads has a seat that hasn't opened the app yet.") +
          '<div class="row" style="margin-top:18px;background:#F5F5F5;border-radius:18px;padding:14px 16px;display:flex;align-items:center;gap:12px"><div class="av" style="background:#EEF7CF;font-weight:700;display:flex;align-items:center;justify-content:center">S</div><b style="font-size:18px">Continue as Sara</b></div>' + BT("Continue as Sara") + BT("This isn't me", "b2") + '</div>')
a4 = home(sheet(TT("Enter a code") + P("Built something on the web? Type your code to bring it here.") + '<div class="fld" style="letter-spacing:6px;font-weight:700;text-align:center;font-size:24px;padding:18px">K7Q2M</div>' + BT("Continue")), tab="Me")
a5 = full(BK + TT("Sign in to your backup").replace('margin-right:40px', 'margin:14px 22px 0') + '<div style="padding:0 22px">' + P("Your groups, points and clothes come back as they were.") + BT("Continue with Apple") + BT("Continue with Google", "b2") + '</div>')
a6 = home(sheet(TT("Some groups were left out") + P("You're in more than 10 groups. We kept the 10 you used most recently and left out Sunday football and Work crew.") + BT("OK")))
p3 = mkpage("Grumani arrival and codes", [
    cell("1 · App's first screen", "Two equal buttons. Small links for backup and web code.", a1),
    cell("2 · Your code", "For people who built on the web. Attaches their web parts.", a2),
    cell("3 · Is this you?", "Web guest who lost their browser session.", a3),
    cell("4 · Enter a code (in the app)", "Me tab and bottom of the Grumani switcher.", a4),
    cell("5 · Sign in to a backup", "Apple or Google. A fresh account is merged into it.", a5),
    cell("6 · After merging", "Groups combined up to the 10-group cap; says which were dropped.", a6)], 3)
open("arrival.html", "w").write(p3)

def setpage(title, body): return full(BK + TT(title).replace('margin-right:40px', 'margin:6px 22px 0') + '<div style="padding:0 22px">' + body + '</div>' + tabs("Me"), bg="#fff")
RW = lambda n, b: f'<div style="display:flex;align-items:center;gap:12px;padding:14px 0;border-bottom:1px solid #F0F0F0"><div class="av" style="background:#EDEDED"></div><b style="font-size:17px;flex:1">{n}</b><span class="pk w">{b}</span></div>'
st1 = setpage("Contact us", P("Tell us what happened. We read every message.") + '<div class="fld" style="height:170px;color:#A0A0A0">Your message</div>' + BT("Send"))
st2 = setpage("Contact us", '<div style="text-align:center;margin-top:150px"><div class="t1">Sent</div>' + P("Thanks. We'll reply by email.") + '</div>')
st3 = setpage("Blocked people", RW("Big Tony", "Unblock") + RW("Dan", "Unblock"))
st4 = setpage("Blocked people", '<div style="text-align:center;margin-top:150px" class="muted">No one blocked.</div>')
e1 = home('<div style="position:absolute;left:18px;right:18px;top:456px;z-index:60"><div class="btn" style="background:#DADADA;color:#8A8A8A;font-size:17px;padding:16px;display:flex;justify-content:space-between"><span>Buy</span><span>Need 120 more</span></div></div>', tab="Shop")
e2 = home(sheet(TT("Daily max reached") + P("Rewards still play, but nothing is added today. 100 of 100.") + BT("OK")))
e3 = home(sheet(TT("Mark just did it") + P("Mark finished Shower first. You earn nothing for it this time.") + BT("OK")))
e4 = home(sheet(TT("Too late") + P("That day closed at 4am. Your job didn't count.") + BT("OK")))
e5 = phone(HOME + '<div class="toast" style="top:100px">Saved. We\'ll send it when you\'re back online.</div>' + tabs("Home"), bg=GREY)
e6 = home(sheet(TT("The day ended") + P("Your game ended when the day closed. Nothing was added.") + BT("OK")))
p4 = mkpage("Grumani settings pages and edge states", [
    cell("1 · Contact us", "In-app form that goes to the support email.", st1),
    cell("2 · After sending", "One line, back to Settings.", st2),
    cell("3 · Blocked people", "Unblock next to each name.", st3),
    cell("4 · Nobody blocked", "Empty list.", st4),
    "@@NEED@@",
    cell("6 · Daily max reached", "Celebration plays, nothing added.", e2),
    cell("7 · Second rescuer", "First to finish wins. The other earns nothing.", e3),
    cell("8 · Too late", "Job finished offline and sent after 4am.", e4),
    cell("9 · Offline", "Saved and sent when back online.", e5),
    cell("10 · Day ends mid-game", "Mini-game open when 4am passes.", e6)], 3)
p4=p4.replace("@@NEED@@",open("need_cell.html").read())
open("states-more.html", "w").write(p4)
print("rest ok part 2")
