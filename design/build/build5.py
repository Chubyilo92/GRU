import json
from base import base, svg, TONES
rows = ""
for g, title in (("m", "Male"), ("f", "Female"), ("n", "Neither")):
    cells = ""
    for i, (tn, _) in enumerate(TONES):
        inner, defs = base(g, i, f"bb{g}{i}")
        cells += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{svg(inner, defs, f"{title} base, {tn} skin", 120)}'
                  f'<p style="margin:0;font-size:13px;color:#C9CDD6">{i+1} · {tn}</p></div>')
    rows += (f'<div style="display:flex;flex-direction:column;gap:10px"><h2 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7">{title}</h2>'
             f'<div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:20px">{cells}</div></div>')
rules = [
    ("Proportions", "Head about a quarter of total height. V-shaped face on the built look (normal from day 10). Slim body. Every part lines up to the same fixed points: eyes, mouth, shoulders, waist, hem."),
    ("Light", "From the top left. Shadow side on the right. Soft, blurred shading, no hard cel shading."),
    ("Edges", "No black outlines. Edges come from a darker shade of the same colour."),
    ("Skin", "Each tone has 4 shades: highlight, base, shadow, deep. Darker tones get warm bronze highlights, never white, so they never look grey."),
    ("Eyes", "Large almond shape, two highlights, a darker upper lash line. Female base adds a small wing."),
    ("Scene", "Grey studio backdrop with a floor line and a soft shadow under the feet."),
]
rules_html = "".join(f'<div style="display:flex;flex-direction:column;gap:4px"><p style="margin:0;font-weight:600;font-size:15px;color:#F4F5F7">{a}</p><p style="margin:0;font-size:14px;line-height:1.45;color:#C9CDD6">{b}</p></div>' for a, b in rules)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grumani step 1 base bodies</title>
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
<div style="width:1240px;height:1360px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Step 1 · Base bodies</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{rows}
<div style="display:flex;flex-direction:column;gap:14px;padding-top:8px;border-top:1px solid #4A4E58">
<h2 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7">Style rules every part follows</h2>
<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 28px">{rules_html}</div>
<p style="margin:0;font-size:13px;color:#9EA3AD">The short dark hair and grey tee are placeholders. Hair options come in step 3, outfits in step 4.</p>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1360}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Bases.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Bases.dc.html"] = {"x": 0, "y": 2030, "w": 1240, "h": 1360, "title": "Step 1 · Base bodies"}
if "Bases.dc.html" not in c["order"]: c["order"].append("Bases.dc.html")
c["launch"] = {"view": "focused", "file": "Bases.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print(len(html))
