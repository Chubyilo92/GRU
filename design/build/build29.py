import json
from studio2 import avatar, svg
from poses import pose
from recovery import DAYS
F = "font-family:Fredoka,system-ui,sans-serif"
_b23 = open("build23.py").read(); exec(_b23[_b23.index("STATUS = "):_b23.index("def chip")])   # STATUS bar markup
GW = 250
def needs(d):
    _, _, (h, y, b, f), fx = DAYS[d]
    return {"hunger": h, "hygiene": y, "brain": b, "fitness": f}, dict(fx)
def art(kind, d, key, name=None, **kw):
    n, fx = needs(d)
    fx.update(kw.pop("fx", {}))
    inner, defs = (pose("m", -1, key, name, needs=n, fx=fx, **kw) if kind == "pose" else avatar("m", -1, key, needs=n, fx=fx, **kw))
    return svg(inner, defs, "Gary", GW)
CSS = []
def kf(name, loop, steps, extra=""):
    """steps: list of (seconds, css). Writes keyframes on a shared loop so every layer stays in sync."""
    body = "".join(f"{min(100, t / loop * 100):.2f}%{{{c}}}" for t, c in steps)
    CSS.append(f"@keyframes {name}{{{body}}} .{name}{{animation:{name} {loop}s infinite both;{extra}}}")
    return name
def layer(cls, html, z=1):
    return f'<div class="{cls}" style="position:absolute;inset:0;display:flex;justify-content:center;align-items:flex-end;z-index:{z}">{html}</div>'
def show(name, loop, a, b, fade=.15):
    return kf(name, loop, [(0, "opacity:0"), (max(0, a - fade), "opacity:0"), (a, "opacity:1"), (b, "opacity:1"), (b + fade, "opacity:0"), (loop, "opacity:0")])
def bubble(cls, text):
    return (f'<div class="{cls}" style="position:absolute;left:26px;right:26px;top:118px;z-index:5;background:#fff;border-radius:20px 20px 20px 6px;'
            f'padding:12px 14px;font:600 16px/1.35 -apple-system,system-ui,sans-serif;color:#1E1C33;box-shadow:0 8px 24px rgba(0,0,0,.35);transform-origin:20% 100%">{text}</div>')
def pop(name, loop, a, b):
    return kf(name, loop, [(0, "opacity:0;transform:scale(.4)"), (a, "opacity:0;transform:scale(.4)"), (a + .18, "opacity:1;transform:scale(1.07)"),
                           (a + .3, "opacity:1;transform:scale(1)"), (b, "opacity:1;transform:scale(1)"), (b + .3, "opacity:0;transform:scale(.9)"), (loop, "opacity:0")])
def bar(cls_fill, done, now, col="#7FD39B"):
    segs = "".join(f'<div style="flex:1;height:10px;border-radius:5px;background:{col if i < done else "rgba(255,255,255,.14)"};position:relative;overflow:hidden">'
                   + (f'<div class="{cls_fill}" style="position:absolute;inset:0;background:{now};transform-origin:left"></div>' if i == done else "") + '</div>' for i in range(10))
    return f'<div style="position:absolute;left:26px;right:26px;bottom:44px;z-index:6"><p style="margin:0 0 6px;font:600 13px -apple-system,system-ui;color:#fff">Back to normal</p><div style="display:flex;gap:4px">{segs}</div></div>'
def phone(bg, stage, extra, sub):
    inner = (f'<div style="position:absolute;inset:0;background:{bg}"></div><div style="position:relative;z-index:7">{STATUS}</div>'
             f'<div style="position:absolute;left:22px;right:22px;top:58px;display:flex;justify-content:space-between;align-items:center;z-index:7">'
             f'<p style="margin:0;{F};font-weight:700;font-size:22px;color:#fff">Grumani</p><p style="margin:0;font:600 13px -apple-system,system-ui;color:#C9CDD6">{sub}</p></div>'
             f'<div class="breathe" style="position:absolute;left:0;right:0;bottom:96px;height:{round(GW*640/300)}px">{stage}</div>{extra}'
             f'<div style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px;background:#fff;z-index:9"></div>')
    return (f'<div style="width:390px;height:844px;border-radius:54px;background:#000;box-shadow:0 0 0 10px #1B1C20,0 0 0 12px #3A3B40,0 30px 60px rgba(0,0,0,.5);'
            f'position:relative;overflow:hidden">{inner}</div>')
CSS.append("@keyframes breathe{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.012)}} .breathe{animation:breathe 4s ease-in-out infinite;transform-origin:50% 100%}")
BG = "radial-gradient(120% 70% at 50% 25%,#3B3470 0%,#1E1C33 55%,#121219 100%)"
# ---- A · opening the app (7 s)
L = 7
a_in = kf("aIn", L, [(0, "opacity:0"), (.4, "opacity:1"), (6.6, "opacity:1"), (7, "opacity:0")])
stage = (layer(show("aIdle1", L, 0, .4, .01), art("avatar", 3, "a1", expr="Starving"))
         + layer(show("aWave", L, .4, 1.9), art("pose", 3, "a2", "wave", expr="Happy"), 2)
         + layer(show("aIdle2", L, 1.9, 6.8), art("avatar", 3, "a3", expr="Starving"), 3))
A = phone(BG, f'<div class="{a_in}" style="position:absolute;inset:0">{stage}</div>',
          bubble(pop("aBub", L, 1.1, 5.1), "“John, I've been staring at the fridge since 7am.”") + bar("aBar", 3, "transparent"), "Day 3")
# ---- B · task done: Mark washes Gary (8 s)
L = 8
dirty = {"washed": False, "stink": True, "flies": 6}
clean = {"washed": True, "stink": False, "flies": 0}
flies = "".join(f'<div class="fly{i}" style="position:absolute;left:{150+i*28}px;top:{300+(i%2)*60}px;width:7px;height:5px;border-radius:50%;background:#111;z-index:4;box-shadow:-4px -3px 0 -1px rgba(255,255,255,.7),4px -3px 0 -1px rgba(255,255,255,.7)"></div>' for i in range(4))
for i in range(4):
    kf(f"fly{i}", L, [(0, "opacity:0"), (3.1, "opacity:0;transform:translate(0,0)"), (3.3, "opacity:1;transform:translate(0,0)"),
                      (4.2, f"opacity:0;transform:translate({(-1)**i*(160+i*30)}px,{-220-i*40}px)"), (L, "opacity:0")])
drops = "".join(f'<div class="drop" style="position:absolute;left:{110+i*19}px;top:-20px;width:3px;height:16px;border-radius:2px;background:#9FD8F2;animation-delay:{(i*137%700)/1000}s;z-index:4"></div>' for i in range(10))
CSS.append("@keyframes drop{0%{transform:translateY(0);opacity:.9}100%{transform:translateY(420px);opacity:0}} .drop{animation:drop .7s linear infinite}")
water = f'<div class="{show("bWater", L, .3, 3.3)}" style="position:absolute;left:0;right:0;top:120px;height:460px;overflow:hidden;z-index:4">{drops}</div>'
stage = (layer(show("bIdle1", L, 0, .3, .01), art("avatar", 3, "b1", expr="Disgusted", fx=dirty))
         + layer(show("bShower", L, .3, 3.3), art("pose", 3, "b2", "shower", fx=dirty), 2)
         + layer(show("bIdle2", L, 3.3, 7.8), art("avatar", 3, "b3", expr="Happy", fx=clean), 3) + water + flies)
pts = f'<div class="{kf("bPts", L, [(0, "opacity:0"), (3.6, "opacity:0;transform:translateY(0)"), (3.8, "opacity:1;transform:translateY(-10px)"), (4.4, "opacity:0;transform:translateY(-70px)"), (L, "opacity:0")])}" style="position:absolute;right:46px;top:330px;z-index:8;{F};font-weight:700;font-size:30px;color:#F2C14E;text-shadow:0 2px 8px rgba(0,0,0,.5)">+12</div>'
fill = kf("bBar", L, [(0, "transform:scaleX(0)"), (4.2, "transform:scaleX(0)"), (4.8, "transform:scaleX(1)"), (7.6, "transform:scaleX(1)"), (L, "transform:scaleX(0)")])
B = phone(BG, stage, bubble(pop("bBub", L, 4.4, 7.2), "“Mark washed me 🧼 The flies have left the chat.”") + pts + bar(fill, 3, "#7FD39B"), "Wash · Mark")
# ---- C · day complete (8 s)
L = 8
conf = "".join(f'<div class="cf" style="position:absolute;left:{(i*37)%370}px;top:-20px;width:9px;height:5px;border-radius:2px;background:{["#FF7AD9","#7FD39B","#78B8F0","#F2C14E","#FF8A5B"][i%5]};animation-delay:{(i*97%900)/1000}s;z-index:8"></div>' for i in range(30))
CSS.append(f"@keyframes cf{{0%{{transform:translateY(0) rotate(0);opacity:1}}80%{{opacity:1}}100%{{transform:translateY(860px) rotate(540deg);opacity:0}}}} .cf{{animation:cf 1.8s linear infinite}}")
confw = f'<div class="{show("cConf", L, 0, 2.2)}" style="position:absolute;inset:0;z-index:8;overflow:hidden">{conf}</div>'
jump = kf("cJump", L, [(0, "transform:translateY(0)"), (.3, "transform:translateY(-36px)"), (.6, "transform:translateY(0)"), (.9, "transform:translateY(-30px)"), (1.2, "transform:translateY(0)"), (L, "transform:translateY(0)")])
stage = (layer(show("cCel", L, 0, 1.5, .01), f'<div class="{jump}">{art("pose", 3, "c1", "celebrate", expr="Happy", fx=clean)}</div>')
         + layer(show("cIdle", L, 1.5, 7.8), art("avatar", 3, "c2", expr="Happy", fx=clean), 2))
title = f'<div class="{pop("cTitle", L, .2, 7.4)}" style="position:absolute;left:0;right:0;top:110px;text-align:center;z-index:7"><p style="margin:0;{F};font-weight:700;font-size:34px;color:#fff">Day 3 complete! 🎉</p></div>'
def chip_at(cls, t, icon, big, small, x, y):
    kf(cls, L, [(0, "opacity:0;transform:translateY(12px)"), (t, "opacity:0;transform:translateY(12px)"), (t + .3, "opacity:1;transform:translateY(0)"), (7.5, "opacity:1"), (L, "opacity:0")])
    return (f'<div class="{cls}" style="position:absolute;left:{x}px;top:{y}px;width:160px;z-index:7;background:rgba(20,20,35,.82);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:9px 11px;display:flex;gap:9px;align-items:center">'
            f'<span style="font-size:22px">{icon}</span><div><p style="margin:0;{F};font-weight:700;font-size:18px;color:#7FD39B">{big}</p><p style="margin:0;font:500 11px -apple-system,system-ui;color:#B9BEC8">{small}</p></div></div>')
chips = (chip_at("cC1", 3, "💪", "Fitness +30%", "since the start", 22, 560) + chip_at("cC2", 3.4, "🪰", "−7 flies", "since the start", 206, 560)
         + chip_at("cC3", 3.8, "🧹", "Room 30%", "cleaner", 22, 628) + chip_at("cC4", 4.2, "⭐", "+120 pts", "you · +60 pot", 206, 628))
fill = kf("cBar", L, [(0, "transform:scaleX(0)"), (4.6, "transform:scaleX(0)"), (5.2, "transform:scaleX(1)"), (7.6, "transform:scaleX(1)"), (L, "transform:scaleX(0)")])
C = phone("radial-gradient(120% 70% at 50% 20%,#3B3470 0%,#1E1C33 55%,#121219 100%)", stage, confw + title + chips + bar(fill, 3, "#7FD39B"), "🔥 3-day streak")
# ---- D · slipped back (7 s)
L = 7
RBG = "radial-gradient(120% 70% at 50% 25%,#40324F 0%,#221B2B 55%,#141216 100%)"
stage = (layer(show("dSlump", L, 0, .9, .01), art("pose", 5, "d1", "slump", expr="Sad"))
         + layer(show("dMid", L, .9, 1.8, .45), art("avatar", 5, "d2", expr="Sad"), 2)
         + layer(show("dNow", L, 1.8, 6.8, .45), art("avatar", 4, "d3", expr="Sad"), 3))
flash = f'<div class="{kf("dFlash", L, [(0, "opacity:0"), (1.4, "opacity:0"), (1.7, "opacity:.35"), (2.1, "opacity:0"), (L, "opacity:0")])}" style="position:absolute;inset:0;background:#FF6B6B;z-index:6"></div>'
head = f'<div class="{pop("dTitle", L, .2, 6.4)}" style="position:absolute;left:0;right:0;top:110px;text-align:center;z-index:7"><p style="margin:0;{F};font-weight:700;font-size:32px;color:#fff">Slipped back 😬</p><p style="margin:4px 0 0;font:500 14px -apple-system,system-ui;color:#C9CDD6">Day 5 → day 4</p></div>'
drain = kf("dBar", L, [(0, "transform:scaleX(1)"), (1.8, "transform:scaleX(1)"), (2.4, "transform:scaleX(0)"), (L, "transform:scaleX(0)")])
D = phone(RBG, stage, flash + head + bubble(pop("dBub", L, 2.4, 6.2), "“Mark skipped my wash and tidy. John skipped my brain and gym. I'm going backwards.”").replace("top:118px", "top:620px") + bar(drain, 4, "#FF6B6B"), "Streak reset")
def col(p, t, s):
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:10px"><div style="width:273px;height:591px"><div style="transform:scale(.7);transform-origin:0 0">{p}</div></div>'
            f'<p style="margin:6px 0 0;{F};font-weight:600;font-size:18px;color:#F4F5F7">{t}</p><p style="margin:0;font-size:13px;color:#B9BEC8;text-align:center">{s}</p></div>')
row = col(A, "Opening the app", "Wave, then the mood line") + col(B, "Task done", "Mark washes Gary: flies leave, points, bar") + col(C, "Day complete", "Confetti, jump, totals, bar") + col(D, "Slipped back", "Slump, step back, bar drains, names")
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 16 · Animation preview</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}} {" ".join(CSS)}</style>
</helmet>
<div style="width:1240px;height:860px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Design 16 · Animation preview</h1>
<p style="margin:0;{F};font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p></div>
<div style="display:flex;justify-content:space-between">{row}</div>
<p style="margin:0;font-size:14px;color:#C9CDD6">Rough preview of the timings on Design 15: poses switch between key frames here; in the app the arms move smoothly between them.</p>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":860}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Preview.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Preview.dc.html"] = {"x": 5280, "y": 9600, "w": 1240, "h": 860, "title": "Design 16 · Animation preview"}
if "Preview.dc.html" not in c["order"]: c["order"].append("Preview.dc.html")
c["launch"] = {"view": "focused", "file": "Preview.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
print("ok", len(html))
