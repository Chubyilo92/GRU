import json
src = open("build23.py").read().split("steps = ")[0]
exec(src)
def phone_wrap(inner):
    return f'''<div style="width:390px;height:844px;border-radius:54px;background:#000;box-shadow:0 0 0 10px #1B1C20,0 0 0 12px #3A3B40,0 30px 60px rgba(0,0,0,.5);position:relative;overflow:hidden">{inner}<div style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px;background:#fff"></div></div>'''
def row(ok, task, who):
    col = "#7FD39B" if ok else "#FF6B6B"
    return (f'<div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07)">'
            f'<span style="width:22px;height:22px;border-radius:11px;background:{col};color:#1E1C33;font:700 13px system-ui;display:flex;align-items:center;justify-content:center">{"✓" if ok else "✕"}</span>'
            f'<span style="flex:1;font:600 15px -apple-system,system-ui,sans-serif;color:#fff">{task}</span>'
            f'<span style="font:500 14px -apple-system,system-ui,sans-serif;color:{"#B9BEC8" if ok else "#FF6B6B"}">{who}</span></div>')
seg = "".join(f'<div style="flex:1;height:10px;border-radius:5px;background:{"#7FD39B" if i < 4 else ("#FF6B6B" if i == 4 else "rgba(255,255,255,.14)")}"></div>' for i in range(10))
inner = f'''<div style="position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 20%,#40324F 0%,#221B2B 55%,#141216 100%)"></div>
<div style="position:relative">{STATUS}
<div style="padding:0 22px;display:flex;flex-direction:column;gap:11px">
<div style="display:flex;justify-content:space-between;align-items:center"><p style="margin:0;{F};font-weight:700;font-size:20px;color:#fff">Grumani</p>
<p style="margin:0;font:600 14px -apple-system,system-ui,sans-serif;color:#9CA1AA">🔥 Streak reset</p></div>
<div style="text-align:center"><p style="margin:0;{F};font-weight:700;font-size:34px;line-height:1.05;color:#fff">Slipped back 😬</p>
<p style="margin:6px 0 0;font:500 14px -apple-system,system-ui,sans-serif;color:#C9CDD6">1 of 5 tasks done yesterday</p></div>
<div style="position:relative;display:flex;justify-content:center;border-radius:22px;overflow:hidden;background:rgba(255,255,255,.05)">
<div style="position:relative">{gary(5, 140, "sb1")}<p style="position:absolute;left:10px;top:8px;margin:0;font:600 12px -apple-system,system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.45);padding:3px 8px;border-radius:10px">Best so far · day 5</p></div>
<div style="width:3px;background:#fff"></div>
<div style="position:relative">{gary(4, 140, "sb2")}<p style="position:absolute;right:10px;top:8px;margin:0;font:600 12px -apple-system,system-ui,sans-serif;color:#fff;background:#FF6B6B;padding:3px 8px;border-radius:10px">Today · day 4</p></div></div>
<div style="background:#fff;border-radius:18px;padding:10px 12px;font:600 14px -apple-system,system-ui,sans-serif;color:#1E1C33">“Mark skipped my wash and tidy. John skipped my brain and gym. I'm going backwards.”</div>
<div>{row(True, "Feed", "You")}{row(False, "Wash", "Mark")}{row(False, "Brain", "John")}{row(False, "Gym", "John")}{row(False, "Tidy", "Mark")}</div>
<div><div style="display:flex;justify-content:space-between;margin:0 0 6px"><p style="margin:0;font:600 13px -apple-system,system-ui,sans-serif;color:#fff">Back to normal</p>
<p style="margin:0;font:600 13px -apple-system,system-ui,sans-serif;color:#F2C14E">Catch up: +2 per full day</p></div>
<div style="display:flex;gap:4px">{seg}</div></div>
<div style="display:flex;gap:10px">
<div style="flex:1;height:50px;border-radius:25px;background:#FF8A5B;display:flex;align-items:center;justify-content:center;font:700 16px -apple-system,system-ui,sans-serif;color:#1E1C33">Nudge Mark &amp; John 👉</div>
<div style="width:96px;height:50px;border-radius:25px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font:600 16px -apple-system,system-ui,sans-serif;color:#fff">OK</div></div>
</div></div>'''
phone = phone_wrap(inner)
levels = [("5 of 5 done", "+1 step", "#7FD39B", "Day complete card, one deeper overnight change."),
          ("3 or 4 done", "Stays put", "#F2C14E", "Surface problems of the missed needs come back for the day (flies, smell, stains). “So close” card."),
          ("0 to 2 done", "−1 step", "#FF8A5B", "“Slipped back” card. Hair, weight and skin go back one day along the same path."),
          ("Nobody did anything", "−2 steps", "#FF6B6B", "Same card, a bigger slip. Nobody is named on a day everyone was away.")]
lv = "".join(f'<div style="display:flex;gap:12px;align-items:flex-start"><div style="min-width:104px;padding:6px 10px;border-radius:12px;background:{c};color:#1E1C33;font:700 14px Inter,system-ui;text-align:center">{b}</div><div><p style="margin:0;{F};font-weight:600;font-size:17px;color:#F4F5F7">{a}</p><p style="margin:2px 0 0;font-size:14px;color:#C9CDD6">{t}</p></div></div>' for a, b, c, t in levels)
extras = ["<b style=\"color:#F2C14E\">Catch-up bonus:</b> while he is below his best step, each full day moves him +2, so recovering is faster than falling.",
          "<b style=\"color:#F2C14E\">Floor:</b> he can never go below rock bottom (day 0).",
          "<b style=\"color:#F2C14E\">Kept:</b> points, items, colours and badges are never lost. The streak resets.",
          "<b style=\"color:#F2C14E\">Naming:</b> the speech line names everyone who missed (up to 3, then “4 of you”). Away members are never named."]
ex = "".join(f'<p style="margin:0;font-size:14px;color:#C9CDD6">{e}</p>' for e in extras)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 11 · Slipped back</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:1000px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:28px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Design 11 · Slipped back</h1>
<p style="margin:0;{F};font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p></div>
<div style="display:flex;gap:56px;align-items:flex-start;padding-left:14px">
<div>{phone}</div>
<div style="display:flex;flex-direction:column;gap:16px;max-width:620px;padding-top:6px">
<p style="margin:0;{F};font-weight:600;font-size:24px;color:#F4F5F7">What each day does to Gary</p>
{lv}
<div style="height:1px;background:rgba(255,255,255,.12)"></div>
{ex}
</div></div></div>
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
open("project/SlippedBack.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["SlippedBack.dc.html"] = {"x": 6600, "y": 5460, "w": 1240, "h": 1000, "title": "Design 11 · Slipped back"}
if "SlippedBack.dc.html" not in c["order"]: c["order"].append("SlippedBack.dc.html")
json.dump(c, open("project/canvas.json", "w"), indent=1)
print("ok")
