import json
from poses import pose
from studio2 import svg
F = "font-family:Fredoka,system-ui,sans-serif;font-weight:600"
SPEC = [
    ("idle", "Idle", "Always, between actions", "Breathes, blinks every 3 to 5 s, shifts weight, glances around. Rock bottom: flies circle, he scratches."),
    ("wave", "Wave", "You open the app", "Waves at whoever opened it; 1.5 s."),
    ("eat", "Eat", "Hunger task done", "3 bites, cheeks puff, chews, a crumb falls; 2.5 s."),
    ("shower", "Shower", "Hygiene task done", "Water falls, scrubs hair, foam builds then rinses off; grime fades; 3 s."),
    ("quiz", "Think", "Brain task (quiz/maths)", "Hand on chin while you answer; right: lights up and nods; wrong: confused face."),
    ("gym", "Curls", "Fitness mini-game", "One rep per tap or swipe in the game; strains, then grins."),
    ("tidy", "Tidy", "Room task done", "Picks rubbish up and bags it; room clears behind him; 2 s."),
    ("reveal", "Ta-da", "Birth reveal", "Spins in, lands at rock bottom, “ta-da” with confetti; the goal picture slides in beside him."),
    ("celebrate", "Celebrate", "Streaks, normal reached, goal reached", "Jumps with arms up, confetti, the aura flashes."),
    ("slump", "Slump", "Rock bottom / heavy neglect", "Head down, sighs, flies; looks up sadly when you open the app."),
]
def cell(i, name, g, lvl, lab, w=190):
    inner, defs = pose(g, lvl, f"ps{i}", name)
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{svg(inner, defs, lab, w)}'
            f'<p style="margin:0;{F};font-size:16px;color:#F4F5F7">{lab}</p></div>')
row1 = "".join(cell(i, k, "m" if i % 2 == 0 else "f", .3 if k != "slump" else -1, lab) for i, (k, lab, _, _) in enumerate(SPEC))
row2 = "".join(cell(20 + i, k, "m" if i % 2 else "f", -1, f"{lab} · rock bottom") for i, (k, lab) in enumerate((("eat", "Eat"), ("shower", "Shower"), ("quiz", "Think"), ("gym", "Curls"), ("tidy", "Tidy"))))
rows = "".join(f'<tr><td style="padding:8px 12px;{F};font-size:16px;color:#7FD39B;white-space:nowrap">{lab}</td>'
               f'<td style="padding:8px 12px;font-size:14px;color:#F4F5F7;white-space:nowrap">{when}</td>'
               f'<td style="padding:8px 12px;font-size:14px;color:#C9CDD6">{how}</td></tr>' for _, lab, when, how in SPEC)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 7 · Poses and animations</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:2280px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-size:40px;line-height:1.05;color:#F4F5F7">Design 7 · Poses and animations</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
<p style="margin:0;font-size:16px;color:#C9CDD6;max-width:1000px">Key poses. Arms have a shoulder, elbow and wrist, so the app animates between these poses smoothly, and every pose works on any body, outfit and state.</p>
<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:18px">{row1}</div>
<div><h2 style="margin:0;{F};font-size:22px;color:#F4F5F7">Same poses at rock bottom</h2>
<p style="margin:4px 0 0;font-size:14px;color:#C9CDD6">The action is the same; the state of him is what makes it funny.</p></div>
<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:18px">{row2}</div>
<div style="background:#353942;border-radius:14px;padding:10px 8px">
<table style="border-collapse:collapse;width:100%">{rows}</table></div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":2280}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Poses.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Poses.dc.html"] = {"x": 5280, "y": 0, "w": 1240, "h": 2280, "title": "Design 7 · Poses and animations"}
if "Poses.dc.html" not in c["order"]: c["order"].append("Poses.dc.html")
c["launch"] = {"view": "focused", "file": "Poses.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print("ok", len(html))
