import json
from room import room, svg
F = "font-family:Fredoka,system-ui,sans-serif;font-weight:600"
def cell(i, kind, mess, gary, top, sub):
    o, d = room(f"rm{i}", kind, mess, gary)
    return (f'<div style="display:flex;flex-direction:column;gap:8px">{svg(o, d, top, 360)}'
            f'<p style="margin:0;{F};font-size:19px;color:#F4F5F7">{top}</p>'
            f'<p style="margin:0;font-size:14px;color:#C9CDD6;max-width:360px">{sub}</p></div>')
row1 = (cell(0, "bottom", 0, ("m", -1), "Day 0 · Rock bottom", "Born here. Bare stained mattress, cardboard-box table, boarded-up cracked window, bare bulb, rubbish, flies.")
        + cell(1, "normal", 0, ("m", 0), "Day 10 · Normal", "Clean and basic: bed, small desk, one print, plain rug, a plant. Free starter items in every slot.")
        + cell(2, "decorated", 0, ("m", 1), "Weeks later · Decorated", "An example of what a group buys: neon Grumani sign, curtains, string lights, TV, gaming chair, beanbag."))
row2 = (cell(3, "decorated", .5, ("m", -.3), "Decorated · 5 days neglected", "Mess piles onto whatever they bought: rubbish, unmade bed, grimy window, flies.")
        + cell(4, "decorated", 1, ("m", -.8), "Decorated · 15 days neglected", "Items they paid for get dirty or die (plant). Nothing is lost: cleaning brings it back."))
slots = [("Wall art", "print, posters, neon sign"), ("Window", "curtains, blinds, view"), ("Ceiling", "bulb, lamp, string lights"),
         ("Bed", "frame and duvet"), ("Desk", "desk, TV, console"), ("Seat", "chair, sofa, beanbag"),
         ("Floor", "rug"), ("Corner", "plant, lamp"), ("Wall colour", "paint, wallpaper, LED strip")]
slot_html = "".join(f'<li style="margin:0 0 8px"><b style="color:#7FD39B">{a}</b> · {b}</li>' for a, b in slots)
rules = ["The room follows Gary: it starts at rock bottom and cleans up as he climbs.",
         "Mess comes from neglect overall, so any missed task makes the room messier.",
         "A daily Tidy task (2 taps) clears some mess; fully clean once Gary is on track.",
         "Bought items are never lost, only dirty or broken until cleaned.",
         "Every item fits one slot; swapping is free; monthly drops fill the slots."]
rule_html = "".join(f'<li style="margin:0 0 8px">{r}</li>' for r in rules)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 5 · The room</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:1240px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:26px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-size:40px;line-height:1.05;color:#F4F5F7">Design 5 · The room</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
<div style="display:grid;grid-template-columns:repeat(3,360px);gap:40px">{row1}</div>
<div style="display:grid;grid-template-columns:repeat(3,360px);gap:40px">{row2}
<div style="display:flex;flex-direction:column;gap:16px">
<div style="background:#353942;border-radius:14px;padding:18px 20px">
<p style="margin:0 0 10px;{F};font-size:19px;color:#F4F5F7">9 slots</p>
<ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.35;color:#F4F5F7">{slot_html}</ul></div>
<div style="background:#353942;border-radius:14px;padding:18px 20px">
<p style="margin:0 0 10px;{F};font-size:19px;color:#F4F5F7">Rules</p>
<ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.35;color:#F4F5F7">{rule_html}</ul></div>
</div></div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1240}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Room.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Room.dc.html"] = {"x": 3960, "y": 1700, "w": 1240, "h": 1240, "title": "Design 5 · The room"}
if "Room.dc.html" not in c["order"]: c["order"].append("Room.dc.html")
c["boards"]["Outfits.dc.html"]["h"] = 2560
c["launch"] = {"view": "focused", "file": "Room.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print("ok", len(html))
