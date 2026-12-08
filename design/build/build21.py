import json
from props import GAMES, svg
F = "font-family:Fredoka,system-ui,sans-serif;font-weight:600"
n = 0
out = ""
for title, sub, items in GAMES:
    cells = ""
    for lab, fn in items:
        n += 1
        cells += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px;background:#353942;border-radius:16px;padding:12px 6px">'
                  f'{svg(fn, f"pr{n}", lab)}<p style="margin:0;font-size:13px;color:#C9CDD6">{lab}</p></div>')
    out += (f'<div style="display:flex;flex-direction:column;gap:10px"><div><h2 style="margin:0;{F};font-size:24px;color:#F4F5F7">{title}</h2>'
            f'<p style="margin:2px 0 0;font-size:14px;color:#C9CDD6">{sub}</p></div>'
            f'<div style="display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:12px">{cells}</div></div>')
rules = ["Every game takes 20 to 40 seconds and plays one-handed.",
         "Content rotates daily (foods, questions, exercises), so the same game never repeats exactly.",
         "Each member gets different quiz questions, so nobody copies the group chat.",
         "A bad score still completes the task (Gary still eats); it just earns fewer points.",
         "A perfect score earns bonus points (+50%) and a small sparkle on Gary for the day.",
         "No age settings: maths and general questions anyone can answer."]
rule_html = "".join(f'<li style="margin:0 0 6px">{r}</li>' for r in rules)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 8 · Mini-game props</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:1300px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-size:40px;line-height:1.05;color:#F4F5F7">Design 8 · Mini-game props</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{out}
<div style="background:#353942;border-radius:14px;padding:16px 20px">
<p style="margin:0 0 8px;{F};font-size:19px;color:#F4F5F7">Rules</p>
<ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.35;color:#F4F5F7">{rule_html}</ul></div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1300}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Props.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Props.dc.html"] = {"x": 5280, "y": 2400, "w": 1240, "h": 1300, "title": "Design 8 · Mini-game props"}
if "Props.dc.html" not in c["order"]: c["order"].append("Props.dc.html")
c["launch"] = {"view": "focused", "file": "Props.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print("ok")
