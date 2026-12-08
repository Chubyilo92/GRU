import json
from outfit import dress, svg, TOPS, BOTTOMS, SHOES, HATS, ACCS
H2 = 'margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7'
SUB = 'font-family:Inter,system-ui,sans-serif;font-weight:400;font-size:14px;color:#9EA3AD'
def cell(svgm, label):
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{svgm}'
            f'<p style="margin:0;font-size:13px;color:#E2E5EB;text-align:center">{label}</p></div>')
def group(title, sub, cells, n=8):
    return (f'<div style="display:flex;flex-direction:column;gap:10px"><h2 style="{H2}">{title} <span style="{SUB}">{sub}</span></h2>'
            f'<div style="display:grid;grid-template-columns:repeat({n},minmax(0,1fr));gap:18px">{cells}</div></div>')
out = ""
looks = [
    ("m", 3, dict(top="Puffer vest", bottom="Baggy grey jeans", shoes="White trainers", acc="Headphones", style="Fluffy curtain", hcol=2), "Puffer vest look"),
    ("f", 1, dict(top="Tank top", bottom="Baggy light jeans", shoes="White trainers", acc="Hoops", hat="Backwards cap", style="Long straight", hcol=6), "Cap and tank"),
    ("m", 6, dict(top="Varsity jacket", bottom="Cargo pants", shoes="High-tops", style="Locs fade", hcol=0), "Varsity"),
    ("f", 4, dict(top="Hoodie", bottom="Pink sweatpants", shoes="Bunny slippers", style="Top bun", hcol=1), "Cosy day"),
    ("f", 2, dict(top="Denim jacket", bottom="Mini skirt", shoes="Boots", acc="Sunglasses", style="Long waves", hcol=4), "Denim and boots"),
    ("m", 1, dict(top="Knit sweater", bottom="Dark jeans", shoes="Black trainers", acc="Glasses", style="Side part", hcol=5), "Smart casual"),
    ("n", 5, dict(top="Puffer jacket", bottom="Baggy light jeans", shoes="Monster slippers", hat="Beanie", style="Bob", hcol=0), "Winter mood"),
    ("m", 7, dict(top="Open shirt", bottom="Shorts", shoes="Slides and socks", acc="Gold chain", style="Short twists", hcol=0), "Summer"),
]
out += group("Complete looks", "mix and match, inspired by your references", "".join(cell(svg(*dress(g, ti, f"lk{i}", **kw), lbl, 120), lbl) for i, (g, ti, kw, lbl) in enumerate(looks)))
out += group("Tops", f"{len(TOPS)} options", "".join(cell(svg(*dress("mfn"[i % 3], (i * 3) % 8, f"tp{i}", top=t, style=["Low taper", "Bob", "Pixie"][i % 3]), t, 120), t) for i, t in enumerate(TOPS)))
out += group("Bottoms", f"{len(BOTTOMS)} options", "".join(cell(svg(*dress("fmn"[i % 3], (i * 5) % 8, f"bt{i}", bottom=b, shoes="Black trainers" if i % 2 else "White trainers"), b, 120), b) for i, b in enumerate(BOTTOMS)))
out += group("Shoes", f"{len(SHOES)} options", "".join(cell(svg(*dress("m", (i * 3) % 8, f"sh{i}", shoes=sname, bottom="Shorts"), sname, 130, "70 540 160 100"), sname) for i, sname in enumerate(SHOES)))
out += group("Hats", f"{len(HATS)-1} options, hair tucks underneath; hijab, turban and kippah included", "".join(cell(svg(*dress("mfn"[i % 3], (i * 3) % 8, f"ht{i}", hat=h), h, 130, "40 10 220 300"), h) for i, h in enumerate(HATS[1:])), 6)
acc_cells = ""
for i, a in enumerate(ACCS[1:]):
    vb = "60 300 200 140" if a == "Watch" else "40 10 220 300"
    w = 130
    acc_cells += cell(svg(*dress("mfn"[i % 3], (i * 5 + 1) % 8, f"ac{i}", acc=a), a, w, vb), a)
out += group("Accessories", f"{len(ACCS)-1} options, can be combined. Clash rule: no headphones with a cap, bucket hat, hijab or turban; no hoops with a hijab", acc_cells, 6)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grumani step 4 outfits</title>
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
<div style="width:1240px;height:2560px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Step 4 · Outfits</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{out}
<p style="margin:0;font-size:13px;color:#9EA3AD">No brand logos anywhere. Every item gets stained, sweaty and torn under neglect, and the glow-up keeps clothes crisp.</p>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":2560}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Outfits.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Outfits.dc.html"] = {"x": 1320, "y": 3700, "w": 1240, "h": 2560, "title": "Step 4 · Outfits"}
if "Outfits.dc.html" not in c["order"]: c["order"].append("Outfits.dc.html")
c["launch"] = {"view": "focused", "file": "Outfits.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1, ensure_ascii=False)
print(len(html))
