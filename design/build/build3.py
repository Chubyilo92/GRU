import json
from studio import avatar, svg
bubble = ("display:flex;align-items:center;box-sizing:border-box;min-height:62px;width:100%;"
          "background:#fff;border-radius:18px;padding:10px 14px;font-size:14px;line-height:1.35;color:#1b1b22")
cards = [("m", False, "Fed, washed and quizzed. Marco, you&#39;re my favourite.", "Gary, looked after"),
         ("f", False, "Clean, clever and glowing. Thank you, Sofia.", "Gina, looked after"),
         ("m", True, "Marco hasn&#39;t washed me in 3 days. He&#39;s posted 4 stories though.", "Gary, 3 days neglected"),
         ("f", True, "Day 3 without a quiz. What&#39;s 2+2? Fish?", "Gina, 3 days neglected")]
panels = ""
for i, (g, r, line, label) in enumerate(cards):
    inner, defs = avatar(g, r, f"e{i}")
    panels += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px 16px;background:rgba(255,255,255,.45);border-radius:28px">'
               f'<p style="margin:0;{bubble}">{line}</p>{svg(inner, defs, label, 220)}'
               f'<p style="margin:0;font-size:15px;font-weight:600;color:#1C2230">{label}</p></div>')
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grumani studio 3D look</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>
body{{margin:0}}
a{{color:#444}}a:hover{{color:#111}}
</style>
</helmet>
<div style="width:1240px;height:790px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:20px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">E · Studio 3D</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px">
{panels}
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":790}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Studio.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Studio.dc.html"] = {"x": 1320, "y": 0, "w": 1240, "h": 790, "title": "E · Studio 3D"}
if "Studio.dc.html" not in c["order"]: c["order"].append("Studio.dc.html")
c["launch"] = {"view": "focused", "file": "Studio.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print(len(html))
