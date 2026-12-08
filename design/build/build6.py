import json
from facekit import head, svg, ROWS
from base import TONES
gname = {"m": "male", "f": "female", "n": "neither"}
rows = ""
for name, opts, key, g, ti in ROWS:
    cells = ""
    for i, on in enumerate(opts):
        inner, defs = head(g, ti, f"fk{key}{i}", **{key: i})
        cells += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{svg(inner, defs, f"{name}: {on}", 150)}'
                  f'<p style="margin:0;font-size:14px;color:#E2E5EB">{i+1} · {on}</p></div>')
    rows += (f'<div style="display:flex;flex-direction:column;gap:10px"><h2 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7">{name}'
             f' <span style="font-family:Inter,system-ui,sans-serif;font-weight:400;font-size:14px;color:#9EA3AD">shown on the {gname[g]} base, {TONES[ti][0]} skin</span></h2>'
             f'<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:24px">{cells}</div></div>')
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grumani step 2 face parts</title>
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
<div style="width:1240px;height:1300px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Step 2 · Face parts</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{rows}
<p style="margin:0;font-size:13px;color:#9EA3AD">Every option works on all three bases and all 8 skin tones. Eye colour, lip colour and brow colour are separate pickers, added in the builder.</p>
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
open("project/Faces.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Faces.dc.html"] = {"x": 1320, "y": 2030, "w": 1240, "h": 1300, "title": "Step 2 · Face parts"}
if "Faces.dc.html" not in c["order"]: c["order"].append("Faces.dc.html")
c["launch"] = {"view": "focused", "file": "Faces.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print(len(html))
