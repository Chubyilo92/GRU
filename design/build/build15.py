import json
from studio2 import avatar, svg
from base import TONES
H2 = 'margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:20px;color:#F4F5F7'
STATES = [("All four · day 0, born at rock bottom", {"hunger": 1, "hygiene": 1, "brain": 1, "fitness": 1}, -1), ("Hunger only at rock bottom", {"hunger": 1}, -1), ("Hygiene only at rock bottom", {"hygiene": 1}, -1), ("Day 10 · normal", None, 0), ("Day 30 · glow-up goal", None, 1)]
rows = ""
for r, (title, nd, lv) in enumerate(STATES):
    cells = ""
    for t in range(8):
        g = "mf"[t % 2]
        if nd is None:
            inner, defs = avatar(g, lv, f"tn{r}{t}", tone=t)
        else:
            full = {k: nd.get(k, 0) for k in ("hunger", "hygiene", "brain", "fitness")}
            inner, defs = avatar(g, lv, f"tn{r}{t}", needs=full, tone=t)
        cells += f'<div style="display:flex;justify-content:center">{svg(inner, defs, f"{title}, {TONES[t][0]} skin", 104)}</div>'
    rows += (f'<div style="display:flex;flex-direction:column;gap:8px"><h2 style="{H2}">{title}</h2>'
             f'<div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:12px">{cells}</div></div>')
head = "".join(f'<p style="margin:0;text-align:center;font-size:13px;color:#C9CDD6">{i+1} · {n}</p>' for i, (n, _) in enumerate(TONES))
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grumani rock bottom to goal on every skin tone</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>
body{{margin:0}}
a{{color:#ccc}}a:hover{{color:#fff}}
</style>
</helmet>
<div style="width:1240px;height:1520px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:18px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Design 3 · Rock bottom to goal on every skin tone</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
<p style="margin:0;font-size:15px;line-height:1.45;color:#C9CDD6">Rules: sickness keeps each skin&#39;s own darkness and only shifts it ashy and olive, so darker tones never turn grey or lighter. Acne on darker skin is drawn as raised plum bumps with light heads. Hollow cheeks, eye bags and blush use deeper shades on darker tones. The glow-up adds a warm sheen to every tone.</p>
<div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:12px">{head}</div>
{rows}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1520}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/SkinNeglect.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["SkinNeglect.dc.html"] = {"x": 0, "y": 9600, "w": 1240, "h": 1520, "title": "Design 3 · Rock bottom to goal on every skin tone"}
if "SkinNeglect.dc.html" not in c["order"]: c["order"].append("SkinNeglect.dc.html")
c["launch"] = {"view": "focused", "file": "SkinNeglect.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1, ensure_ascii=False)
print(len(html))
