import json
from extras import head3, svg, EARS, FACIAL, DETAILS, MAKEUP, LIPS
H2 = 'margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7'
SUB = 'font-family:Inter,system-ui,sans-serif;font-weight:400;font-size:14px;color:#9EA3AD'
def cell(svgm, label):
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{svgm}'
            f'<p style="margin:0;font-size:13px;color:#E2E5EB;text-align:center">{label}</p></div>')
def group(title, sub, cells, n=6):
    return (f'<div style="display:flex;flex-direction:column;gap:10px"><h2 style="{H2}">{title} <span style="{SUB}">{sub}</span></h2>'
            f'<div style="display:grid;grid-template-columns:repeat({n},minmax(0,1fr));gap:20px">{cells}</div></div>')
out = ""
out += group("Ears", "6 options, every base", "".join(cell(svg(*head3("mfn"[i % 3], (i * 3 + 1) % 8, f"er{i}", style=["Buzz cut", "Pixie", "Low taper"][i % 3], ears=i), f"{e} ears", 150), f"{i+1} · {e}") for i, e in enumerate(EARS)))
ft = [(1, 0), (2, 1), (0, 4), (3, 0), (4, 1), (2, 3)]
out += group("Facial hair", "6 options, follows hair colour, male and neither bases", "".join(cell(svg(*head3("m" if i % 2 == 0 else "n", ft[i][0], f"fh{i}", style=["Low taper", "Crew cut", "Side part", "Buzz cut", "Undercut", "French crop"][i], hcol=ft[i][1], beard=b), b, 150), f"{i+1} · {b}") for i, b in enumerate(FACIAL)))
out += group("Face details", "5 options, any base, can combine", "".join(cell(svg(*head3("fmn"[i % 3], [1, 3, 5, 2, 6][i], f"dt{i}", style=["Bob", "Low taper", "Curls", "Pixie", "Long waves"][i], detail=x), x, 150), f"{i+1} · {x}") for i, x in enumerate(DETAILS)), 6)
out += group("Make-up", "6 options, any base", "".join(cell(svg(*head3("f" if i % 3 else "n", [1, 2, 4, 6, 0, 3][i], f"mk{i}", style=["Long straight", "Curtain bangs", "Box braids", "Afro puff", "Bob", "Long waves"][i], hcol=[2, 1, 0, 0, 6, 3][i], makeup=m), f"{m} make-up", 150), f"{i+1} · {m}") for i, m in enumerate(MAKEUP)))
out += group("Lip colours", "6 options, any base", "".join(cell(svg(*head3("f" if i % 2 else "n", [2, 1, 5, 3, 6, 0][i], f"lp{i}", style=["Lob", "Space buns", "Bantu knots", "Side swept", "Two plaits", "Shag"][i], hcol=[1, 4, 0, 2, 0, 6][i], lipc=c), f"{n} lips", 150, "70 120 160 140"), f"{i+1} · {n}") for i, (n, c) in enumerate(LIPS)))
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grumani step 5 ears and extras</title>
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
<div style="width:1240px;height:1600px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Step 5 · Ears and extras</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{out}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1600}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Extras.dc.html", "w").write(html)
# limit note on the outfits board
o = open("project/Outfits.dc.html").read()
old = '<p style="margin:0;font-size:13px;color:#9EA3AD">No brand logos anywhere.'
if "Wear at once:" not in o:
    o = o.replace(old, '<p style="margin:0;font-size:15px;color:#E2E5EB"><strong>Wear at once:</strong> 1 top, 1 bottom, 1 pair of shoes, 1 hat and up to 2 accessories. Headphones can&#39;t be worn with a cap or bucket hat.</p>\n' + old, 1)
open("project/Outfits.dc.html", "w").write(o)
c = json.load(open("project/canvas.json"))
c["boards"]["Extras.dc.html"] = {"x": 0, "y": 7840, "w": 1240, "h": 1600, "title": "Step 5 · Ears and extras"}
if "Extras.dc.html" not in c["order"]: c["order"].append("Extras.dc.html")
c["launch"] = {"view": "focused", "file": "Extras.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1, ensure_ascii=False)
print(len(html))
