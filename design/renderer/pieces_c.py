"""Room pieces, part 3: desk, seat, floor, corner, walls. Same rules as pieces.py."""
import math
from pieces import uid, prem, T, Rc, G, gold_def, GOLD, GOLD_L, GOLD_D, shade, poly, lerp
from room import fp, sc

UNDER = "<!--U-->"          # marks a piece drawn under the furniture (floor and wall coverings)

def loc(inner, x, y, k=1.0):
    return f'<g transform="translate({x:.1f} {y:.1f}) scale({k})">{inner}</g>'

def E(cx, cy, rx, ry, fill, extra=""):
    return f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{fill}" {extra}/>'

# ============================================================ DESK (top surface at fp(.73,.9), 52 high)
def _dx():
    tx, ty = fp(.73, .9)
    return tx, ty - 52 * sc(.9)

def _desk(inner, k=1.0):
    tx, ty = _dx(); return loc(inner, tx, ty, k * 1.25)

def _deskbase(top="#E7E2D8"):
    return ""   # desk body is drawn by room.py (we keep it); premium golden desk overrides it below

def lampbooks(c):
    lc = ["#F2C230", "#C8323C", "#26262C"][c]
    o = Rc(-34, -14, 34, 6, 1, "#2F6FD0") + Rc(-32, -20, 30, 6, 1, "#C8323C") + Rc(-30, -26, 26, 6, 1, "#F4F2EC")
    o += f'<path d="M18 0 L18 -30 L30 -52 M30 -52 L44 -46" stroke="#444" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M36 -52 L56 -44 L46 -36 Z" fill="{lc}"/><ellipse cx="18" cy="0" rx="10" ry="3" fill="#444"/>'
    o += '<path d="M44 -34 L70 -10 L30 -10 Z" fill="#FFE9A8" opacity=".25"/>'
    return _desk(o)

def gamingsetup(c):
    glow = ["#2FE0A0", "#FF4F6A", "#4FA8FF"][c]
    o = Rc(-40, -52, 60, 38, 2, "#111116") + Rc(-37, -49, 54, 30, 1, "#1B2540") + Rc(-30, -44, 20, 14, 1, glow, 'opacity=".9"') + Rc(-6, -44, 18, 6, 1, glow, 'opacity=".6"')
    o += Rc(-12, -14, 6, 14, 0, "#222") + Rc(-24, -3, 30, 3, 1, "#222")
    o += Rc(-38, 0, 62, 4, 1, "#111116") + "".join(Rc(-36 + k * 6.6, 0.4, 5.2, 2.6, 0, glow, 'opacity=".9"') for k in range(9))
    o += Rc(32, -22, 14, 22, 3, "#1A1A1E") + Rc(34, -19, 3, 16, 0, glow) + Rc(40, -19, 3, 16, 0, glow, 'opacity=".5"')
    o += f'<ellipse cx="{50}" cy="3" rx="6" ry="2.4" fill="#111116"/>'
    return _desk(o, .95)

def recordplayer(c):
    wood = ["#B9824F", "#26262C", "#F4F2EC"][c]
    o = Rc(-40, -22, 76, 22, 3, wood) + E(-10, -22, 30, 7, "#111116") + E(-10, -22, 10, 3, "#C8323C") + E(-10, -22, 1.8, .8, "#FFF")
    o += f'<path d="M20 -26 L10 -22" stroke="#C9CED6" stroke-width="2.4"/><circle cx="22" cy="-26" r="3" fill="#C9CED6"/><circle cx="28" cy="-12" r="2.4" fill="#C9CED6"/>'
    o += E(-10, -24, 28, 5, "none", 'stroke="#2A2A30" stroke-width=".7"')
    return _desk(o)

def bigmonitor(c):
    ac = ["#5E8AEA", "#12A89A", "#F2B84B"][c]
    o = Rc(-46, -72, 84, 52, 3, "#111116") + Rc(-42, -68, 76, 42, 1, "#14223C") + Rc(-42, -68, 76, 42, 1, ac, 'opacity=".35"')
    o += Rc(-36, -62, 34, 5, 1, "#FFF", 'opacity=".8"') + Rc(-36, -53, 52, 3, 1, "#FFF", 'opacity=".4"') + Rc(-36, -47, 44, 3, 1, "#FFF", 'opacity=".4"') + Rc(-36, -41, 56, 3, 1, ac)
    o += Rc(-12, -20, 8, 16, 0, "#222") + Rc(-26, -5, 36, 5, 2, "#222")
    return _desk(o, .92)

def djdecks():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>' + Rc(-46, -16, 92, 16, 3, "#15151A") + Rc(-44, -14, 88, 2, 0, G(i))
    for cx in (-26, 26):
        o += E(cx, -20, 17, 5, "#222") + E(cx, -20, 13, 3.6, "#0B0B0E") + E(cx, -20, 4, 1.4, "#FF4F6A")
    o += Rc(-6, -18, 12, 12, 1, "#2A2A30") + "".join(Rc(-4 + k * 3.4, -17, 2, 8, 0, c) for k, c in enumerate(("#2FE0A0", "#F2C230", "#FF4F6A")))
    return prem(_desk(o), _dx()[0], _dx()[1] - 12, 52, 22)

def goldendesk():
    i = uid()
    a, b, c, d = fp(.5, .8), fp(.96, .8), fp(.96, .99), fp(.5, .99)
    h0, h1 = 52 * sc(.8), 52 * sc(.99)
    o = f'<defs>{gold_def(i)}</defs>'
    o += f'<polygon points="{a[0]},{a[1]-h0} {b[0]},{b[1]-h0} {c[0]},{c[1]-h1} {d[0]},{d[1]-h1}" fill="{G(i)}"/>'
    o += f'<polygon points="{a[0]},{a[1]-h0} {b[0]},{b[1]-h0} {b[0]},{b[1]-h0+7} {a[0]},{a[1]-h0+7}" fill="#C9A022"/>'
    o += f'<polygon points="{a[0]},{a[1]-h0+7} {b[0]},{b[1]-h0+7} {b[0]},{b[1]-6} {a[0]},{a[1]-6}" fill="#9A7B1E"/>'
    o += f'<polygon points="{a[0]},{a[1]-h0+7} {a[0]},{a[1]-6} {d[0]},{d[1]-6} {d[0]},{d[1]-h1+7}" fill="#7A5E10" opacity=".0"/>'
    o += _desk(Rc(-14, -22, 26, 22, 2, "#1A1A1E") + Rc(-12, -20, 22, 16, 1, "#BFE3F5") + Rc(-20, -4, 38, 3, 1, G(i)))
    return prem(o, (a[0] + b[0]) / 2, a[1] - 30, 60, 38)

def triple():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>'
    for x, w, rot in ((-52, 36, -9), (-18, 40, 0), (18, 36, 9)):
        o += f'<g transform="rotate({rot} {x+w/2} -10)">' + Rc(x, -48, w, 30, 2, "#111116") + Rc(x + 2, -46, w - 4, 24, 1, "#14223C") + Rc(x + 4, -42, w - 10, 3, 1, "#12A89A") + Rc(x + 4, -36, w - 14, 3, 1, "#F2B84B") + '</g>'
    o += Rc(-6, -20, 8, 18, 0, "#222") + Rc(-24, -3, 44, 4, 2, G(i))
    return prem(_desk(o, .9), _dx()[0], _dx()[1] - 22, 52, 28)

def goldlaptop():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>' + f'<path d="M-30 0 L-22 -40 L22 -40 L30 0 Z" fill="{G(i)}"/><path d="M-24 -4 L-18 -36 L18 -36 L24 -4 Z" fill="#1B2540"/><path d="M-16 -28 h24 M-14 -22 h30 M-12 -16 h20" stroke="#F6E27A" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>'
    o += f'<path d="M-34 0 L34 0 L38 6 L-38 6 Z" fill="{G(i)}"/><circle cx="0" cy="-10" r="0" fill="none"/>'
    return prem(_desk(o, 1.1), _dx()[0], _dx()[1] - 18, 46, 28)

# ============================================================ SEAT (floor, front of desk) at fp(.42,.55)
def _seat(inner, k=None):
    x, y = fp(.4, .55)
    return loc(inner, x, y, k or sc(.55) * 1.35)

def beanbag(c):
    col = ["#C8323C", "#2F6FD0", "#F2C230"][c]
    o = E(0, 2, 56, 11, "#000", 'opacity=".2"') + f'<path d="M-52 0 Q-54 -44 -20 -62 Q4 -72 30 -56 Q56 -38 52 0 Q0 12 -52 0 Z" fill="{col}"/>'
    o += f'<path d="M-30 -48 Q-4 -66 22 -52" stroke="#FFF" stroke-width="5" fill="none" opacity=".25" stroke-linecap="round"/><path d="M-10 -58 Q-6 -28 -14 4 M20 -56 Q26 -26 22 6" stroke="{shade(col,.8)}" stroke-width="2" fill="none"/>'
    return _seat(o)

def gamingchair(c):
    col = ["#C8323C", "#2FA89A", "#F2C230"][c]
    o = E(0, 2, 44, 8, "#000", 'opacity=".2"') + '<path d="M0 -26 L0 -2 M-30 0 L0 -2 L30 0 M-18 5 L0 -2 L18 5" stroke="#222" stroke-width="5" stroke-linecap="round"/><circle cx="-30" cy="3" r="4" fill="#111"/><circle cx="30" cy="3" r="4" fill="#111"/>'
    o += Rc(-30, -48, 60, 24, 8, "#1A1A1E") + Rc(-26, -44, 52, 17, 6, col) + f'<path d="M-24 -50 L-18 -112 Q0 -122 18 -112 L24 -50 Z" fill="#1A1A1E"/><path d="M-17 -56 L-13 -108 Q0 -114 13 -108 L17 -56 Z" fill="{col}"/>'
    o += Rc(-46, -46, 12, 4, 2, "#222") + Rc(34, -46, 12, 4, 2, "#222")
    return _seat(o, sc(.55) * 1.2)

def cushions(c):
    cols = [("#F4B6C2", "#9DB8D8", "#F7E3A1"), ("#7FB88A", "#F4F2EC", "#C9A46A"), ("#26262C", "#8A8A92", "#F4F2EC")][c]
    o = E(-30, 0, 40, 9, "#000", 'opacity=".15"')
    for x, y, col in ((-52, -4, cols[0]), (-6, 2, cols[1]), (36, -6, cols[2])):
        o += f'<path d="M{x-28} {y} Q{x-30} {y-22} {x} {y-24} Q{x+30} {y-22} {x+28} {y} Q{x} {y+8} {x-28} {y} Z" fill="{col}"/><path d="M{x-14} {y-18} Q{x} {y-24} {x+14} {y-18}" stroke="#FFF" stroke-width="3" fill="none" opacity=".4" stroke-linecap="round"/>'
    return _seat(o, sc(.55) * 1.5)

def eggchair(c):
    col = ["#F4F2EC", "#C8323C", "#26262C"][c]
    o = E(0, 3, 40, 8, "#000", 'opacity=".2"') + f'<path d="M-6 0 L6 0 L8 -12 L-8 -12 Z" fill="#888"/><ellipse cx="0" cy="-12" rx="30" ry="5" fill="#666"/>'
    o += f'<path d="M-42 -50 Q-44 -110 0 -112 Q44 -110 42 -50 Q38 -20 0 -18 Q-38 -20 -42 -50 Z" fill="{col}"/><path d="M-26 -54 Q-28 -92 0 -94 Q28 -92 26 -54 Q20 -34 0 -32 Q-20 -34 -26 -54 Z" fill="{shade(col,.88)}"/><path d="M-30 -86 Q-22 -104 -4 -106" stroke="#FFF" stroke-width="4" fill="none" opacity=".45" stroke-linecap="round"/>'
    return _seat(o, sc(.55) * 1.25)

def throne():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>' + E(0, 3, 44, 8, "#000", 'opacity=".2"')
    o += f'<path d="M-30 -2 L-30 -40 L30 -40 L30 -2 Z" fill="#8E1F27"/><path d="M-34 -40 L-34 -120 L-22 -132 L-10 -118 L0 -136 L10 -118 L22 -132 L34 -120 L34 -40 Z" fill="{G(i)}"/><path d="M-24 -44 L-24 -112 L24 -112 L24 -44 Z" fill="#8E1F27"/>'
    o += f'<rect x="-40" y="-48" width="12" height="46" rx="3" fill="{G(i)}"/><rect x="28" y="-48" width="12" height="46" rx="3" fill="{G(i)}"/><rect x="-34" y="-44" width="68" height="14" rx="3" fill="#B22A34"/><circle cx="0" cy="-130" r="4" fill="#FFE9A8"/>'
    return prem(_seat(o, sc(.55) * 1.2), *fp(.4, .55)[:1], fp(.4, .55)[1] - 46, 40, 56)

def massagechair():
    o = E(0, 3, 46, 8, "#000", 'opacity=".2"') + Rc(-34, -34, 68, 30, 10, "#26262C") + Rc(-30, -30, 60, 18, 8, "#3A3A42")
    o += '<path d="M-30 -34 L-26 -112 Q0 -122 26 -112 L30 -34 Z" fill="#26262C"/><path d="M-20 -40 L-17 -104 Q0 -110 17 -104 L20 -40 Z" fill="#3A3A42"/><rect x="-44" y="-52" width="14" height="34" rx="5" fill="#26262C"/><rect x="30" y="-52" width="14" height="34" rx="5" fill="#26262C"/>'
    o += '<circle cx="0" cy="-86" r="4" fill="#12A89A"/><circle cx="0" cy="-70" r="4" fill="#12A89A" opacity=".7"/><circle cx="0" cy="-54" r="4" fill="#12A89A" opacity=".4"/>'
    return prem(_seat(o, sc(.55) * 1.2), fp(.4, .55)[0], fp(.4, .55)[1] - 44, 40, 54)

def goldgamingchair():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>' + E(0, 2, 44, 8, "#000", 'opacity=".2"') + f'<path d="M0 -26 L0 -2 M-30 0 L0 -2 L30 0 M-18 5 L0 -2 L18 5" stroke="{GOLD_D}" stroke-width="5" stroke-linecap="round"/>'
    o += Rc(-30, -48, 60, 24, 8, "#1A1A1E") + Rc(-26, -44, 52, 17, 6, G(i)) + f'<path d="M-24 -50 L-18 -112 Q0 -122 18 -112 L24 -50 Z" fill="#1A1A1E"/><path d="M-17 -56 L-13 -108 Q0 -114 13 -108 L17 -56 Z" fill="{G(i)}"/>'
    o += Rc(-46, -46, 12, 4, 2, GOLD_D) + Rc(34, -46, 12, 4, 2, GOLD_D)
    return prem(_seat(o, sc(.55) * 1.7), fp(.4, .55)[0], fp(.4, .55)[1] - 66, 54, 78)

def leathersofa():
    o = E(0, 3, 70, 9, "#000", 'opacity=".2"') + Rc(-66, -64, 132, 44, 12, "#4A2E1C") + Rc(-72, -44, 20, 42, 8, "#5E3B24") + Rc(52, -44, 20, 42, 8, "#5E3B24") + Rc(-56, -36, 112, 32, 8, "#6E4730")
    o += '<path d="M0 -36 L0 -4" stroke="#4A2E1C" stroke-width="2"/><path d="M-50 -58 L50 -58" stroke="#8A5E3C" stroke-width="3" opacity=".6"/>' + "".join(f'<circle cx="{x}" cy="-52" r="1.8" fill="#C9A46A"/>' for x in range(-48, 52, 12))
    return prem(_seat(o, sc(.55) * 1.15), fp(.4, .55)[0] - 4, fp(.4, .55)[1] - 36, 52, 38)

# ============================================================ FLOOR (rug at fp(0,.42))
def _rug(inner):
    return inner

RX, RY = fp(0, .42)

def roundrug(c):
    a, b = [("#E7B7C8", "#C98AA2"), ("#9DB8D8", "#6F92B8"), ("#BFD9B0", "#8CB07A")][c]
    return E(RX, RY, 150, 36, a) + E(RX, RY, 120, 26, "none", f'stroke="{b}" stroke-width="4"') + E(RX, RY, 60, 12, b, 'opacity=".5"')

def fluffyrug(c):
    a = ["#FFFFFF", "#F4B6C2", "#2A2A30"][c]
    o = E(RX, RY, 154, 38, shade(a, .86))
    pts = "".join(f'<circle cx="{RX+150*math.cos(t)*1.0:.1f}" cy="{RY+37*math.sin(t):.1f}" r="9" fill="{a}"/>' for t in [k * math.pi / 14 for k in range(28)])
    return o + pts + E(RX, RY, 138, 30, a)

def pitchrug(c):
    g1, g2 = [("#3E9A52", "#4BAE60"), ("#2F7FC0", "#3F94D8"), ("#C8553C", "#DB6A50")][c]
    o = f'<defs><clipPath id="pr{c}"><ellipse cx="{RX}" cy="{RY}" rx="150" ry="36"/></clipPath></defs><g clip-path="url(#pr{c})">'
    o += E(RX, RY, 150, 36, g1) + "".join(f'<rect x="{RX-150+k*50}" y="{RY-40}" width="25" height="80" fill="{g2}"/>' for k in range(6))
    o += f'<ellipse cx="{RX}" cy="{RY}" rx="138" ry="31" fill="none" stroke="#FFF" stroke-width="2.4"/><line x1="{RX}" y1="{RY-31}" x2="{RX}" y2="{RY+31}" stroke="#FFF" stroke-width="2.4"/><ellipse cx="{RX}" cy="{RY}" rx="20" ry="8" fill="none" stroke="#FFF" stroke-width="2.4"/>'
    o += f'<rect x="{RX-138}" y="{RY-10}" width="22" height="20" fill="none" stroke="#FFF" stroke-width="2"/><rect x="{RX+116}" y="{RY-10}" width="22" height="20" fill="none" stroke="#FFF" stroke-width="2"/></g>'
    return o

def courtrug(c):
    a = ["#D9833A", "#2F6FD0", "#C8323C"][c]
    o = E(RX, RY, 150, 36, a) + f'<ellipse cx="{RX}" cy="{RY}" rx="138" ry="31" fill="none" stroke="#FFF" stroke-width="2.4"/><line x1="{RX}" y1="{RY-31}" x2="{RX}" y2="{RY+31}" stroke="#FFF" stroke-width="2.4"/><ellipse cx="{RX}" cy="{RY}" rx="16" ry="6.4" fill="none" stroke="#FFF" stroke-width="2.4"/>'
    o += f'<path d="M{RX-138} {RY-12} Q{RX-96} {RY} {RX-138} {RY+12} M{RX+138} {RY-12} Q{RX+96} {RY} {RX+138} {RY+12}" fill="none" stroke="#FFF" stroke-width="2.4"/>'
    o += f'<path d="M{RX-6} {RY-3} q6 -3 12 0 M{RX-6} {RY+3} q6 3 12 0" stroke="#FFF" stroke-width="1.4" fill="none"/>'
    return o

def ledfloor():
    i = uid()
    A, B, Cc, D = fp(-1, 0), fp(1, 0), fp(1, 1), fp(-1, 1)
    o = f'<defs><linearGradient id="{i}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2FE0C8"/><stop offset=".5" stop-color="#FFD84D"/><stop offset="1" stop-color="#FF6FA8"/></linearGradient></defs>'
    o += poly([A, B, Cc, D], "#0E1626")
    for k in range(1, 6):
        o += f'<path d="M{fp(-1+k*.333,0)[0]:.1f} {fp(0,0)[1]} L{fp(-1+k*.333,1)[0]:.1f} {fp(0,1)[1]}" stroke="url(#{i})" stroke-width="3" opacity=".9"/>'
    for k in range(1, 6):
        z = k / 6
        o += f'<path d="M{fp(-1,z)[0]:.1f} {fp(0,z)[1]:.1f} L{fp(1,z)[0]:.1f} {fp(0,z)[1]:.1f}" stroke="url(#{i})" stroke-width="3" opacity=".9"/>'
    return UNDER + o

def goldrug():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>' + E(RX, RY, 156, 40, G(i)) + E(RX, RY, 138, 31, "#8E1F27") + E(RX, RY, 138, 31, "none", f'stroke="{GOLD_L}" stroke-width="3"') + E(RX, RY, 80, 17, "none", f'stroke="{GOLD_L}" stroke-width="2.4"') + E(RX, RY, 20, 4.4, G(i))
    return prem(o, RX, RY, 160, 42)

def zebrarug():
    i = uid()
    o = E(RX, RY, 154, 38, "#F4F2EC") + f'<defs><clipPath id="{i}"><ellipse cx="{RX}" cy="{RY}" rx="154" ry="38"/></clipPath></defs><g clip-path="url(#{i})">'
    for k in range(-8, 9):
        x = RX + k * 17
        o += f'<path d="M{x-6} {RY-40} Q{x+8} {RY-14} {x-2} {RY} Q{x-10} {RY+18} {x+4} {RY+40} L{x+12} {RY+40} Q{x} {RY+16} {x+8} {RY} Q{x+16} {RY-16} {x+4} {RY-40} Z" fill="#1A1A1E"/>'
    return prem(o + '</g>' + E(RX, RY, 154, 38, "none", 'stroke="#C9A022" stroke-width="2.4"'), RX, RY, 160, 42)

def marble():
    i = uid()
    A, B, Cc, D = fp(-1, 0), fp(1, 0), fp(1, 1), fp(-1, 1)
    o = f'<defs><clipPath id="{i}"><polygon points="{" ".join(f"{x},{y}" for x, y in (A,B,Cc,D))}"/></clipPath></defs>' + poly([A, B, Cc, D], "#ECEEF0")
    o += f'<g clip-path="url(#{i})">'
    for k in range(-5, 6):
        o += f'<path d="M{fp(k/5.5,0)[0]:.1f} 600 L{fp(k/5.5,1)[0]:.1f} 380" stroke="#C9CED6" stroke-width="1.6"/>'
    for k in range(1, 7):
        z = k / 7; o += f'<path d="M0 {600-220*z} L600 {600-220*z}" stroke="#C9CED6" stroke-width="1.6"/>'
    for ox, oy in ((150, 540), (380, 470), (250, 420), (470, 560)):
        o += f'<path d="M{ox} {oy} q18 -10 30 4 t26 -6 M{ox+10} {oy+8} q10 8 24 0" stroke="#8D95A3" stroke-width="1.4" fill="none" opacity=".8"/>'
    o += '<polygon points="0,600 140,600 300,380 220,380" fill="#FFF" opacity=".28"/></g>'
    return UNDER + o

# ============================================================ CORNER (front right at fp(.9,.3))
def _cn(inner, k=1.0):
    x, y = fp(.9, .3); return loc(inner, x, y, k)

def plant(c):
    pot = ["#D86F4A", "#F4F2EC", "#26262C"][c]
    o = f'<path d="M-18 -34 L18 -34 L13 0 L-13 0 Z" fill="{pot}"/><rect x="-20" y="-38" width="40" height="6" rx="2" fill="{shade(pot,.88)}"/>'
    for a, l in ((-.9, 56), (-.3, 70), (.3, 66), (.9, 52), (0, 80)):
        o += f'<path d="M0 -36 Q{a*40:.0f} {-36-l*.6:.0f} {a*46:.0f} {-36-l:.0f} Q{a*10:.0f} {-36-l*.5:.0f} 0 -36 Z" fill="#4E9A5A"/>'
    return _cn(o, 1.1)

def speaker(c):
    col = ["#26262C", "#F4F2EC", "#C8323C"][c]
    o = E(0, 2, 26, 6, "#000", 'opacity=".2"') + Rc(-22, -92, 44, 92, 5, col) + E(0, -66, 14, 14, shade(col, .7)) + E(0, -66, 7, 7, shade(col, .5)) + E(0, -28, 9, 9, shade(col, .7)) + E(0, -28, 4, 4, shade(col, .5)) + Rc(-16, -86, 32, 3, 1, "#FFF", 'opacity=".25"')
    return _cn(o, 1.25)

def punchbag(c):
    col = ["#C8323C", "#26262C", "#2F6FD0"][c]
    o = E(0, 2, 22, 6, "#000", 'opacity=".2"') + Rc(-20, -96, 40, 90, 10, col) + Rc(-20, -72, 40, 6, 0, shade(col, .75)) + Rc(-20, -40, 40, 6, 0, shade(col, .75)) + Rc(-13, -92, 7, 80, 3, "#FFF", 'opacity=".25"')
    o += Rc(-3, -4, 6, 4, 0, "#555") + E(0, -2, 26, 6, "#3A3A42")
    return _cn(o, 1.0)

def lavalamp(c):
    wax, glow = [("#FF5F5F", "#FFB3A0"), ("#2FC9A8", "#BFF2E4"), ("#FFB02E", "#FFE0A0")][c]
    o = E(0, 2, 22, 6, "#000", 'opacity=".2"') + '<path d="M-14 0 L14 0 L10 -28 L-10 -28 Z" fill="#26262C"/>'
    o += f'<path d="M-10 -28 L10 -28 L6 -112 L-6 -112 Z" fill="{glow}" opacity=".75"/><ellipse cx="-1" cy="-40" rx="8" ry="10" fill="{wax}"/><ellipse cx="2" cy="-72" rx="5" ry="7" fill="{wax}"/><ellipse cx="-2" cy="-96" rx="4" ry="5" fill="{wax}"/><path d="M-5 -30 L-3 -108" stroke="#FFF" stroke-width="2" opacity=".5"/><path d="M-6 -112 L6 -112 L3 -122 L-3 -122 Z" fill="#26262C"/>'
    return _cn(o, 1.25)

def arcade(c):
    col = ["#2F6FD0", "#C8323C", "#12A89A"][c]
    o = E(0, 2, 36, 8, "#000", 'opacity=".2"') + f'<path d="M-32 0 L-32 -130 L-18 -148 L18 -148 L32 -130 L32 0 Z" fill="{col}"/><rect x="-24" y="-132" width="48" height="36" rx="3" fill="#0B1020"/><rect x="-21" y="-129" width="42" height="30" rx="2" fill="#1B2D5E"/><rect x="-12" y="-122" width="8" height="8" fill="#F2C230"/><rect x="2" y="-118" width="8" height="8" fill="#FF4F6A"/>'
    o += f'<rect x="-28" y="-90" width="56" height="16" fill="{shade(col,.7)}"/><circle cx="-14" cy="-82" r="3.4" fill="#FFF"/><circle cx="2" cy="-82" r="3" fill="#F2C230"/><circle cx="12" cy="-82" r="3" fill="#FF4F6A"/><rect x="-24" y="-142" width="48" height="8" fill="#FFF" opacity=".85"/>'
    return _cn(o, .85)

def minifridge():
    i = uid()
    o = E(0, 2, 30, 7, "#000", 'opacity=".2"') + f'<rect x="-28" y="-84" width="56" height="84" rx="5" fill="#26262C"/><rect x="-28" y="-84" width="56" height="84" rx="5" fill="none" stroke="{GOLD}" stroke-width="2.4"/><rect x="-24" y="-80" width="48" height="50" rx="2" fill="#BFE3F5" opacity=".7"/>'
    o += f'<rect x="-20" y="-72" width="8" height="18" rx="2" fill="#C8323C"/><rect x="-8" y="-72" width="8" height="18" rx="2" fill="#F2C230"/><rect x="4" y="-72" width="8" height="18" rx="2" fill="#1F8A4C"/><rect x="-24" y="-60" width="48" height="2" fill="#FFF" opacity=".6"/><rect x="-24" y="-24" width="48" height="20" rx="2" fill="#1A1A1E"/><rect x="18" y="-50" width="3" height="14" rx="1" fill="{GOLD_L}"/>'
    return prem(_cn(o, 1.25), fp(.9, .3)[0], fp(.9, .3)[1] - 52, 40, 52)

def claw():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>' + E(0, 2, 36, 8, "#000", 'opacity=".2"') + f'<rect x="-32" y="-24" width="64" height="24" fill="#C8323C"/><rect x="-32" y="-120" width="64" height="96" fill="#BFE3F5" opacity=".35" stroke="{GOLD}" stroke-width="3"/><rect x="-36" y="-130" width="72" height="12" rx="3" fill="{G(i)}"/>'
    for x, y, col in ((-18, -34, "#FF7FB0"), (0, -30, "#F2C230"), (16, -36, "#2FC9A8"), (-6, -48, "#FF9A3C")):
        o += f'<circle cx="{x}" cy="{y}" r="9" fill="{col}"/>'
    o += '<path d="M0 -118 L0 -80 M-8 -72 Q0 -82 8 -72" stroke="#555" stroke-width="2.4" fill="none"/><circle cx="-14" cy="-14" r="3.4" fill="#FFF"/><circle cx="2" cy="-14" r="3.4" fill="#F2C230"/>'
    return prem(_cn(o, .95), fp(.9, .3)[0], fp(.9, .3)[1] - 56, 38, 60)

def goldspeaker():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>' + E(0, 2, 26, 6, "#000", 'opacity=".2"') + Rc(-22, -92, 44, 92, 5, G(i)) + E(0, -66, 14, 14, "#1A1A1E") + E(0, -66, 9, 9, G(i)) + E(0, -66, 3.4, 3.4, "#1A1A1E") + E(0, -28, 9, 9, "#1A1A1E") + E(0, -28, 5, 5, G(i)) + Rc(-16, -86, 32, 3, 1, "#FFF", 'opacity=".5"')
    x, y = fp(.9, .3)
    return prem(_cn(o, 1.25), x, y - 56, 36, 62)

def goldstatue():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>' + E(0, 2, 24, 6, "#000", 'opacity=".2"') + Rc(-22, -22, 44, 22, 2, "#26262C") + Rc(-22, -22, 44, 3, 0, G(i))
    o += f'<path d="M-10 -22 L-12 -74 Q-12 -90 0 -92 Q12 -90 12 -74 L10 -22 Z" fill="{G(i)}"/><circle cx="0" cy="-106" r="12" fill="{G(i)}"/><path d="M-12 -70 L-26 -92 M12 -70 L26 -98" stroke="{GOLD_D}" stroke-width="7" stroke-linecap="round"/><path d="M26 -98 L26 -114" stroke="{GOLD_L}" stroke-width="5" stroke-linecap="round"/>'
    return prem(_cn(o, 1.15), fp(.9, .3)[0], fp(.9, .3)[1] - 62, 36, 66)

def goldpalm():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>' + f'<path d="M-18 -34 L18 -34 L13 0 L-13 0 Z" fill="{G(i)}"/><rect x="-20" y="-38" width="40" height="6" rx="2" fill="{GOLD_D}"/><path d="M-3 -36 Q-8 -80 2 -118 L8 -118 Q0 -80 5 -36 Z" fill="#7A5E10"/>'
    for a in (-1.3, -.8, -.3, .3, .8, 1.3):
        o += f'<path d="M3 -118 Q{3+a*40:.0f} {-136+abs(a)*14:.0f} {3+a*70:.0f} {-104+abs(a)*12:.0f} Q{3+a*40:.0f} {-124+abs(a)*14:.0f} 3 -118 Z" fill="{G(i)}"/>'
    o += f'<circle cx="-2" cy="-112" r="4" fill="{GOLD_L}"/><circle cx="8" cy="-110" r="3.4" fill="{GOLD_L}"/>'
    x, y = fp(.9, .3)
    return prem(loc(o, x - 30, y, .9), x - 30, y - 66, 46, 70)

# ============================================================ WALLS (wall colour = paint, drawn by room(wallc=...); wallpapers are patterns under the furniture)
PAINTS = ["#EDE6D6", "#F4B6C2", "#F7D9A8", "#BFD9B0", "#A9CBE3", "#C9D3E6", "#E9C4B0", "#2F3A55", "#1F5F4A", "#8A2E3C", "#3D3D44", "#F2F0EA"]
PAINT_NAMES = ["Cream", "Rose", "Sand", "Sage", "Sky", "Mist", "Clay", "Navy", "Forest", "Wine", "Charcoal", "White"]

WALLS = ("0,0 120,80 120,380 0,600", "120,80 480,80 480,380 120,380", "600,0 480,80 480,380 600,600")

def _paper(pat_id, pat, bg, size=40):
    clip = "".join(f'<clipPath id="{pat_id}w{k}"><polygon points="{pts}"/></clipPath>' for k, pts in enumerate(WALLS))
    o = f'<defs><pattern id="{pat_id}" width="{size}" height="{size}" patternUnits="userSpaceOnUse"><rect width="{size}" height="{size}" fill="{bg}"/>{pat}</pattern>{clip}</defs>'
    for k, pts in enumerate(WALLS):
        sh = (.0, .0, .0)[k]
        o += f'<g clip-path="url(#{pat_id}w{k})"><rect x="0" y="0" width="600" height="600" fill="url(#{pat_id})"/>' + (f'<polygon points="{pts}" fill="#000" opacity="{(.10, 0, .12)[k]}"/>' if k != 1 else '') + '</g>'
    return UNDER + o

def wp_stripes(c):
    bg, ac = [("#F4F2EC", "#B9CBE0"), ("#F4F2EC", "#E9B8C4"), ("#F4F2EC", "#B7D6B8")][c]
    i = uid(); return _paper(i, f'<rect x="0" width="14" height="40" fill="{ac}"/>', bg, 40)

def wp_dots(c):
    bg, ac = [("#F7E9C9", "#E0A33C"), ("#DCEAF5", "#5E8AB8"), ("#F6DDE3", "#D8708A")][c]
    i = uid(); return _paper(i, f'<circle cx="10" cy="10" r="4" fill="{ac}"/><circle cx="30" cy="30" r="4" fill="{ac}"/>', bg, 40)

def wp_leaves(c):
    bg, ac = [("#E8F0E2", "#6FA878"), ("#F2ECDC", "#B58C4A"), ("#E3E8EF", "#6E86A8")][c]
    i = uid(); return _paper(i, f'<path d="M10 28 Q8 12 22 8 Q24 22 10 28 Z" fill="{ac}"/><path d="M28 36 Q26 24 36 20 Q38 30 28 36 Z" fill="{ac}" opacity=".7"/>', bg, 40)

def wp_checks(c):
    bg, ac = [("#FFFFFF", "#26262C"), ("#FFFFFF", "#C8323C"), ("#FFFFFF", "#2F6FD0")][c]
    i = uid(); return _paper(i, f'<rect width="20" height="20" fill="{ac}"/><rect x="20" y="20" width="20" height="20" fill="{ac}"/>', bg, 40)

def _trim():
    """gold crown line, gold corner posts and gold skirting, plus two light sweeps clipped to the walls"""
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>'
    o += f'<path d="M0 0 L120 80 L480 80 L600 0" fill="none" stroke="{G(i)}" stroke-width="7"/>'
    o += f'<line x1="120" y1="80" x2="120" y2="380" stroke="{G(i)}" stroke-width="6"/><line x1="480" y1="80" x2="480" y2="380" stroke="{G(i)}" stroke-width="6"/>'
    o += f'<path d="M0 600 L120 380 L480 380 L600 600" fill="none" stroke="{G(i)}" stroke-width="8"/>'
    o += f'<rect x="120" y="366" width="360" height="14" fill="{G(i)}"/>'
    o += "".join(f'<clipPath id="{i}c{k}"><polygon points="{pts}"/></clipPath>' for k, pts in enumerate(WALLS))
    for k in (0, 1, 2):
        o += f'<g clip-path="url(#{i}c{k})"><polygon points="140,0 200,0 330,600 270,600" fill="#FFF" opacity=".30"/><polygon points="360,0 380,0 510,600 490,600" fill="#FFF" opacity=".22"/></g>'
    o += '<defs><radialGradient id="%sh"><stop offset="0" stop-color="#FFD84D" stop-opacity=".55"/><stop offset="1" stop-color="#FFD84D" stop-opacity="0"/></radialGradient></defs><ellipse cx="300" cy="230" rx="260" ry="190" fill="url(#%sh)"/>' % (i, i)
    return o

SPOTS = {
    "desk": dict(label="Desk", crop=(350, 270, 560, 420), hide=("tv",),
        points=[("Lamp and books", lampbooks, ("Yellow", "Red", "Black")), ("Gaming setup", gamingsetup, ("Green", "Red", "Blue")), ("Record player", recordplayer, ("Wood", "Black", "White")), ("Big monitor", bigmonitor, ("Blue", "Teal", "Amber"))],
        premium=[("DJ decks", djdecks, None), ("Golden desk", goldendesk, None), ("Triple-screen setup", triple, None), ("Gold laptop", goldlaptop, None)]),
    "seat": dict(label="Seat", crop=(200, 300, 520, 560), hide=(),
        points=[("Bean bag", beanbag, ("Red", "Blue", "Yellow")), ("Gaming chair", gamingchair, ("Red", "Teal", "Yellow")), ("Floor cushions", cushions, ("Pastel", "Natural", "Mono")), ("Egg chair", eggchair, ("White", "Red", "Black"))],
        premium=[("Throne", throne, None), ("Massage chair", massagechair, None), ("Gold gaming chair", goldgamingchair, None), ("Leather sofa", leathersofa, None)]),
    "floor": dict(label="Floor", crop=(20, 360, 580, 600), hide=("rug",),
        points=[("Round rug", roundrug, ("Pink", "Blue", "Green")), ("Fluffy rug", fluffyrug, ("White", "Pink", "Black")), ("Football-pitch rug", pitchrug, ("Green", "Blue", "Red")), ("Basketball-court rug", courtrug, ("Orange", "Blue", "Red"))],
        premium=[("Glowing LED floor", ledfloor, None), ("Gold rug", goldrug, None), ("Zebra rug", zebrarug, None), ("Marble floor", marble, None)]),
    "corner": dict(label="Corner", crop=(380, 300, 600, 600), hide=("plant",),
        points=[("Floor speaker", speaker, ("Black", "White", "Red")), ("Punch bag", punchbag, ("Red", "Black", "Blue")), ("Lava lamp", lavalamp, ("Red", "Teal", "Amber")), ("Arcade machine", arcade, ("Blue", "Red", "Teal"))],
        premium=[("Mini fridge", minifridge, None), ("Claw machine", claw, None), ("Gold statue", goldstatue, None), ("Golden palm tree", goldpalm, None), ("Gold speaker", goldspeaker, None)]),
    "walls": dict(label="Wall covering", crop=(0, 0, 600, 480), hide=("print",),
        points=[("Stripes", wp_stripes, ("Blue", "Pink", "Green")), ("Dots", wp_dots, ("Sand", "Sky", "Rose")), ("Leaves", wp_leaves, ("Sage", "Sand", "Mist")), ("Checks", wp_checks, ("Black", "Red", "Blue"))],
        premium=[]),
}
