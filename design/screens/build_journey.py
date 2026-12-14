"""journey.html: the Journey tab (path, before and after) and the Day complete moment."""
import math
from build_p1 import CSS, phone, cell, page, tabs, ic, ICON
from build_reward import CSS2 as RCSS, coin, rays, confetti
CSS3 = RCSS + """
.pill2{display:flex;align-items:center;gap:8px;background:#fff;border-radius:24px;padding:4px 12px 4px 4px;font-weight:700;font-size:16px;box-shadow:0 2px 10px rgba(0,0,0,.08)}
.node{position:absolute;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;z-index:3}
.lab{position:absolute;font-size:12px;font-weight:700;z-index:3;white-space:nowrap}
.cardw{background:#fff;border-radius:24px;box-shadow:0 2px 10px rgba(0,0,0,.06)}
.ba{flex:1;border-radius:22px;background:#EDEDEF;height:330px;position:relative;overflow:hidden}
.ba img{position:absolute;left:50%;transform:translateX(-50%);bottom:-6px;height:118%}
.ba span{position:absolute;left:10px;top:10px;z-index:2}
.stat3{flex:1;background:#fff;border-radius:18px;padding:12px 6px;text-align:center}.stat3 b{display:block;font-family:Archivo;font-size:26px}.stat3 span{font-size:12px;color:#7a7a86;font-weight:600}
"""
TOPBAR = '<div class="top"><div class="pill2"><div class="av" style="background-image:url(sam_d6_face.png)"></div>Sam ▾</div><div class="coin"><div class="c"></div>620</div></div>'
# ---------- 1 · the path ----------
def path_screen():
    today = 6
    pts = []
    for d in range(31):   # winding path, day 0 at the bottom
        y = 572 - d * 12.4; x = 190 + 100 * math.sin(d * .42)
        pts.append((x, y))
    line = "M" + " L".join(f"{x:.0f} {y:.0f}" for x, y in pts)
    done = "M" + " L".join(f"{x:.0f} {y:.0f}" for x, y in pts[:today + 1])
    svg = (f'<svg width="402" height="872" viewBox="0 0 402 872" style="position:absolute;inset:0;z-index:2"><path d="{line}" fill="none" stroke="#E2E2E6" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'
           f'<path d="{done}" fill="none" stroke="#111111" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>')
    nodes = ""
    for d, (x, y) in enumerate(pts):
        if d == today:
            continue
        big = d in (0, 10, 30)
        s = 30 if big else 14
        bg = "#111111" if d < today else "#fff"
        bd = "" if d < today else "border:3px solid #E2E2E6;"
        col = "#fff" if d < today else "#7a7a86"
        nodes += f'<div class="node" style="left:{x-s/2:.0f}px;top:{y-s/2:.0f}px;width:{s}px;height:{s}px;background:{bg};{bd}color:{col}">{d if big else ""}</div>'
    x, y = pts[today]
    nodes += f'<div class="node" style="left:{x-30:.0f}px;top:{y-30:.0f}px;width:60px;height:60px;background:#B8E62E;box-shadow:0 0 0 5px #fff,0 6px 16px rgba(0,0,0,.2)"><div class="av" style="width:52px;height:52px;background-image:url(sam_d6_face.png)"></div></div>'
    nodes += f'<span class="lab" style="left:{x+38:.0f}px;top:{y-10:.0f}px;background:#111111;color:#fff;border-radius:10px;padding:4px 9px">Today · Day 6</span>'
    x0, y0 = pts[0]; x10, y10 = pts[10]; x30, y30 = pts[30]
    nodes += f'<span class="lab" style="left:{x0+24:.0f}px;top:{y0-9:.0f}px;color:#7a7a86">Rock bottom</span>'
    nodes += f'<span class="lab" style="left:{x10+24:.0f}px;top:{y10-9:.0f}px;color:#111">Day 10 · Back to normal</span>'
    goal = (f'<div style="position:absolute;left:{x30-62:.0f}px;top:{y30-188:.0f}px;width:124px;height:170px;border-radius:22px;background:#EEF7CF;overflow:hidden;z-index:3;border:2px solid #B8E62E">'
            '<img src="sam_goal_t.png" style="position:absolute;left:50%;transform:translateX(-50%);top:-14px;height:250px"></div>'
            f'<span class="lab" style="left:{x30+72:.0f}px;top:{y30-110:.0f}px">The goal</span>')
    head = '<div style="position:relative;z-index:4;padding:6px 20px 0"><div class="muted" style="font-weight:700;letter-spacing:.6px">THE LADS</div><div class="big" style="font-size:34px;margin-top:2px">Day 6 of 30</div><div class="muted" style="font-size:14px;margin-top:3px">4 days to back to normal · streak 4</div></div>'
    return phone(TOPBAR + head + '<div style="position:absolute;left:0;right:0;top:188px;bottom:0">' + svg + nodes + goal + '</div>' + tabs("Journey"), bg="#F6F6F7")
# ---------- 2 · before and after ----------
ba = phone(TOPBAR + '<div style="padding:10px 20px 0"><div class="big" style="font-size:30px">Before and after</div><div class="muted" style="font-size:14px;margin-top:4px">Six days of The Lads looking after him.</div></div>'
    + '<div style="display:flex;gap:10px;margin:16px 16px 0"><div class="ba"><span class="chip w">Day 0</span><img src="sam_d0_t.png"></div><div class="ba" style="background:#EEF7CF"><span class="chip">Today · Day 6</span><img src="sam_d6_t.png"></div></div>'
    + '<div style="display:flex;gap:10px;margin:12px 16px 0"><div class="stat3"><b>6</b><span>days</span></div><div class="stat3"><b>87</b><span>jobs done</span></div><div class="stat3"><b>-6</b><span>flies</span></div></div>'
    + '<div class="btn" style="margin:14px 16px 0;display:flex;justify-content:center;gap:8px;align-items:center"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>Share</div>'
    + tabs("Journey"), bg="#F6F6F7")
# ---------- 3 · day complete: the change ----------
ROOM = '<div class="room"></div>'
dc1 = phone(ROOM + '<div class="dim"></div>' + rays(201, 470, 560, 14, "#FFFFFF", .08)
    + '<div style="position:absolute;top:100px;left:0;right:0;text-align:center;z-index:7"><div class="big" style="font-size:46px;color:#fff;text-shadow:0 5px 0 #111">DAY 6 DONE!</div><div style="display:inline-block;margin-top:12px;background:#111;color:#B8E62E;font-weight:800;font-size:15px;border-radius:14px;padding:7px 14px">All 5 jobs · The Lads</div></div>'
    + '<div style="position:absolute;left:14px;right:14px;top:260px;display:flex;gap:10px;z-index:6">'
    + '<div class="ba" style="height:420px;background:rgba(255,255,255,.12)"><span class="chip w">Yesterday</span><img src="sam_d5_t.png" style="height:112%;opacity:.85"></div>'
    + '<div class="ba" style="height:420px;background:#EEF7CF;box-shadow:0 0 0 4px #B8E62E"><span class="chip">Today</span><img src="sam_d6_t.png" style="height:112%"></div></div>'
    + '<div style="position:absolute;left:190px;top:450px;width:34px;height:34px;border-radius:50%;background:#B8E62E;z-index:8;display:flex;align-items:center;justify-content:center;font-weight:900">›</div>'
    + '<div style="position:absolute;left:0;right:0;bottom:60px;text-align:center;z-index:7"><span class="chip w" style="font-size:15px;padding:9px 16px">Teeth whiter · the stubble is thicker</span></div>' + confetti(5, 24, 200, 700), bg="#111")
# ---------- 4 · day complete: the numbers and tomorrow ----------
dc2 = phone(ROOM + '<div class="dim" style="background:rgba(17,17,17,.45)"></div><img class="sam" src="sam_d6_t.png">'
    + '<div class="sheet" style="z-index:10;padding:22px 18px 30px;border-radius:34px 34px 0 0">'
    + '<div class="big" style="font-size:32px;text-align:center">Day 6 done</div><div class="muted" style="text-align:center;font-size:15px;margin:6px 0 16px">Sam: "I can almost see my feet."</div>'
    + '<div style="display:flex;gap:8px">' + "".join(f'<div class="tile2"><div class="h">{h}</div><div class="v big" style="font-size:24px">{v}</div></div>' for h, v in (("JOBS", "5/5"), ("STREAK", "4"), ("GROUP POT", coin(24) + "+10"))) + '</div>'
    + '<div style="margin-top:14px;border-radius:22px;background:#F6F6F7;display:flex;align-items:center;gap:12px;padding:10px 14px 0;overflow:hidden;height:150px">'
    + '<div style="flex:1;align-self:center;padding-bottom:10px"><div class="muted" style="font-weight:800;letter-spacing:.6px;font-size:12px">TOMORROW, IF ALL 5 GET DONE</div><div style="font-weight:800;font-size:18px;margin-top:4px;line-height:1.25">His two missing teeth come back.</div></div>'
    + '<div style="width:110px;height:150px;position:relative;flex:none"><img src="sam_d7_t.png" style="position:absolute;left:50%;transform:translateX(-50%);top:-6px;height:260px;filter:grayscale(1) brightness(1.15);opacity:.55"><span style="position:absolute;right:4px;bottom:10px;width:30px;height:30px;border-radius:50%;background:#111;color:#fff;display:flex;align-items:center;justify-content:center">' + ic(ICON.get("lock", '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')) + '</span></div></div>'
    + '<div class="btn" style="margin-top:14px;font-size:18px;padding:17px">See you tomorrow</div></div>', bg="#111")
html = page("Grumani journey and day complete", [
    cell("1 · Journey: the path", "Day 0 at the bottom to the goal at the top. Black = done, Sam's face = today, the goal look pinned at the top.", path_screen()),
    cell("2 · Journey: before and after", "Further down the same tab. Day 0 next to today, both standing calmly. Share makes a card with the Grumani mark.", ba),
    cell("3 · Day complete: the change", "Plays over Home when the last job of the day is done. Yesterday turns into today; one line says what changed. Chime, confetti, firm vibration.", dc1),
    cell("4 · Day complete: the numbers", "The numbers count up with coin clinks, then a peek at tomorrow's change (greyed until it's earned).", dc2)])
NEUT = {"#F6F6F7": "#F5F5F5", "#7a7a86": "#777777", "#E2E2E6": "#E2E2E2", "#EDEDEF": "#EDEDED", "#E6E6EA": "#E6E6E6", "#A3A3AE": "#A3A3A3",
        "#ECECF0": "#ECECEC", "#55555F": "#555555", "#4b4b57": "#4B4B4B", "#C9C9D2": "#C9C9C9", "#E4E4EA": "#E4E4E4", "#DCE8F0": "#E2E2E2"}
out = html.replace(f"<style>{CSS}</style>", f"<style>{CSS3}</style>")
for a, b in NEUT.items():
    out = out.replace(a, b).replace(a.lower(), b)
open("journey.html", "w").write(out)
print("journey ok")
