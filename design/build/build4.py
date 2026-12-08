import json
from studio2 import avatar, svg, DAYS
from recovery import DAYS as REC, KG, FLIES
def board(g, name, fname, title):
    rows = ""
    # row 1: born at rock bottom, back to normal by day 10 (the neglect look, played in reverse)
    cells = ""
    for dd in (0, 2, 4, 6, 8, 10):
        _, lab, (h, y, b_, f_), fx = REC[dd]
        needs = None if dd == 10 else {"hunger": h, "hygiene": y, "brain": b_, "fitness": f_}
        inner, defs = avatar(g, -1 if dd < 10 else 0, f"{g}r{dd}", needs=needs, fx=fx)
        sub = "Born here · rock bottom" if dd == 0 else ("Normal" if dd == 10 else f"Fitness {dd*10}% · {FLIES[dd]} flies")
        cells += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">'
                  f'{svg(inner, defs, f"{name}, day {dd}", 150)}'
                  f'<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:17px;color:#F4F5F7">Day {dd}</p>'
                  f'<p style="margin:0;font-size:13px;color:#C9CDD6;text-align:center">{sub}</p></div>')
    rows += (f'<div style="display:flex;flex-direction:column;gap:12px">'
             f'<h2 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7">Days 0 to 10: born at rock bottom, back to normal</h2>'
             f'<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px">{cells}</div></div>')
    # row 2: normal to the goal they built
    cells = ""
    for dd in (10, 15, 20, 25, 30):
        inner, defs = avatar(g, (dd - 10) / 20, f"{g}g{dd}")
        sub = "Normal" if dd == 10 else ("The goal they built" if dd == 30 else f"{(dd-10)*5}% of the glow-up")
        ring = "outline:3px solid #7FD39B;outline-offset:4px;border-radius:12px;" if dd == 30 else ""
        cells += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">'
                  f'<div style="{ring}">{svg(inner, defs, f"{name}, day {dd}", 150)}</div>'
                  f'<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:17px;color:#F4F5F7">Day {dd}</p>'
                  f'<p style="margin:0;font-size:13px;color:#C9CDD6;text-align:center">{sub}</p></div>')
    rows += (f'<div style="display:flex;flex-direction:column;gap:12px">'
             f'<h2 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7">Days 10 to 30: glow-up to the face the group built</h2>'
             f'<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px">{cells}</div></div>')
    rows += ('<p style="margin:0;font-size:15px;color:#C9CDD6">Missed days run the same path backwards: '
             f'{name} slips back towards rock bottom, and the side hair grows out again, then shrinks as the group catches up.</p>')
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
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
<div style="width:1240px;height:1000px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">{title}</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{rows}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1000}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
for g, name, fname, title in (("m", "Gary", "Gary30.dc.html", "Gary · The full journey"), ("f", "Gina", "Gina30.dc.html", "Gina · The full journey")):
    html = board(g, name, fname, title)
    open(f"project/{fname}", "w").write(html)
    print(fname, len(html))
c = json.load(open("project/canvas.json"))
c["boards"]["Gary30.dc.html"] = {"x": 0, "y": 910, "w": 1240, "h": 1000, "title": "Gary · The full journey"}
c["boards"]["Gina30.dc.html"] = {"x": 1320, "y": 910, "w": 1240, "h": 1000, "title": "Gina · The full journey"}
for k in ("Gary30.dc.html", "Gina30.dc.html"):
    if k not in c["order"]: c["order"].append(k)
c["launch"] = {"view": "canvas"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
