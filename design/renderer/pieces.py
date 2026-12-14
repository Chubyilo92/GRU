"""Room pieces (approved list, 13 Dec). Each spot has 4 pieces for points (3 colours each) and 4 Premium.
Every piece is a function returning SVG in room coordinates (viewBox 0 0 600 600), drawn over the day-10 room.
PREMIUM pieces are wrapped by prem(): gold trim, a warm glow behind and a slow light sweep, so they always read as special.
SPOTS[spot] = dict(points=[(name, fn, (colour names x3))], premium=[(name, fn)]), crop=(x0, y0, x1, y1), hide=(...)."""
import math
from room import fp, sc, box, rnd

GOLD, GOLD_L, GOLD_D = "#D4AF37", "#F6E27A", "#9A7B1E"
_n = [0]

def uid():
    _n[0] += 1
    return f"pz{_n[0]}"

def gold_def(i):
    return (f'<linearGradient id="{i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1A8"/><stop offset=".4" stop-color="#E2B93B"/>'
            f'<stop offset=".7" stop-color="#AE8219"/><stop offset="1" stop-color="#F3D568"/></linearGradient>')

def G(i):
    return f"url(#{i})"

def prem(inner, cx, cy, rx, ry):
    """Premium treatment: warm glow behind, the piece, then a light sweep across it."""
    i = uid()
    o = (f'<defs><radialGradient id="{i}h"><stop offset="0" stop-color="#FFD84D" stop-opacity=".8"/><stop offset=".6" stop-color="#FFD84D" stop-opacity=".25"/>'
         f'<stop offset="1" stop-color="#FFD84D" stop-opacity="0"/></radialGradient><clipPath id="{i}c"><rect x="{cx-rx}" y="{cy-ry}" width="{2*rx}" height="{2*ry}" rx="6"/></clipPath></defs>')
    o += f'<ellipse cx="{cx}" cy="{cy}" rx="{rx*1.55:.0f}" ry="{ry*1.45:.0f}" fill="url(#{i}h)"/>'
    o += inner
    o += (f'<g clip-path="url(#{i}c)"><polygon points="{cx-rx*.55:.0f},{cy-ry} {cx-rx*.15:.0f},{cy-ry} {cx+rx*.25:.0f},{cy+ry} {cx-rx*.15:.0f},{cy+ry}" fill="#FFFFFF" opacity=".42"/>'
          f'<polygon points="{cx+rx*.05:.0f},{cy-ry} {cx+rx*.16:.0f},{cy-ry} {cx+rx*.56:.0f},{cy+ry} {cx+rx*.45:.0f},{cy+ry}" fill="#FFFFFF" opacity=".3"/></g>')
    return o

def T(x, y, s, size, col, font="Poppins", weight=700, anchor="middle", extra=""):
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{font}" font-weight="{weight}" font-size="{size}" text-anchor="{anchor}" fill="{col}" {extra}>{s}</text>')

def Rc(x, y, w, h, r=0, fill="none", extra=""):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{fill}" {extra}/>'

def shadow(x, y, w, h, r=3):
    return Rc(x + 2, y + 4, w, h, r, "#000", 'opacity=".2"')

# ============================================================ BACK WALL (flat, front-on, zone x130-284 y96-244)
def football(c):
    bg, ac = [("#C8323C", "#FFFFFF"), ("#2F6FD0", "#FFE680"), ("#1F8A4C", "#FFFFFF")][c]
    x, y, w, h = 168, 100, 78, 108
    o = shadow(x, y, w, h, 2) + Rc(x, y, w, h, 2, bg)
    o += Rc(x + 6, y + 6, w - 12, h - 12, 1, "none", f'stroke="{ac}" stroke-width="1.6"')
    o += f'<path d="M{x+6} {y+70} L{x+w-6} {y+70}" stroke="{ac}" stroke-width="1.6"/><circle cx="{x+w/2}" cy="{y+70}" r="9" fill="none" stroke="{ac}" stroke-width="1.6"/>'
    o += f'<circle cx="{x+w/2}" cy="{y+38}" r="17" fill="#FFFFFF"/><path d="M{x+w/2} {y+30} l8 6 l-3 9 l-10 0 l-3 -9 z" fill="#222"/>'
    for a in range(5):
        ang = -math.pi / 2 + a * 2 * math.pi / 5
        o += f'<path d="M{x+w/2+8*math.cos(ang):.1f} {y+38+8*math.sin(ang):.1f} L{x+w/2+17*math.cos(ang):.1f} {y+38+17*math.sin(ang):.1f}" stroke="#222" stroke-width="1.4"/>'
    o += T(x + w / 2, y + 96, "MATCH DAY", 9.5, ac, "Poppins", 700)
    o += Rc(x + w / 2 - 14, y - 3, 28, 7, 1, "#F4EBC8", 'opacity=".85" transform="rotate(-3 %.0f %.0f)"' % (x + w / 2, y))
    return o

def photowall(c):
    fr = ["#1F1F22", "#FFFFFF", "#B9824F"][c]
    frames = [(136, 102, 50, 38), (192, 98, 34, 46), (232, 104, 52, 38), (140, 148, 34, 48), (180, 152, 56, 40), (242, 148, 34, 44)]
    pics = [("#BFE3F5", "#7FB88A"), ("#FBD9B8", "#E8A06B"), ("#F7E3A1", "#8DBA97"), ("#F4B6C2", "#7FA6C9"), ("#BFE3D0", "#E8836B"), ("#CFE0F5", "#F2B84B")]
    o = ""
    for k, ((x, y, w, h), (sky, hill)) in enumerate(zip(frames, pics)):
        o += shadow(x, y, w, h, 1) + Rc(x, y, w, h, 1, fr) + Rc(x + 3, y + 3, w - 6, h - 6, 0, sky)
        o += f'<path d="M{x+3} {y+h-3} L{x+3} {y+h*.6:.0f} Q{x+w*.4:.0f} {y+h*.4:.0f} {x+w-3} {y+h*.65:.0f} L{x+w-3} {y+h-3} Z" fill="{hill}"/>'
        o += f'<circle cx="{x+w*.72:.0f}" cy="{y+h*.3:.0f}" r="{min(w,h)*.1:.0f}" fill="#FFF6C8"/>'
    return o

def mapprint(c):
    paper, sea, land, pin = [("#EBDDBC", "#EBDDBC", "#B79A6A", "#9C3B2E"), ("#F4F1E8", "#6B9BD0", "#F1E9D6", "#E04B4B"), ("#F1F7F3", "#CFE8DC", "#6FAE8E", "#F2A73B")][c]
    x, y, w, h = 150, 100, 116, 92
    o = shadow(x, y, w, h, 2) + Rc(x, y, w, h, 2, "#3A3A3E") + Rc(x + 5, y + 5, w - 10, h - 10, 0, paper) + Rc(x + 9, y + 9, w - 18, h - 18, 0, sea)
    blobs = [(x + 30, y + 30, 14, 9), (x + 40, y + 52, 8, 13), (x + 66, y + 28, 10, 7), (x + 72, y + 48, 13, 10), (x + 92, y + 34, 11, 8), (x + 96, y + 62, 8, 5)]
    for bx, by, rx, ry in blobs:
        o += f'<ellipse cx="{bx}" cy="{by}" rx="{rx}" ry="{ry}" fill="{land}"/>'
    for px, py in ((x + 36, y + 34), (x + 74, y + 50), (x + 94, y + 36)):
        o += f'<path d="M{px} {py} l-3 -7 a3.4 3.4 0 1 1 6 0 z" fill="{pin}"/>'
    o += f'<path d="M{x+36} {y+34} Q{x+56} {y+22} {x+74} {y+50}" fill="none" stroke="{pin}" stroke-width="1" stroke-dasharray="2 2"/>'
    return o

def neon_chill(c):
    col, glow = [("#D6FF4A", "#B8E62E"), ("#FF8FC0", "#FF4F9A"), ("#8FF0FF", "#1FC8E8")][c]
    i = uid()
    o = f'<defs><filter id="{i}"><feGaussianBlur stdDeviation="4"/></filter></defs>'
    o += Rc(144, 124, 128, 58, 8, "#FFFFFF", 'opacity=".22" stroke="#FFFFFF" stroke-opacity=".5"')
    o += T(208, 168, "chill", 36, glow, "Pacifico", 400, extra=f'opacity=".85" filter="url(#{i})"')
    o += T(208, 168, "chill", 36, "#FFFFFF", "Pacifico", 400, extra=f'stroke="{col}" stroke-width="2.4" paint-order="stroke"')
    for px in (152, 264):
        o += f'<circle cx="{px}" cy="130" r="2" fill="#AAA"/><circle cx="{px}" cy="176" r="2" fill="#AAA"/>'
    return o

def goldrecord():
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>'
    x, y, w, h = 162, 98, 92, 116
    o += shadow(x, y, w, h, 3) + Rc(x, y, w, h, 3, G(i)) + Rc(x + 6, y + 6, w - 12, h - 12, 1, "#1A1A1E")
    cx, cy = x + w / 2, y + 52
    o += f'<circle cx="{cx}" cy="{cy}" r="38" fill="{G(i)}"/>'
    for r in (33, 28, 23, 18):
        o += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{GOLD_D}" stroke-width=".8" opacity=".7"/>'
    o += f'<circle cx="{cx}" cy="{cy}" r="11" fill="#FBF6E6"/><circle cx="{cx}" cy="{cy}" r="2.2" fill="#1A1A1E"/>'
    o += T(cx, cy + 3, "GR", 6.5, GOLD_D, "Archivo Black", 400, extra='opacity=".0"')
    o += Rc(x + 20, y + 98, w - 40, 10, 1, G(i)) + T(cx, y + 106, "1,000,000", 6.4, "#3A2C06", "Poppins", 700)
    return prem(o, x + w / 2, y + h / 2, w / 2, h / 2)

def mural():
    x, y, w, h = 128, 94, 156, 150
    o = Rc(x, y, w, h, 4, "#1A1A1E") + Rc(x + 4, y + 4, w - 8, h - 8, 2, "#F2B84B")
    o += f'<circle cx="{x+54}" cy="{y+54}" r="30" fill="#FF7A59"/><circle cx="{x+54}" cy="{y+54}" r="20" fill="#FFE680"/>'
    for k in range(10):
        a = k * math.pi / 5
        o += f'<path d="M{x+54+34*math.cos(a):.1f} {y+54+34*math.sin(a):.1f} L{x+54+46*math.cos(a):.1f} {y+54+46*math.sin(a):.1f}" stroke="#1A1A1E" stroke-width="3" stroke-linecap="round"/>'
    for k, col in enumerate(("#1F7AD8", "#12A89A", "#1A1A1E", "#FF4F6A")):
        o += f'<path d="M{x+4} {y+96+k*10} Q{x+40} {y+80+k*10} {x+80} {y+98+k*10} T{x+w-4} {y+92+k*10} L{x+w-4} {y+101+k*10} Q{x+110} {y+110+k*10} {x+80} {y+107+k*10} T{x+4} {y+105+k*10} Z" fill="{col}"/>'
    o += f'<path d="M{x+100} {y+10} l30 0 l-6 40 l-22 0 z" fill="#FF4F6A"/><path d="M{x+104} {y+14} l22 0 l-4 12 l-14 0 z" fill="#FFFFFF" opacity=".6"/>'
    for dx, ln in ((14, 18), (46, 26), (78, 14), (112, 22)):
        o += f'<path d="M{x+dx} {y+h-8} l0 {-ln}" stroke="#1F7AD8" stroke-width="3" stroke-linecap="round"/><circle cx="{x+dx}" cy="{y+h-8}" r="3.2" fill="#1F7AD8"/>'
    o += T(x + w / 2, y + 140, "GRU", 11, "#1A1A1E", "Archivo Black", 400, extra='opacity="0"')
    return prem(o, x + w / 2, y + h / 2, w / 2, h / 2)

def diamondportrait():
    i = uid()
    o = f'<defs>{gold_def(i)}<linearGradient id="{i}d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#9ED9F5"/><stop offset="1" stop-color="#E6F7FF"/></linearGradient></defs>'
    x, y, w, h = 156, 96, 104, 130
    o += shadow(x, y, w, h, 4) + Rc(x, y, w, h, 4, G(i)) + Rc(x + 9, y + 9, w - 18, h - 18, 2, "#2B3A55")
    o += f'<circle cx="{x+w/2}" cy="{y+58}" r="22" fill="#D8B79A"/><path d="M{x+16} {y+h-9} Q{x+w/2} {y+66} {x+w-16} {y+h-9} Z" fill="#111111"/><path d="M{x+w/2-22} {y+52} Q{x+w/2} {y+26} {x+w/2+22} {y+52} Q{x+w/2+10} {y+38} {x+w/2-22} {y+52} Z" fill="#3A2A22"/>'
    def dia(cx, cy, s=4.2):
        return f'<polygon points="{cx},{cy-s} {cx+s*.8},{cy} {cx},{cy+s*1.1} {cx-s*.8},{cy}" fill="url(#{i}d)" stroke="#6FA9C9" stroke-width=".5"/><path d="M{cx-s*.8} {cy} L{cx+s*.8} {cy}" stroke="#FFFFFF" stroke-width=".5"/>'
    for k in range(8):
        o += dia(x + 8 + k * (w - 16) / 7, y + 4.5) + dia(x + 8 + k * (w - 16) / 7, y + h - 4.5)
    for k in range(1, 9):
        o += dia(x + 4.5, y + 4 + k * (h - 8) / 9) + dia(x + w - 4.5, y + 4 + k * (h - 8) / 9)
    return prem(o, x + w / 2, y + h / 2, w / 2, h / 2)

def goldneon():
    i = uid()
    o = f'<defs><filter id="{i}"><feGaussianBlur stdDeviation="5"/></filter></defs>'
    o += Rc(142, 112, 132, 92, 10, "#FFFFFF", 'opacity=".2" stroke="#F6E27A" stroke-opacity=".9" stroke-width="2"')
    o += T(208, 186, "gr.", 76, "#FFC933", "Archivo Black", 400, extra=f'opacity=".95" filter="url(#{i})"')
    o += T(208, 186, "gr.", 76, "#FFF3C2", "Archivo Black", 400, extra='stroke="#F2B21F" stroke-width="3" paint-order="stroke"')
    return prem(o, 208, 158, 66, 46)

# ============================================================ BED (perspective, uses the room's own floor geometry)
def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

def at(x, z, h):
    p = fp(x, z)
    return (p[0], p[1] - h * sc(z))

def poly(pts, fill, extra=""):
    return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="{fill}" {extra}/>'

def shade(c, k):
    c = c.lstrip("#"); r, g, b = (int(c[i:i + 2], 16) for i in (0, 2, 4))
    return "#%02X%02X%02X" % tuple(max(0, min(255, round(v * k))) for v in (r, g, b))

def bedbase(frame, duvet, x0=-.98, x1=-.5, pattern=None, pillow="#FFFFFF", head=None, fold="#F7F5F0", zd=.80, hh=62):
    """frame + mattress + a duvet that drapes down the side + a folded-back sheet + two pillows. pattern(A,B,C,D) draws on the duvet top."""
    o = ""
    if head:   # headboard against the back wall
        o += poly((at(x0, .985, 0), at(x1, .985, 0), at(x1, .985, 84), at(x0, .985, 84)), head)
        o += poly((at(x0, .985, 84), at(x1, .985, 84), at(x1, .985, 90), at(x0, .985, 90)), shade(head, .8))
    o += box(x0, x1, .55, .98, 44, shade(frame, 1.08), frame, shade(frame, .82))
    o += box(x0 + .01, x1 - .01, .56, .97, hh, "#F7F5F0", "#E6E3DC", "#DAD6CE")
    A, B, C, D = at(x0 + .01, .56, hh), at(x1 - .01, .56, hh), at(x1 - .01, zd, hh), at(x0 + .01, zd, hh)
    o += poly((A, B, C, D), duvet)
    drape = (at(x1 - .01, .56, hh), at(x1 - .01, zd, hh), at(x1 - .01, zd, hh - 26), at(x1 - .01, .56, hh - 26))
    o += poly(drape, shade(duvet, .84))                                           # side drape
    o += poly((A, B, at(x1 - .01, .56, hh - 22), at(x0 + .01, .56, hh - 22)), shade(duvet, .9))   # foot drape
    if pattern:
        o += pattern(A, B, C, D)
    F0, F1 = at(x0 + .01, zd, hh), at(x1 - .01, zd, hh)
    o += poly((F0, F1, at(x1 - .01, zd + .05, hh), at(x0 + .01, zd + .05, hh)), fold)       # folded-back sheet
    for u in ((.5,) if abs(x1 - x0) < .6 else (.27, .73)):   # one pillow on a single bed, two on a double
        px, py = fp(x0 + (x1 - x0) * u, .91)
        o += f'<ellipse cx="{px:.1f}" cy="{py-hh*sc(.91)-4:.1f}" rx="{(abs(x1-x0)*30 if abs(x1-x0) >= .6 else 26*sc(.91)+6):.0f}" ry="8" fill="{pillow}"/><ellipse cx="{px:.1f}" cy="{py-hh*sc(.91)-6:.1f}" rx="{(abs(x1-x0)*24 if abs(x1-x0) >= .6 else 20*sc(.91)+4):.0f}" ry="5" fill="#FFFFFF" opacity=".5"/>'
    return o

def grid(A, B, C, D, r, q, cell):
    o = ""
    for i in range(r):
        for j in range(q):
            if cell(i, j):
                t0, t1, u0, u1 = (i + .18) / r, (i + .82) / r, (j + .2) / q, (j + .8) / q
                o += poly([lerp(lerp(A, B, u), lerp(D, C, u), t) for t, u in ((t0, u0), (t0, u1), (t1, u1), (t1, u0))], cell(i, j), 'opacity=".95"')
    return o

def bed_stripes(c):
    d, s = [("#9DB8D8", "#FFFFFF"), ("#F0A58F", "#FFFFFF"), ("#8FC5A0", "#FFFFFF")][c]
    def pat(A, B, C, D):
        return "".join(poly((lerp(A, D, k / 7), lerp(B, C, k / 7), lerp(B, C, (k + 1) / 7), lerp(A, D, (k + 1) / 7)), s, 'opacity=".92"') for k in range(0, 7, 2))
    return bedbase("#8A6A4A", d, pattern=pat)

def bed_gaming(c):
    d, a = [("#1E2430", "#B8E62E"), ("#232B36", "#FF7A59"), ("#1B2A3A", "#4FD1E8")][c]
    return bedbase("#2A2A30", d, pillow="#E8E8EC", pattern=lambda A, B, C, D: grid(A, B, C, D, 5, 3, lambda i, j: a if (i + j) % 2 == 0 else None), fold="#3A3F4A")

def bed_throw(c):
    t = ["#F4E3C8", "#F6C9B4", "#B9D4BE"][c]
    def pat(A, B, C, D):
        o = poly((lerp(A, D, .5), lerp(B, C, .5), C, D), t) + poly((lerp(B, C, .5), lerp(B, C, 1.0), at(.51 * -1 + 0, .80, 36), at(-.51, .56, 36)), "#000", 'opacity="0"')
        for k in range(1, 10):
            u = k / 10
            p, q = lerp(lerp(A, B, u), lerp(D, C, u), .5), lerp(D, C, u)
            o += f'<line x1="{p[0]:.1f}" y1="{p[1]:.1f}" x2="{q[0]:.1f}" y2="{q[1]:.1f}" stroke="#FFFFFF" stroke-width="1.2" opacity=".4"/>'
        for u in (0, 1):   # fringe at the foot edge
            pass
        return o
    return bedbase("#8A6A4A", "#E2DFD8", pattern=pat)

def bed_double(c):
    d = ["#9DB8D8", "#F0A58F", "#8FC5A0"][c]
    return bedbase("#8A6A4A", d, x0=-.98, x1=-.22, pattern=lambda A, B, C, D: "".join(poly((lerp(A, D, k / 4), lerp(B, C, k / 4), lerp(B, C, k / 4 + .04), lerp(A, D, k / 4 + .04)), "#FFFFFF", 'opacity=".55"') for k in range(1, 4)))

def bed_racecar(c=0):
    col = ["#C8323C", "#2F6FD0", "#F2C230"][c]
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>'
    o += bedbase(col, col, head=col, pattern=lambda A, B, C, D: poly((lerp(A, B, .42), lerp(A, B, .58), lerp(D, C, .58), lerp(D, C, .42)), "#FFFFFF"))
    for u in (.16, .84):                      # headlights and grille on the foot of the bed
        hx, hy = at(-.98 + .48 * u, .55, 26)
        o += f'<ellipse cx="{hx:.1f}" cy="{hy:.1f}" rx="8" ry="6" fill="#FFF3B0" stroke="#F2B21F" stroke-width="2"/>'
    gx, gy = at(-.74, .55, 20)
    o += Rc(gx - 16, gy - 5, 32, 12, 2, "#1A1A1E") + f'<line x1="{gx-12:.0f}" y1="{gy+1:.0f}" x2="{gx+12:.0f}" y2="{gy+1:.0f}" stroke="#777" stroke-width="1.5"/>'
    for z in (.66, .9):                       # wheels on the side
        wx, wy = at(-.5, z, 18)
        o += f'<ellipse cx="{wx+3:.1f}" cy="{wy:.1f}" rx="{10*sc(z)+2:.1f}" ry="{19*sc(z)+2:.1f}" fill="#1A1A1E"/><ellipse cx="{wx+4:.1f}" cy="{wy:.1f}" rx="{5*sc(z):.1f}" ry="{10*sc(z):.1f}" fill="{G(i)}"/>'
    sx, sy = at(-.74, .985, 90)
    o += Rc(sx - 30, sy - 6, 60, 8, 2, G(i))
    return prem(o, 168, 400, 78, 62)

def bed_round(c=0):
    d1, d2 = [("#C8323C", "#E04B4B"), ("#2F6FD0", "#5B91E8"), ("#26262C", "#44444C")][c]
    i = uid()
    cx, cy = fp(-.74, .72)
    o = f'<defs>{gold_def(i)}</defs>'
    o += f'<ellipse cx="{cx:.1f}" cy="{cy+2:.1f}" rx="60" ry="12" fill="#000" opacity=".18"/>'
    o += f'<ellipse cx="{cx:.1f}" cy="{cy-18:.1f}" rx="58" ry="20" fill="{G(i)}"/><ellipse cx="{cx:.1f}" cy="{cy-26:.1f}" rx="58" ry="20" fill="{G(i)}"/>'
    o += f'<ellipse cx="{cx:.1f}" cy="{cy-30:.1f}" rx="51" ry="16" fill="#F7F5F0"/><ellipse cx="{cx:.1f}" cy="{cy-35:.1f}" rx="44" ry="13" fill="{d1}"/>'
    o += f'<ellipse cx="{cx+6:.1f}" cy="{cy-38:.1f}" rx="30" ry="7" fill="{d2}"/>'
    o += f'<ellipse cx="{cx:.1f}" cy="{cy-46:.1f}" rx="24" ry="7" fill="#FFFFFF"/>'
    o += f'<path d="M{cx-50:.1f} {cy-34:.1f} Q{cx:.1f} {cy-100:.1f} {cx+50:.1f} {cy-34:.1f}" fill="none" stroke="{G(i)}" stroke-width="5" stroke-linecap="round"/>'
    return prem(o, cx, cy - 50, 78, 56)

def bed_fourposter(c=0):
    vel = ["#8E1F27", "#1D3F8E", "#146B45"][c]
    i = uid()
    o = f'<defs>{gold_def(i)}</defs>'
    o += bedbase(GOLD_D, vel, head=GOLD_D, pattern=lambda A, B, C, D: poly((lerp(A, D, .45), lerp(B, C, .45), lerp(B, C, .5), lerp(A, D, .5)), GOLD))
    H = 104
    for (x, z) in ((-.98, .56), (-.5, .56), (-.98, .97), (-.5, .97)):
        p = at(x, z, H)
        b = at(x, z, 0)
        o += f'<line x1="{b[0]:.1f}" y1="{b[1]:.1f}" x2="{p[0]:.1f}" y2="{p[1]:.1f}" stroke="{G(i)}" stroke-width="{5*sc(z):.1f}"/><circle cx="{p[0]:.1f}" cy="{p[1]-3:.1f}" r="{5*sc(z):.1f}" fill="{G(i)}"/>'
    top = [at(-.98, .56, H), at(-.5, .56, H), at(-.5, .97, H), at(-.98, .97, H)]
    o += f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in top)}" fill="none" stroke="{G(i)}" stroke-width="3.5"/>'
    for (x, z) in ((-.98, .56), (-.5, .56)):    # velvet drapes at the foot corners
        p, q = at(x, z, H), at(x, z, 20)
        sg = 1 if x < -.7 else -1
        o += f'<path d="M{p[0]:.1f} {p[1]:.1f} Q{p[0]+sg*18:.1f} {(p[1]+q[1])/2:.1f} {q[0]+sg*6:.1f} {q[1]:.1f} L{q[0]-sg*3:.1f} {q[1]:.1f} Q{p[0]+sg*4:.1f} {(p[1]+q[1])/2:.1f} {p[0]-sg*2:.1f} {p[1]:.1f} Z" fill="{vel}"/>'
    return prem(o, 168, 370, 80, 92)

def bed_silk(c=0):
    s0, s1, fr = [("#F7E9C9", "#D9B66C", GOLD), ("#5A5A64", "#17171B", GOLD), ("#F4F6F9", "#AEB4BE", GOLD)][c]
    i = uid()
    o = f'<defs>{gold_def(i)}<linearGradient id="{i}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{s0}"/><stop offset=".5" stop-color="{s1}"/><stop offset="1" stop-color="{s0}"/></linearGradient></defs>'
    def pat(A, B, C, D):
        o2 = poly((A, B, C, D), f"url(#{i}s)")
        for k in range(1, 6):
            p, q = lerp(A, B, k / 6), lerp(D, C, k / 6)
            o2 += f'<path d="M{p[0]:.1f} {p[1]:.1f} Q{(p[0]+q[0])/2+7:.1f} {(p[1]+q[1])/2:.1f} {q[0]:.1f} {q[1]:.1f}" stroke="#FFFFFF" stroke-width="1.5" opacity=".6" fill="none"/>'
        return o2
    o += bedbase(fr, s1, head=fr, pattern=pat, pillow=s0, fold=s0)
    return prem(o, 168, 390, 80, 70)

SPOTS = {
    "backwall": dict(label="Back wall", crop=(106, 78, 306, 252), hide=(),
        points=[("Football poster", football, ("Red", "Blue", "Green")), ("Photo wall", photowall, ("Black frames", "White frames", "Wood frames")),
                ("Map print", mapprint, ("Sepia", "Blue", "Mint")), ("Neon sign", neon_chill, ("Lime", "Pink", "Cyan"))],
        premium=[("Gold record", goldrecord, None), ("Street-art mural", mural, None), ("Diamond-framed portrait", diamondportrait, None), ('Gold neon "gr."', goldneon, None)]),
    "bed": dict(label="Bed", crop=(30, 250, 270, 470), hide=("bed",),
        points=[("Striped duvet", bed_stripes, ("Blue", "Peach", "Sage")), ("Gaming duvet", bed_gaming, ("Lime", "Orange", "Cyan")),
                ("Fluffy throw", bed_throw, ("Cream", "Peach", "Sage")), ("Double bed", bed_double, ("Blue", "Peach", "Sage"))],
        premium=[("Race-car bed", bed_racecar, ("Red", "Blue", "Yellow")), ("Round bed", bed_round, ("Red", "Blue", "Black")), ("Gold four-poster", bed_fourposter, ("Red velvet", "Royal blue", "Emerald")), ("Silk sheets", bed_silk, ("Champagne", "Black", "Silver"))]),
}

import pieces_b as _pb
SPOTS.update(_pb.SPOTS)
import pieces_c as _pc
SPOTS.update(_pc.SPOTS)
import pieces_d as _pd
SPOTS.update(_pd.SPOTS)
