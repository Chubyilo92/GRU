"""Step 2: face part options (eyes, brows, noses, mouths) on the base head."""
from gen import el, P, E, C, R
from studio import lin, rad, blur, B
from studio2 import mix
from base import TONES

EYES = ["Almond", "Round", "Hooded", "Monolid", "Upturned", "Downturned"]
BROWS = ["Soft arch", "Straight", "Bold", "Thin arch", "Angled", "Bushy"]
NOSES = ["Button", "Straight", "Wide", "Roman", "Upturned", "Broad"]
MOUTHS = ["Soft", "Full", "Thin", "Wide smile", "Cupid's bow", "Smirk"]

def eye(cx, cy, sg, kind, f, d, sk):
    """sg -1 = left eye (viewer's left), 1 = right. Shapes mirror."""
    def X(dx): return cx + dx * (-sg)   # outer corner is at -sg*18 for left... keep symmetrical by mirroring
    o = ""
    w, hi, lo = 18, 11, 7            # half width, upper bulge, lower bulge (adult almond)
    outer_y, inner_y = 0, -2
    if kind == 1: hi, lo, w = 14, 10, 17
    if kind == 2: hi, lo = 10, 7
    if kind == 3: hi, lo, w = 7, 5, 19
    if kind == 4: outer_y, inner_y = -6, 1
    if kind == 5: outer_y, inner_y = 5, -2
    ox, ix = cx - sg * -w, cx - sg * w   # outer corner on the outside of the face
    ox = cx + sg * w
    ix = cx - sg * w
    oy, iy = cy + outer_y, cy + inner_y
    shape = (f"M{ix} {iy} C{ix+sg*8} {cy-hi} {ox-sg*8} {cy-hi} {ox} {oy} "
             f"C{ox-sg*8} {cy+lo} {ix+sg*8} {cy+lo} {ix} {iy} Z")
    top = f"M{ix} {iy} C{ix+sg*8} {cy-hi} {ox-sg*8} {cy-hi} {ox} {oy}"
    if f:
        o += E(cx, cy - 9, 20, 9, fill="#B07A62", opacity=".3", filter=B(d + "b4"))
    o += P(shape, fill="#FBFAF7")
    r = 8.2 if kind != 3 else 7.4
    icy = cy - 1 + (2 if kind == 2 else 0)
    o += C(cx, icy, r, fill=B(d + "iris")) + C(cx, icy, r * .48, fill="#0D0705")
    o += C(cx + 3, icy - 3.5, 2.4, fill="#FFFFFF") + C(cx - 3, icy + 3, 1.3, fill="#FFFFFF", opacity=".8")
    if kind == 2:   # hooded lid covers the top
        o += P(f"M{ix-1} {iy} C{ix+sg*8} {cy-hi-4} {ox-sg*8} {cy-hi-4} {ox+sg*1} {oy} C{ox-sg*8} {cy-hi+7} {ix+sg*8} {cy-hi+7} {ix-1} {iy} Z", fill=sk[1])
        o += P(f"M{ix} {iy} C{ix+sg*8} {cy-hi+6} {ox-sg*8} {cy-hi+6} {ox} {oy}", fill="none", stroke="#1F130B", stroke_width=3.4, stroke_linecap="round")
    else:
        o += P(top, fill="none", stroke="#1F130B", stroke_width=4 if f else 3.4, stroke_linecap="round")
    if f:
        o += P(f"M{ox} {oy} l{sg*7} -5", fill="none", stroke="#1F130B", stroke_width=3, stroke_linecap="round")
    if kind not in (3,):   # crease
        o += P(f"M{cx-15} {cy-hi-3} Q{cx} {cy-hi-10} {cx+15} {cy-hi-3}", fill="none", stroke=sk[3], stroke_width=1.4, opacity=".55")
    return o

def brow(sg, kind, col, d=''):
    # left brow spans x 104..142 (inner at 142); right mirrored
    def X(x): return x if sg < 0 else 300 - x
    pts = {
        0: ((104, 130), (122, 118), (142, 126), 4),
        1: ((104, 125), (122, 122), (142, 124), 4),
        2: ((102, 128), (122, 116), (143, 124), 7),
        3: ((106, 128), (120, 112), (140, 122), 2.4),
        4: ((104, 132), (126, 114), (142, 124), 4.5),
        5: ((102, 128), (122, 118), (144, 125), 8),
    }[kind]
    (x0, y0), (x1, y1), (x2, y2), t = pts
    p = f"M{X(x0)} {y0} Q{X(x1)} {y1} {X(x2)} {y2} L{X(x2)} {y2+t} Q{X(x1)} {y1+t} {X(x0)} {y0+t*.6} Z"
    if kind == 4:
        p = f"M{X(x0)} {y0} L{X(x1)} {y1} L{X(x2)} {y2} L{X(x2)} {y2+t} L{X(x1)} {y1+t} L{X(x0)} {y0+t*.6} Z"
    o = P(p, fill=col)
    if kind == 5:
        o += P(f"M{X(101)} {y0+3} Q{X(122)} {y1-3} {X(145)} {y2+1} L{X(145)} {y2+9} Q{X(122)} {y1+9} {X(101)} {y0+7} Z", fill=col, opacity=".55", filter=B(d + "b2"))
        for k in range(7):
            x = X(106 + k * 5.5)
            o += P(f"M{x} {125+abs(k-3)*.6} l{(-1 if sg<0 else 1)*2.5} -3", fill="none", stroke="#5A4434", stroke_width=1.2, stroke_linecap="round", opacity=".8")
    return o

def nose(kind, sk, d, hl):
    o = ""
    side = lambda pth, op=".35", w=2: P(pth, fill="none", stroke=sk[3], stroke_width=w, opacity=op, filter=B(d + "b2"))
    if kind == 0:
        o += side("M156 150 Q160 176 158 186")
        o += E(150, 186, 9, 6, fill=sk[1]) + E(150, 183, 4, 3, fill=hl, opacity=".35", filter=B(d + "b2"))
        o += E(144, 189, 2.6, 1.7, fill=sk[3], opacity=".7") + E(156, 189, 2.6, 1.7, fill=sk[3], opacity=".7")
    elif kind == 1:
        o += side("M155 136 Q158 170 156 188", ".4")
        o += E(150, 188, 7, 5, fill=sk[1]) + E(150, 172, 2.5, 12, fill=hl, opacity=".3", filter=B(d + "b2"))
        o += E(145, 191, 2.2, 1.5, fill=sk[3], opacity=".7") + E(155, 191, 2.2, 1.5, fill=sk[3], opacity=".7")
    elif kind == 2:
        o += side("M157 150 Q162 176 162 186")
        o += E(150, 186, 13, 7, fill=sk[1]) + E(150, 182, 5, 3, fill=hl, opacity=".35", filter=B(d + "b2"))
        o += E(141, 189, 3.6, 2.2, fill=sk[3], opacity=".75") + E(159, 189, 3.6, 2.2, fill=sk[3], opacity=".75")
        o += P("M136 186 Q138 192 143 192 M164 186 Q162 192 157 192", fill="none", stroke=sk[3], stroke_width=1.6, opacity=".6")
    elif kind == 3:
        o += P("M153 128 Q166 150 158 164 Q162 180 156 192", fill="none", stroke=sk[3], stroke_width=3, opacity=".55", filter=B(d + "b2"))
        o += P("M147 128 Q140 150 144 164", fill="none", stroke=sk[3], stroke_width=2, opacity=".25", filter=B(d + "b2"))
        o += E(158, 158, 3, 6, fill=hl, opacity=".3", filter=B(d + "b2"))
        o += E(150, 190, 8, 6, fill=sk[1]) + E(145, 193, 2.4, 1.6, fill=sk[3], opacity=".7") + E(155, 193, 2.4, 1.6, fill=sk[3], opacity=".7")
    elif kind == 4:
        o += side("M156 152 Q158 172 157 180")
        o += E(150, 181, 9, 7, fill=sk[1]) + E(151, 177, 4, 3, fill=hl, opacity=".4", filter=B(d + "b2"))
        o += E(144, 185, 3, 2.4, fill=sk[3], opacity=".8") + E(156, 185, 3, 2.4, fill=sk[3], opacity=".8")
    else:
        o += side("M157 158 Q161 178 160 186", ".3")
        o += E(150, 187, 15, 7, fill=sk[1]) + E(150, 183, 6, 3, fill=hl, opacity=".3", filter=B(d + "b2"))
        o += E(140, 190, 4, 2.4, fill=sk[3], opacity=".75") + E(160, 190, 4, 2.4, fill=sk[3], opacity=".75")
        o += P("M133 187 Q135 194 141 194 M167 187 Q165 194 159 194", fill="none", stroke=sk[3], stroke_width=1.8, opacity=".6")
    return o

def mouth(kind, sk, f, d):
    lip = mix(sk[2], "#C8606A", .45 if f else .25)
    lo_c = mix(lip, sk[1], .3)
    my = 206
    o = ""
    gloss = lambda y: E(150, y, 6, 2.2, fill="#FFFFFF", opacity=".3", filter=B(d + "b2"))
    if kind == 0:
        o += P(f"M134 {my} Q142 {my-6} 150 {my-3} Q158 {my-6} 166 {my} Q150 {my+3} 134 {my} Z", fill=lip)
        o += P(f"M135 {my} Q150 {my+12} 165 {my} Q150 {my+4} 135 {my} Z", fill=lo_c) + gloss(my + 6)
    elif kind == 1:
        o += P(f"M131 {my} Q141 {my-9} 150 {my-5} Q159 {my-9} 169 {my} Q150 {my+3} 131 {my} Z", fill=lip)
        o += P(f"M132 {my} Q150 {my+18} 168 {my} Q150 {my+5} 132 {my} Z", fill=lo_c) + gloss(my + 9)
    elif kind == 2:
        o += P(f"M135 {my} Q150 {my-3} 165 {my} Q150 {my+1.5} 135 {my} Z", fill=lip)
        o += P(f"M136 {my} Q150 {my+6} 164 {my} Q150 {my+2} 136 {my} Z", fill=lo_c)
    elif kind == 3:
        o += P(f"M128 {my-4} Q150 {my+2} 172 {my-4} Q150 {my+5} 128 {my-4} Z", fill=lip)
        o += P(f"M130 {my-3} Q150 {my+14} 170 {my-3} Q150 {my+5} 130 {my-3} Z", fill=lo_c) + gloss(my + 6)
        o += P(f"M126 {my-8} q-3 3 -1 7 M174 {my-8} q3 3 1 7", fill="none", stroke=sk[3], stroke_width=1.6, stroke_linecap="round", opacity=".55")
    elif kind == 4:
        o += P(f"M134 {my} Q140 {my-6} 146 {my-7} L150 {my-3} L154 {my-7} Q160 {my-6} 166 {my} Q150 {my+3} 134 {my} Z", fill=lip)
        o += P(f"M135 {my} Q150 {my+13} 165 {my} Q150 {my+4} 135 {my} Z", fill=lo_c) + gloss(my + 6)
    else:
        o += P(f"M134 {my+1} Q142 {my-5} 150 {my-3} Q158 {my-7} 167 {my-5} Q150 {my+3} 134 {my+1} Z", fill=lip)
        o += P(f"M135 {my+1} Q150 {my+11} 166 {my-4} Q150 {my+4} 135 {my+1} Z", fill=lo_c) + gloss(my + 5)
        o += P(f"M168 {my-8} q3 2 2 6", fill="none", stroke=sk[3], stroke_width=1.6, stroke_linecap="round", opacity=".55")
    return o

def head(g, ti, s, ey=0, br=0, no=0, mo=0):
    sk = TONES[ti][1]
    dark = ti >= 5
    hl = mix(sk[0], "#FFE2C0", .55) if dark else "#FFFFFF"
    blush = "#B0503A" if dark else "#F08A7E"
    f = g == "f"
    d = s
    defs = blur(d + "b2", 2) + blur(d + "b4", 4) + blur(d + "b8", 8)
    defs += rad(d + "skin", (0, sk[0]), (.6, sk[1]), (1, sk[2]), cx="40%", cy="34%", r="72%")
    defs += lin(d + "skinL", (0, sk[1]), (1, sk[2]), x2="1", y2="0")
    defs += lin(d + "tee", (0, "#E9EBEF"), (1, "#C9CDD4"), x2="1", y2="1")
    defs += lin(d + "hair", (0, "#5A4232"), (.4, "#3A2A1F"), (1, "#1E150F"))
    defs += rad(d + "iris", (0, "#9A6A3E"), (.55, "#5A3517"), (1, "#24130A"), cx="40%", cy="35%", r="65%")
    defs += lin(d + "bg", (0, "#D9DCE2"), (1, "#B3B7BF"))
    o = R(0, 0, 300, 640, 0, fill=B(d + "bg"))
    S = 50 if g == "m" else (44 if f else 47)
    o += P(f"M{150-S-14} 300 Q{150-S-10} 266 {150-S} 266 Q150 254 {150+S} 266 Q{150+S+10} 266 {150+S+14} 300 Z", fill=B(d + "tee"))
    o += P("M130 262 Q150 276 170 262", fill="none", stroke="#B9BDC4", stroke_width=4)
    W = 60 if g == "m" else (57 if f else 58)
    chinY, cw = 230, (20 if g == "m" else 15)
    o += P("M130 206 L130 246 Q127 258 108 268 L192 268 Q173 258 170 246 L170 206 Z", fill=B(d + "skinL")) + E(150, 230, 22, 11, fill=sk[3], opacity=".45", filter=B(d + "b4"))
    o += E(150, 236, 20, 10, fill=sk[3], opacity=".3", filter=B(d + "b4"))
    for sg in (-1, 1):
        x = 150 + sg * (W + 1)
        o += E(x, 156, 10, 16, fill=sk[1]) + P(f"M{x-sg} 148 Q{x+sg*4} 156 {x} 166", fill="none", stroke=sk[2], stroke_width=2.2, stroke_linecap="round")
    face = (f"M{150-W} 140 C{150-W} 86 {150-W*.5} 68 150 68 C{150+W*.5} 68 {150+W} 86 {150+W} 140 "
            f"C{150+W} 176 {150+cw+18} {chinY-16} 150 {chinY} C{150-cw-18} {chinY-16} {150-W} 176 {150-W} 140 Z")
    o += P(face, fill=B(d + "skin"))
    o += P(f"M{150+W-14} 120 Q{150+W-2} 170 {150+cw+20} {chinY-14} Q{150+W-8} 172 {150+W-18} 128 Z", fill=sk[3], opacity=".35", filter=B(d + "b8"))
    o += E(124, 104, 26, 14, fill=hl, opacity=".45" if dark else ".3", filter=B(d + "b8"))
    o += E(150 - W * .55, 184, 15, 9, fill=blush, opacity=".3", filter=B(d + "b4"))
    o += E(150 + W * .55, 184, 15, 9, fill=blush, opacity=".3", filter=B(d + "b4"))
    o += eye(124, 152, -1, ey, f, d, sk) + eye(176, 152, 1, ey, f, d, sk)
    o += brow(-1, br, "#2E2118", d) + brow(1, br, "#2E2118", d)
    o += nose(no, sk, d, hl)
    o += mouth(mo, sk, f, d)
    o += P(f"M{150-W-2} 142 Q{150-W-6} 70 150 60 Q{150+W+6} 70 {150+W+2} 142 Q{150+W-6} 112 {150+W-16} 104 "
           f"Q176 92 150 94 Q124 92 {150-W+16} 104 Q{150-W+6} 112 {150-W-2} 142 Z", fill=B(d + "hair"))
    o += P("M118 76 Q136 66 156 66", fill="none", stroke="#7A5E4C", stroke_width=2.6, stroke_linecap="round", opacity=".8")
    return o, defs

def svg(inner, defs, label, w=140):
    # crop to head and shoulders: viewBox 60 44 180 236
    hgt = round(w * 236 / 180)
    return (f'<svg viewBox="60 44 180 236" width="{w}" height="{hgt}" role="img" aria-label="{label}" style="display:block;border-radius:14px">'
            + el("defs", {}, defs) + inner + "</svg>")

ROWS = [("Eyes", EYES, "ey", "f", 2), ("Brows", BROWS, "br", "m", 5), ("Noses", NOSES, "no", "n", 3), ("Mouths", MOUTHS, "mo", "f", 6)]

if __name__ == "__main__":
    import subprocess
    from PIL import Image
    Wd = Image.new("RGB", (6 * 180, 4 * 236), "white")
    for r, (name, opts, key, g, ti) in enumerate(ROWS):
        for i in range(6):
            inner, defs = head(g, ti, f"h{r}{i}", **{key: i})
            s = svg(inner, defs, "x", 180).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
            open("/tmp/h.svg", "w").write(s)
            subprocess.run(["rsvg-convert", "-w", "180", "-h", "236", "/tmp/h.svg", "-o", "/tmp/h.png"], check=True)
            Wd.paste(Image.open("/tmp/h.png"), (i * 180, r * 236))
    Wd.save("/tmp/faces.png")
