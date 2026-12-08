import json, re
from studio2 import avatar, svg
from recovery import DAYS
F = "font-family:Fredoka,system-ui,sans-serif"
MOODS = [("Happy", "#7FD39B", "All 5 done"), ("Smug", "#F2C14E", "Perfect score or streak"), ("Starving", "#FF8A5B", "Not fed yet"),
         ("Disgusted", "#A6C36F", "Not washed or tidied"), ("Sleepy", "#78B8F0", "Brain or fitness not done"), ("Angry", "#FF6B6B", "Missed the 9pm deadline"),
         ("Sad", "#B9A3E8", "Slipped back"), ("Confused", "#C9CDD6", "Wrong quiz answer")]
_, _, (h, y, b, f), fx = DAYS[0]
def crop(s_, vb, w):
    return re.sub(r'viewBox="[^"]+" width="\d+" height="\d+"', f'viewBox="{vb}" width="{w}" height="{round(w*float(vb.split()[3])/float(vb.split()[2]))}"', s_, count=1)
def card(i, name, col, when):
    d0 = svg(*avatar("m", -1, f"mo0{i}", needs={"hunger": h, "hygiene": y, "brain": b, "fitness": f}, fx=fx, expr=name), f"Gary day 0 {name}", 134)
    d15 = svg(*avatar("m", .25, f"mo15{i}", expr=name), f"Gary day 15 {name}", 134)
    a0 = avatar("m", -1, f"mf0{i}", needs={"hunger": h, "hygiene": y, "brain": b, "fitness": f}, fx=fx, expr=name)
    a15 = avatar("m", .25, f"mf15{i}", expr=name)
    f0 = crop(svg(*a0, f"Gary day 0 {name} face", 134), "40 115 220 220", 134)
    f15 = crop(svg(*a15, f"Gary day 15 {name} face", 134), "70 110 160 160", 134)
    lab = lambda t: f'<p style="margin:4px 0 0;font:600 12px Inter,system-ui;color:#B9BEC8;text-align:center">{t}</p>'
    return (f'<div style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-top:5px solid {col};border-radius:20px;padding:12px 12px 14px">'
            f'<p style="margin:0;{F};font-weight:600;font-size:21px;color:#F4F5F7">{name}</p><p style="margin:2px 0 10px;font-size:13px;color:#C9CDD6">{when}</p>'
            f'<div style="display:flex;gap:8px;justify-content:center"><div>{f0}<div style="height:8px"></div>{d0}{lab("Day 0")}</div><div>{f15}<div style="height:8px"></div>{d15}{lab("Day 15")}</div></div></div>')
cards = "".join(card(i, *m) for i, m in enumerate(MOODS))
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 14 · Moods on Gary, day 0 and day 15</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div id="b" style="width:1240px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:22px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Design 14 · Moods on Gary, day 0 and day 15</h1>
<p style="margin:0;{F};font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p></div>
<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px">{cards}</div>
<p style="margin:0;font-size:14px;color:#C9CDD6">The mood only changes the eyes, brows and mouth. Everything that shows Gary's state (flies, skin, hair, fitness level, room) stays exactly as it is for that day.</p>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":HH}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/MoodsGary.dc.html", "w").write(html)
