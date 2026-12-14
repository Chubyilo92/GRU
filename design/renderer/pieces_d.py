"""Room pieces, part 4: flooring (the floor material under everything; drawn under the furniture)."""
import math
from pieces import uid, prem, Rc, G, gold_def, GOLD, GOLD_L, GOLD_D, shade, poly
from pieces_c import UNDER, ledfloor
from room import fp

def Q(x0, x1, z0, z1, fill, extra=""):
    pts = [fp(x0, z0), fp(x1, z0), fp(x1, z1), fp(x0, z1)]
    return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="{fill}" {extra}/>'

def L(x0, z0, x1, z1, col, w=1.4, op=1):
    a, b = fp(x0, z0), fp(x1, z1)
    return f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{col}" stroke-width="{w}" opacity="{op}"/>'

def base(col):
    return Q(-1, 1, 0, 1, col)

def planks(c):
    a, b = [("#C99A5E", "#A87A40"), ("#6B4428", "#4E2F18"), ("#BFC2C6", "#9EA2A8")][c]
    o = base(a)
    n = 12
    for k in range(n):
        x0, x1 = -1 + 2 * k / n, -1 + 2 * (k + 1) / n
        if k % 2: o += Q(x0, x1, 0, 1, b, 'opacity=".25"')
        o += L(x0, 0, x0, 1, shade(b, .8), 1.4)
        for j in range(1, 6):
            z = (j + (k * 3) % 5 * .2) / 6
            if z < 1: o += L(x0, z, x1, z, shade(b, .8), 1)
    return UNDER + o

def tiles(c):
    a, b = [("#F4F2EC", "#26262C"), ("#D88A5A", "#C0724A"), ("#F4F2EC", "#5E8AB8")][c]
    o = base(a); n = 8
    for i in range(n):
        for j in range(n):
            if (i + j) % 2: o += Q(-1 + 2 * i / n, -1 + 2 * (i + 1) / n, j / n, (j + 1) / n, b)
    return UNDER + o

def carpet(c):
    a = ["#8A8A92", "#9DB89A", "#E7B7C8"][c]
    o = base(a)
    for k in range(260):
        x = -1 + 2 * ((k * 0.6180339) % 1); z = (k * 0.3819 + (k % 7) * .07) % 1
        p = fp(x, z); o += f'<circle cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="1.3" fill="{shade(a, .85 if k % 2 else 1.1)}" opacity=".5"/>'
    return UNDER + o

def concrete(c):
    a = ["#B9B9BE", "#8E8E95", "#D8D6D0"][c]
    o = base(a)
    for k in range(-3, 4): o += L(k / 3.5, 0, k / 3.5, 1, shade(a, .8), 1)
    for j in range(1, 4): o += L(-1, j / 4, 1, j / 4, shade(a, .8), 1)
    return UNDER + o

def whitemarble():
    return marble_with("#F1F2F4", "#B4BBC7", GOLD)

def blackmarble():
    return marble_with("#1A1A1E", "#4A4A54", GOLD_L)

def marble_with(bg, vein, gold):
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>' + base(bg)
    for k in range(-4, 5): o += L(k / 4.2, 0, k / 4.2, 1, vein, 1.2, .8)
    for j in range(1, 5): o += L(-1, j / 5, 1, j / 5, vein, 1.2, .8)
    for ox, oy in ((-.6, .2), (.1, .5), (.5, .15), (-.1, .8)):
        a, b = fp(ox, oy), fp(ox + .4, oy + .12)
        o += f'<path d="M{a[0]:.1f} {a[1]:.1f} Q{(a[0]+b[0])/2:.1f} {a[1]-14:.1f} {b[0]:.1f} {b[1]:.1f}" stroke="{gold}" stroke-width="2" fill="none"/>'
    return UNDER + o

def goldparquet():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>' + base("#9A7B1E")
    n = 10
    for k in range(n):
        for j in range(8):
            x0, x1 = -1 + 2 * k / n, -1 + 2 * (k + 1) / n
            z0, z1 = j / 8, (j + 1) / 8
            o += Q(x0, x1, z0, z1, G(i) if (k + j) % 2 else "#C9A022", 'stroke="#7A5E10" stroke-width="1"')
    return UNDER + o

SPOTS = {
    "flooring": dict(label="Flooring", crop=(0, 330, 600, 600), hide=("rug",),
        points=[("Wooden planks", planks, ("Oak", "Walnut", "Grey")), ("Tiles", tiles, ("Black and white", "Terracotta", "Blue and white")),
                ("Carpet", carpet, ("Grey", "Sage", "Rose")), ("Concrete", concrete, ("Light", "Dark", "Warm"))],
        premium=[("Glowing LED floor", ledfloor, None), ("White marble", whitemarble, None), ("Black marble", blackmarble, None), ("Gold parquet", goldparquet, None)]),
}
