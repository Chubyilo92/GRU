import json
from studio2 import avatar, svg
from recovery import DAYS, KG, FLIES
from gen import sparkle
F = "font-family:Fredoka,system-ui,sans-serif;font-weight:600"
def pic(day, needs, fx, key, extra="", w=170):
    inner, defs = avatar("m", -1 if needs else 0, key, needs=needs, fx=fx)
    return svg(inner + extra, defs, f"Gary day {day}", w)
cells = ""
for day, lab, (h, y, b, f), fx in DAYS:
    needs = None if day == 10 else {"hunger": h, "hygiene": y, "brain": b, "fitness": f}
    ring = "outline:3px solid #7FD39B;outline-offset:4px;border-radius:12px;" if day == 10 else ""
    cells += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">'
              f'<div style="{ring}">{pic(day, needs, fx, f"bn{day}")}</div>'
              f'<p style="margin:0;{F};font-size:18px;color:#F4F5F7">Day {day}</p>'
              f'<p style="margin:0;font-size:13px;color:#C9CDD6;text-align:center;max-width:170px">{lab}</p>'
              f'<p style="margin:0;font-size:12px;color:#7FD39B">Fitness {day*10}% · {FLIES[day]} flies</p></div>')
_, _, (h, y, b, f), fx3 = DAYS[3]
n3 = {"hunger": h, "hygiene": y, "brain": b, "fitness": f}
before = pic(3, n3, {"stink": True, "flies": 6, "acne": .5}, "wb", w=220)
shine = "".join(sparkle(x, yy, 9, "#FFFFFF") for x, yy in ((60, 120), (240, 90), (250, 300), (50, 330)))
after = pic(3, n3, {"stink": False, "flies": 0, "acne": .5, "washed": True}, "wa", shine, w=220)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 9 · Back to normal in 10 days</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:1560px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-size:40px;line-height:1.05;color:#F4F5F7">Design 9 · Back to normal in 10 days</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
<p style="margin:0;font-size:16px;color:#C9CDD6;max-width:1000px">Every full-care day unlocks one visible change overnight, shown on a reveal card each morning. Days with missed tasks don't move him forward.</p>
<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:20px 16px">{cells}</div>
<div><h2 style="margin:0;{F};font-size:24px;color:#F4F5F7">Instant vs overnight: washing on day 3</h2>
<p style="margin:4px 0 0;font-size:14px;color:#C9CDD6">The moment Mark washes him, flies, smell and grime go for the day. The deeper damage (acne, hair, teeth) only heals overnight, one step a day.</p></div>
<div style="display:flex;align-items:center;gap:36px">
<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{before}<p style="margin:0;{F};font-size:17px;color:#F4F5F7">Day 3, before the wash</p></div>
<p style="margin:0;{F};font-size:40px;color:#7FD39B">&rarr;</p>
<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{after}<p style="margin:0;{F};font-size:17px;color:#F4F5F7">Seconds later: “Mark washed me 🧼”</p></div>
<div style="background:#353942;border-radius:14px;padding:18px 20px;max-width:380px">
<p style="margin:0 0 8px;{F};font-size:19px;color:#7FD39B">Feedback at three speeds</p>
<ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.4;color:#F4F5F7">
<li style="margin:0 0 6px"><b>Each task:</b> its surface problems clear instantly, and the goal bar fills one segment (5 a day).</li>
<li style="margin:0 0 6px"><b>Each full day:</b> one deeper fix overnight, revealed in the morning.</li>
<li><b>Milestones:</b> normal on day 10, then glow-up steps to the goal on day 30.</li></ul></div>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1560}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Recovery.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Recovery.dc.html"] = {"x": 5280, "y": 3800, "w": 1240, "h": 1560, "title": "Design 9 · Back to normal in 10 days"}
if "Recovery.dc.html" not in c["order"]: c["order"].append("Recovery.dc.html")
c["launch"] = {"view": "focused", "file": "Recovery.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print("ok")
