"""reward.html: the score moment as a 4-beat sequence (what you see; sound and vibration in the captions)."""
import math
from build_p1 import CSS, phone, cell, page
FONT = "@font-face{font-family:Archivo;src:url(../brand/archivo-black-latin-400-normal.woff2)}"
CSS2 = FONT + CSS + """
.dim{position:absolute;inset:0;background:rgba(17,17,17,.74);z-index:2}
.big{font-family:Archivo;letter-spacing:-1px;line-height:1}
.wal{position:absolute;top:56px;right:16px;z-index:30;background:#fff;border-radius:22px;padding:7px 14px 7px 8px;display:flex;align-items:center;gap:8px;font-weight:800;font-size:17px;box-shadow:0 4px 16px rgba(0,0,0,.25)}
.tile2{flex:1;border-radius:20px;overflow:hidden;background:#fff;border:2px solid #111111;text-align:center}
.tile2 .h{background:#111111;color:#fff;font-size:11px;font-weight:800;letter-spacing:1px;padding:6px 0}
.tile2 .v{padding:12px 0 13px;font-size:26px;display:flex;justify-content:center;align-items:center;gap:7px}
"""
def coin(sz, rot=0, x=None, y=None, op=1, z=20):
    pos = f"position:absolute;left:{x}px;top:{y}px;" if x is not None else ""
    return (f'<svg width="{sz}" height="{sz}" viewBox="0 0 40 40" style="{pos}transform:rotate({rot}deg);opacity:{op};z-index:{z};flex:none">'
            '<circle cx="20" cy="21.5" r="18" fill="#B87A00"/><circle cx="20" cy="20" r="18" fill="#F2A900"/><circle cx="20" cy="20" r="14.5" fill="#FFC72E"/>'
            '<circle cx="20" cy="20" r="14.5" fill="none" stroke="#E09A00" stroke-width="1.6"/>'
            '<text x="20" y="26.5" text-anchor="middle" font-family="Archivo" font-size="17" fill="#C98700">g</text>'
            '<path d="M9.5 15a12 12 0 0 1 7-6.5" stroke="#FFF1B8" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>')
def burst(cx, cy, r1, r2, n=14, col="#B8E62E", op=1):
    pts = []
    for i in range(2 * n):
        a = math.pi * i / n - math.pi / 2; r = r1 if i % 2 == 0 else r2
        pts.append(f"{cx + r*math.cos(a):.0f},{cy + r*math.sin(a):.0f}")
    return f'<svg width="402" height="872" style="position:absolute;inset:0;z-index:3" viewBox="0 0 402 872"><polygon points="{" ".join(pts)}" fill="{col}" opacity="{op}"/></svg>'
def rays(cx, cy, r, n=14, col="#B8E62E", op=.9, disc=None, disc_r=0):
    o = ""
    for i in range(n):
        a = 2 * math.pi * i / n; w = math.pi / n * .55
        p = [(cx, cy), (cx + r * math.cos(a - w), cy + r * math.sin(a - w)), (cx + r * math.cos(a + w), cy + r * math.sin(a + w))]
        o += '<polygon points="' + " ".join(f"{x:.0f},{y:.0f}" for x, y in p) + '"/>'
    d = f'<circle cx="{cx}" cy="{cy}" r="{disc_r}" fill="{disc}"/>' if disc else ""
    return f'<svg width="402" height="872" style="position:absolute;inset:0;z-index:3" viewBox="0 0 402 872"><g fill="{col}" opacity="{op}">{o}</g>{d}</svg>'
def confetti(seed=3, n=34, top=120, bottom=560):
    import random
    r = random.Random(seed); o = ""
    cols = ["#B8E62E", "#FFFFFF", "#FFC72E", "#111111"]
    for i in range(n):
        x, y = r.uniform(10, 380), r.uniform(top, bottom); c = cols[i % 4]
        w, h = (r.choice([6, 8]), r.choice([12, 16])) if i % 3 else (9, 9)
        rad = "50%" if i % 3 == 0 else "2px"
        o += f'<i style="position:absolute;left:{x:.0f}px;top:{y:.0f}px;width:{w}px;height:{h}px;border-radius:{rad};background:{c};transform:rotate({r.uniform(0,180):.0f}deg);z-index:6;{"outline:1px solid rgba(0,0,0,.08)" if c=="#FFFFFF" else ""}"></i>'
    return o
WAL = lambda n, glow=False: f'<div class="wal" style="{"box-shadow:0 0 0 4px #B8E62E,0 4px 16px rgba(0,0,0,.25)" if glow else ""}">{coin(26)}{n}</div>'
ROOM = '<div class="room" style="top:-150px"></div>'
SAMS = 'class="gs" style="bottom:270px;height:470px;left:58%;z-index:5"'
# beat 1: the stamp
b1 = phone(ROOM + '<div class="dim"></div>' + rays(201, 470, 560, 14, "#FFFFFF", .10, "#B8E62E", 150)
    + f'<img {SAMS} src="sam_g_yay.png">' + confetti(3, 30, 230, 560)
    + '<div style="position:absolute;top:108px;left:0;right:0;text-align:center;z-index:7"><div class="big" style="font-size:64px;color:#fff;-webkit-text-stroke:0;text-shadow:0 5px 0 #111111">PERFECT!</div>'
    + '<div style="display:inline-block;margin-top:14px;background:#111111;color:#B8E62E;font-weight:800;font-size:15px;border-radius:14px;padding:7px 14px">36 of 36 caught</div></div>' + WAL("620"), bg="#111")
# beat 2: coins fly to the wallet
arc = [(170, 520, 40, -10, 1), (205, 470, 38, 15, 1), (240, 410, 34, -20, 1), (268, 340, 30, 10, .95), (292, 270, 27, 0, .9), (312, 200, 24, -15, .85), (330, 140, 22, 8, .8), (150, 560, 40, 25, 1), (230, 560, 38, -5, 1)]
b2 = phone(ROOM + '<div class="dim"></div>' + rays(201, 470, 560, 14, "#FFFFFF", .08, "#B8E62E", 140) + f'<img {SAMS} src="sam_g_yay.png">'
    + "".join(coin(s, r, x, y, op) for x, y, s, r, op in arc)
    + '<div style="position:absolute;top:620px;left:0;right:0;text-align:center;z-index:21"><span class="big" style="font-size:88px;color:#fff;text-shadow:0 6px 0 #111111">+15</span></div>' + WAL("628", True), bg="#111")
# beat 3: the summary
def summary(title, sub, pts, tiles, note, perfect=True, wal=("620", "635")):
    chip = '<span class="chip l">Perfect &middot; +50% bonus</span>' if perfect else '<span class="muted">Catch them all for +50%</span>'
    bonus = "+15" if perfect else "+9"
    return phone(ROOM + '<div class="dim" style="background:rgba(17,17,17,.22)"></div>' + (rays(201, 380, 560, 14, "#FFFFFF", .10, "#B8E62E", 130) if perfect else "")
        + f'<img class="gs" src="{"sam_g_yay.png" if perfect else "sam_d6_t.png"}" style="bottom:286px;height:450px;left:58%;z-index:5">'
        + f'<div class="wal" style="top:56px;right:16px">{coin(26)}{wal[0]} <span style="color:#1F8A4C">&rarr; {wal[1]}</span></div>'
        + '<div class="sheet" style="z-index:10;padding:18px 22px 28px;border-radius:32px 32px 0 0;text-align:center">'
        + '<div style="width:40px;height:5px;border-radius:3px;background:#E1E1E5;margin:-6px auto 14px"></div>'
        + f'<div class="big" style="font-size:28px">{title}</div><div class="muted" style="font-size:14px;margin-top:4px">{sub}</div>'
        + f'<div style="font-size:54px;font-weight:900;margin:8px 0 6px;display:flex;justify-content:center;align-items:center;gap:12px;letter-spacing:-1px">{coin(44)}{bonus}</div>'
        + f'<div style="margin-bottom:6px;min-height:28px">{chip}</div><div class="muted" style="font-size:13px;margin-bottom:12px">{note}</div><div class="btn" style="font-size:18px;padding:17px">Nice</div></div>', bg="#111")
b3 = summary("Perfect meal!", "36 of 36 caught", "355", [("POINTS", coin(28) + "+15"), ("CAUGHT", "36/36"), ("BONUS", "+50%")], "3 of 5 jobs done today · +3 to the group pot")
b4 = summary("Good meal", "31 of 36 caught", "349", [("POINTS", coin(28) + "+9"), ("CAUGHT", "31/36")], "3 of 5 jobs done today · +2 to the group pot", perfect=False, wal=("620", "629"))
html = page("Grumani reward moment", [
    cell("Beat 1 · The stamp (0 to 0.6 s)", "Screen dims, the burst spins in, PERFECT! drops and squashes, confetti pops, Sam cheers. Sound: a bright 3-note chime. Vibration: one strong tap.", b1),
    cell("Beat 2 · Coins to the wallet (0.6 to 1.8 s)", "Coins pop out of Sam and arc into the wallet, one clink each, rising in pitch. The wallet bumps and counts up. Vibration: a light tick per coin.", b2),
    cell("Beat 3 · The summary (from 1.8 s)", "The card slides up with the numbers. A soft 'ta-da' as it lands. Tap anywhere at any point to skip to here.", b3),
    cell("Not perfect", "Same three beats, calmer: no stamp or burst, fewer coins, the same clinks. It still feels good.", b4)])
open("reward.html", "w").write(html.replace(f"<style>{CSS}</style>", f"<style>{CSS2}</style>"))
print("ok")
