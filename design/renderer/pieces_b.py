"""Room pieces, part 2: left wall, right wall, window, ceiling. Same rules as pieces.py (3 colours for points pieces, Premium wrapped by prem())."""
import math
from pieces import *
from pieces import uid, prem, T, Rc, G, gold_def, GOLD, GOLD_L, GOLD_D, shade, poly, lerp, shadow
from room import fp, sc

# ---------------------------------------------------------------- wall mapping (affine fit to the wall plane)
def WP(side, t, h):
    """point on a side wall. t: 0 at the back corner .. 1 at the front edge; h: 0 floor .. 1 ceiling."""
    x = 120 - 120 * t if side == "L" else 480 + 120 * t
    yt, yb = 80 - 80 * t, 380 + 220 * t
    return x, yb - h * (yb - yt)

def wall(side, inner, t0, t1, h0, h1, W=100, H=100):
    """inner is drawn in local W x H, local x runs left to right on screen."""
    if side == "L":
        TL, TR, BL = WP("L", t1, h1), WP("L", t0, h1), WP("L", t1, h0)
    else:
        TL, TR, BL = WP("R", t0, h1), WP("R", t1, h1), WP("R", t0, h0)
    a, b = (TR[0] - TL[0]) / W, (TR[1] - TL[1]) / W
    c, d = (BL[0] - TL[0]) / H, (BL[1] - TL[1]) / H
    return f'<g transform="matrix({a:.5f} {b:.5f} {c:.5f} {d:.5f} {TL[0]:.2f} {TL[1]:.2f})">{inner}</g>'

def wall_prem(side, inner, t0, t1, h0, h1, W=100, H=100):
    pts = [WP(side, t, h) for t in (t0, t1) for h in (h0, h1)]
    cx, cy = sum(p[0] for p in pts) / 4, sum(p[1] for p in pts) / 4
    rx = (max(p[0] for p in pts) - min(p[0] for p in pts)) / 2
    ry = (max(p[1] for p in pts) - min(p[1] for p in pts)) / 2
    return prem(wall(side, inner, t0, t1, h0, h1, W, H), cx, cy, max(rx, 14), ry)

# ================================================================ LEFT WALL
def clock(c):
    rim, face = [("#1A1A1E", "#FFFFFF"), ("#FFFFFF", "#26262C"), ("#B9824F", "#FFF8E8")][c]
    ink = "#1A1A1E" if face != "#26262C" else "#FFFFFF"
    o = f'<circle cx="52" cy="54" r="46" fill="#000" opacity=".18"/><circle cx="50" cy="50" r="46" fill="{rim}"/><circle cx="50" cy="50" r="39" fill="{face}"/>'
    for k in range(12):
        a = k * math.pi / 6
        o += f'<line x1="{50+33*math.sin(a):.1f}" y1="{50-33*math.cos(a):.1f}" x2="{50+(37 if k%3==0 else 35)*math.sin(a):.1f}" y2="{50-(37 if k%3==0 else 35)*math.cos(a):.1f}" stroke="{ink}" stroke-width="{3.4 if k%3==0 else 1.6}"/>'
    o += f'<line x1="50" y1="50" x2="50" y2="22" stroke="{ink}" stroke-width="4" stroke-linecap="round"/><line x1="50" y1="50" x2="68" y2="58" stroke="{ink}" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="50" r="3.5" fill="#C8323C"/>'
    return wall("L", o, .2, .6, .6, .76)

def shelves(c):
    wood = ["#F4F2EC", "#C9A46A", "#26262C"][c]
    o = ""
    for y in (44, 88):
        o += Rc(4, y, 92, 6, 1, wood) + Rc(4, y + 6, 92, 3, 0, "#000", 'opacity=".18"')
    books = [("#C8323C", 12), ("#2F6FD0", 9), ("#F2C230", 11), ("#1F8A4C", 8), ("#F4F2EC", 10)]
    x = 8
    for col, w in books:
        o += Rc(x, 44 - 30 - (w % 3) * 2, w, 30 + (w % 3) * 2, 1, col); x += w + 1
    o += f'<path d="M72 44 l-3 -16 h18 l-3 16 z" fill="#D86F4A"/><path d="M78 28 q-10 -14 -2 -22 M78 28 q6 -16 14 -14 M78 28 q12 -4 12 -14" fill="none" stroke="#4E9A5A" stroke-width="3" stroke-linecap="round"/>'
    o += Rc(10, 88 - 24, 28, 24, 1, "#2E2E33") + Rc(13, 88 - 21, 22, 18, 0, "#F2B84B") + f'<circle cx="62" cy="{88-8}" r="8" fill="#F4F2EC"/><circle cx="62" cy="{88-8}" r="5" fill="#BFE3F5"/>'
    return wall("L", o, .14, .64, .48, .78)

def mirror(c):
    fr = ["#1A1A1E", "#B9824F", "#F4F2EC"][c]
    i = uid()
    o = f'<defs><linearGradient id="{i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EAF6FF"/><stop offset="1" stop-color="#B7D6EA"/></linearGradient></defs>'
    o += f'<rect x="4" y="6" width="62" height="96" rx="31" fill="#000" opacity=".18"/><rect x="2" y="2" width="62" height="96" rx="31" fill="{fr}"/><rect x="7" y="7" width="52" height="86" rx="26" fill="url(#{i})"/>'
    o += '<path d="M18 30 L36 8 L42 8 L22 36 Z" fill="#FFFFFF" opacity=".55"/><path d="M24 62 L44 38 L48 38 L28 66 Z" fill="#FFFFFF" opacity=".35"/>'
    return wall("L", o, .22, .5, .36, .78, 66, 100)

def guitar(c):
    body, dark = [("#D9A15B", "#8A5A28"), ("#C8323C", "#6E1620"), ("#2F6FD0", "#173A78")][c]
    px, py = fp(-.2, .8)
    k = sc(.6)
    o = f'<g transform="translate({px:.1f} {py:.1f}) scale({k:.3f})">'
    o += '<ellipse cx="0" cy="2" rx="46" ry="9" fill="#000" opacity=".2"/>'
    o += '<path d="M-34 0 L-6 -66 M34 0 L6 -66 M0 0 L0 -50" stroke="#1A1A1E" stroke-width="5" stroke-linecap="round"/>'
    o += f'<path d="M-3 -168 L3 -168 L4 -96 L-4 -96 Z" fill="#6A4A2A"/><rect x="-7" y="-186" width="14" height="22" rx="4" fill="#1A1A1E"/>'
    o += f'<ellipse cx="0" cy="-84" rx="29" ry="25" fill="{body}"/><ellipse cx="0" cy="-118" rx="22" ry="20" fill="{body}"/><circle cx="0" cy="-90" r="10" fill="#1A1A1E"/>'
    o += f'<ellipse cx="0" cy="-84" rx="29" ry="25" fill="none" stroke="{dark}" stroke-width="3"/><ellipse cx="0" cy="-118" rx="22" ry="20" fill="none" stroke="{dark}" stroke-width="3"/>'
    o += '<rect x="-12" y="-72" width="24" height="5" rx="2" fill="#1A1A1E"/><line x1="0" y1="-166" x2="0" y2="-78" stroke="#EEE" stroke-width=".8"/></g>'
    return o

def bigtv():
    i = uid()
    o = f'<defs><linearGradient id="{i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1F7AD8"/><stop offset="1" stop-color="#12A89A"/></linearGradient></defs>'
    o += Rc(2, 8, 96, 56, 3, "#000", 'opacity=".25"') + Rc(0, 4, 96, 56, 3, "#111116") + Rc(4, 8, 88, 48, 1, f"url(#{i})")
    o += '<circle cx="62" cy="24" r="8" fill="#FFE680"/><path d="M4 56 L30 30 L46 44 L64 28 L92 56 Z" fill="#0E5E5A"/><path d="M4 56 L22 40 L40 56 Z" fill="#12907F"/>'
    o += Rc(40, 60, 16, 4, 1, "#999") + Rc(2, 0, 96, 3, 1, G_("#D4AF37"))
    return wall_prem("L", o, .14, .66, .5, .74, 100, 66)

def G_(c):
    return c

def goldmirror():
    i = uid()
    o = f'<defs>{gold_def(i)}<linearGradient id="{i}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3FAFF"/><stop offset="1" stop-color="#A9CBE3"/></linearGradient></defs>'
    o += f'<ellipse cx="52" cy="54" rx="46" ry="50" fill="{G(i)}"/><ellipse cx="52" cy="54" rx="37" ry="41" fill="url(#{i}g)"/>'
    for k in range(16):
        a = k * math.pi / 8
        o += f'<circle cx="{52+44*math.cos(a):.1f}" cy="{54+48*math.sin(a):.1f}" r="3" fill="{GOLD_L}"/>'
    o += '<path d="M26 40 L44 20 L50 20 L32 46 Z" fill="#FFFFFF" opacity=".55"/><path d="M34 70 L52 48 L56 48 L38 74 Z" fill="#FFFFFF" opacity=".35"/>'
    return wall_prem("L", o, .18, .56, .4, .8, 100, 108)

def signedshirt():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>'
    o += Rc(2, 4, 82, 96, 3, G(i)) + Rc(8, 10, 70, 84, 1, "#1B2A3A")
    o += '<path d="M24 20 L36 14 Q43 22 50 14 L62 20 L74 32 L64 40 L58 34 L58 86 L28 86 L28 34 L22 40 L12 32 Z" fill="#C8323C"/><path d="M36 14 Q43 22 50 14 L50 18 Q43 26 36 18 Z" fill="#FFFFFF"/>'
    o += '<path d="M34 50 q6 -8 10 0 t10 0 M32 62 q8 6 12 -2 t12 2 M36 72 q5 -6 9 0" fill="none" stroke="#1A1A1E" stroke-width="1.6" stroke-linecap="round"/><circle cx="43" cy="42" r="4" fill="#FFFFFF" opacity=".8"/>'
    return wall_prem("L", o, .2, .56, .38, .78, 84, 104)

def sharktank():
    i = uid()
    o = f'<defs>{gold_def(i)}<linearGradient id="{i}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6FD0F0"/><stop offset="1" stop-color="#0E5E9A"/></linearGradient></defs>'
    o += Rc(0, 4, 100, 60, 3, G(i)) + Rc(5, 9, 90, 50, 1, f"url(#{i}w)") + Rc(0, 0, 100, 6, 2, "#26262C") + Rc(30, 1, 40, 3, 1, "#FFF6C8")
    o += '<path d="M24 38 Q44 22 66 36 L82 26 L78 42 L84 52 L66 44 Q44 54 24 38 Z" fill="#B7C3CE"/><path d="M40 28 L46 14 L52 30 Z" fill="#9AA8B5"/><path d="M24 38 Q44 46 66 40 L66 44 Q44 54 24 38 Z" fill="#E9EEF2"/><circle cx="33" cy="36" r="1.6" fill="#1A1A1E"/>'
    for bx, by, r in ((18, 20, 2.4), (22, 14, 1.6), (84, 22, 2), (88, 14, 1.4), (74, 50, 1.8)):
        o += f'<circle cx="{bx}" cy="{by}" r="{r}" fill="#FFFFFF" opacity=".7"/>'
    o += '<path d="M8 59 q4 -12 6 0 M86 59 q4 -14 7 0" fill="#F2705C"/>'
    return wall_prem("L", o, .12, .66, .46, .72, 100, 66)

# ================================================================ RIGHT WALL
def corkboard(c):
    fr = ["#B9824F", "#F4F2EC", "#26262C"][c]
    o = Rc(4, 6, 94, 90, 3, "#000", 'opacity=".18"') + Rc(2, 2, 94, 90, 3, fr) + Rc(8, 8, 82, 78, 1, "#C9955A")
    for k in range(40):
        o += f'<circle cx="{10+(k*37)%78}" cy="{10+(k*53)%74}" r="1.1" fill="#A97A44"/>'
    o += Rc(14, 14, 24, 30, 0, "#BFE3F5") + Rc(17, 17, 18, 18, 0, "#7FB88A") + Rc(44, 12, 20, 16, 0, "#FFF6C8") + Rc(48, 36, 30, 22, 0, "#FFFFFF") + Rc(16, 52, 26, 24, 0, "#F4B6C2") + Rc(54, 64, 22, 16, 0, "#F7E3A1")
    o += '<path d="M52 42 h20 M52 47 h16 M52 52 h18" stroke="#999" stroke-width="1.4"/><path d="M48 18 h12 M48 23 h8" stroke="#999" stroke-width="1.2"/>'
    for px, py, col in ((26, 14, "#C8323C"), (54, 12, "#2F6FD0"), (63, 36, "#F2C230"), (28, 52, "#1F8A4C"), (66, 64, "#C8323C")):
        o += f'<circle cx="{px}" cy="{py}" r="2.8" fill="{col}"/>'
    return wall("R", o, .12, .56, .46, .76)

def bookshelf(c):
    pal = [["#C8323C", "#F2C230", "#2F6FD0", "#1F8A4C", "#F4F2EC"], ["#2F6FD0", "#9DB8D8", "#F4F2EC", "#12A89A", "#26262C"], ["#26262C", "#8A8A92", "#F4F2EC", "#B8B8BE", "#555560"]][c]
    o = ""
    for y in (36, 70, 104):
        o += Rc(0, y, 100, 5, 1, "#B9824F") + Rc(0, y + 5, 100, 2, 0, "#000", 'opacity=".2"')
        x = 4
        for k in range(9):
            w = 7 + (k * 5 + y) % 6; h = 22 + (k * 7 + y) % 9
            if x + w > 96: break
            o += Rc(x, y - h, w, h, 1, pal[(k + y // 10) % len(pal)]) + Rc(x + 1.5, y - h + 4, w - 3, 2, 0, "#FFFFFF", 'opacity=".5"')
            x += w + 1
    o += Rc(0, 0, 3, 112, 0, "#B9824F") + Rc(97, 0, 3, 112, 0, "#B9824F")
    return wall("R", o, .1, .58, .4, .8, 100, 112)

def fairynet(c):
    col, glow = [("#FFF1B8", "#FFD36B"), ("#FFB6D2", "#FF7FB0"), ("#BFF2FF", "#4FD6F0")][c]
    i = uid()
    o = f'<defs><filter id="{i}"><feGaussianBlur stdDeviation="2.4"/></filter></defs>'
    for k in range(7):
        o += f'<line x1="{6+k*14.6:.1f}" y1="4" x2="{6+k*14.6:.1f}" y2="96" stroke="#9A8A6A" stroke-width=".8" opacity=".7"/>'
    for r in range(6):
        o += f'<line x1="6" y1="{6+r*17.5:.1f}" x2="94" y2="{6+r*17.5:.1f}" stroke="#9A8A6A" stroke-width=".8" opacity=".7"/>'
    for r in range(6):
        for q in range(7):
            x, y = 6 + q * 14.6, 6 + r * 17.5
            o += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="{glow}" opacity=".55" filter="url(#{i})"/><circle cx="{x:.1f}" cy="{y:.1f}" r="2" fill="{col}"/>'
    return wall("R", o, .1, .6, .36, .84)

def trophyshelf(c):
    wood = ["#F4F2EC", "#C9A46A", "#26262C"][c]
    o = Rc(0, 88, 100, 6, 1, wood) + Rc(0, 94, 100, 3, 0, "#000", 'opacity=".18"')
    def cup(x, h, col):
        return (f'<path d="M{x-9} {88-h} h18 q0 14 -9 18 q-9 -4 -9 -18 z" fill="{col}"/><path d="M{x-9} {88-h+3} q-8 0 -6 8 q2 5 8 5 M{x+9} {88-h+3} q8 0 6 8 q-2 5 -8 5" fill="none" stroke="{col}" stroke-width="2"/>'
                f'<rect x="{x-2}" y="{88-h+16}" width="4" height="{h-18}" fill="{col}"/><rect x="{x-8}" y="80" width="16" height="8" rx="1" fill="#1A1A1E"/>')
    o += cup(18, 44, "#D4AF37") + cup(44, 56, "#D4AF37") + cup(70, 38, "#B8BCC4")
    o += f'<circle cx="90" cy="76" r="9" fill="#FFFFFF"/><path d="M90 70 l5 4 l-2 6 h-6 l-2 -6 z" fill="#222"/>'
    return wall("R", o, .12, .6, .44, .78)

def aquarium():
    i = uid()
    o = f'<defs>{gold_def(i)}<linearGradient id="{i}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FE0F5"/><stop offset="1" stop-color="#0F6FB0"/></linearGradient></defs>'
    o += Rc(0, 0, 100, 112, 4, G(i)) + Rc(6, 6, 88, 100, 2, f"url(#{i}w)")
    o += '<path d="M6 100 Q30 88 50 98 T94 96 L94 106 L6 106 Z" fill="#E8D49A"/><path d="M16 98 q4 -18 8 0 M70 98 q6 -24 10 0 M76 98 q-4 -14 -8 0" fill="#F2705C"/>'
    for fx, fy, col in ((30, 30, "#FF9A3C"), (60, 50, "#FFE066"), (44, 70, "#FF5F6A"), (72, 24, "#F2F2F2")):
        o += f'<path d="M{fx-9} {fy} Q{fx} {fy-7} {fx+8} {fy} Q{fx} {fy+7} {fx-9} {fy} Z" fill="{col}"/><path d="M{fx+8} {fy} l7 -5 v10 z" fill="{col}"/><circle cx="{fx-4}" cy="{fy-1}" r="1.2" fill="#1A1A1E"/>'
    for bx, by, r in ((16, 40, 2.4), (20, 30, 1.6), (84, 60, 2.6), (80, 48, 1.6)):
        o += f'<circle cx="{bx}" cy="{by}" r="{r}" fill="#FFFFFF" opacity=".7"/>'
    return wall_prem("R", o, .1, .6, .34, .76, 100, 112)

def graffiti():
    o = Rc(0, 0, 100, 100, 2, "#1A1A1E")
    o += '<path d="M6 70 q18 -52 34 -16 q-8 24 -22 30 z" fill="#FF4F6A"/><path d="M34 20 L66 12 L74 44 L40 52 Z" fill="#F2C230"/><circle cx="76" cy="66" r="20" fill="#12A89A"/><circle cx="76" cy="66" r="11" fill="#FFFFFF"/>'
    o += '<path d="M8 26 l14 -10 l6 14 l12 -8" fill="none" stroke="#1F7AD8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 90 q20 -16 44 -4 t38 -6" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>'
    o += T(52, 38, "GR", 16, "#1A1A1E", "Archivo Black", 400, extra='opacity=".9"')
    for dx, dl in ((14, 14), (44, 20), (86, 12)):
        o += f'<path d="M{dx} 100 l0 -{dl}" stroke="#FF4F6A" stroke-width="2.4" stroke-linecap="round" opacity=".0"/>'
    return wall_prem("R", o, .12, .6, .36, .78)

def trophycabinet():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>'
    o += Rc(0, 0, 100, 116, 3, "#5A3A1E") + Rc(5, 5, 90, 106, 1, "#2B1E12") + Rc(5, 5, 90, 106, 1, "#BFE3F5", 'opacity=".18"')
    for y in (42, 78):
        o += Rc(5, y, 90, 3, 0, "#8A6A40")
    def cup(x, y, h):
        return (f'<path d="M{x-8} {y-h} h16 q0 12 -8 16 q-8 -4 -8 -16 z" fill="{G(i)}"/><rect x="{x-2}" y="{y-h+14}" width="4" height="{h-16}" fill="{G(i)}"/><rect x="{x-7}" y="{y-3}" width="14" height="3" fill="{G(i)}"/>')
    o += cup(24, 42, 28) + cup(50, 42, 34) + cup(76, 42, 26) + cup(34, 78, 30) + cup(62, 78, 36) + f'<circle cx="84" cy="70" r="9" fill="{G(i)}"/>'
    o += Rc(5, 100, 90, 11, 0, "#1A1A1E") + T(50, 108, "CHAMPIONS", 7, GOLD_L, "Poppins", 700)
    o += '<path d="M8 8 L30 8 L8 48 Z" fill="#FFFFFF" opacity=".16"/>'
    return wall_prem("R", o, .12, .6, .36, .8, 100, 116)

def platinum():
    o = ""
    for k in range(6):
        cx, cy = 22 + (k % 3) * 28, 24 + (k // 3) * 46
        o += Rc(cx - 13, cy - 19, 26, 40, 1, "#111116") + f'<circle cx="{cx}" cy="{cy-4}" r="10.5" fill="#E6EAF0"/>'
        for r in (8, 6, 4):
            o += f'<circle cx="{cx}" cy="{cy-4}" r="{r}" fill="none" stroke="#9AA2AE" stroke-width=".6"/>'
        o += f'<circle cx="{cx}" cy="{cy-4}" r="2.4" fill="#111116"/><rect x="{cx-9}" y="{cy+9}" width="18" height="6" fill="#B8BCC4"/>'
        o += f'<path d="M{cx-9} {cy-12} L{cx-2} {cy-14} L{cx-9} {cy-8} Z" fill="#FFFFFF" opacity=".7"/>'
    return wall_prem("R", o, .1, .62, .4, .78, 100, 96)

# ================================================================ WINDOW (screen coords; window glass is 300,118 136x122)
WX, WY, WW, WH = 300, 118, 136, 122

def _mull(over=""):
    return (f'<path d="M{WX+WW/2} {WY} L{WX+WW/2} {WY+WH} M{WX} {WY+WH/2} L{WX+WW} {WY+WH/2}" stroke="#F7F5F0" stroke-width="6" fill="none"/>')

def _view(inner):
    i = uid()
    return f'<defs><clipPath id="{i}"><rect x="{WX}" y="{WY}" width="{WW}" height="{WH}" rx="2"/></clipPath></defs><g clip-path="url(#{i})">{inner}</g>' + _mull()

def blinds(c):
    col = ["#F4F2EC", "#C9A46A", "#8A8A92"][c]
    o = ""
    for k in range(9):
        y = WY + k * 7.4
        o += Rc(WX, y, WW, 6, 0, col) + Rc(WX, y + 5, WW, 1.4, 0, "#000", 'opacity=".2"')
    o += Rc(WX - 6, WY - 8, WW + 12, 9, 2, shade(col, .9)) + f'<line x1="{WX+WW-12}" y1="{WY+66}" x2="{WX+WW-12}" y2="{WY+98}" stroke="#999" stroke-width="1.4"/><circle cx="{WX+WW-12}" cy="{WY+100}" r="3" fill="{col}" stroke="#999"/>'
    return _view(o)

def fairycurtains(c):
    glow = ["#FFE7A8", "#FFB6D2", "#BFF2FF"][c]
    o = ""
    for sg, x0 in ((-1, WX - 10), (1, WX + WW + 10)):
        pts = f"M{x0} {WY-12} L{x0+sg*58} {WY-12} L{x0+sg*52} {WY+WH+14} L{x0} {WY+WH+14} Z"
        o += f'<path d="{pts}" fill="#FFFFFF" opacity=".55"/>'
        for k in range(1, 5):
            o += f'<line x1="{x0+sg*k*11}" y1="{WY-10}" x2="{x0+sg*(k*10)}" y2="{WY+WH+12}" stroke="#E4E0D6" stroke-width="1.4" opacity=".7"/>'
    o += f'<path d="M{WX-14} {WY-6} Q{WX+WW/2} {WY+14} {WX+WW+14} {WY-6}" fill="none" stroke="#8A7A64" stroke-width="1.2"/>'
    for k in range(11):
        x = WX - 10 + k * 15.6
        y = WY - 6 + 14 * math.sin(math.pi * k / 10) * .9 + 2
        o += f'<circle cx="{x:.1f}" cy="{y+4:.1f}" r="6" fill="{glow}" opacity=".5"/><circle cx="{x:.1f}" cy="{y+4:.1f}" r="2.2" fill="#FFFFFF"/>'
    o += Rc(WX - 16, WY - 14, WW + 32, 5, 2, "#B9A68A")
    return o

def sillplants(c):
    pot = ["#D86F4A", "#F4F2EC", "#26262C"][c]
    o = Rc(WX - 10, WY + WH + 4, WW + 20, 8, 2, "#F7F5F0") + Rc(WX - 10, WY + WH + 12, WW + 20, 3, 0, "#000", 'opacity=".15"')
    for px, h, kind in ((WX + 20, 26, 0), (WX + 66, 34, 1), (WX + 108, 22, 2)):
        by = WY + WH + 4
        o += f'<path d="M{px-12} {by-h} h24 l-3 {h} h-18 z" fill="{pot}"/><rect x="{px-13}" y="{by-h-3}" width="26" height="5" rx="1.5" fill="{shade(pot, .88)}"/>'
        if kind == 0:
            for a in (-.9, -.3, .3, .9):
                o += f'<path d="M{px} {by-h-3} q{a*30:.0f} -34 {a*18:.0f} -44" stroke="#4E9A5A" stroke-width="5" fill="none" stroke-linecap="round"/>'
        elif kind == 1:
            for a in (-1, -.5, 0, .5, 1):
                o += f'<ellipse cx="{px+a*18:.0f}" cy="{by-h-14-abs(a)*-8:.0f}" rx="9" ry="14" fill="#5BA867" transform="rotate({a*28:.0f} {px+a*18:.0f} {by-h-14})"/>'
        else:
            o += f'<path d="M{px-14} {by-h-3} q-6 18 4 24 M{px+14} {by-h-3} q8 20 -2 26 M{px} {by-h-3} q-2 24 4 30" stroke="#7FB88A" stroke-width="3" fill="none" stroke-linecap="round"/>'
    return o

def cityview(c):
    sky, b1, b2, win = [("#9FD3F5", "#6E7F96", "#8D9DB2", "#FFFFFF"), ("#F7B47A", "#5B4A5A", "#7A5E66", "#FFE680"), ("#14213D", "#0B1226", "#1C2A4A", "#FFE680")][c]
    o = Rc(WX, WY, WW, WH, 0, sky)
    if c == 1:
        o += f'<circle cx="{WX+98}" cy="{WY+78}" r="26" fill="#FFD27A" opacity=".85"/>'
    if c == 2:
        for k in range(14):
            o += f'<circle cx="{WX+8+(k*37)%124}" cy="{WY+6+(k*23)%50}" r="1.1" fill="#FFFFFF"/>'
        o += f'<circle cx="{WX+104}" cy="{WY+24}" r="9" fill="#FFF3C4"/>'
    for bx, bw, bh, col in ((0, 26, 70, b2), (20, 22, 96, b1), (40, 30, 62, b2), (68, 24, 84, b1), (90, 28, 58, b2), (114, 26, 76, b1)):
        o += Rc(WX + bx, WY + WH - bh, bw, bh, 0, col)
        for r in range(int(bh // 14)):
            for q in range(int(bw // 9)):
                if (r * 3 + q * 5 + bx) % 3 == 0:
                    o += Rc(WX + bx + 3 + q * 9, WY + WH - bh + 5 + r * 14, 4, 6, 0, win, 'opacity=".85"' if c else 'opacity=".5"')
    return _view(o)

def beachsunset():
    i = uid()
    o = f'<defs><linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9A5C"/><stop offset=".6" stop-color="#FFD27A"/><stop offset="1" stop-color="#FFF1C2"/></linearGradient></defs>'
    o += Rc(WX, WY, WW, WH, 0, f"url(#{i})") + f'<circle cx="{WX+70}" cy="{WY+62}" r="26" fill="#FFF6C8"/>'
    o += Rc(WX, WY + 66, WW, 30, 0, "#2F8FC8") + Rc(WX, WY + 66, WW, 3, 0, "#FFE9B0", 'opacity=".8"') + f'<path d="M{WX+50} {WY+70} h40 M{WX+56} {WY+76} h28" stroke="#FFE9B0" stroke-width="2" opacity=".8"/>'
    o += f'<path d="M{WX} {WY+WH} L{WX} {WY+92} Q{WX+60} {WY+84} {WX+WW} {WY+96} L{WX+WW} {WY+WH} Z" fill="#E8D49A"/><path d="M{WX+112} {WY+98} q-2 -34 4 -50 M{WX+116} {WY+48} q-18 0 -22 14 M{WX+116} {WY+48} q16 -2 20 12" stroke="#5A3A1E" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M{WX+116} {WY+48} q-20 -12 -30 4 M{WX+116} {WY+48} q18 -14 28 2" stroke="#3E8A4E" stroke-width="4" fill="none" stroke-linecap="round"/>'
    return prem(_view(o), WX + WW / 2, WY + WH / 2, WW / 2 + 4, WH / 2 + 4)

def spaceview():
    i = uid()
    o = f'<defs><radialGradient id="{i}" cx=".3" cy=".3"><stop offset="0" stop-color="#7FD0FF"/><stop offset="1" stop-color="#0E4C8A"/></radialGradient></defs>'
    o += Rc(WX, WY, WW, WH, 0, "#05070F")
    for k in range(40):
        o += f'<circle cx="{WX+(k*47)%136}" cy="{WY+(k*31)%122}" r="{.6+(k%3)*.5:.1f}" fill="#FFFFFF" opacity=".9"/>'
    o += f'<circle cx="{WX+86}" cy="{WY+86}" r="46" fill="url(#{i})"/><path d="M{WX+60} {WY+70} q20 -10 40 4 q-12 8 -20 22 q-14 -8 -20 -26 Z" fill="#4FB070" opacity=".85"/><path d="M{WX+84} {WY+100} q16 -6 34 6 q-14 16 -34 -6 Z" fill="#4FB070" opacity=".85"/>'
    o += f'<circle cx="{WX+86}" cy="{WY+86}" r="46" fill="none" stroke="#BFE8FF" stroke-width="2" opacity=".6"/><circle cx="{WX+28}" cy="{WY+30}" r="9" fill="#E8D4A8"/><circle cx="{WX+25}" cy="{WY+28}" r="2" fill="#C2AE86"/>'
    return prem(_view(o), WX + WW / 2, WY + WH / 2, WW / 2 + 4, WH / 2 + 4)

def velvetcurtains():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>'
    for sg, x0 in ((-1, WX - 8), (1, WX + WW + 8)):
        o += f'<path d="M{x0} {WY-16} L{x0+sg*50} {WY-16} L{x0+sg*42} {WY+WH+22} L{x0} {WY+WH+22} Z" fill="#8E1F27"/>'
        for k in range(1, 6):
            o += f'<path d="M{x0+sg*k*8.4} {WY-14} Q{x0+sg*(k*8.4+6)} {WY+60} {x0+sg*k*7} {WY+WH+20}" stroke="#5E1019" stroke-width="2.4" fill="none" opacity=".8"/><path d="M{x0+sg*(k*8.4-3.6)} {WY-14} Q{x0+sg*(k*8.4+2)} {WY+60} {x0+sg*(k*7-3)} {WY+WH+20}" stroke="#C8454F" stroke-width="1.4" fill="none" opacity=".55"/>'
        o += f'<path d="M{x0+sg*4} {WY+60} q{sg*-10} 14 {sg*-2} 28" stroke="{G(i)}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="{x0+sg*2}" cy="{WY+92}" r="5" fill="{G(i)}"/><path d="M{x0+sg*2-3} {WY+96} l-2 14 M{x0+sg*2} {WY+96} l0 16 M{x0+sg*2+3} {WY+96} l2 14" stroke="{G(i)}" stroke-width="1.6"/>'
    o += Rc(WX - 24, WY - 22, WW + 48, 8, 4, G(i)) + f'<circle cx="{WX-24}" cy="{WY-18}" r="6" fill="{G(i)}"/><circle cx="{WX+WW+24}" cy="{WY-18}" r="6" fill="{G(i)}"/>'
    o += f'<path d="M{WX-8} {WY-14} Q{WX+WW/2} {WY+16} {WX+WW+8} {WY-14} L{WX+WW+8} {WY-14} Z" fill="#8E1F27"/><path d="M{WX-8} {WY-14} Q{WX+WW/2} {WY+16} {WX+WW+8} {WY-14}" fill="none" stroke="{G(i)}" stroke-width="3"/>'
    return prem(o, WX + WW / 2, WY + WH / 2 - 4, WW / 2 + 30, WH / 2 + 14)

def penthouse():
    i = uid()
    o = f'<defs><linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1226"/><stop offset="1" stop-color="#2A3F6E"/></linearGradient></defs>'
    o += Rc(WX, WY, WW, WH, 0, f"url(#{i})") + f'<circle cx="{WX+110}" cy="{WY+22}" r="8" fill="#FFF3C4"/>'
    for bx, bw, bh in ((0, 22, 70), (18, 18, 96), (34, 26, 112), (58, 20, 84), (76, 24, 104), (98, 18, 76), (112, 24, 92)):
        o += Rc(WX + bx, WY + WH - bh, bw, bh, 0, "#0A0F1E") + Rc(WX + bx, WY + WH - bh, bw, 2, 0, "#FFD36B")
        for r in range(int(bh // 9)):
            for q in range(int(bw // 6)):
                if (r * 7 + q * 3 + bx) % 4 != 0:
                    o += Rc(WX + bx + 2 + q * 6, WY + WH - bh + 6 + r * 9, 2.4, 4, 0, "#FFD36B" if (r + q) % 3 else "#FFFFFF", 'opacity=".9"')
    o += f'<line x1="{WX+47}" y1="{WY+WH-112}" x2="{WX+47}" y2="{WY+WH-128}" stroke="#FFD36B" stroke-width="1.4"/><circle cx="{WX+47}" cy="{WY+WH-129}" r="2" fill="#FF4F4F"/>'
    return prem(_view(o), WX + WW / 2, WY + WH / 2, WW / 2 + 4, WH / 2 + 4)

def hang(o, k=1.6):
    return f'<g transform="translate(300 0) scale({k}) translate(-300 0)">{o}</g>'

# ================================================================ CEILING (screen coords; ceiling is the trapezoid 0,0 600,0 480,80 120,80)
CEIL = "M0 0 L600 0 L480 80 L120 80 Z"

def lantern(c):
    col = ["#FBF7EC", "#C8323C", "#F2C230"][c]
    cx = 300
    o = f'<line x1="{cx}" y1="0" x2="{cx}" y2="26" stroke="#555" stroke-width="2"/><ellipse cx="{cx}" cy="28" rx="10" ry="4" fill="#555"/>'
    o += f'<ellipse cx="{cx}" cy="58" rx="36" ry="30" fill="#FFE9B0" opacity=".35"/><ellipse cx="{cx}" cy="56" rx="30" ry="25" fill="{col}"/>'
    for k in range(-3, 4):
        o += f'<path d="M{cx+k*8} 32 Q{cx+k*10} 56 {cx+k*8} 80" fill="none" stroke="{shade(col, .82)}" stroke-width="1.4"/>'
    o += f'<ellipse cx="{cx}" cy="32" rx="12" ry="4" fill="{shade(col, .8)}"/><ellipse cx="{cx}" cy="80" rx="12" ry="4" fill="{shade(col, .8)}"/><ellipse cx="{cx-9}" cy="48" rx="7" ry="12" fill="#FFFFFF" opacity=".35"/>'
    return hang(o)

def discoball(c):
    base, hi = [("#C9CED6", "#FFFFFF"), ("#E8B7A8", "#FFE9E2"), ("#9BC6E4", "#E6F4FF")][c]
    cx, cy, r = 300, 62, 25
    i = uid()
    o = f'<defs><clipPath id="{i}"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath></defs>'
    o += f'<line x1="{cx}" y1="0" x2="{cx}" y2="{cy-r}" stroke="#555" stroke-width="2"/><circle cx="{cx}" cy="{cy}" r="{r}" fill="{base}"/><g clip-path="url(#{i})">'
    for k in range(-5, 6):
        o += f'<line x1="{cx+k*5}" y1="{cy-r}" x2="{cx+k*5}" y2="{cy+r}" stroke="#7E8794" stroke-width=".8" opacity=".7"/><line x1="{cx-r}" y1="{cy+k*5}" x2="{cx+r}" y2="{cy+k*5}" stroke="#7E8794" stroke-width=".8" opacity=".7"/>'
    for sx, sy in ((-10, -10), (8, 4), (-4, 14), (12, -14), (-14, 6)):
        o += f'<rect x="{cx+sx}" y="{cy+sy}" width="5" height="5" fill="{hi}"/>'
    o += f'<ellipse cx="{cx-9}" cy="{cy-10}" rx="8" ry="11" fill="#FFFFFF" opacity=".5"/></g>'
    o = hang(o)
    for sx, sy in ((70, 200), (150, 140), (520, 210), (470, 150), (96, 300), (506, 320)):   # light spots on the walls
        o += f'<circle cx="{sx}" cy="{sy}" r="6" fill="{hi}" opacity=".6"/>'
    return o

def stars(c):
    col = ["#FFE680", "#E6FFB8", "#BFE8FF"][c]
    o = ""
    for k in range(16):
        x = 40 + (k * 137) % 520; y = 8 + (k * 53) % 62
        if y > 80 - (x - 0) * 80 / 120 and x < 120: continue
        s = 5 + (k % 3) * 2
        pts = " ".join(f"{x+(s if j%2==0 else s*.42)*math.sin(j*math.pi/5):.1f},{y-(s if j%2==0 else s*.42)*math.cos(j*math.pi/5):.1f}" for j in range(10))
        o += f'<polygon points="{pts}" fill="{col}"/><circle cx="{x}" cy="{y}" r="{s*1.6:.0f}" fill="{col}" opacity=".16"/>'
    return o

def fan(c):
    blade, hub = [("#F4F2EC", "#C9CED6"), ("#C9A46A", "#8A6A40"), ("#26262C", "#555560")][c]
    cx = 300
    o = f'<line x1="{cx}" y1="0" x2="{cx}" y2="22" stroke="{hub}" stroke-width="4"/>'
    for sg in (-1, 1):
        for dy in (0, 1):
            o += f'<path d="M{cx} {26+dy*6} L{cx+sg*74} {30+dy*14} Q{cx+sg*84} {34+dy*14} {cx+sg*74} {38+dy*14} L{cx} {32+dy*6} Z" fill="{blade}" stroke="{shade(blade,.8)}" stroke-width="1"/>'
    o += f'<ellipse cx="{cx}" cy="30" rx="12" ry="7" fill="{hub}"/><ellipse cx="{cx}" cy="40" rx="11" ry="6" fill="#FFF3C4"/><path d="M{cx-9} 38 q9 10 18 0" fill="#FFE9B0" opacity=".8"/>'
    return hang(o, 1.3)

def galaxy():
    i = uid()
    o = f'<defs><radialGradient id="{i}" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#1F5FA8"/><stop offset=".5" stop-color="#10264A"/><stop offset="1" stop-color="#05070F"/></radialGradient><clipPath id="{i}c"><path d="{CEIL}"/></clipPath><filter id="{i}f"><feGaussianBlur stdDeviation="9"/></filter></defs>'
    o += f'<g clip-path="url(#{i}c)"><rect x="0" y="0" width="600" height="80" fill="url(#{i})"/><ellipse cx="220" cy="40" rx="130" ry="18" fill="#12A89A" opacity=".5" filter="url(#{i}f)"/><ellipse cx="400" cy="28" rx="110" ry="14" fill="#2F8FE0" opacity=".45" filter="url(#{i}f)"/>'
    for k in range(70):
        o += f'<circle cx="{(k*83)%600}" cy="{(k*29)%80}" r="{.6+(k%4)*.45:.1f}" fill="#FFFFFF" opacity="{.5+(k%3)*.2:.1f}"/>'
    o += '</g>'
    return prem(o, 300, 40, 300, 40)

def crystal():
    i = uid()
    o = f'<line x1="300" y1="0" x2="300" y2="20" stroke="#B8BCC4" stroke-width="3"/>'
    o += f'<path d="M262 22 L338 22 L330 32 L270 32 Z" fill="#DDE3EA"/>'
    for k in range(-4, 5):
        x = 300 + k * 9; h = 38 - abs(k) * 4
        o += f'<path d="M{x} 32 L{x-4} {32+h*.55:.1f} L{x} {32+h:.1f} L{x+4} {32+h*.55:.1f} Z" fill="#E6F7FF" stroke="#8EC3E0" stroke-width=".8"/><path d="M{x} 32 L{x} {32+h:.1f}" stroke="#FFFFFF" stroke-width=".8" opacity=".8"/>'
    for k in (-3, -1, 1, 3):
        o += f'<path d="M{300+k*11} 32 L{300+k*11} 70" stroke="#CFE9F8" stroke-width="2"/><circle cx="{300+k*11}" cy="73" r="3.4" fill="#BFE8FF"/>'
    for k in range(-3, 4):
        o += f'<circle cx="{300+k*13}" cy="{26+abs(k)*1.4:.1f}" r="3.2" fill="#FFFFFF" opacity=".95"/><circle cx="{300+k*13}" cy="{26+abs(k)*1.4:.1f}" r="8" fill="#FFF3C4" opacity=".35"/>'
    return prem(hang(o, 1.15), 300, 52, 66, 44)

def goldchandelier():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs><line x1="300" y1="0" x2="300" y2="20" stroke="{GOLD_D}" stroke-width="3"/>'
    o += f'<path d="M250 36 Q300 62 350 36" fill="none" stroke="{G(i)}" stroke-width="5" stroke-linecap="round"/><path d="M268 50 Q300 74 332 50" fill="none" stroke="{G(i)}" stroke-width="4" stroke-linecap="round"/><circle cx="300" cy="24" r="8" fill="{G(i)}"/><path d="M296 30 L300 72 L304 30 Z" fill="{G(i)}"/>'
    for x, y in ((250, 36), (275, 48), (300, 54), (325, 48), (350, 36)):
        o += f'<rect x="{x-2}" y="{y-14}" width="4" height="12" fill="{G(i)}"/><path d="M{x-3} {y-14} q3 -10 6 0 z" fill="#FFE9A8"/><circle cx="{x}" cy="{y-20}" r="7" fill="#FFE9A8" opacity=".5"/>'
    return prem(hang(o, 1.15), 300, 52, 66, 44)

def neonring():
    i = uid()
    o = f'<defs><filter id="{i}"><feGaussianBlur stdDeviation="5"/></filter></defs>'
    o += f'<ellipse cx="300" cy="40" rx="120" ry="28" fill="none" stroke="#FFC933" stroke-width="10" opacity=".85" filter="url(#{i})"/><ellipse cx="300" cy="40" rx="120" ry="28" fill="none" stroke="#FFF3C2" stroke-width="4"/>'
    o += '<line x1="300" y1="0" x2="300" y2="12" stroke="#555" stroke-width="2"/>'
    return prem(hang(o, 1.2), 300, 48, 150, 40)

SPOTS = {
    "leftwall": dict(label="Left wall", crop=(0, 70, 300, 440), hide=(),
        points=[("Clock", clock, ("Black", "White", "Wood")), ("Floating shelves", shelves, ("White", "Oak", "Black")), ("Mirror", mirror, ("Black", "Wood", "White")), ("Guitar on a stand", guitar, ("Natural", "Red", "Blue"))],
        premium=[("Big TV on the wall", bigtv, None), ("Gold-framed mirror", goldmirror, None), ("Signed shirt in a gold frame", signedshirt, None), ("Shark-tank wall", sharktank, None)]),
    "rightwall": dict(label="Right wall", crop=(400, 70, 600, 330), hide=("print",),
        points=[("Cork board", corkboard, ("Wood", "White", "Black")), ("Bookshelf", bookshelf, ("Warm", "Cool", "Mono")), ("Fairy-light net", fairynet, ("Warm white", "Pink", "Cyan")), ("Trophy shelf", trophyshelf, ("White", "Oak", "Black"))],
        premium=[("Aquarium wall", aquarium, None), ("Graffiti wall", graffiti, None), ("Gold trophy cabinet", trophycabinet, None), ("Platinum-disc wall", platinum, None)]),
    "window": dict(label="Window", crop=(250, 80, 490, 270), hide=(),
        points=[("Blinds", blinds, ("White", "Wood", "Grey")), ("Fairy-light curtains", fairycurtains, ("Warm white", "Pink", "Cyan")), ("Plants on the sill", sillplants, ("Terracotta", "White", "Black")), ("City view", cityview, ("Day", "Sunset", "Night"))],
        premium=[("Beach sunset", beachsunset, None), ("Space view", spaceview, None), ("Velvet gold curtains", velvetcurtains, None), ("Penthouse skyline", penthouse, None)]),
    "ceiling": dict(label="Ceiling", crop=(40, 0, 560, 150), hide=(),
        points=[("Paper lantern", lantern, ("White", "Red", "Yellow")), ("Disco ball", discoball, ("Silver", "Rose", "Sky")), ("Star stickers", stars, ("Yellow", "Lime", "Ice")), ("Fan with lights", fan, ("White", "Wood", "Black"))],
        premium=[("Galaxy projector", galaxy, None), ("Crystal chandelier", crystal, None), ("Gold chandelier", goldchandelier, None), ("Neon ring", neonring, None)]),
}
