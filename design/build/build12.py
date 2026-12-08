import json
from extras import head3, svg, EXPRESSIONS, FAITH
H2 = 'margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7'
SUB = 'font-family:Inter,system-ui,sans-serif;font-weight:400;font-size:14px;color:#9EA3AD'
USE = {"Happy": "fed, clean, just praised", "Smug": "after a perfect streak", "Sad": "ignored for a day",
       "Angry": "someone skipped their duty", "Disgusted": "unwashed, smells himself", "Starving": "hunger low",
       "Sleepy": "night time, or brain low", "Confused": "wrong quiz answer"}
def cell(svgm, label, sub=""):
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{svgm}'
            f'<p style="margin:0;font-size:14px;font-weight:600;color:#F4F5F7;text-align:center">{label}</p>'
            + (f'<p style="margin:0;font-size:12px;color:#9EA3AD;text-align:center">{sub}</p>' if sub else "") + '</div>')
def group(title, sub, cells, n=8):
    return (f'<div style="display:flex;flex-direction:column;gap:10px"><h2 style="{H2}">{title} <span style="{SUB}">{sub}</span></h2>'
            f'<div style="display:grid;grid-template-columns:repeat({n},minmax(0,1fr));gap:16px">{cells}</div></div>')
styles = ["Fluffy curtain", "Bob", "Curls", "Low taper", "Long waves", "Pixie", "Quiff", "Side swept"]
hcols = [1, 2, 0, 0, 6, 3, 1, 4]
out = group("Expressions", "8 moods, driven by the four needs and what just happened", "".join(
    cell(svg(*head3("mfn"[i % 3], (i * 3 + 1) % 8, f"ex{i}", style=styles[i], hcol=hcols[i], expr=e), f"{e} expression", 125), e, USE[e]) for i, e in enumerate(EXPRESSIONS)))
out += group("Same Grumani, every mood", "one character so you can compare", "".join(
    cell(svg(*head3("m", 3, f"ey{i}", style="Fluffy curtain", hcol=1, expr=e), f"Gary {e}", 125), e) for i, e in enumerate(EXPRESSIONS)))
fw = [("f", 3, dict(style="Bob"), "Hijab"), ("m", 2, dict(style="Low taper", beard="Full beard", hcol=0), "Turban"), ("m", 1, dict(style="Side part", hcol=1), "Kippah"),
      ("f", 6, dict(style="Long straight"), "Hijab"), ("m", 5, dict(style="Buzz cut", beard="Short beard", hcol=0), "Turban"), ("n", 4, dict(style="Curly top", hcol=0), "Kippah")]
out += group("Faith headwear", "free for everyone, works with every face and outfit", "".join(
    cell(svg(*head3(g, ti, f"fw{i}", headwear=h, **kw), h, 150), h) for i, (g, ti, kw, h) in enumerate(fw)), 6)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Grumani step 6 expressions and headwear</title>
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
<div style="width:1240px;height:1060px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Step 6 · Expressions and faith headwear</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{out}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1060}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Expressions.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Expressions.dc.html"] = {"x": 1320, "y": 7840, "w": 1240, "h": 1060, "title": "Step 6 · Expressions and faith headwear"}
if "Expressions.dc.html" not in c["order"]: c["order"].append("Expressions.dc.html")
c["launch"] = {"view": "focused", "file": "Expressions.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1, ensure_ascii=False)
print(len(html))
