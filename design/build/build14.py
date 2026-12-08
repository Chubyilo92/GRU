import json
from hairkit import head2, svg as hsvg
from extras import head3, svg as esvg
H2 = 'margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7'
SUB = 'font-family:Inter,system-ui,sans-serif;font-weight:400;font-size:14px;color:#9EA3AD'
def cell(svgm, label):
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{svgm}'
            f'<p style="margin:0;font-size:12px;color:#C9CDD6;text-align:center">{label}</p></div>')
def group(title, sub, cells, n):
    return (f'<div style="display:flex;flex-direction:column;gap:10px"><h2 style="{H2}">{title} <span style="{SUB}">{sub}</span></h2>'
            f'<div style="display:grid;grid-template-columns:repeat({n},minmax(0,1fr));gap:14px">{cells}</div></div>')
sets = [("f", "Long straight", 1, 2, "Long hair: clumps and flyaways"), ("f", "Curls", 5, 0, "Textured hair: frizz halo, lint"),
        ("f", "Box braids", 6, 0, "Braids: fuzz and lint"), ("m", "Afro", 4, 0, "Afro: frizz, dandruff"),
        ("m", "Dreads", 6, 0, "Locs: fuzz and lint"), ("m", "Fluffy curtain", 2, 1, "Short hair: flat and greasy")]
cells = ""
for r, (g, st, ti, hc, lab) in enumerate(sets):
    for c, dd in enumerate((0, 3, 6, 10)):
        cells += cell(hsvg(*head2(g, ti, f"hz{r}{c}", st, hcol=hc, neg=1 - dd / 10), f"{st}, day {dd}", 118), f"{st} · day {dd}")
out = group("Hair by type", "day 0 (born) is bald with long white sides; the chosen style grows back and is normal by day 10", cells, 8)
ex = [(dict(g="m", ti=2, style="Low taper", hcol=4, beard="Full beard"), "Full beard"), (dict(g="m", ti=5, style="Crew cut", hcol=0, beard="Short beard"), "Short beard"),
      (dict(g="f", ti=1, style="Long straight", hcol=2, makeup="Bold liner", lipc="#C8222E"), "Liner and red lips"), (dict(g="f", ti=6, style="Bob", hcol=0, makeup="Smoky eyes", lipc="#8E2A4E"), "Smoky eyes and berry lips")]
cells = ""
for r, (kw, lab) in enumerate(ex):
    for c, (n, dd) in enumerate(((1, 0), (.5, 5), (0, 10))):
        k = dict(kw); g = k.pop("g"); ti = k.pop("ti")
        cells += cell(esvg(*head3(g, ti, f"ez{r}{c}", neg=n, **k), f"{lab}, day {dd}", 125), f"{lab} · day {dd}")
out += group("Beards and make-up", "day 0: scruffy grey beards, runny mascara, smeared lipstick; clean by day 10", cells, 6)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grumani hair and extras rock bottom to normal</title>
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
<div style="width:1240px;height:1420px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Design 2 · Hair and extras, rock bottom to normal</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{out}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1420}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/HairNeglect.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["HairNeglect.dc.html"] = {"x": 2640, "y": 7840, "w": 1240, "h": 1420, "title": "Design 2 · Hair and extras, rock bottom to normal"}
if "HairNeglect.dc.html" not in c["order"]: c["order"].append("HairNeglect.dc.html")
c["launch"] = {"view": "focused", "file": "HairNeglect.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1, ensure_ascii=False)
print(len(html))
