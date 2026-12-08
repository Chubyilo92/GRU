import json
from outfit import dress, svg, TOPS, BOTTOMS, SHOES
H2 = 'margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7'
SUB = 'font-family:Inter,system-ui,sans-serif;font-weight:400;font-size:14px;color:#9EA3AD'
NOTES = {
 "White tee": "sweat patches, yellow collar, ketchup, hole", "Graphic tee": "sweat patches, ketchup, hole",
 "Tank top": "deodorant marks, crumbs, stretched hem", "Hoodie": "grimy cuffs, pocket stains, chewed strings, pilling, elbow hole",
 "Zip hoodie": "grimy cuffs, stains, pilling, elbow hole", "Puffer vest": "mud, rips with feathers poking out",
 "Puffer jacket": "mud, rips with feathers poking out", "Varsity jacket": "cream sleeves go yellow-grey, stains, patch peels",
 "Knit sweater": "pulled threads, moth holes, crumbs", "Crop top": "stain, sweaty grimy belly",
 "Open shirt": "collar sweat, creases, coffee drip, missing button", "Denim jacket": "muddy hem, grease mark, frayed edge",
 "Baggy light jeans": "muddy knees and hems, coffee, knee rips", "Baggy grey jeans": "muddy knees and hems, coffee, knee rips",
 "Dark jeans": "muddy knees and hems, knee rips", "Cargo pants": "mud, torn pocket flap, knee rips",
 "Joggers": "muddy cuffs and knees, coffee", "Shorts": "stain, muddy legs", "Pink sweatpants": "ketchup, coffee drips, grey knees, rips",
 "Mini skirt": "dust, frayed hem, muddy legs",
 "White trainers": "mud, yellowing, laces undone", "Black trainers": "dust and dried mud", "High-tops": "mud, laces undone",
 "Slides and socks": "brown socks, toes poking through", "Boots": "caked mud climbing up", "Bunny slippers": "matted grey fur, floppy ear",
 "Monster slippers": "matted fur, eye hanging off", "Running shoes": "mud, yellowing, laces undone"}
def cell(svgm, label):
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{svgm}'
            f'<p style="margin:0;font-size:12px;color:#C9CDD6">{label}</p></div>')
def item(name, cells):
    return (f'<div style="display:flex;flex-direction:column;gap:6px;padding:10px;background:#353943;border-radius:16px">'
            f'<p style="margin:0;font-weight:600;font-size:15px;color:#F4F5F7">{name}</p>'
            f'<p style="margin:0;font-size:12px;line-height:1.35;color:#9EA3AD;min-height:32px">{NOTES[name]}</p>'
            f'<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">{cells}</div></div>')
def section(title, sub, items):
    return (f'<div style="display:flex;flex-direction:column;gap:10px"><h2 style="{H2}">{title} <span style="{SUB}">{sub}</span></h2>'
            f'<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px">{items}</div></div>')
out = ""
items = ""
for i, t in enumerate(TOPS):
    g = "mfn"[i % 3]
    cells = "".join(cell(svg(*dress(g, (i * 3) % 8, f"gt{i}{k}", top=t, neg=n, style=["Low taper", "Bob", "Pixie"][i % 3]), f"{t}, day {dd}", 80, "40 230 220 300"), f"Day {dd}") for k, (n, dd) in enumerate(((1, 0), (.5, 5), (0, 10))))
    items += item(t, cells)
out += section("Tops", "each item gets dirty its own way", items)
items = ""
for i, b in enumerate(BOTTOMS):
    g = "fmn"[i % 3]
    cells = "".join(cell(svg(*dress(g, (i * 5) % 8, f"gb{i}{k}", bottom=b, neg=n), f"{b}, day {dd}", 80, "40 380 220 260"), f"Day {dd}") for k, (n, dd) in enumerate(((1, 0), (.5, 5), (0, 10))))
    items += item(b, cells)
out += section("Bottoms", "", items)
items = ""
for i, sname in enumerate(SHOES):
    cells = "".join(cell(svg(*dress("m", (i * 3) % 8, f"gs{i}{k}", shoes=sname, bottom="Shorts", neg=n), f"{sname}, day {dd}", 80, "70 540 160 100"), f"Day {dd}") for k, (n, dd) in enumerate(((1, 0), (.5, 5), (0, 10))))
    items += item(sname, cells)
out += section("Shoes", "", items)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grumani clothes rock bottom to normal</title>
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
<div style="width:1240px;height:2700px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Review · Clothes, rock bottom to normal</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
<p style="margin:0;font-size:15px;color:#C9CDD6">Every item at day 0 (rock bottom, where Gary is born), day 5 and day 10 (normal). Missed days run the same path backwards. Only the clothes change here; the body is on the full-journey boards.</p>
{out}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":2700}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/ClothesNeglect.dc.html", "w").write(html)
print(len(html))
