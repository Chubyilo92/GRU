"""Key poses for the animations: posed arms + props, built on studio2.avatar."""
import re, math
from gen import P, E, C, R, el, sparkle
from studio2 import avatar, HANDS

def _lift(inner, dy):
    m = re.match(r'(<rect[^>]*></rect>)(<ellipse[^>]*></ellipse>)', inner)
    if not m or not dy:
        return inner
    bg, sh = m.group(1), m.group(2)
    rest = inner[m.end():]
    sh = sh.replace('rx="92.0"', f'rx="{92 - dy:.1f}"')
    return bg + sh + f'<g transform="translate(0 {-dy})">{rest}</g>'

def confetti(seed=0):
    o = ""
    cols = ["#FF7AD9", "#7FD39B", "#78B8F0", "#F2C14E", "#FF8A5B"]
    for k in range(22):
        x = 20 + (math.sin(k * 7.3 + seed) * .5 + .5) * 260
        y = 20 + (math.sin(k * 3.1 + seed * 2) * .5 + .5) * 300
        a = (k * 47) % 180
        o += R(round(x), round(y), 8, 4, 1, fill=cols[k % 5], transform=f"rotate({a} {round(x)+4} {round(y)+2})")
    return o

def burger(x, y):
    return (E(x, y - 8, 16, 8, fill="#D9A04A") + R(x - 17, y - 4, 34, 5, 2, fill="#5A3A20") + R(x - 16, y - 1, 32, 3, 1, fill="#7FC05A")
            + R(x - 15, y + 2, 30, 5, 2, fill="#E6B25A") + C(x - 6, y - 11, 1.2, fill="#FFF3C4") + C(x + 4, y - 12, 1.2, fill="#FFF3C4"))

def thought(x, y):
    o = C(x - 26, y + 40, 4, fill="#FFFFFF") + C(x - 16, y + 26, 7, fill="#FFFFFF")
    o += E(x + 10, y, 34, 24, fill="#FFFFFF")
    o += el("text", {"x": x + 10, "y": y + 9, "text-anchor": "middle", "font-family": "Fredoka, system-ui, sans-serif", "font-weight": "700", "font-size": "26", "fill": "#5E7BEA"}, "7×8?")
    return o

def pose(g, level, s, name, **kw):
    """returns (inner, defs). name: idle, wave, eat, shower, quiz, gym, tidy, reveal, celebrate, slump"""
    f = g == "f"
    hy = max(0, -level) * 32 + 10   # head sits lower when he is a wreck
    p, lift, extra_back, extra = {}, 0, "", ""
    if name == "wave":
        p = {"R": (246, 160, True), "head": (0, 0, 4)}
    elif name == "eat":
        p = {"R": (168, 214 + hy, True)}
    elif name == "shower":
        p = {"L": (100, 104 + hy, True), "R": (200, 104 + hy, True), "head": (0, 2, 0)}
    elif name == "quiz":
        p = {"R": (172, 238 + hy, True), "head": (0, 0, -6)}
    elif name == "gym":
        p = {"L": (116, 298, True), "R": (184, 298, True)}
    elif name == "tidy":
        p = {"R": (232, 380, False)}
    elif name == "reveal":
        p = {"L": (26, 270, True), "R": (274, 270, True), "head": (0, -2, 3)}
    elif name == "celebrate":
        p = {"L": (44, 150, True), "R": (256, 150, True)}
        lift = 26
    elif name == "slump":
        p = {"head": (0, 8, 9)}
    inner, defs = avatar(g, level, s, pose=p, **kw)
    H = dict(HANDS)
    if name == "eat" and "R" in H:
        extra += f'<g transform="translate({H["R"][0]-8:.0f} {H["R"][1]-10:.0f}) scale(1.7)">{burger(0, 0)}</g>'
    if name == "shower":
        extra_back += P("M150 0 L150 10", fill="none", stroke="#9CA1AA", stroke_width=6)
        extra += P("M118 14 Q150 0 182 14 L176 24 L124 24 Z", fill="#B9BDC4")
        for k in range(9):
            x = 112 + k * 9.5
            extra += P(f"M{x:.0f} 30 L{x - 4 + (k % 3) * 4:.0f} {70 + (k % 4) * 10}", fill="none", stroke="#8FD3FF", stroke_width=2.4, stroke_linecap="round", stroke_dasharray="8 8", opacity=".85")
        for k in range(7):
            extra += C(104 + k * 15, 58 + (k % 2) * 8, 7 + (k % 3) * 2, fill="#FFFFFF", opacity=".9") + C(104 + k * 15 - 2, 56 + (k % 2) * 8, 2, fill="#CFEFFF")
    if name == "quiz":
        extra += thought(214, 48)
    if name == "gym" and "L" in H:
        for x, y in (H["L"], H["R"]):   # a dumbbell in each hand, bicep curl
            extra += R(round(x) - 22, round(y) - 3, 44, 6, 3, fill="#55575F")
            extra += R(round(x) - 26, round(y) - 12, 10, 24, 3, fill="#2A2B30") + R(round(x) + 16, round(y) - 12, 10, 24, 3, fill="#2A2B30")
            extra += E(x, y, 8, 9, fill="#000000", opacity=".0")
    if name == "tidy" and "R" in H:
        x, y = H["R"]
        extra += P(f"M{x-4:.0f} {y:.0f} Q{x-30:.0f} {y+30:.0f} {x-22:.0f} {y+70:.0f} Q{x:.0f} {y+86:.0f} {x+22:.0f} {y+70:.0f} Q{x+30:.0f} {y+30:.0f} {x+4:.0f} {y:.0f} Z", fill="#2A2B30")
        extra += P(f"M{x-6:.0f} {y+2:.0f} l6 -10 l6 10", fill="none", stroke="#2A2B30", stroke_width=4)
        extra += E(x - 8, y + 34, 5, 14, fill="#FFFFFF", opacity=".15")
    if name in ("reveal", "celebrate"):
        extra += confetti(3 if name == "reveal" else 7)
    if name == "slump":
        extra += P("M222 120 q8 -8 16 0 q8 8 16 0", fill="none", stroke="#5E7BEA", stroke_width=3, stroke_linecap="round", opacity=".7")
    inner = _lift(inner, lift)
    m = re.match(r'(<rect[^>]*></rect>)', inner)
    inner = (m.group(1) + extra_back + inner[m.end():] + extra) if m else (extra_back + inner + extra)
    return inner, defs
