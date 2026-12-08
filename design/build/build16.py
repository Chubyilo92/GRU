import json
from studio2 import avatar, svg
from recovery import DAYS as REC
F = "font-family:Fredoka,system-ui,sans-serif;font-weight:600"
def lvl(d): return -(1 - d/10)**2 if d <= 10 else min(1, (d-10)/20)
def bar(p, w=150):
    return (f'<div style="width:{w}px;height:8px;border-radius:4px;background:#454952;overflow:hidden">'
            f'<div style="width:{round(p*100)}%;height:100%;background:#7FD39B"></div></div>')
def cell(g, name, level, key, top, sub, size=150, hl=False, day=None):
    if day is not None and day < 10:   # same day-by-day look as the recovery and full-journey boards
        _, _, (h, y, b, f), fx = REC[day]
        inner, defs = avatar(g, -1, key, needs={"hunger": h, "hygiene": y, "brain": b, "fitness": f}, fx=fx)
    else:
        inner, defs = avatar(g, level, key)
    p = (level + 1) / 2 if day is None else day / 30
    ring = "outline:3px solid #7FD39B;outline-offset:4px;border-radius:12px;" if hl else ""
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">'
            f'<div style="{ring}">{svg(inner, defs, f"{name}, {top}", size)}</div>'
            f'<p style="margin:0;{F};font-size:17px;color:#F4F5F7">{top}</p>'
            f'{bar(p, size-20)}'
            f'<p style="margin:0;font-size:13px;color:#C9CDD6;text-align:center">{sub}</p></div>')
def h2(t, s=""):
    return (f'<div><h2 style="margin:0;{F};font-size:22px;color:#F4F5F7">{t}</h2>'
            + (f'<p style="margin:4px 0 0;font-size:14px;color:#C9CDD6">{s}</p>' if s else "") + '</div>')
def board(g, name, title):
    # 1. birth
    birth = (f'<div style="display:flex;align-items:center;gap:40px">'
             + cell(g, name, 1, f"{g}goal", "The goal", "What the group built together", 220, True)
             + f'<p style="margin:0;{F};font-size:40px;color:#7FD39B">&larr;</p>'
             + cell(g, name, -1, f"{g}rb", "Day 0 · Born", "Rock bottom. 0% of the way", 220, day=0)
             + f'<div style="max-width:360px;display:flex;flex-direction:column;gap:10px">'
               f'<p style="margin:0;{F};font-size:24px;color:#F4F5F7">“This is {name}. This is who {name} could be. Get {"him" if g=="m" else "her"} there.”</p>'
               f'<p style="margin:0;font-size:14px;color:#C9CDD6">The goal picture stays on screen next to {name}, with the progress bar, until the group gets there.</p></div></div>')
    # 2. climb
    climb = ""
    for d, sub in ((0, "Rock bottom"), (3, "Half the flies gone"), (7, "Almost normal"), (10, "Normal"),
                   (15, "Looking good"), (20, "Nearly there"), (30, "Goal reached")):
        climb += cell(g, name, lvl(d), f"{g}c{d}", f"Day {d}", sub, hl=(d == 30), day=d)
    # 3. slip
    slip = ""
    base = lvl(20)
    for m, sub in ((0, "On track"), (1, "Back to day 18"), (3, "Back to day 14"), (5, "Back to day 10, normal"),
                   (7, "Back to day 6"), (10, "Back to rock bottom")):
        slip += cell(g, name, lvl(max(0, 20 - 2 * m)), f"{g}s{m}", f"{m} empty day{'s' if m > 1 else ''}" if m else "Day 20", sub, day=max(0, 20 - 2 * m))
    # 4. roadmap
    steps = (("Day 10", "Normal again"), ("Day 20", "New outfits"), ("Day 30", "Goal reached, rents a room"),
             ("Day 40", "Buys a car (points + votes)"), ("Day 50", "Gets a job"), ("Then", "Goes on holiday"))
    road = "".join(f'<div style="flex:1;background:#353942;border-radius:12px;padding:12px 14px">'
                   f'<p style="margin:0;{F};font-size:16px;color:#7FD39B">{a}</p>'
                   f'<p style="margin:4px 0 0;font-size:14px;color:#F4F5F7">{b}</p></div>' for a, b in steps)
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
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:1560px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:28px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-size:40px;line-height:1.05;color:#F4F5F7">{title}</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p>
</div>
{h2("1 · Birth reveal", "The group builds the face together, then meets the starting point.")}
{birth}
{h2("2 · Looked after daily", "Big gains early so nobody quits: normal by day 10, the goal by day 30. Then maintenance.")}
<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:16px">{climb}</div>
{h2("3 · Miss days and " + name + " slips back", "Shown from day 20 with nobody doing anything (−2 a day). A day with 0 to 2 tasks done is −1; 3 to 4 done stays put. Never below day 0.")}
<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px">{slip}</div>
{h2("4 · Life goals after that (not in MVP)", "Each step paid with a mix of money, points and achievements; big ones voted by the group.")}
<div style="display:flex;gap:12px">{road}</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1560}}}}'>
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
    c = json.load(open("project/canvas.json"))
    for g, name, fn, title, x in (("m", "Gary", "GaryClimb.dc.html", "Gary · The climb", 2640),
                                  ("f", "Gina", "GinaClimb.dc.html", "Gina · The climb", 3960)):
        open(f"project/{fn}", "w").write(board(g, name, title))
        c["boards"][fn] = {"x": x, "y": 0, "w": 1240, "h": 1560, "title": title}
        if fn not in c["order"]: c["order"].append(fn)
    c["launch"] = {"view": "focused", "file": "GaryClimb.dc.html"}
    json.dump(c, open("project/canvas.json", "w"), indent=1)
    print("ok")
