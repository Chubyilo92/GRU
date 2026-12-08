import json, re
from hairkit import head2, svg as hsvg, MALE, FEMALE, ALL, HAIR_COLS, EYE_COLS
from base import TONES
H2 = 'margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7'
SUB = 'font-family:Inter,system-ui,sans-serif;font-weight:400;font-size:14px;color:#9EA3AD'
def cell(svgm, label):
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{svgm}'
            f'<p style="margin:0;font-size:13px;color:#E2E5EB;text-align:center">{label}</p></div>')
def row(title, sub, cells, n=8):
    return (f'<div style="display:flex;flex-direction:column;gap:10px"><h2 style="{H2}">{title} <span style="{SUB}">{sub}</span></h2>'
            f'<div style="display:grid;grid-template-columns:repeat({n},minmax(0,1fr));gap:18px">{cells}</div></div>')
rows = ""
spec = [("Male", "8 styles, male base", "m", MALE, 3, 1, 1),
        ("Female", "8 styles, female base", "f", FEMALE, 1, 2, 1),
        ("Neither", "all 16 styles (1 to 8)", "n", ALL[:8], 6, 0, 9),
        ("", "", "n", ALL[8:], 4, 6, 9)]
for title, sub, g, styles, ti, hcol, start in spec:
    cells = ""
    for i, st in enumerate(styles):
        inner, defs = head2(g, ti, f"hr{g}{start}{i}", st, hcol=hcol)
        cells += cell(hsvg(inner, defs, f"{st} hair", 130), f"{(start if title!='Neither' and title else (1 if title=='Neither' else 9))+i if False else ''}{st}")
    if title == "" :
        rows += (f'<div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:18px;margin-top:-10px">{cells}</div>')
    else:
        rows += row(title, sub, cells)
cells = ""
for i, (cn, _) in enumerate(HAIR_COLS):
    inner, defs = head2("f", 2, f"hc{i}", "Long waves", hcol=i)
    cells += cell(hsvg(inner, defs, f"{cn} hair", 130), cn)
rows += row("Hair colours", "8 colours, any style", cells)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grumani step 3 hair</title>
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
<div style="width:1240px;height:1480px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Step 3 · Hair</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{rows}
<p style="margin:0;font-size:13px;color:#9EA3AD">Brows follow the hair colour. Every style goes greasy, grey and thin under neglect, ending bald with long white sides at day 30.</p>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1480}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Hair.dc.html", "w").write(html)
print("hair", len(html))

# ---- eye colour row on the face board ----
from facekit import svg as fsvg
cells = ""
for i, (cn, _) in enumerate(EYE_COLS):
    inner, defs = head2("n", 1, f"ec{i}", "Pixie", hcol=1, ecol=i)
    cells += cell(fsvg(inner, defs, f"{cn} eyes", 150), f"{i+1} · {cn}")
eyerow = row("Eye colours", "6 options, shown on the neither base, Fair skin", cells, 6)
f = open("project/Faces.dc.html").read()
marker = '<p style="margin:0;font-size:13px;color:#9EA3AD">Every option works'
assert marker in f
f = f.replace(marker, eyerow + "\n" + marker, 1)
f = f.replace("Eye colour, lip colour and brow colour are separate pickers, added in the builder.", "Lip colour is a separate picker. Brow colour follows the hair colour.")
f = f.replace("height:1300px", "height:1560px").replace('"height":1300', '"height":1560')
open("project/Faces.dc.html", "w").write(f)
c = json.load(open("project/canvas.json"))
c["boards"]["Faces.dc.html"]["h"] = 1560
c["boards"]["Hair.dc.html"] = {"x": 0, "y": 3700, "w": 1240, "h": 1480, "title": "Step 3 · Hair"}
if "Hair.dc.html" not in c["order"]: c["order"].append("Hair.dc.html")
c["launch"] = {"view": "focused", "file": "Hair.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print("faces", len(f))
