import json
from outfit import dress
from base import svg
F = "font-family:Fredoka,system-ui,sans-serif;font-weight:600"
LOOKS = [
    ("Gary", dict(g="m", ti=2, style="Low taper", hcol=1, top="White tee", bottom="Baggy grey jeans", shoes="White trainers")),
    ("Gina", dict(g="f", ti=1, style="Long waves", hcol=2, ecol=2, top="Crop top", bottom="Baggy light jeans", shoes="White trainers", acc="Hoops")),
    ("Dami", dict(g="m", ti=6, style="Locs fade", hcol=0, top="Tank top", bottom="Cargo pants", shoes="High-tops", acc="Gold chain")),
    ("Zola", dict(g="f", ti=7, style="Box braids", hcol=0, top="Puffer jacket", bottom="Dark jeans", shoes="Boots")),
    ("Sam", dict(g="n", ti=4, style="Afro", hcol=1, top="Hoodie", bottom="Joggers", shoes="Black trainers")),
]
STAGES = [(0, "Day 10 · Normal"), (.33, "Day 15"), (.66, "Day 20"), (1, "Day 30 · Goal")]
def build():
    rows = ""
    for name, kw in LOOKS:
        cells = ""
        for gl, lab in STAGES:
            inner, defs = dress(s=f"gl{name}{int(gl*100)}", glow=gl, **kw)
            ring = "outline:3px solid #7FD39B;outline-offset:4px;border-radius:16px;" if gl == 1 else ""
            cells += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">'
                      f'<div style="{ring}">{svg(inner, defs, f"{name}, {lab}", 150)}</div>'
                      f'<p style="margin:0;{F};font-size:16px;color:#F4F5F7">{lab}</p></div>')
        rows += (f'<div style="display:flex;align-items:center;gap:24px">'
                 f'<p style="margin:0;width:90px;{F};font-size:22px;color:#F4F5F7">{name}</p>'
                 f'<div style="display:grid;grid-template-columns:repeat(4,170px);gap:24px">{cells}</div></div>')
    adds = ["Confident smile with white teeth", "Cheekbones and a sharper jawline", "Healthy sheen on the skin, no tone change",
            "Shiny hair (a polished head if bald)", "Broader shoulders, fuller arms; subtler for female", "Chest line through tight tops (male, neither)",
            "Clothes look fresh and crisp", "Golden aura and sparkles at the goal"]
    side = "".join(f'<li style="margin:0 0 10px">{a}</li>' for a in adds)
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 4 · Glow-up on any built face</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:1980px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:26px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-size:40px;line-height:1.05;color:#F4F5F7">Design 4 · Glow-up on any built face</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
<p style="margin:0;font-size:16px;color:#C9CDD6;max-width:900px">The face the group builds is kept exactly. From day 10 (normal) to day 30 (goal) the glow-up adds polish on top of their choices, the same way on every skin tone, hairstyle and outfit.</p>
<div style="display:flex;gap:40px;align-items:flex-start">
<div style="display:flex;flex-direction:column;gap:22px">{rows}</div>
<div style="background:#353942;border-radius:14px;padding:20px 22px;width:230px">
<p style="margin:0 0 12px;{F};font-size:20px;color:#7FD39B">What the glow-up adds</p>
<ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.4;color:#F4F5F7">{side}</ul>
</div>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1980}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
if __name__ == "__main__":
    open("project/GlowUp.dc.html", "w").write(build())
    c = json.load(open("project/canvas.json"))
    c["boards"]["GlowUp.dc.html"] = {"x": 2640, "y": 1700, "w": 1240, "h": 1980, "title": "Design 4 · Glow-up on any built face"}
    if "GlowUp.dc.html" not in c["order"]: c["order"].append("GlowUp.dc.html")
    c["launch"] = {"view": "focused", "file": "GlowUp.dc.html"}
    json.dump(c, open("project/canvas.json", "w"), indent=1)
    print("ok")
