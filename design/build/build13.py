import json
from studio2 import avatar, svg
H2 = 'margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7'
ROWS = [("hunger", "Hunger only", "Pale and sallow, sunken cheeks, dark eye sockets, slimmer body, rumbling stomach, pleading open mouth and drool."),
        ("hygiene", "Hygiene only", "Greasy hair, then grey, thinning and bald with long white sides. Acne, stubble, yellow then missing teeth, sweat patches, stains, flies and stink."),
        ("brain", "Brain only", "Droopy lids, then crossed eyes, wonky brows, slack open mouth and drool. Teeth stay white, body unchanged."),
        ("fitness", "Fitness only", "Belly grows out of the clothes, double chin, wider face, hunch. Face otherwise healthy."),
        ("all", "All four together", "Everything stacks. This is how every Gary is born: rock bottom at day 0.")]
DAYS = [0, 3, 6, 10]
rows = ""
for r, (key, title, desc) in enumerate(ROWS):
    cells = ""
    for c, dd in enumerate(DAYS):
        v = 1 - dd / 10
        nd = {k: (v if (key == "all" or k == key) else 0) for k in ("hunger", "hygiene", "brain", "fitness")}
        inner, defs = avatar("m", -v if v else 0, f"nd{r}{c}", needs=nd)
        cells += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{svg(inner, defs, f"{title}, day {dd}", 110)}'
                  f'<p style="margin:0;font-size:13px;color:#C9CDD6">Day {dd}</p></div>')
    rows += (f'<div style="display:grid;grid-template-columns:260px minmax(0,1fr);gap:24px;align-items:center;padding:12px 16px;background:#353943;border-radius:18px">'
             f'<div style="display:flex;flex-direction:column;gap:8px"><h2 style="{H2}">{title}</h2><p style="margin:0;font-size:14px;line-height:1.45;color:#C9CDD6">{desc}</p></div>'
             f'<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px">{cells}</div></div>')
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grumani each need on its own</title>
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
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Design 1 · Each need on its own</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
<p style="margin:0;font-size:15px;color:#C9CDD6">Gary is born with all four at rock bottom and each need recovers on its own track (day 0 left, day 10 normal right). If a group keeps missing one task, only that need slides back. If hunger and fitness are both neglected, the body follows fitness (fat) and hunger shows on the face.</p>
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
open("project/Needs.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Needs.dc.html"] = {"x": 2640, "y": 5700, "w": 1240, "h": 1520, "title": "Design 1 · Each need on its own"}
if "Needs.dc.html" not in c["order"]: c["order"].append("Needs.dc.html")
c["launch"] = {"view": "focused", "file": "Needs.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1, ensure_ascii=False)
print(len(html))
