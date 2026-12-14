"""games.html: the five job mini-games and the score card, one shared game frame."""
from build_p1 import CSS, ic, ICON, phone, cell, page, COIN
CSS2 = CSS + """
.gtop{position:absolute;top:56px;left:16px;right:16px;display:flex;justify-content:space-between;align-items:center;z-index:20}
.gb{background:rgba(255,255,255,.94);border-radius:20px;padding:8px 14px;font-weight:800;font-size:15px;display:flex;gap:7px;align-items:center;box-shadow:0 2px 12px rgba(0,0,0,.12)}
.gx{width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.94);display:flex;align-items:center;justify-content:center;box-shadow:0 2px 12px rgba(0,0,0,.12)}
.gsub{position:absolute;top:108px;left:0;right:0;display:flex;justify-content:center;gap:8px;z-index:20}
.chip{background:#111111;color:#fff;border-radius:14px;padding:6px 12px;font-size:13px;font-weight:700}
.chip.w{background:rgba(255,255,255,.94);color:#111111;box-shadow:0 2px 10px rgba(0,0,0,.1)}
.chip.l{background:#B8E62E;color:#111111}
.veil{position:absolute;inset:0;background:rgba(246,246,247,.55);z-index:1}
.gs{position:absolute;left:50%;transform:translateX(-50%);z-index:4}
.pop{position:absolute;z-index:9;font-weight:900;font-size:22px;color:#111111;background:#B8E62E;border-radius:12px;padding:2px 9px}
.panel{position:absolute;left:12px;right:12px;bottom:26px;background:#fff;border-radius:28px;padding:16px 18px 18px;z-index:10;box-shadow:0 10px 30px rgba(0,0,0,.14)}
.fall{position:absolute;z-index:6}
@font-face{font-family:AB;src:url(../brand/archivo-black-latin-400-normal.woff2)}
.trail{position:absolute;width:3px;border-radius:2px;background:linear-gradient(rgba(17,17,17,0),rgba(17,17,17,.18))}
"""
def timer(t, frac, warn=False):
    c = "#FF4D5E" if warn else "#111111"
    import math
    r = 9; L = 2 * math.pi * r
    return (f'<span class="gb" style="color:{c}"><svg width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="{r}" fill="none" stroke="#E6E6EA" stroke-width="3"/>'
            f'<circle cx="11" cy="11" r="{r}" fill="none" stroke="{c}" stroke-width="3" stroke-linecap="round" stroke-dasharray="{L*frac:.1f} {L:.1f}" transform="rotate(-90 11 11)"/></svg>{t}</span>')
X = '<span class="gx"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></span>'
def top(icon, name, right): return f'<div class="gtop">{X}<span class="gb">{ic(ICON[icon]) if icon else ""}{name}</span>{right}</div>'

# ---------- food art (flat, one highlight) ----------
F = {
 "burger": '<path d="M8 30C8 16 18 10 32 10s24 6 24 20z" fill="#E8A54B"/><path d="M14 20h4M24 16h4M36 17h4M44 22h4" stroke="#FFF2D2" stroke-width="2.4" stroke-linecap="round"/><rect x="6" y="30" width="52" height="7" rx="3.5" fill="#5BB84A"/><rect x="7" y="36" width="50" height="9" rx="4.5" fill="#7A3E22"/><path d="M8 44h48v4a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z" fill="#E8A54B"/>',
 "apple": '<path d="M32 18c-6-5-20-4-22 10-2 16 10 28 22 26 12 2 24-10 22-26-2-14-16-15-22-10z" fill="#E5483D"/><path d="M32 18c0-6 2-10 6-12" stroke="#6B4423" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M34 12c6-6 14-4 16-2-4 4-10 6-16 2z" fill="#5BB84A"/><ellipse cx="21" cy="28" rx="4" ry="7" fill="#FFFFFF" opacity=".35"/>',
 "banana": '<path d="M10 16c4 22 22 36 46 30-2 6-12 10-22 8C18 50 6 34 8 16z" fill="#F7CF45"/><path d="M10 16c6 18 22 28 44 28" stroke="#D9A92A" stroke-width="2.4" fill="none"/><path d="M8 12l3 5" stroke="#6B4423" stroke-width="4" stroke-linecap="round"/>',
 "pizza": '<path d="M32 58L8 12c16-6 32-6 48 0z" fill="#F4C35A"/><path d="M8 12c16-6 32-6 48 0l-3 6c-14-5-28-5-42 0z" fill="#D98A3A"/><circle cx="26" cy="24" r="4.5" fill="#D9473B"/><circle cx="38" cy="27" r="4.5" fill="#D9473B"/><circle cx="32" cy="40" r="4" fill="#D9473B"/>',
 "donut": '<circle cx="32" cy="32" r="24" fill="#E0A863"/><path d="M10 30c0-12 10-22 22-22s22 10 22 22c-4 4-8 0-12 3s-6 6-10 4-6-4-10-2-8 2-12-5z" fill="#F28DB2"/><circle cx="32" cy="30" r="8" fill="#fff" opacity="0"/><circle cx="32" cy="30" r="7.5" fill="#E0A863"/><path d="M20 18l3 2M40 14l2 3M46 24l3 1M16 26l3-1M28 12l3 1" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
 "broccoli": '<path d="M28 34h8l3 22h-14z" fill="#8CC56A"/><circle cx="22" cy="26" r="11" fill="#3E9B45"/><circle cx="42" cy="26" r="11" fill="#3E9B45"/><circle cx="32" cy="16" r="12" fill="#4CAF50"/><circle cx="28" cy="12" r="3" fill="#7CCB6C"/>',
 "drum": '<ellipse cx="26" cy="26" rx="18" ry="15" fill="#C97A34" transform="rotate(-30 26 26)"/><path d="M38 38l10 10" stroke="#F3E9D6" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="50" r="5" fill="#F3E9D6"/><ellipse cx="20" cy="20" rx="5" ry="3" fill="#fff" opacity=".3" transform="rotate(-30 20 20)"/>',
}
def food(k, x, y, sz=62, r=0, trail=40):
    t = f'<div class="trail" style="left:{x+sz/2-1.5:.0f}px;top:{y-trail}px;height:{trail}px"></div>' if trail else ""
    return t + f'<svg class="fall" width="{sz}" height="{sz}" viewBox="0 0 64 64" style="left:{x}px;top:{y}px;transform:rotate({r}deg)">{F[k]}</svg>'
ROOMBG = '<div class="room"></div><div class="veil"></div>'
def track(pos):   # drag strip under Sam
    return (f'<div style="position:absolute;left:28px;right:28px;bottom:40px;height:10px;border-radius:5px;background:rgba(17,17,17,.1);z-index:8"></div>'
            f'<div style="position:absolute;left:{pos}px;bottom:28px;width:58px;height:34px;border-radius:17px;background:#111111;z-index:9;display:flex;align-items:center;justify-content:center;gap:10px;color:#fff;font-weight:900">‹ ›</div>')
SAMW = 'style="bottom:58px;height:560px;left:{l}%"'
feed1 = phone(ROOMBG + top("meal", "Meal", timer("0:42", .7)) + '<div class="gsub"><span class="chip w">Caught 14</span><span class="chip w">Missed 0</span></div>'
    + food("apple", 60, 170, 58, -12) + food("pizza", 250, 220, 60, 18) + food("banana", 300, 330, 56, 30, 30) + food("burger", 104, 448, 60, 0, 60)
    + '<span class="pop" style="left:170px;top:420px">+1</span>'
    + f'<img class="gs" src="sam_g_feed.png" {SAMW.format(l=34)}>' + track(98), bg="#F6F6F7")
feed2 = phone(ROOMBG + top("meal", "Meal", timer("0:12", .2, True)) + '<div class="gsub"><span class="chip l">Faster</span><span class="chip w">Caught 31</span><span class="chip w">Missed 0</span></div>'
    + food("donut", 40, 160, 52, 20, 70) + food("drum", 150, 210, 54, -30, 80) + food("burger", 290, 175, 56, 10, 70) + food("broccoli", 210, 300, 54, 0, 80)
    + food("apple", 70, 330, 52, 8, 70) + food("pizza", 240, 428, 54, -8, 80)
    + f'<img class="gs" src="sam_g_feed.png" {SAMW.format(l=66)}>' + track(262), bg="#F6F6F7")
opts = [("54", 0), ("56", 1), ("48", 0), ("64", 0)]
brain = phone('<div class="room"></div><div class="veil" style="background:rgba(246,246,247,.86)"></div>' + top("brain", "Brain", timer("0:24", .8))
    + '<div style="position:absolute;top:120px;left:18px;right:18px;z-index:5;background:#fff;border-radius:26px;padding:20px 20px 18px;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.08)">'
    + '<span class="chip" style="font-size:12px;letter-spacing:.6px">MATHS</span><div style="font-size:52px;font-weight:900;letter-spacing:-1.5px;margin:14px 0 6px">7 × 8</div>'
    + '<div class="muted" style="margin-top:8px;font-weight:600">Question 1 of 3</div></div>'
    + '<div style="position:absolute;top:360px;left:18px;right:18px;display:grid;grid-template-columns:1fr 1fr;gap:12px;z-index:5">' + "".join(
        f'<div style="border-radius:22px;padding:24px 0;text-align:center;font-size:30px;font-weight:900;background:{"#B8E62E" if k else "#fff"};box-shadow:0 2px 8px rgba(0,0,0,.06)">{n}</div>' for n, k in opts) + '</div>'
    + '<img class="gs" src="sam_g_yay.png" style="bottom:-210px;height:600px">'
    + '<div class="bub" style="top:590px;left:auto;right:20px;max-width:150px;border-radius:18px 18px 4px 18px;z-index:6">Yes! 56. My brain is less soup.</div>', bg="#F6F6F7")
def trivia(tag, q, ans, qn, picked, right, say, t="0:17", frac=.55):
    return phone('<div class="room"></div><div class="veil" style="background:rgba(246,246,247,.86)"></div>' + top("brain", "Brain", timer(t, frac))
        + '<div style="position:absolute;top:120px;left:18px;right:18px;z-index:5;background:#fff;border-radius:26px;padding:20px 20px 18px;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.08)">'
        + f'<span class="chip" style="font-size:12px;letter-spacing:.6px">{tag}</span><div style="font-size:26px;font-weight:900;letter-spacing:-.5px;line-height:1.2;margin:14px 0 6px">{q}</div>'
        + f'<div class="muted" style="margin-top:8px;font-weight:600">Question {qn} of 3</div></div>'
        + '<div style="position:absolute;top:372px;left:18px;right:18px;display:grid;grid-template-columns:1fr 1fr;gap:12px;z-index:5">' + "".join(
            f'<div style="border-radius:22px;padding:22px 8px;text-align:center;font-size:20px;font-weight:800;background:{"#B8E62E" if i == right and picked is not None else "#fff"};box-shadow:0 2px 8px rgba(0,0,0,.06)">{n}</div>' for i, n in enumerate(ans)) + '</div>'
        + '<img class="gs" src="sam_g_yay.png" style="bottom:-210px;height:600px">'
        + f'<div class="bub" style="top:590px;left:auto;right:20px;max-width:150px;border-radius:18px 18px 4px 18px;z-index:6">{say}</div>', bg="#F6F6F7")
triv1 = trivia("TRIVIA", "Which planet is closest to the Sun?", ["Venus", "Mercury", "Mars", "Earth"], 2, 1, 1, "Mercury. I think. Yes.")
triv2 = trivia("TRIVIA", "How many legs does a spider have?", ["6", "8", "10", "12"], 3, 1, 1, "Eight. Too many. Still eight.", "0:06", .2)
pips = "".join(f'<i style="flex:1;height:8px;border-radius:4px;background:{"#111111" if i < 4 else ("#B8E62E" if i == 4 else "#E6E6EA")}"></i>' for i in range(8))
gym = phone(ROOMBG + top("gym", "Gym", '<span class="gb">Rep 5 / 8</span>')
    + '<div class="gsub"><span class="chip l">Perfect lift</span></div>'
    + '<img class="gs" src="sam_g_gym.png" style="bottom:250px;height:500px">'
    + '<div class="panel"><div style="display:flex;gap:5px;margin-bottom:16px">' + pips + '</div>'
    + '<div style="position:relative;height:44px;border-radius:22px;background:#F0F0F1;overflow:hidden"><div style="position:absolute;left:42%;width:18%;top:0;bottom:0;background:#B8E62E"></div>'
    + '<div style="position:absolute;left:49%;top:5px;width:10px;height:34px;border-radius:5px;background:#111111"></div></div>'
    + '<div class="muted ctr" style="margin:8px 0 12px;font-weight:600">Tap Lift when the marker is in the green</div><div class="btn" style="font-size:19px;padding:17px">Lift</div></div>', bg="#F6F6F7")
def junk(k, x, y, r=0, sz=58):
    s = {"paper": '<path d="M12 34l6-18 16-6 14 8 4 16-10 14-18 2z" fill="#F2F0EA"/><path d="M18 16l8 14 22 4M26 30l-8 18M34 10l-4 20" stroke="#C9C5B8" stroke-width="2" fill="none" stroke-linejoin="round"/>',
         "can": '<rect x="20" y="8" width="24" height="46" rx="5" fill="#D8DCE2"/><rect x="20" y="20" width="24" height="18" fill="#E5483D"/><rect x="20" y="8" width="24" height="5" rx="2.5" fill="#B8BEC7"/><rect x="24" y="14" width="4" height="38" fill="#fff" opacity=".35"/>',
         "box": '<path d="M6 24l26-10 26 10-26 10z" fill="#E8C688"/><path d="M6 24v18l26 12V34z" fill="#D9AE62"/><path d="M58 24v18L32 54V34z" fill="#C79A4E"/><circle cx="30" cy="22" r="3" fill="#D9473B" opacity=".7"/>',
         "peel": '<path d="M32 12c-2 10-4 20 0 30" stroke="#F7CF45" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M32 40c-10-2-18 4-22 12M32 40c10-2 18 4 22 12M32 40c0 6 0 12-2 16" stroke="#F2C230" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M32 8v6" stroke="#6B4423" stroke-width="4" stroke-linecap="round"/>'}[k]
    return f'<svg width="{sz}" height="{sz}" viewBox="0 0 64 64" style="position:absolute;left:{x}px;top:{y}px;transform:rotate({r}deg);z-index:7;filter:drop-shadow(0 3px 2px rgba(0,0,0,.25))">{s}</svg>'
BIN = '<svg width="96" height="112" viewBox="0 0 96 112" style="position:absolute;left:18px;bottom:40px;z-index:8;filter:drop-shadow(0 6px 6px rgba(0,0,0,.25))"><path d="M14 30h68l-7 76a6 6 0 0 1-6 6H27a6 6 0 0 1-6-6z" fill="#2A2B30"/><rect x="8" y="18" width="80" height="14" rx="7" fill="#111111"/><rect x="38" y="10" width="20" height="10" rx="5" fill="#111111"/><path d="M36 46v50M48 46v50M60 46v50" stroke="#45464D" stroke-width="4" stroke-linecap="round"/></svg>'
tidy = phone('<div class="room"></div>' + top("tidy", "Tidy", '<span class="gb">4 / 7</span>') + '<div class="gsub"><span class="chip w">Missed 0</span></div>'
    + '<img class="gs" src="sam_g_tidy.png" style="bottom:176px;height:510px;z-index:3">'
    + junk("box", 250, 650, -6, 70) + junk("can", 322, 600, 22) + junk("peel", 150, 720, 10, 54) + junk("paper", 300, 730, -20)
    + '<svg style="position:absolute;left:66px;top:560px;z-index:9" width="230" height="160" viewBox="0 0 230 160" fill="none"><path d="M215 130C170 20 70 0 20 70" stroke="#fff" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round"/><path d="M20 70l4-18M20 70l18-2" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>'
    + '<div style="position:absolute;left:300px;top:690px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #fff;z-index:9"></div>' + BIN
    + '<span class="pop" style="left:36px;top:640px">+1</span>', bg="#222")
def smudge(x, y, w, h, r=0, clean=False):
    if clean:
        return "".join(f'<i style="position:absolute;left:{x+dx}px;top:{y+dy}px;width:{s}px;height:{s}px;border-radius:50%;background:rgba(255,255,255,.85);box-shadow:inset -2px -2px 0 rgba(160,200,230,.6);z-index:8"></i>' for dx, dy, s in ((0, 6, 16), (12, 0, 20), (26, 8, 14), (10, 18, 12)))
    return f'<i style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{h}px;border-radius:46% 54% 60% 40%/55% 45% 55% 45%;background:rgba(96,70,30,.7);transform:rotate({r}deg);z-index:8;filter:blur(.6px)"></i>'
SPONGE = '<svg width="78" height="58" viewBox="0 0 78 58" style="position:absolute;left:282px;top:500px;z-index:10;transform:rotate(-14deg);filter:drop-shadow(0 6px 6px rgba(0,0,0,.25))"><rect x="2" y="12" width="74" height="44" rx="12" fill="#F7CF45"/><rect x="2" y="2" width="74" height="18" rx="9" fill="#5BB84A"/><circle cx="20" cy="36" r="3" fill="#D9A92A"/><circle cx="38" cy="44" r="2.5" fill="#D9A92A"/><circle cx="56" cy="34" r="3" fill="#D9A92A"/><circle cx="46" cy="28" r="2" fill="#D9A92A"/></svg>'
wash = phone('<div class="room"></div><div class="veil" style="background:rgba(220,232,240,.6)"></div>' + top("", "Shower", timer("0:07", .35, True)) + '<div class="gsub"><span class="chip w">Spots 4 / 6</span></div>'
    + '<img class="gs" src="sam_g_wash.png" style="bottom:-300px;height:1000px">'
    + smudge(184, 362, 0, 0, 0, True) + smudge(136, 470, 0, 0, 0, True) + smudge(184, 660, 0, 0, 0, True) + smudge(240, 560, 0, 0, 0, True)
    + smudge(236, 470, 34, 24, -12) + smudge(66, 680, 40, 30, 10) + smudge(252, 812, 48, 32, -8) + smudge(110, 760, 44, 30, 14) + SPONGE, bg="#F6F6F7")

# ---------- shower: rinse and clean (after the scrub) ----------
def streams():
    import random
    r = random.Random(4); o = ""
    for i in range(34):
        x = 70 + i * 8 + r.uniform(-3, 3); y0 = 150 + r.uniform(0, 40); h = r.uniform(120, 520)
        o += f'<i style="position:absolute;left:{x:.0f}px;top:{y0:.0f}px;width:3px;height:{h:.0f}px;border-radius:2px;background:rgba(150,205,240,{r.uniform(.45,.8):.2f});z-index:7"></i>'
    for i in range(26):
        x = r.uniform(70, 340); y = r.uniform(200, 760)
        o += f'<i style="position:absolute;left:{x:.0f}px;top:{y:.0f}px;width:7px;height:11px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:rgba(150,205,240,.85);z-index:8"></i>'
    return o
HEAD = ('<svg width="402" height="190" viewBox="0 0 402 190" style="position:absolute;left:0;top:40px;z-index:9">'
        '<path d="M402 40H250q-20 0-20 20v40" stroke="#B9BDC4" stroke-width="12" fill="none" stroke-linecap="round"/>'
        '<path d="M120 112q81-44 222 0v10H120z" fill="#D4D7DC"/><rect x="120" y="118" width="222" height="12" rx="6" fill="#9CA1AA"/>'
        + "".join(f'<circle cx="{140+i*16}" cy="124" r="2.4" fill="#6E737C"/>' for i in range(12)) + '</svg>')
def suds(x, y, drip=0):
    o = "".join(f'<i style="position:absolute;left:{x+dx}px;top:{y+dy}px;width:{s}px;height:{s}px;border-radius:50%;background:rgba(255,255,255,.95);box-shadow:inset -2px -2px 0 rgba(150,205,240,.6);z-index:8"></i>' for dx, dy, s in ((0, 6, 16), (12, 0, 20), (26, 8, 14), (10, 18, 12)))
    if drip: o += f'<i style="position:absolute;left:{x+14}px;top:{y+28}px;width:6px;height:{drip}px;border-radius:3px;background:rgba(255,255,255,.8);z-index:8"></i>'
    return o
rinse = phone('<div class="room"></div><div class="veil" style="background:rgba(220,232,240,.6)"></div>' + top("", "Shower", '<span class="gb">Rinsing</span>')
    + HEAD + '<img class="gs" src="sam_g_rinse.png" style="bottom:20px;height:640px">' + streams()
    + suds(150, 470, 40) + suds(230, 520, 60) + suds(120, 620, 30) + suds(250, 690, 50)
    + '<div style="position:absolute;left:0;right:0;bottom:30px;text-align:center;z-index:10"><span class="chip w">The suds wash off</span></div>', bg="#F6F6F7")
clean = phone('<div class="room" style="background-image:url(room_normal.png)"></div><div class="veil" style="background:rgba(220,232,240,.35)"></div>' + top("", "Shower", '<span class="gb">Done</span>')
    + '<img class="gs" src="sam_g_clean.png" style="bottom:20px;height:640px">'
    + "".join(f'<i style="position:absolute;left:{x}px;top:{y}px;width:6px;height:9px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:rgba(170,215,245,.9);box-shadow:inset 1px 1px 0 #fff;z-index:8"></i>' for x, y in ((150,470),(250,500),(130,600),(270,640),(200,700),(160,760),(240,560))) + '<div class="bub" style="top:170px;left:auto;right:20px;max-width:180px;z-index:9;border-radius:18px 18px 4px 18px">I smell like a person again.</div>'
    + '<div style="position:absolute;left:0;right:0;bottom:30px;display:flex;justify-content:center;gap:8px;z-index:10"><span class="chip l">Fresh</span><span class="chip w">Flies gone</span><span class="chip w">Smell gone</span></div>', bg="#F6F6F7")

def result(title, sub, pts, extra, perfect=True, face="sam_g_yay.png", wallet=("620", "635")):
    conf = ""
    if perfect:
        cols = ["#B8E62E", "#111111", "#FFFFFF", "#B8E62E", "#1F8A4C"]
        for k in range(26):
            x = 14 + (k * 53) % 372; y = 96 + (k * 71) % 300; r = (k * 37) % 180
            conf += f'<i style="position:absolute;left:{x}px;top:{y}px;width:{7+k%3*2}px;height:{12+k%2*4}px;background:{cols[k%5]};border-radius:2px;transform:rotate({r}deg);z-index:7;box-shadow:0 0 0 1px rgba(0,0,0,.08)"></i>'
    coins = "".join(f'<span class="c" style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{w}px;z-index:8"></span>' for x, y, w in ((250, 150, 22), (292, 118, 18), (330, 92, 14), (352, 72, 11))) if perfect else "".join(f'<span class="c" style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{w}px;z-index:8"></span>' for x, y, w in ((270, 138, 20), (322, 100, 14)))
    top = (f'<div style="position:absolute;top:56px;right:16px;z-index:9" class="gb"><span class="c" style="width:20px;height:20px"></span>{wallet[0]}'
           f'<span style="color:#1F8A4C">&rarr; {wallet[1]}</span></div>')
    return phone('<div class="room" style="top:-150px"></div><div class="veil" style="background:rgba(246,246,247,.30)"></div>' + conf + coins + top
        + f'<img class="gs" src="{face}" style="bottom:286px;height:450px;z-index:4;left:58%">'
        + '<div style="position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:32px 32px 0 0;padding:18px 22px 28px;text-align:center;box-shadow:0 -10px 40px rgba(0,0,0,.16);z-index:9">'
        + '<div style="width:40px;height:5px;border-radius:3px;background:#E1E1E5;margin:-8px auto 14px"></div>'
        + f'<b style="font-size:28px;display:block;letter-spacing:-.5px;font-family:AB,Inter,sans-serif;font-weight:400">{title}</b><div class="muted" style="font-size:14px;margin-top:4px">{sub}</div>'
        + f'<div style="font-size:54px;font-weight:900;margin:8px 0 6px;display:flex;justify-content:center;align-items:center;gap:12px;letter-spacing:-1px"><span class="c" style="width:44px;height:44px"></span>{pts}</div>'
        + f'<div style="margin-bottom:14px;min-height:28px">{extra}</div><div class="btn">Nice</div></div>', bg="#F6F6F7")
res1 = result("Perfect meal!", "36 of 36 caught", "+15", '<span class="chip l">Perfect &middot; +50% bonus</span>')
res2 = result("Good meal", "31 of 36 caught", "+9", '<span class="muted">Catch them all for +50%</span>', False, "sam_d6_t.png", ("620", "629"))
leave = phone('<div class="room"></div><div class="veil" style="background:rgba(17,17,17,.45)"></div>' + top("gym", "Gym", '<span class="gb">Rep 5 / 8</span>')
    + '<img class="gs" src="sam_g_gym.png" style="bottom:300px;height:430px;left:50%;z-index:3;transform:translateX(-50%)">'
    + '<div class="sheet" style="z-index:50;padding:18px 22px 28px"><div style="width:40px;height:5px;border-radius:3px;background:#E1E1E1;margin:-6px auto 14px"></div>'
    + '<div style="font-family:AB;font-size:26px;letter-spacing:-.5px;line-height:1.1">Leave the game?</div>'
    + '<p style="font-size:15px;color:#555555;line-height:1.45;margin:8px 0 18px">Your go is not used up. You can play again today.</p>'
    + '<div class="btn" style="font-size:18px;padding:17px">Keep playing</div><div class="btn" style="background:#fff;color:#111111;border:1.5px solid #D0D0D0;margin-top:10px;font-size:18px;padding:17px">Leave</div></div>')
games = page("Grumani mini-games", [
    cell("1 · Meal", "Food falls from the top. Drag Sam left and right; he catches it in his mouth. One minute.", feed1),
    cell("1b · Meal, last 20 seconds", "It speeds up and more food falls at once. Perfect: nothing dropped.", feed2),
    cell("2 · Brain", "1 maths and 2 trivia questions, one 30-second timer for all three. Perfect: 3 out of 3.", brain),
    cell("2b · Brain: trivia", "Questions 2 and 3 are general trivia, four answers, same timer.", triv1),
    cell("2c · Brain: last question", "The timer is shared across all three questions. Perfect: 3 out of 3.", triv2),
    cell("3 · Gym", "A marker slides along the bar. Tap Lift when it is in the green: Sam does one rep. 8 reps.", gym),
    cell("4 · Tidy", "Flick each piece of rubbish into the bin. Perfect: no misses.", tidy),
    cell("5 · Shower: scrub", "Scrub every dirty spot before the time runs out. Perfect: every spot.", wash),
    cell("5b · Shower: rinse", "Automatic, about 2 seconds, no tapping. The water comes on and washes the suds and dirt off him.", rinse),
    cell("5c · Shower: clean", "He comes out clean: flies and smell gone. Then the reward moment plays.", clean),
    cell("The cross: Leave the game?", "The cross top left asks first. Leaving does not use up the go: the job stays to do and he can play again today.", leave),
    cell("Score: perfect", "Any score completes the job. Perfect earns +50%.", res1),
    cell("Score: not perfect", "Fewer points, same celebration. One go a day.", res2)])
open("games.html", "w").write(games.replace(f"<style>{CSS}</style>", f"<style>{CSS2}</style>"))
print("games ok")
