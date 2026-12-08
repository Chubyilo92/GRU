import json
from outfit import dress
from extras import svg as vsvg
from colours import PALETTE, METALS
from hairkit import HAIR_COLS
F = "font-family:Fredoka,system-ui,sans-serif;font-weight:600"
n = 0
def pic(w, vb, label, **kw):
    global n; n += 1
    inner, defs = dress(s=f"cv{n}", **kw)
    return vsvg(inner, defs, label, w, vb)
def cell(svg_, lab):
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{svg_}'
            f'<p style="margin:0;font-size:12px;color:#C9CDD6">{lab}</p></div>')
def group(title, sub, cells, cols):
    return (f'<div style="display:flex;flex-direction:column;gap:10px"><div><h2 style="margin:0;{F};font-size:22px;color:#F4F5F7">{title}</h2>'
            f'<p style="margin:2px 0 0;font-size:14px;color:#C9CDD6">{sub}</p></div>'
            f'<div style="display:grid;grid-template-columns:repeat({cols},minmax(0,1fr));gap:12px">{cells}</div></div>')
sw = "".join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px"><div style="width:56px;height:56px;border-radius:14px;background:{c}"></div>'
             f'<p style="margin:0;font-size:12px;color:#C9CDD6">{nm}</p></div>' for nm, c in PALETTE + METALS)
out = group("Palette", "10 colours for every clothing item and hat, 3 metals for jewellery", sw, 13)
out += group("Tops", "Puffer jacket shown; every top works the same way",
             "".join(cell(pic(98, "40 10 220 440", nm, g="m", ti=(i * 3) % 8, top="Puffer jacket", top_c=c, bottom="Dark jeans"), nm) for i, (nm, c) in enumerate(PALETTE)), 10)
out += group("Bottoms", "Joggers shown",
             "".join(cell(pic(98, "40 360 220 280", nm, g="f", ti=1, top="White tee", bottom="Joggers", bottom_c=c), nm) for nm, c in PALETTE), 10)
out += group("Shoes", "High-tops shown",
             "".join(cell(pic(98, "70 540 160 100", nm, g="m", ti=2, shoes="High-tops", shoes_c=c), nm) for nm, c in PALETTE), 10)
out += group("Hats", "Cap and bucket hat shown",
             "".join(cell(pic(98, "40 10 220 260", nm, g="mfn"[i % 3], ti=(i * 2) % 8, hat="Cap" if i < 5 else "Bucket hat", hat_c=c), nm) for i, (nm, c) in enumerate(PALETTE)), 10)
acc = "".join(cell(pic(98, "40 10 220 400", f"Chain · {nm}", g="m", ti=6, top="Tank top", acc="Gold chain", acc_c=c), f"Chain · {nm}") for nm, c in METALS)
acc += "".join(cell(pic(98, "40 10 220 260", f"Hoops · {nm}", g="f", ti=3, style="Top bun", acc="Hoops", acc_c=c), f"Hoops · {nm}") for nm, c in METALS)
acc += "".join(cell(pic(98, "40 10 220 260", f"Headphones · {nm}", g="n", ti=5, style="Curly top", acc="Headphones", acc_c=c), f"Headphones · {nm}") for nm, c in (PALETTE[0], PALETTE[4], PALETTE[5], PALETTE[6]))
out += group("Accessories", "Jewellery in metals; glasses, headphones and watch straps in the palette", acc, 10)
fun = "".join(cell(pic(98, "40 10 220 300", HAIR_COLS[k][0], g="fmf"[i % 3], ti=(i * 3 + 1) % 8,
                       style=["Long waves", "Quiff", "Space buns", "Curly top", "Wolf cut"][i], hcol=k), HAIR_COLS[k][0]) for i, k in enumerate(range(8, 13)))
out += group("Fun hair colours", "5 added to the 8 natural ones (13 in total); brows stay natural brown", fun, 10)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 6 · Colours</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:2000px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:26px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-size:40px;line-height:1.05;color:#F4F5F7">Design 6 · Colours</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{out}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":2000}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Colours.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Colours.dc.html"] = {"x": 3960, "y": 3100, "w": 1240, "h": 2000, "title": "Design 6 · Colours"}
if "Colours.dc.html" not in c["order"]: c["order"].append("Colours.dc.html")
c["launch"] = {"view": "focused", "file": "Colours.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print("ok", len(html))
