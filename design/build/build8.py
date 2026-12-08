import json
from hairkit import head2, svg as hsvg, MALE, FEMALE, ALL, HAIR_COLS
H2 = 'margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:22px;color:#F4F5F7'
SUB = 'font-family:Inter,system-ui,sans-serif;font-weight:400;font-size:14px;color:#9EA3AD'
LBL = {"Locs fade": "Locs fade (Killmonger)", "Half-up bun": "Half-up bun (Thor)"}
def cell(svgm, label):
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{svgm}'
            f'<p style="margin:0;font-size:13px;color:#E2E5EB;text-align:center">{label}</p></div>')
def group(title, sub, cells):
    return (f'<div style="display:flex;flex-direction:column;gap:10px"><h2 style="{H2}">{title} <span style="{SUB}">{sub}</span></h2>'
            f'<div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:18px">{cells}</div></div>')
out = ""
tones_m = [3, 6, 2, 4, 7, 5, 6, 1, 6, 7, 4, 2, 0, 2, 5, 1, 4, 7, 3, 4, 5, 2]
cols_m = [1, 0, 2, 1, 0, 0, 0, 1, 0, 0, 1, 3, 1, 4, 7, 2, 5, 0, 3, 2, 0, 5]
tones_f = [1, 2, 0, 3, 2, 4, 6, 5, 1, 3, 2, 6, 0, 2, 5, 1, 3, 7, 4, 5]
cols_f = [2, 6, 1, 4, 5, 3, 0, 1, 6, 2, 4, 0, 3, 4, 7, 2, 5, 0, 3, 6]
cells = "".join(cell(hsvg(*head2("m", tones_m[i], f"hm{i}", st, hcol=cols_m[i]), f"{st} hair", 130), LBL.get(st, st)) for i, st in enumerate(MALE))
out += group("Male", "22 styles, male base", cells)
cells = "".join(cell(hsvg(*head2("f", tones_f[i], f"hf{i}", st, hcol=cols_f[i]), f"{st} hair", 130), st) for i, st in enumerate(FEMALE))
out += group("Female", "20 styles, female base", cells)
cells = "".join(cell(hsvg(*head2("n", (i * 3) % 8, f"hn{i}", st, hcol=(i * 5) % 8), f"{st} hair", 130), LBL.get(st, st)) for i, st in enumerate(ALL))
out += group("Neither", "all 42 styles", cells)
cells = "".join(cell(hsvg(*head2("f", 2, f"hc{i}", "Long waves", hcol=i), f"{cn} hair", 130), cn) for i, (cn, _) in enumerate(HAIR_COLS))
out += group("Hair colours · female", "8 colours, any style", cells)
cells = "".join(cell(hsvg(*head2("m", 3, f"hcm{i}", "Fluffy curtain", hcol=i), f"{cn} hair", 130), cn) for i, (cn, _) in enumerate(HAIR_COLS))
cells = "".join(cell(hsvg(*head2("m", 4, f"bg{dd}", "Bald", hcol=1, growth=1-dd/10), f"Bald, day {dd}", 130), f"Day {dd}") for dd in (0, 3, 5, 8, 10))
out += group("Bald, rock bottom to normal", "born with long white sides at day 0; they shrink back to a clean bald head by day 10 (hair only shown)", cells)
out += group("Hair colours · male", "the same 8 colours on every male style", cells)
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
<div style="width:1240px;height:4000px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Step 3 · Hair</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{out}
<p style="margin:0;font-size:13px;color:#9EA3AD">Brows follow the hair colour. Every style starts at rock bottom (bald, long white sides) on day 0 and grows back to the chosen style by day 10; missed days run it backwards.</p>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":4000}}}}'>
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
print(len(html))
