import json
from extras import head3, svg
F = "font-family:Fredoka,system-ui,sans-serif"
MOODS = [
 ("Happy", "#7FD39B", "All 5 tasks done today", ["Fed, washed, smart and sweaty. Who even am I?", "Sara fed me, Mark washed me. I'm thriving."]),
 ("Smug", "#F2C14E", "Perfect score, or a 5-day streak", ["Perfect score. I'm basically a genius now.", "7 days in a row. Other Grumanis wish."]),
 ("Starving", "#FF8A5B", "Not fed yet", ["John, I've been staring at the fridge since 7am.", "My stomach is louder than this group chat."]),
 ("Disgusted", "#A6C36F", "Not washed, or room not tidied", ["Even the flies want me to shower, Mark.", "My room has its own ecosystem now, Sara."]),
 ("Sleepy", "#78B8F0", "Brain or fitness not done", ["Brain's on airplane mode. Quiz me, John.", "My legs haven't moved since Tuesday."]),
 ("Angry", "#FF6B6B", "A task missed the 9pm deadline", ["Mark skipped my gym. I'll remember this, Mark.", "Sara skipped my dinner, John skipped my shower. Group project, nobody joined."]),
 ("Sad", "#B9A3E8", "Slipped back a step", ["I went backwards today. Love that for me.", "4 of you ghosted me today."]),
 ("Confused", "#C9CDD6", "Wrong quiz answer (a few seconds)", ["Wait… 7 times 8 isn't 54?", "That's not how the Romans did it?"]),
]
def card(i, name, col, when, lines):
    face = svg(*head3("m", 3, f"md{i}", style="Fluffy curtain", hcol=1, expr=name), f"Gary {name}", 118)
    bub = "".join(f'<div style="background:#fff;border-radius:16px 16px 16px 4px;padding:8px 11px;font:600 13px/1.35 -apple-system,system-ui,sans-serif;color:#1E1C33">“{l}”</div>' for l in lines)
    return (f'<div style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-top:5px solid {col};border-radius:20px;padding:14px 14px 16px;display:flex;flex-direction:column;gap:9px">'
            f'<div style="display:flex;align-items:center;gap:10px"><div style="flex:none;width:118px">{face}</div><div><p style="margin:0;{F};font-weight:600;font-size:21px;color:#F4F5F7">{name}</p>'
            f'<p style="margin:3px 0 0;font-size:13px;line-height:1.35;color:#C9CDD6">{when}</p></div></div>{bub}</div>')
cards = "".join(card(i, *m) for i, m in enumerate(MOODS))
rules = ["<b>One mood at a time.</b> If several apply, the first in this order wins: Angry, Sad, Starving, Disgusted, Sleepy, Confused, Smug, Happy.",
         "<b>Moods follow tasks.</b> Doing a task changes the mood at once; the next unmet need takes over.",
         "<b>Names:</b> everyone who missed, a different joke each, up to 3 names, then “4 of you”. Away members are never named.",
         "<b>Tone:</b> funny and savage, aimed at the skip, never at the person's looks, body, intelligence or family. Body wording is “fitness level”.",
         "<b>Lines rotate:</b> a big pool per mood; the same line never shows twice in a row in a group.",
         "<b>Where the line shows:</b> home screen bubble, the widget (short version) and the group's push notifications."]
rl = "".join(f'<p style="margin:0;font-size:14px;line-height:1.45;color:#D5D8DF">{r}</p>' for r in rules)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 13 · Moods and speech lines</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}} b{{color:#F4F5F7}}</style>
</helmet>
<div style="width:1240px;height:1000px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:22px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Design 13 · Moods and speech lines</h1>
<p style="margin:0;{F};font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p></div>
<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;align-items:start">{cards}</div>
<div style="background:rgba(255,255,255,.04);border-radius:20px;padding:18px 22px;display:grid;grid-template-columns:1fr 1fr;gap:10px 32px">{rl}</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1000}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Moods.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Moods.dc.html"] = {"x": 9240, "y": 5460, "w": 1240, "h": 1000, "title": "Design 13 · Moods and speech lines"}
if "Moods.dc.html" not in c["order"]: c["order"].append("Moods.dc.html")
c["launch"] = {"view": "focused", "file": "Moods.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print("ok")
