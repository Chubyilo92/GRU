import json
from studio2 import avatar, svg
from recovery import DAYS, KG, FLIES
F = "font-family:Fredoka,system-ui,sans-serif"
def gary(day, w, key):
    _, _, (h, y, b, f), fx = DAYS[day]
    inner, defs = avatar("m", -1, key, needs={"hunger": h, "hygiene": y, "brain": b, "fitness": f}, fx=fx)
    return svg(inner, defs, f"Gary day {day}", w)
STATUS = '''<div style="height:54px;display:flex;align-items:center;justify-content:space-between;padding:0 30px 0 34px;font:600 17px -apple-system,'SF Pro Text',system-ui,sans-serif;color:#fff">
<span>9:41</span>
<div style="position:absolute;left:50%;top:11px;transform:translateX(-50%);width:124px;height:36px;border-radius:20px;background:#000"></div>
<span style="display:flex;gap:6px;align-items:center">
<svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="#fff"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="#fff"/><rect x="10" y="3" width="3" height="9" rx="1" fill="#fff"/><rect x="15" y="0" width="3" height="12" rx="1" fill="#fff"/></svg>
<svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.5 L10.4 8.7 A3.6 3.6 0 0 0 5.6 8.7 Z" fill="#fff"/><path d="M3.3 6.3 A6.8 6.8 0 0 1 12.7 6.3 L11.4 7.8 A4.8 4.8 0 0 0 4.6 7.8 Z" fill="#fff"/><path d="M1 3.9 A10 10 0 0 1 15 3.9 L13.7 5.4 A8 8 0 0 0 2.3 5.4 Z" fill="#fff"/></svg>
<svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="#fff" stroke-opacity=".4"/><rect x="2" y="2" width="18" height="9" rx="2" fill="#fff"/><rect x="25" y="4.5" width="1.5" height="4" rx=".7" fill="#fff" fill-opacity=".4"/></svg>
</span></div>'''
def chip(icon, big, small):
    return (f'<div style="background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:10px 12px;display:flex;align-items:center;gap:10px">'
            f'<span style="font-size:22px">{icon}</span><div><p style="margin:0;{F};font-weight:700;font-size:18px;color:#7FD39B">{big}</p>'
            f'<p style="margin:0;font:500 12px -apple-system,system-ui,sans-serif;color:#B9BEC8">{small}</p></div></div>')
steps = "".join(f'<div style="flex:1;height:10px;border-radius:5px;background:{"#7FD39B" if i < 3 else "rgba(255,255,255,.14)"}"></div>' for i in range(10))
confetti = "".join(f'<div style="position:absolute;left:{(i*37)%360+12}px;top:{(i*53)%220+60}px;width:8px;height:4px;border-radius:2px;background:{["#FF7AD9","#7FD39B","#78B8F0","#F2C14E","#FF8A5B"][i%5]};transform:rotate({(i*47)%180}deg)"></div>' for i in range(26))
phone = f'''<div style="width:390px;height:844px;border-radius:54px;background:#000;padding:0;box-shadow:0 0 0 10px #1B1C20,0 0 0 12px #3A3B40,0 30px 60px rgba(0,0,0,.5);position:relative;overflow:hidden">
<div style="position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 20%,#3B3470 0%,#1E1C33 55%,#121219 100%)"></div>
{confetti}
<div style="position:relative">{STATUS}
<div style="padding:0 22px 0;display:flex;flex-direction:column;gap:11px">
<div style="display:flex;justify-content:space-between;align-items:center"><p style="margin:0;{F};font-weight:700;font-size:20px;color:#fff">Grumani</p>
<p style="margin:0;font:600 14px -apple-system,system-ui,sans-serif;color:#F2C14E">🔥 3-day streak</p></div>
<div style="text-align:center"><p style="margin:0;{F};font-weight:700;font-size:34px;line-height:1.05;color:#fff">Day 3 complete! 🎉</p>
<p style="margin:6px 0 0;font:500 14px -apple-system,system-ui,sans-serif;color:#C9CDD6">All 5 tasks done by you, Mark &amp; John</p></div>
<div style="position:relative;display:flex;justify-content:center;gap:0;border-radius:22px;overflow:hidden;background:rgba(255,255,255,.05)">
<div style="position:relative">{gary(0, 140, "cb")}<p style="position:absolute;left:10px;top:8px;margin:0;font:600 12px -apple-system,system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.45);padding:3px 8px;border-radius:10px">Start</p></div>
<div style="width:3px;background:#fff;position:relative"><div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:30px;height:30px;border-radius:15px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font:700 13px system-ui;color:#333">⇆</div></div>
<div style="position:relative">{gary(3, 140, "ca")}<p style="position:absolute;right:10px;top:8px;margin:0;font:600 12px -apple-system,system-ui,sans-serif;color:#1E1C33;background:#7FD39B;padding:3px 8px;border-radius:10px">Today</p></div>
</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
{chip("💪", "Fitness +30%", "since the start")}{chip("🪰", f"−{FLIES[0]-FLIES[3]} flies", "since the start")}
{chip("🧹", "Room 30%", "cleaner than at the start")}{chip("⭐", "+120 pts", "you · +60 group pot")}
</div>
<div><div style="display:flex;justify-content:space-between;margin:0 0 6px"><p style="margin:0;font:600 13px -apple-system,system-ui,sans-serif;color:#fff">Back to normal</p>
<p style="margin:0;font:600 13px -apple-system,system-ui,sans-serif;color:#7FD39B">7 days to go</p></div>
<div style="display:flex;gap:4px">{steps}</div></div>
<div style="display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.06);border-radius:16px;padding:10px 14px">
<span style="font-size:24px">🔒</span><div><p style="margin:0;font:600 14px -apple-system,system-ui,sans-serif;color:#fff">Tomorrow: hair starts growing back</p>
<p style="margin:2px 0 0;font:500 12px -apple-system,system-ui,sans-serif;color:#B9BEC8">If all 5 tasks get done again</p></div></div>
<div style="display:flex;gap:10px">
<div style="flex:1;height:50px;border-radius:25px;background:#7FD39B;display:flex;align-items:center;justify-content:center;font:700 16px -apple-system,system-ui,sans-serif;color:#1E1C33">Share the glow-up</div>
<div style="width:96px;height:50px;border-radius:25px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font:600 16px -apple-system,system-ui,sans-serif;color:#fff">Nice</div></div>
</div></div>
<div style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px;background:#fff"></div>
</div>'''
def phone_wrap(inner):
    return f'''<div style="width:390px;height:844px;border-radius:54px;background:#000;box-shadow:0 0 0 10px #1B1C20,0 0 0 12px #3A3B40,0 30px 60px rgba(0,0,0,.5);position:relative;overflow:hidden">{inner}<div style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px;background:#fff"></div></div>'''
def row(ok, task, who):
    col = "#7FD39B" if ok else "#FF6B6B"
    return (f'<div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07)">'
            f'<span style="width:22px;height:22px;border-radius:11px;background:{col};color:#1E1C33;font:700 13px system-ui;display:flex;align-items:center;justify-content:center">{"✓" if ok else "✕"}</span>'
            f'<span style="flex:1;font:600 15px -apple-system,system-ui,sans-serif;color:#fff">{task}</span>'
            f'<span style="font:500 14px -apple-system,system-ui,sans-serif;color:{"#B9BEC8" if ok else "#FF6B6B"}">{who}</span></div>')
steps2 = "".join(f'<div style="flex:1;height:10px;border-radius:5px;background:{"#7FD39B" if i < 3 else "rgba(255,255,255,.14)"}"></div>' for i in range(10))
close_inner = f'''<div style="position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 20%,#4A2E36 0%,#241B22 55%,#141216 100%)"></div>
<div style="position:relative">{STATUS}
<div style="padding:0 22px;display:flex;flex-direction:column;gap:11px">
<div style="display:flex;justify-content:space-between;align-items:center"><p style="margin:0;{F};font-weight:700;font-size:20px;color:#fff">Grumani</p>
<p style="margin:0;font:600 14px -apple-system,system-ui,sans-serif;color:#9CA1AA">🔥 Streak reset</p></div>
<div style="text-align:center"><p style="margin:0;{F};font-weight:700;font-size:34px;line-height:1.05;color:#fff">So close… 😤</p>
<p style="margin:6px 0 0;font:500 14px -apple-system,system-ui,sans-serif;color:#C9CDD6">4 of 5 tasks done yesterday</p></div>
<div style="display:flex;align-items:center;gap:14px;background:rgba(255,255,255,.05);border-radius:22px;padding:6px 12px 6px 0">
{gary(3, 130, "sc")}
<div style="flex:1;background:#fff;border-radius:18px 18px 18px 4px;padding:10px 12px;font:600 14px -apple-system,system-ui,sans-serif;color:#1E1C33">“John skipped my gym. I'm still day 3. Thanks John.”</div></div>
<div>{row(True, "Feed", "You")}{row(True, "Wash", "Mark")}{row(True, "Brain", "Mark")}{row(True, "Tidy", "You")}{row(False, "Gym", "John")}</div>
<div><div style="display:flex;justify-content:space-between;margin:0 0 6px"><p style="margin:0;font:600 13px -apple-system,system-ui,sans-serif;color:#fff">Back to normal</p>
<p style="margin:0;font:600 13px -apple-system,system-ui,sans-serif;color:#FF6B6B">No progress · still 7 days</p></div>
<div style="display:flex;gap:4px">{steps2}</div></div>
<div style="display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.06);border-radius:16px;padding:10px 14px">
<span style="font-size:24px">🔒</span><div><p style="margin:0;font:600 14px -apple-system,system-ui,sans-serif;color:#fff">Missed: hair starts growing back</p>
<p style="margin:2px 0 0;font:500 12px -apple-system,system-ui,sans-serif;color:#B9BEC8">Back on offer today if all 5 get done</p></div></div>
<div style="display:flex;gap:10px">
<div style="flex:1;height:50px;border-radius:25px;background:#FF8A5B;display:flex;align-items:center;justify-content:center;font:700 16px -apple-system,system-ui,sans-serif;color:#1E1C33">Nudge John 👉</div>
<div style="width:96px;height:50px;border-radius:25px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font:600 16px -apple-system,system-ui,sans-serif;color:#fff">OK</div></div>
</div></div>'''
close_phone = phone_wrap(close_inner)
seq = [("1", "Last task done", "Whoever finishes the 5th task triggers it for the whole group; everyone else sees it the next time they open the app."),
       ("2", "Boom", "Confetti and a sound; Gary does the celebrate pose."),
       ("3", "Compare", "Always against the start, never yesterday: day 0 vs today, so the gap gets bigger and more satisfying every day."),
       ("4", "Count up", "Totals since the start count in one by one: fitness, flies, room, then today's points."),
       ("5", "Progress", "The bar to normal fills its next segment; the streak flame grows."),
       ("6", "Tease", "Tomorrow's change is shown locked, so there's a reason to come back."),
       ("7", "Share", "One tap makes a before/after card for Instagram or WhatsApp.")]
seq_html = "".join(f'<div style="display:flex;gap:14px"><div style="width:30px;height:30px;border-radius:15px;background:#7FD39B;color:#1E1C33;{F};font-weight:700;display:flex;align-items:center;justify-content:center;flex:none">{n}</div>'
                   f'<div><p style="margin:0;{F};font-weight:600;font-size:18px;color:#F4F5F7">{t}</p><p style="margin:2px 0 0;font-size:14px;color:#C9CDD6">{s}</p></div></div>' for n, t, s in seq)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 10 · Day complete</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:1080px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:28px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Design 10 · Day complete</h1>
<p style="margin:0;{F};font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
<div style="display:flex;gap:44px;align-items:flex-start;padding-left:14px">
<div style="display:flex;flex-direction:column;align-items:center;gap:14px">{phone}<p style="margin:12px 0 0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:18px;color:#F4F5F7">All 5 done</p></div>
<div style="display:flex;flex-direction:column;align-items:center;gap:14px">{close_phone}<p style="margin:12px 0 0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:18px;color:#F4F5F7">Missed one (next morning)</p></div>
<div style="display:flex;flex-direction:column;gap:14px;max-width:300px;padding-top:10px">
<p style="margin:0;{F};font-weight:600;font-size:22px;color:#F4F5F7">The moment, in order (about 6 s)</p>
{seq_html}
<p style="margin:8px 0 0;font-size:14px;color:#C9CDD6"><b style="color:#FF8A5B">Missed day:</b> no confetti, Gary stays put and names who skipped; the missed change stays locked; one tap nudges them.</p>
<p style="margin:0;font-size:14px;color:#C9CDD6">Colours here are placeholders until the brand step.</p>
</div></div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1080}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/DayComplete.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["DayComplete.dc.html"] = {"x": 5280, "y": 5460, "w": 1240, "h": 1080, "title": "Design 10 · Day complete"}
if "DayComplete.dc.html" not in c["order"]: c["order"].append("DayComplete.dc.html")
c["launch"] = {"view": "focused", "file": "DayComplete.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print("ok")
