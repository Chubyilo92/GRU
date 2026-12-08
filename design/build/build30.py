import json, base64
b23 = open("build23.py").read(); exec(b23[b23.index("STATUS = "):b23.index("def chip")])
F = "font-family:Fredoka,system-ui,sans-serif"
GARY = "data:image/png;base64," + base64.b64encode(open("anim/feed/b0000.png", "rb").read()).decode()
M = [("Mark","#5E7BEA"),("John","#E07A5F"),("Amy","#3FAE68"),("Leo","#C77DFF"),("Sara","#F2A541"),("Tom","#4CC9F0"),
     ("Ella","#F15BB5"),("Raj","#9C6644"),("You","#FF8FB1"),("Ben","#6D6875"),("Zoe","#2A9D8F"),("Kai","#E76F51")]
JOBS = [("🍳","Breakfast","by 9pm"),("🥪","Lunch","by 9pm"),("🍝","Dinner","by 9pm"),("🚿","Morning shower","by 9pm"),
        ("🛁","Night shower","by 9pm"),("🧠","Brain","by 9pm"),("💪","Gym","by 9pm"),("🧹","Tidy","by 9pm")]
def av(i, s=26):
    n, c = M[i]
    return f'<span style="display:inline-flex;width:{s}px;height:{s}px;border-radius:{s//2}px;background:{c};align-items:center;justify-content:center;font:700 {int(s*.42)}px system-ui;color:#fff;flex:none">{n[0]}</span>'
def phone(inner, bg="radial-gradient(120% 70% at 50% 20%,#3B3470 0%,#1E1C33 55%,#121219 100%)"):
    return (f'<div style="width:390px;height:844px;border-radius:54px;background:#000;box-shadow:0 0 0 10px #1B1C20,0 0 0 12px #3A3B40,0 30px 60px rgba(0,0,0,.5);position:relative;overflow:hidden;font-family:-apple-system,system-ui,sans-serif">'
            f'<div style="position:absolute;inset:0;background:{bg}"></div><div style="position:relative">{STATUS}</div>{inner}'
            f'<div style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px;background:#fff"></div></div>')
def header(sub):
    return (f'<div style="position:absolute;left:22px;right:22px;top:58px;display:flex;justify-content:space-between;align-items:center">'
            f'<p style="margin:0;{F};font-weight:700;font-size:24px;color:#fff">Grumani</p><p style="margin:0;font-size:13px;font-weight:600;color:#C9CDD6">{sub}</p></div>')
def tabbar(active):
    tabs = [("🏠","Home"),("💬","Chat"),("🛍️","Shop"),("👥","Group")]
    t = "".join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:2px;opacity:{1 if n==active else .5}"><span style="font-size:20px">{e}</span><span style="font-size:10px;font-weight:600;color:#fff">{n}</span></div>' for e, n in tabs)
    return f'<div style="position:absolute;left:0;right:0;bottom:0;height:84px;background:rgba(20,18,34,.75);backdrop-filter:blur(20px);border-top:1px solid rgba(255,255,255,.08);display:flex;justify-content:space-around;padding-top:8px;box-sizing:border-box">{t}</div>'
# ---- 1 · Home: today's 8 jobs
status = [("done",0),("due",1),("due",2),("due",3),("due",4),("done",5),("done",6),("due",7)]
who = [0,1,2,3,4,5,6,7]
rows = ""
for k, (e, nm, by) in enumerate(JOBS):
    st, _ = status[k]
    badge = {"done": '<span style="font-size:12px;font-weight:700;color:#7FD39B">✓ Done</span>',
             "due": f'<span style="font-size:12px;font-weight:600;color:#9CA1AA">{by}</span>',
             "late": '<span style="font-size:12px;font-weight:700;color:#FF6B6B">Missed</span>'}[st]
    rows += (f'<div style="display:flex;align-items:center;gap:9px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.06)">'
             f'<span style="font-size:16px;width:22px;text-align:center">{e}</span><span style="flex:1;font-size:13.5px;font-weight:600;color:#fff">{nm}</span>'
             f'{av(who[k],22)}<span style="width:40px;font-size:12px;color:#C9CDD6">{M[who[k]][0]}</span><span style="width:72px;text-align:right">{badge}</span></div>')
home = (header("Form B · 12 · Day 3")
        + f'<img src="{GARY}" style="position:absolute;left:125px;top:86px;width:146px">'
        + '<div style="position:absolute;left:22px;right:22px;top:118px;width:96px;background:#fff;border-radius:16px 16px 16px 4px;padding:8px 10px;font-size:12px;font-weight:600;line-height:1.3;color:#1E1C33">“Leo, it&#39;s 2pm and I still haven&#39;t showered. The flies have moved in.”</div>'
        + '<div style="position:absolute;left:18px;right:18px;top:384px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:20px;padding:10px 14px">'
        + '<div style="display:flex;justify-content:space-between;align-items:baseline"><p style="margin:0;' + F + ';font-weight:600;font-size:17px;color:#fff">Today&#39;s 8 jobs</p><p style="margin:0;font-size:12.5px;font-weight:700;color:#7FD39B">3/8 · 38%</p></div>'
        + '<div style="position:relative;height:8px;border-radius:4px;background:rgba(255,255,255,.12);margin:7px 0 6px"><div style="width:38%;height:100%;border-radius:4px;background:#7FD39B"></div>'
        + '<div style="position:absolute;left:60%;top:-4px;width:2px;height:16px;background:#F2C14E"></div><span style="position:absolute;left:60%;top:10px;transform:translateX(-50%);font-size:9.5px;font-weight:700;color:#F2C14E">60% stays</span>'
        + '<span style="position:absolute;right:0;top:10px;font-size:9.5px;font-weight:700;color:#7FD39B">100% = +1</span></div><div style="height:10px"></div>'
        + rows + '<div style="display:flex;align-items:center;gap:8px;padding-top:7px"><span style="font-size:17px;width:22px;text-align:center">💗</span><span style="flex:1;font-size:13.5px;font-weight:600;color:#FF8FB1">Caress Gary</span>'
        + "".join(av(i, 22) for i in (8, 9, 10)) + '<span style="font-size:12px;font-weight:700;color:#FF8FB1;margin-left:4px">1/3</span></div></div>'
        + tabbar("Home"))
# ---- 2 · Group: 12 members
STREAK = [6,3,9,2,0,5,1,4,7,3,8,0]
mem = ""
for i, (n, c) in enumerate(M):
    away = i == 11
    role = "💤 Away 3 days" if away else (f"{JOBS[i][0]} {JOBS[i][1]}" if i < 8 else "💗 Caress")
    mem += (f'<div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.06);opacity:{.5 if away else 1}">{av(i,30)}'
            f'<div style="flex:1"><p style="margin:0;font-size:14px;font-weight:700;color:#fff">{n}{" (creator)" if i == 0 else ""}</p><p style="margin:1px 0 0;font-size:12px;color:#B9BEC8">Today: {role}</p></div>'
            f'<span style="font-size:12.5px;font-weight:700;color:#F2C14E">🔥 {STREAK[i]}</span></div>')
group = (header("Form B")
         + f'<div style="position:absolute;left:22px;right:22px;top:100px"><p style="margin:0;{F};font-weight:600;font-size:22px;color:#fff">12 members <span style="font-size:14px;color:#9CA1AA">· max 12</span></p>'
         + '<p style="margin:2px 0 8px;font-size:12.5px;color:#B9BEC8">8 jobs a day. Caress today means a job tomorrow.</p>' + mem
         + '<div style="margin-top:10px;display:flex;gap:8px"><div style="flex:1;height:40px;border-radius:20px;background:rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#9CA1AA">Group full (12/12)</div></div></div>'
         + tabbar("Group"))
# ---- 3 · Week rota: nobody waits more than 2 days
DAYS = ["M","T","W","T","F","S","S"]
ICON = [j[0] for j in JOBS]
grid = ""
for i, (n, c) in enumerate(M):
    cells = ""
    for d in range(7):
        car = list(range((8 + 4 * d) % 12, (8 + 4 * d) % 12 + 4))
        car = [x % 12 for x in car]
        if i in car: cells += '<span style="width:30px;text-align:center;font-size:14px">💗</span>'
        else:
            workers = [x for x in range(12) if x not in car]
            slot = (workers.index(i) + d * 3) % 8
            cells += f'<span style="width:30px;text-align:center;font-size:15px">{ICON[slot]}</span>'
    if i == 11:   # away: skipped by the rota, their jobs go to the others
        cells = '<span style="flex:1;text-align:center;font-size:12px;font-weight:600;color:#9CA1AA">💤 Away · skipped until back</span>'
    grid += f'<div style="display:flex;align-items:center;gap:2px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.05);opacity:{.45 if i == 11 else 1}">{av(i,24)}<span style="width:36px;font-size:11.5px;font-weight:600;color:#fff;margin-left:6px">{n}</span>{cells}</div>'
head = '<div style="display:flex;gap:2px;padding:0 0 4px 68px">' + "".join(f'<span style="width:30px;text-align:center;font-size:11px;font-weight:700;color:#9CA1AA">{d}</span>' for d in DAYS) + "</div>"
rota = (header("Form B · this week")
        + f'<div style="position:absolute;left:16px;right:16px;top:100px"><p style="margin:0;{F};font-weight:600;font-size:22px;color:#fff">This week&#39;s rota</p>'
        + '<p style="margin:2px 0 10px;font-size:12.5px;color:#B9BEC8">Made automatically. Everyone gets a real job at least every 2 days, and the jobs swap around.</p>'
        + head + grid
        + '<div style="margin-top:10px;font-size:11.5px;color:#B9BEC8;line-height:1.6">🍳🥪🍝 meals · 🚿🛁 showers · 🧠 brain · 💪 gym · 🧹 tidy · 💗 caress</div></div>'
        + tabbar("Group"))
def col(p, t, s):
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:10px"><div style="width:332px;height:718px"><div style="transform:scale(.85);transform-origin:0 0">{p}</div></div>'
            f'<p style="margin:8px 0 0;{F};font-weight:600;font-size:18px;color:#F4F5F7">{t}</p><p style="margin:0;font-size:13px;color:#B9BEC8;text-align:center;max-width:330px">{s}</p></div>')
row = (col(phone(home), "Home · today", "8 jobs with who and when; 4 caressers; the 60% line that keeps Gary in place")
       + col(phone(group), "The group", "12 members, today's role and streak; Kai is away")
       + col(phone(rota), "The week", "Caress one day, a real job the next; meals, showers and the rest rotate"))
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 17 · A group of 12</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:960px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:22px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Design 17 · A group of 12</h1>
<p style="margin:0;{F};font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p></div>
<div style="display:flex;justify-content:space-between">{row}</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":960}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Group12.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Group12.dc.html"] = {"x": 5280, "y": 9600, "w": 1240, "h": 960, "title": "Design 17 · A group of 12"}
if "Group12.dc.html" not in c["order"]: c["order"].append("Group12.dc.html")
c["launch"] = {"view": "focused", "file": "Group12.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
