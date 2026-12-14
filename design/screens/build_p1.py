"""Builds games.html, me.html, room.html, notifications.html (mock screens, same CSS as ui-base.html (shared styles only, no screens))."""
import re
base = open("ui-base.html").read()
CSS = base[base.index("<style>") + 7: base.index("</style>")]
CSS = CSS.replace("grid-template-columns:repeat(3,430px)", "grid-template-columns:repeat(4,430px)").replace("width:1490px", "width:1920px")
CSS += """
.hd{display:flex;justify-content:space-between;align-items:center;padding:6px 20px}
.hd b{font-size:18px;display:flex;gap:7px;align-items:center}
.pbar{margin:6px 20px 0;height:10px;border-radius:5px;background:#E6E6EA}.pbar i{display:block;height:10px;border-radius:5px;background:#111111}
.ctr{text-align:center}
.rw{display:flex;align-items:center;justify-content:space-between;padding:15px 4px;border-bottom:1px solid #F0F0F1;font-size:16px;font-weight:600}
.rw .m{font-weight:500;color:#7a7a86;font-size:14px}
.sw{width:50px;height:30px;border-radius:15px;background:#111111;position:relative}.sw:after{content:"";position:absolute;right:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff}
.chev{width:9px;height:9px;border-right:2px solid #A3A3AE;border-top:2px solid #A3A3AE;transform:rotate(45deg)}
.bigini{width:76px;height:76px;border-radius:50%;background:#EDEDEF;font-weight:800;font-size:32px;display:flex;align-items:center;justify-content:center}
.stat{flex:1;background:#fff;border-radius:18px;padding:12px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.05)}.stat b{display:block;font-size:22px}.stat span{font-size:12px;color:#7a7a86}
.nt{margin:8px 12px;background:rgba(255,255,255,.72);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);border-radius:24px;padding:12px 14px;display:flex;gap:11px;color:#111;box-shadow:0 2px 10px rgba(0,0,0,.12)}
.nt img{width:38px;height:38px;border-radius:9px;flex:none}.nt .t{display:flex;justify-content:space-between;font-size:15px;font-weight:700}.nt .t span{font-weight:500;font-size:13px;color:#555}.nt p{font-size:15px;line-height:1.28;margin-top:1px}
.wall{position:absolute;inset:0;background:url(room_normal.png) center 70%/cover;filter:blur(18px) brightness(.8);transform:scale(1.2)}
.slot{position:absolute;z-index:12;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10px;font-weight:700;color:#111}
.slot i{width:34px;height:34px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px rgba(184,230,46,.9),0 4px 10px rgba(0,0,0,.2);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:22px;line-height:1}
.slot span{background:rgba(255,255,255,.92);border-radius:8px;padding:2px 6px}
.tile{background:#fff;border-radius:16px;padding:8px;text-align:center;font-size:12px;font-weight:600;box-shadow:0 1px 4px rgba(0,0,0,.06)}
.tile .im{height:92px;border-radius:12px;background:#EDEDEF;display:flex;align-items:center;justify-content:center;margin-bottom:6px;overflow:hidden}
.tile.on{outline:2px solid #111111}
"""
TAB = {"Home": '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
       "Chat": '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
       "Journey": '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>',
       "Shop": '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
       "Me": '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-4 4.2-5.8 7.5-5.8s6.3 1.8 7.5 5.8"/>'}
def tabs(on):
    o = '<div class="tabs">'
    for k, v in TAB.items():
        c = "#111111" if k == on else "#A3A3AE"
        o += f'<div class="tab{" on" if k == on else ""}"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{v}</svg>{k}</div>'
    return o + "</div>"
def ic(p): return f'<svg class="ei" viewBox="0 0 24 24">{p}</svg>'
ICON = {"meal": '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10"/>',
        "brain": '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
        "gym": '<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/>', "tidy": '<path d="M14 3l-3 8M8 11h8l2 10H6z"/>',
        "gear": '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
        "pencil": '<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>', "plus": '<path d="M12 5v14M5 12h14"/>', "bag": '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
        "trophy": '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M10 17h4"/>'}
def phone(inner, t="9:41", bg="#F6F6F7", sbcolor=None, island=True):
    c = f' style="color:{sbcolor}"' if sbcolor else ""
    return f'<div class="ph"><div class="sc" style="background:{bg}"><div class="isl"></div><div class="sb"{c}><span>{t}</span><i>●●● ◉ ▮</i></div>{inner}</div></div>'
def cell(cap, sub, ph): return f'<div><p class="cap">{cap}</p><p class="sub">{sub}</p>{ph}</div>'
def page(title, cells):
    return f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>{title}</title><style>{CSS}</style></head><body>' + "".join(cells) + "</body></html>"
COIN = '<span class="c" style="width:16px;height:16px;display:inline-block"></span>'
PILL = '<div class="top"><div class="pill"><div class="av" style="background-image:url(sam_d6_face.png)"></div>Sam ▾</div><div class="coin"><div class="c"></div>620</div></div>'
def head(icon, name, right): return f'<div class="hd"><span style="font-size:22px">✕</span><b>{name} {ic(ICON[icon])}</b><span class="muted" style="font-weight:700">{right}</span></div>'

# ------------------------------------------------------------------ Me and settings
CRE = '<i style="font-style:normal;font-size:11px;font-weight:800;background:#EDEDED;color:#333;border-radius:8px;padding:2px 7px;margin-left:8px;vertical-align:2px;letter-spacing:.2px">Creator</i>'
def grow(face, name, sub, extra="", creator=False): return f'<div class="row"><div class="av" style="background-image:url({face})"></div><div class="rt"><b>{name}{CRE if creator else ""}</b><span>{sub}</span></div>{extra}</div>'
me = phone(f'<div style="display:flex;justify-content:flex-end;padding:6px 22px 0"><span class="coin" style="padding:8px">{ic(ICON["gear"])}</span></div>'
    + '<div style="display:flex;align-items:center;gap:16px;padding:6px 22px 14px"><div class="bigini">S</div><div><div style="font-size:26px;font-weight:800;letter-spacing:-.4px">Sara</div><div class="muted">Your nickname</div></div></div>'
    + f'<div style="display:flex;gap:10px;margin:0 18px 14px"><div class="stat"><b>{COIN} 620</b><span>To spend</span></div><div class="stat"><b>2,710</b><span>Lifetime points</span></div><div class="stat"><b>12 days</b><span>Best streak</span></div></div>'
    + '<div style="padding:0 22px;font-size:13px;font-weight:700;color:#7a7a86;letter-spacing:.6px">YOUR GRUMANIS</div><div style="margin:6px 18px;background:#fff;border-radius:20px;padding:2px 12px">'
    + grow("sam_d6_face.png", "Sam", "The Lads · Day 6", '<span class="ub">7</span>', creator=True) + grow("sam_d0_face.png", "Big Tony", "Uni flat · Day 0", '<span class="ub">2</span>') + grow("sam_goal_face.png", "Luca", "Family · Day 30", creator=True) + '</div>'
    + f'<div style="margin:14px 18px 0" class="btn"><span style="display:flex;justify-content:center;gap:8px;align-items:center">{ic(ICON["plus"])}New Grumani <span style="margin-left:auto;display:flex;gap:6px;align-items:center;color:#FFE27A">{COIN}+200</span></span></div>'
    + '<div style="margin:10px 18px 0;border:1.5px solid #E6E6EA;background:#fff;border-radius:16px;padding:14px;text-align:center;font-weight:700">Enter a code</div>' + tabs("Me"))
sett_rows = [("Back up your account", "Not yet", 1), ("Notifications", "", 2), ("Blocked people", "None", 1), ("Manage Grumani+", "Not subscribed", 1), ("Restore purchases", "", 1), ("Contact us", "", 1), ("Terms", "", 1), ("Privacy Policy", "", 1), ("Community rules", "", 1)]
srows = "".join(f'<div class="rw"><span>{a}</span>{"<div class=sw></div>" if k==2 else f"<span style=display:flex;gap:10px;align-items:center><span class=m>{b}</span><i class=chev></i></span>"}</div>' for a, b, k in sett_rows)
settings = phone('<div class="hd"><span style="font-size:26px">‹</span><b>Settings</b><span style="width:20px"></span></div>'
    + f'<div style="margin:8px 18px;background:#fff;border-radius:20px;padding:0 14px">{srows}<div class="rw" style="border:none">Delete account</div></div><div class="muted ctr" style="margin-top:14px">Grumani 1.0.0</div>', bg="#F6F6F7")
wrows = [("Shower, perfect", "+15", "#1F8A4C"), ("Caress", "+5", "#1F8A4C"), ("Who is most likely to...", "+5", "#1F8A4C"), ("Hoodie", "-150", "#111111"), ("Meal", "+10", "#1F8A4C"), ("New Grumani bonus", "+200", "#1F8A4C")]
wlist = "".join(f'<div class="rr"><div style="flex:1"><b>{a}</b></div><b style="color:{c}">{v}</b></div>' for a, v, c in wrows)
wallet = phone('<div class="room" style="height:640px"></div>' + PILL + '<img class="sam" src="sam_d6_t.png"><div class="sheetbg"></div>'
    + f'<div class="sheet" style="top:150px"><div class="grab"></div><span style="position:absolute;right:16px;top:14px;width:32px;height:32px;border-radius:50%;background:#EDEDED;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;line-height:1">&times;</span><div style="font-size:22px;font-weight:800;margin:4px 2px 12px">Wallet</div><div style="display:flex;gap:10px"><div class="stat" style="background:#F6F6F7"><b>{COIN} 620</b><span>Your points</span></div><div class="stat" style="background:#F6F6F7"><b>{COIN} 820</b><span>Group pot</span></div></div>'
    + '<div style="margin:14px 2px 4px;display:flex;justify-content:space-between;font-size:14px;font-weight:700"><span>Today</span><span class="muted">45 of 100</span></div><div class="pbar" style="margin:0"><i style="width:45%"></i></div>'
    + f'<div style="margin-top:14px;font-size:13px;font-weight:700;color:#7a7a86;letter-spacing:.6px">LAST MOVEMENTS</div>{wlist}</div>')
delete = phone('<div class="hd"><span style="font-size:26px">‹</span><b>Settings</b><span style="width:20px"></span></div>' + f'<div style="margin:8px 18px;background:#fff;border-radius:20px;padding:0 14px">{srows}<div class="rw" style="border:none">Delete account</div></div><div class="sheetbg"></div>'
    + '<div class="sheet"><div class="grab"></div><div style="font-size:22px;font-weight:800;margin:6px 2px">Delete your account?</div><p style="font-size:15px;color:#4b4b57;line-height:1.45;margin:8px 2px 18px">You\'ll fade out of every group. Your Grumanis stay with their groups.</p>'
    + '<div class="btn" style="background:#fff;color:#111111;border:1.5px solid #D0D0D0">Delete my account</div><div class="btn" style="margin-top:10px">Cancel</div></div>')
plus_rows = "".join(f'<div style="display:flex;gap:12px;align-items:flex-start;margin-top:12px"><span style="width:8px;height:8px;border-radius:50%;background:#111111;margin-top:7px;flex:none"></span><span style="font-size:16px;font-weight:600;line-height:1.35">{t}</span></div>' for t in ("2 premium items every week, one colour each", "Take them on any Grumani you are in"))
plus = phone('<div class="room" style="height:640px"></div>' + PILL + '<img class="sam" src="sam_d6_t.png"><div class="sheetbg"></div>'
    + '<div class="sheet" style="padding-bottom:26px"><div class="grab"></div><span style="position:absolute;right:16px;top:14px;width:32px;height:32px;border-radius:50%;background:#EDEDED;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;line-height:1">&times;</span><div style="font-family:Archivo;font-size:30px;letter-spacing:-1px;line-height:1.1;margin:4px 2px 0">Grumani+</div>'
    + '<div style="font-size:20px;font-weight:800;margin:6px 2px 0">&pound;3.99 a month</div>' + plus_rows
    + '<div class="btn" style="margin-top:20px;font-size:18px;padding:17px">Subscribe &middot; &pound;3.99 a month</div>'
    + '<p style="font-size:12px;line-height:1.45;color:#777777;margin:12px 2px 0;text-align:center">Renews every month until you cancel. Cancel any time in your App Store subscriptions; deleting the app does not cancel it. Payment is taken from your Apple Account when you confirm.</p>'
    + '<div style="display:flex;justify-content:center;gap:16px;margin-top:12px;font-size:13px;font-weight:700;text-decoration:underline"><span>Terms of Use</span><span>Privacy Policy</span><span>Restore purchases</span></div></div>')
mepage = page("Grumani Me and settings", [
    cell("1 · Me", "The person, not a Grumani. Settings is the gear, top right.", me), cell("2 · Settings", "One screen. Back up, notifications, blocked people, Manage Grumani+, Restore purchases, contact, legal, delete.", settings),
    cell("3 · Wallet", "Tap the coins on any tab. Points, the group pot, today's progress, the last movements.", wallet), cell("4 · Delete account", "Asks once, in plain words, then deletes. No red: it should not look like a button to press.", delete)])
open("me.html", "w").write(mepage)

# ------------------------------------------------------------------ Notifications and widget
def nt(title, body, when="now"): return f'<div class="nt"><img src="../brand/grumani-icon.svg"><div style="flex:1"><div class="t">{title}<span>{when}</span></div><p>{body}</p></div></div>'
def lock(items, t="7:02", date="Sunday 13 December"):
    return phone('<div class="wall"></div><div style="position:absolute;inset:0;background:rgba(0,0,0,.15)"></div>'
        + f'<div style="position:relative;z-index:5;text-align:center;color:#fff;margin-top:34px"><div style="font-size:18px;font-weight:600;opacity:.9">{date}</div><div style="font-size:92px;font-weight:700;letter-spacing:-3px;line-height:1">{t}</div></div>'
        + f'<div style="position:absolute;left:0;right:0;top:300px;z-index:6">{items}</div>', t="", sbcolor="#fff")
lock1 = lock(nt("Sam", "Morning. Your shower is waiting. Sam is on Day 6.", "7:00") + nt("Sam", "Your shower still isn't done. He can smell himself.", "6:00 pm") + nt("Sam", "Rescue Sam: Mark's brain and Sara's tidy are still open until 4am.", "9:00 pm"), t="7:02")
lock2 = lock(nt("Sam", "Sam is born. Come and meet him.", "now") + nt("Mark", "Mark nudged you. Sam is knocking on the glass.", "now") + nt("The Lads", "Mark wants to spend 300 points on a hoodie. Do you approve?", "now") + nt("The Lads", "Jon: ok ok doing it after lunch", "now") + nt("Sam", "Final votes are in. Sam is on Day 7.", "now") + nt("Sam", "Sam misses you. He is on Day 9.", "now"), t="9:41")
def appicon(c, n): return f'<div style="text-align:center;color:#fff;font-size:11px;font-weight:500"><div style="width:62px;height:62px;border-radius:15px;background:{c};margin:0 auto 4px"></div>{n}</div>'
home = phone('<div class="wall"></div><div style="position:absolute;inset:0;background:rgba(0,0,0,.2)"></div><div style="position:relative;z-index:5;padding:14px 22px 0">'
    + '<div style="display:flex;gap:14px"><div style="width:160px;height:160px;border-radius:30px;background:rgba(255,255,255,.88);backdrop-filter:blur(20px);overflow:hidden;position:relative;color:#111"><img src="sam_d6_t.png" style="position:absolute;left:50%;transform:translateX(-50%);top:6px;height:200px"><div style="position:absolute;left:10px;bottom:8px;background:#111;color:#fff;font-size:12px;font-weight:700;border-radius:10px;padding:3px 9px">Day 6</div></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px 14px;width:160px;height:160px;align-content:start">' + appicon("rgba(255,255,255,.28)", "") * 4 + '</div></div>'
    + '<div style="margin-top:20px;border-radius:30px;background:rgba(255,255,255,.88);backdrop-filter:blur(20px);height:160px;display:flex;align-items:center;gap:6px;color:#111;padding:0 18px;overflow:hidden"><img src="sam_d6_t.png" style="height:150px"><div><div style="font-size:12px;font-weight:700;color:#7a7a86">THE LADS · DAY 6</div><div style="font-size:19px;font-weight:700;line-height:1.2;margin-top:4px">My armpits are writing a letter of complaint.</div></div></div>'
    + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px 10px;margin-top:26px">' + "".join(appicon("rgba(255,255,255,.28)", "") for _ in range(6)) + '</div></div>', t="9:41", sbcolor="#fff")
banner = phone('<div class="room" style="height:872px"></div>' + PILL
    + '<div style="position:relative;z-index:6;margin:8px 18px 0;background:#fff;border-radius:16px;padding:11px 14px;font-size:13.5px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,.12);display:flex;justify-content:space-between;gap:10px;align-items:center"><span>Turn on notifications or you\'ll miss Sam\'s SOS</span><span style="display:flex;gap:10px;align-items:center;flex:none"><span class="st nudge">Turn on</span><span style="width:26px;height:26px;border-radius:50%;background:#EDEDED;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700;line-height:1">&times;</span></span></div>'
    + '<img class="sam" src="sam_d6_t.png" style="bottom:250px;height:400px">' + '<div class="today"><div style="font-size:19px;font-weight:800">Your job: Shower</div><div class="muted" style="margin:3px 0 12px">3 of 5 done today · Mark and Jon still to go</div><div class="btn">Do it</div></div>' + tabs("Home"))
notif = page("Grumani notifications and widget", [
    cell("1 · Lock screen: the day", "Morning at 7, your job at 6pm, rescue at 9pm. One combined push if you have several Grumanis.", lock1),
    cell("2 · Lock screen: the rest", "Birth, a nudge, a spending vote, a chat message, final votes (rides in the morning push), away.", lock2),
    cell("3 · The widget", "Small and medium. Sam's latest picture, one short line and the day. Static: it does not animate. Tap opens that Grumani.", home),
    cell("4 · Notifications off", "The banner on Home. One banner at a time; the cross hides it for 7 days.", banner)])
open("notifications.html", "w").write(notif)
print("ok")
