"""Mini-game props, each drawn in a 120x120 box in the same soft studio-3D style as Gary."""
from gen import el, P, E, C, R
from studio import lin, rad, blur, B
from studio2 import mix

def _shadow(d, y=104, rx=34):
    return E(60, y, rx, 6, fill="#000000", opacity=".18", filter=B(d + "b4"))

def _defs(d):
    return blur(d + "b2", 2) + blur(d + "b4", 4) + blur(d + "b8", 8)

def ball(d, cx, cy, r, base, name):
    """a shaded sphere-ish blob gradient"""
    g = rad(d + name, (0, mix(base, "#FFFFFF", .35)), (.6, base), (1, mix(base, "#000000", .25)), cx="35%", cy="30%", r="75%")
    return g, C(cx, cy, r, fill=B(d + name))

# ---------- Feed ----------
def plate(d):
    o = _shadow(d, 96, 46) + E(60, 84, 48, 14, fill="#D9DCE2") + E(60, 82, 46, 12, fill="#F7F8FA") + E(60, 82, 32, 8, fill="#ECEEF2")
    return o, ""

def apple(d):
    g, b = ball(d, 60, 64, 30, "#D7343F", "ap")
    o = _shadow(d) + b + P("M60 36 Q58 26 62 20", fill="none", stroke="#5A3A20", stroke_width=4, stroke_linecap="round")
    o += P("M62 30 Q76 20 84 30 Q72 36 62 30 Z", fill="#4E9A5A") + E(48, 52, 8, 5, fill="#FFFFFF", opacity=".5", filter=B(d + "b2"))
    return o, g

def banana(d):
    g = lin(d + "bn", (0, "#FFE680"), (1, "#E2B83A"), x2="0", y2="1")
    o = _shadow(d) + P("M24 50 Q44 96 96 66 Q100 60 94 58 Q52 80 30 44 Z", fill=B(d + "bn"))
    o += P("M24 50 L20 44 L28 42 Z", fill="#5A4A20") + P("M96 66 L102 64", fill="none", stroke="#5A4A20", stroke_width=4, stroke_linecap="round")
    return o, g

def broccoli(d):
    o = _shadow(d) + R(52, 60, 16, 36, 6, fill="#9CCB6A")
    for x, y, r in ((40, 52, 16), (60, 42, 18), (80, 52, 16), (50, 60, 14), (70, 60, 14)):
        o += C(x, y, r, fill="#3E8A4A") + C(x - 4, y - 5, r * .45, fill="#5BAA62")
    return o, ""

def chicken(d):
    g = rad(d + "ck", (0, "#E8A050"), (1, "#A8601E"), cx="35%", cy="30%", r="75%")
    o = _shadow(d) + E(52, 56, 30, 24, fill=B(d + "ck"), transform="rotate(-25 52 56)")
    o += R(70, 66, 26, 9, 4, fill="#F4EFE6", transform="rotate(35 70 66)") + C(94, 86, 7, fill="#F4EFE6") + C(88, 92, 6, fill="#F4EFE6")
    return o, g

def burger(d):
    o = _shadow(d) + E(60, 50, 40, 22, fill="#D9A04A") + R(18, 52, 84, 8, 4, fill="#7FC05A")
    o += R(20, 58, 80, 14, 6, fill="#5A3A20") + R(18, 70, 84, 6, 3, fill="#F2C14E") + R(22, 74, 76, 14, 6, fill="#E6B25A")
    for x, y in ((44, 40), (58, 34), (72, 40), (64, 46), (50, 46)):
        o += E(x, y, 2.4, 1.4, fill="#FFF3C4")
    return o, ""

def doughnut(d):
    o = _shadow(d) + C(60, 62, 34, fill="#E2A860") + C(60, 60, 30, fill="#F2A0C0") + C(60, 60, 11, fill="#D9DCE2")
    for k, (x, y) in enumerate(((44, 46), (76, 48), (40, 70), (80, 72), (60, 84), (58, 38))):
        o += R(x, y, 7, 3, 1.5, fill=["#FFFFFF", "#78B8F0", "#F2D57A"][k % 3], transform=f"rotate({k*40} {x} {y})")
    return o, ""

def pizza(d):
    o = _shadow(d) + P("M20 30 L100 30 L60 100 Z", fill="#F2C14E") + R(18, 24, 84, 12, 6, fill="#D9A04A")
    for x, y in ((48, 44), (70, 46), (60, 64), (54, 80)):
        o += C(x, y, 7, fill="#C8323C")
    return o, ""

def gas(d):
    o = ""
    for x, y, r in ((40, 66, 20), (62, 56, 24), (84, 68, 18), (58, 78, 18)):
        o += C(x, y, r, fill="#B8D46A", opacity=".55")
    o += P("M30 40 q6 -8 0 -16 M90 40 q6 -8 0 -16", fill="none", stroke="#8FB040", stroke_width=3, stroke_linecap="round", opacity=".7")
    return o, ""

# ---------- Scrub ----------
def sponge(d):
    g = lin(d + "sp", (0, "#FFE680"), (1, "#E8C040"), x2="0", y2="1")
    o = _shadow(d) + R(22, 42, 76, 48, 12, fill=B(d + "sp")) + R(22, 42, 76, 14, 10, fill="#4E9A5A")
    for x, y in ((36, 70), (52, 78), (70, 68), (84, 80), (60, 64)):
        o += C(x, y, 3, fill="#D9A830")
    return o, g

def foam(d):
    o = ""
    for x, y, r in ((34, 70, 16), (54, 58, 20), (78, 66, 18), (46, 82, 14), (70, 84, 14), (90, 82, 10)):
        o += C(x, y, r, fill="#FFFFFF") + C(x - r * .3, y - r * .3, r * .25, fill="#CFEFFF")
    return o, ""

def grime(d):
    o = ""
    for x, y, rx, ry in ((50, 56, 26, 18), (74, 70, 20, 14), (44, 78, 14, 10)):
        o += E(x, y, rx, ry, fill="#7A6A3A", opacity=".7", filter=B(d + "b2"))
    o += P("M40 40 q6 -8 0 -16 M78 44 q6 -8 0 -16", fill="none", stroke="#9CC23A", stroke_width=3, stroke_linecap="round", opacity=".8")
    return o, ""

def fly(d):
    o = E(48, 52, 14, 9, fill="#FFFFFF", opacity=".75", transform="rotate(-30 48 52)") + E(72, 52, 14, 9, fill="#FFFFFF", opacity=".75", transform="rotate(30 72 52)")
    o += E(60, 64, 12, 16, fill="#2A2B30") + C(60, 48, 9, fill="#2A2B30") + C(55, 46, 4, fill="#C8323C") + C(65, 46, 4, fill="#C8323C")
    o += P("M38 90 q8 -6 16 0 M66 92 q8 -6 16 0", fill="none", stroke="#9CA1AA", stroke_width=2, stroke_dasharray="3 4")
    return o, ""

def towel(d):
    o = _shadow(d) + R(22, 30, 76, 66, 8, fill="#78B8F0") + R(22, 30, 76, 66, 8, fill="#FFFFFF", opacity=".0")
    for y in (40, 84):
        o += R(22, y, 76, 5, 0, fill="#FFFFFF", opacity=".7")
    o += P("M22 30 Q60 42 98 30", fill="none", stroke="#5A98D0", stroke_width=3)
    return o, ""

def shower(d):
    o = P("M60 14 L60 30", fill="none", stroke="#9CA1AA", stroke_width=6) + P("M32 40 Q60 22 88 40 L82 48 L38 48 Z", fill="#B9BDC4")
    for k in range(7):
        x = 40 + k * 7
        o += P(f"M{x} 54 L{x-3+(k%3)*3} {84+(k%2)*10}", fill="none", stroke="#8FD3FF", stroke_width=3, stroke_linecap="round", stroke_dasharray="8 6")
    return o, ""

# ---------- Quiz ----------
def card(d, text="7 × 8 = ?"):
    o = _shadow(d, 100, 40) + R(16, 24, 88, 70, 12, fill="#FFFFFF") + R(16, 24, 88, 16, 12, fill="#5E7BEA") + R(16, 32, 88, 8, 0, fill="#5E7BEA")
    o += el("text", {"x": 60, "y": 72, "text-anchor": "middle", "font-family": "Fredoka, system-ui, sans-serif", "font-weight": "700", "font-size": "17", "fill": "#2A2B30"}, text)
    return o, ""

def timer(d):
    o = C(60, 62, 36, fill="#FFFFFF") + C(60, 62, 30, fill="none", stroke="#E6E8EC", stroke_width=8)
    o += P("M60 32 A30 30 0 1 1 33 74", fill="none", stroke="#FF8A5B", stroke_width=8, stroke_linecap="round")
    o += el("text", {"x": 60, "y": 70, "text-anchor": "middle", "font-family": "Fredoka, system-ui, sans-serif", "font-weight": "700", "font-size": "22", "fill": "#2A2B30"}, "7")
    return o, ""

def stamp(d, ok=True):
    col = "#3FAE68" if ok else "#D7343F"
    o = C(60, 60, 36, fill=col) + C(60, 60, 30, fill="none", stroke="#FFFFFF", stroke_width=3, opacity=".6")
    o += P("M44 62 L56 74 L78 48" if ok else "M46 46 L74 74 M74 46 L46 74", fill="none", stroke="#FFFFFF", stroke_width=9, stroke_linecap="round", stroke_linejoin="round")
    return o, ""

def lightbulb(d):
    o = C(60, 50, 26, fill="#FFE680") + C(60, 50, 34, fill="#FFE680", opacity=".3", filter=B(d + "b4"))
    o += R(48, 72, 24, 18, 4, fill="#9CA1AA") + P("M48 78 L72 78 M48 84 L72 84", fill="none", stroke="#6E737C", stroke_width=2)
    o += P("M52 52 Q60 40 68 52", fill="none", stroke="#E2B83A", stroke_width=3)
    return o, ""

# ---------- Rep it ----------
def dumbbell(d):
    o = _shadow(d) + R(26, 56, 68, 10, 5, fill="#9CA1AA")
    for x in (14, 88):
        o += R(x, 40, 18, 42, 5, fill="#2A2B30") + R(x + 2, 42, 5, 38, 3, fill="#55575F")
    return o, ""

def rope(d):
    o = P("M24 84 Q60 -10 96 84", fill="none", stroke="#FF7AD9", stroke_width=4)
    for x in (24, 96):
        o += R(x - 6, 82, 12, 22, 5, fill="#2A2B30")
    return o, ""

def mat(d):
    o = _shadow(d, 100, 50) + P("M14 74 L106 74 L96 96 L24 96 Z", fill="#7FD39B") + C(102, 70, 12, fill="#5CB87A") + C(102, 70, 6, fill="#7FD39B")
    return o, ""

def sweat(d):
    o = ""
    for x, y, s in ((40, 48, 1), (66, 38, .8), (78, 66, 1.1)):
        o += P(f"M{x} {y-14*s} Q{x+10*s} {y+2} {x} {y+8*s} Q{x-10*s} {y+2} {x} {y-14*s} Z", fill="#8FD3FF") + C(x - 3 * s, y, 2.5 * s, fill="#FFFFFF", opacity=".8")
    return o, ""

def powerbar(d):
    o = R(14, 48, 92, 24, 12, fill="#E6E8EC") + R(18, 52, 60, 16, 8, fill="#7FD39B") + R(18, 52, 60, 6, 3, fill="#FFFFFF", opacity=".35")
    o += P("M84 40 L76 60 L86 60 L78 82", fill="none", stroke="#F2C14E", stroke_width=5, stroke_linejoin="round", stroke_linecap="round")
    return o, ""

# ---------- Tidy ----------
def bin_(d):
    g = lin(d + "bi", (0, "#7A7E88"), (1, "#4E525A"), x2="1", y2="0")
    o = _shadow(d) + P("M30 40 L90 40 L84 100 L36 100 Z", fill=B(d + "bi")) + R(24, 32, 72, 10, 4, fill="#55575F")
    for x in (46, 60, 74):
        o += P(f"M{x} 50 L{x-1} 92", fill="none", stroke="#3A3D44", stroke_width=2)
    return o, g

def rubbish(d):
    o = _shadow(d, 100, 46) + P("M14 86 L64 86 L58 74 L20 74 Z", fill="#D9B57A") + C(32, 80, 3, fill="#C8323C")
    o += R(70, 62, 14, 26, 3, fill="#3A7BD5", transform="rotate(20 77 75)") + P("M86 92 Q98 76 110 92 Q98 86 86 92 Z", fill="#E2C44A")
    o += P("M40 56 L54 50 L58 66 L44 70 Z", fill="#C8323C") + P("M42 58 L54 54", fill="none", stroke="#FFFFFF", stroke_width=2)
    return o, ""

def sparkles(d):
    o = ""
    for x, y, r, c in ((60, 60, 24, "#FFE680"), (30, 34, 10, "#FFFFFF"), (92, 40, 12, "#FFFFFF"), (88, 90, 9, "#FFE680"), (28, 88, 8, "#FFFFFF")):
        o += P(f"M{x} {y-r} Q{x+r*.18} {y-r*.18} {x+r} {y} Q{x+r*.18} {y+r*.18} {x} {y+r} Q{x-r*.18} {y+r*.18} {x-r} {y} Q{x-r*.18} {y-r*.18} {x} {y-r} Z", fill=c)
    return o, ""

GAMES = [
    ("Feed Gary", "Hunger · catch the food on his plate; junk counts but too much makes him gassy",
     [("Plate", plate), ("Apple", apple), ("Banana", banana), ("Broccoli", broccoli), ("Chicken", chicken), ("Burger", burger), ("Doughnut", doughnut), ("Pizza", pizza), ("Gas cloud", gas)]),
    ("Scrub", "Hygiene · rub the grime until it foams and rinses off, flick the flies away",
     [("Shower", shower), ("Sponge", sponge), ("Foam", foam), ("Grime", grime), ("Fly", fly), ("Towel", towel)]),
    ("Quick quiz", "Brain · 3 questions against the clock, maths and general questions for any age",
     [("Question card", card), ("Timer", timer), ("Right", lambda d: stamp(d, True)), ("Wrong", lambda d: stamp(d, False)), ("Got it", lightbulb)]),
    ("Rep it", "Fitness · tap in rhythm for curls, squats or skipping; the power bar fills",
     [("Dumbbell", dumbbell), ("Skipping rope", rope), ("Mat", mat), ("Sweat", sweat), ("Power bar", powerbar)]),
    ("Tidy", "Room · drag the rubbish into the bin before the timer runs out",
     [("Bin", bin_), ("Rubbish", rubbish), ("Sparkle", sparkles)]),
]

def svg(fn, d, label, w=96):
    inner, defs = fn(d)
    defs = _defs(d) + defs
    return (f'<svg viewBox="0 0 120 120" width="{w}" height="{w}" role="img" aria-label="{label}" style="display:block">'
            + el("defs", {}, defs) + inner + "</svg>")
