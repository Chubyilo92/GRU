"""Step 5: ears, facial hair, face details, make-up, lip colours."""
from gen import el, P, E, C, R
from studio import lin, rad, blur, B
from studio2 import mix
from base import TONES
from facekit import eye, brow, nose
from hairkit import hair, HAIR_COLS, EYE_COLS, brow_col

EARS = ["Small", "Medium", "Large", "Sticking out", "Pointy", "Round"]
FACIAL = ["Stubble", "Moustache", "Goatee", "Short beard", "Full beard", "Chinstrap"]
DETAILS = ["Freckles", "Beauty mark", "Dimples", "Rosy cheeks", "Nose stud"]
MAKEUP = ["Natural", "Bold liner", "Smoky eyes", "Red lips", "Glitter", "Long lashes"]
LIPS = [("Natural", None), ("Nude", "#C98F7A"), ("Pink", "#E4708F"), ("Red", "#C8222E"), ("Berry", "#8E2A4E"), ("Dark brown", "#5A2A22")]

def ear(x, sg, kind, sk):
    if kind == 0:
        return E(x - sg * 1, 156, 8, 13, fill=sk[1])
    if kind == 2:
        return E(x + sg * 2, 156, 13, 21, fill=sk[1]) + P(f"M{x+sg} 144 Q{x+sg*7} 156 {x+sg} 170", fill="none", stroke=sk[2], stroke_width=2.4)
    if kind == 3:
        return P(f"M{x-sg*2} 142 Q{x+sg*22} 132 {x+sg*20} 158 Q{x+sg*18} 176 {x-sg*2} 172 Z", fill=sk[1]) + P(f"M{x+sg*4} 146 Q{x+sg*14} 152 {x+sg*6} 166", fill="none", stroke=sk[2], stroke_width=2.2)
    if kind == 4:
        return P(f"M{x-sg*2} 170 Q{x+sg*12} 168 {x+sg*12} 152 L{x+sg*18} 126 Q{x+sg*4} 136 {x-sg*2} 146 Z", fill=sk[1]) + P(f"M{x+sg*2} 150 Q{x+sg*8} 156 {x+sg*2} 164", fill="none", stroke=sk[2], stroke_width=2)
    if kind == 5:
        return C(x + sg * 2, 156, 14, fill=sk[1]) + P(f"M{x+sg*2} 146 Q{x+sg*9} 156 {x+sg*2} 166", fill="none", stroke=sk[2], stroke_width=2.2)
    return E(x, 156, 10, 16, fill=sk[1]) + P(f"M{x-sg} 148 Q{x+sg*4} 156 {x} 166", fill="none", stroke=sk[2], stroke_width=2.2, stroke_linecap="round")

def jaw_region(W, cw, chinY, out=1, drop=4, top=148, wide=18):
    """Outer edge follows the face outline exactly; inner edge runs cheek -> mouth corners -> under the lip."""
    L, Rr = 150 - W - out, 150 + W + out
    return (f"M{L} {top} C{L} 178 {150-cw-wide} {chinY-14} 150 {chinY+drop} C{150+cw+wide} {chinY-14} {Rr} 178 {Rr} {top} "
            f"L{Rr-9} {top+4} Q{Rr-12} 188 172 205 Q166 218 150 218 Q134 218 128 205 Q{L+12} 188 {L+9} {top+4} Z")

def facial(kind, W, cw, chinY, col, d):
    L, Rr = 150 - W, 150 + W
    lite = mix(col, "#FFFFFF", .22)
    tash = P("M131 201 Q140 191 150 195 Q160 191 169 201 Q160 197 150 199.5 Q140 197 131 201 Z", fill=col)
    o = ""
    if kind == "Stubble":
        o += P(jaw_region(W, cw, chinY, out=0, drop=0, top=156), fill=col, opacity=".28", filter=B(d + "b2"))
        o += P("M133 200 Q150 193 167 200 L165 202.5 Q150 197 135 202.5 Z", fill=col, opacity=".3", filter=B(d + "b2"))
        return o
    if kind in ("Moustache", "Goatee"):
        o += tash
        if kind == "Goatee":
            o += P(f"M140 219 Q150 216 160 219 Q162 {chinY-2} 156 {chinY+4} Q150 {chinY+7} 144 {chinY+4} Q138 {chinY-2} 140 219 Z", fill=col)
        return o
    if kind == "Short beard":
        o += P(jaw_region(W, cw, chinY, out=1, drop=6), fill=col)
        o += P(f"M{L+6} 172 Q{150-cw-10} {chinY-6} 150 {chinY}", fill="none", stroke=lite, stroke_width=2, opacity=".35")
        o += tash
        return o
    if kind == "Full beard":
        o += P(jaw_region(W, cw, chinY, out=3, drop=30, top=142, wide=34), fill=col)
        for k in range(7):
            x = 130 + k * 6.7
            o += P(f"M{x} 226 q1.5 {10+k%3*3} -1 {20+k%3*4}", fill="none", stroke=lite, stroke_width=1.6, opacity=".45")
        o += tash
        return o
    if kind == "Chinstrap":
        o += P(f"M{L} 148 C{L} 178 {150-cw-18} {chinY-14} 150 {chinY+2} C{150+cw+18} {chinY-14} {Rr} 178 {Rr} 148 "
               f"L{Rr-5} 150 C{Rr-5} 180 {150+cw+13} {chinY-19} 150 {chinY-4} C{150-cw-13} {chinY-19} {L+5} 180 {L+5} 150 Z", fill=col)
        return o
    return o

def lips(sk, f, col):
    lip = col or mix(sk[2], "#C8606A", .45 if f else .25)
    lo = mix(lip, "#FFFFFF", .12) if col else mix(lip, sk[1], .3)
    my = 206
    return (P(f"M134 {my} Q142 {my-6} 150 {my-3} Q158 {my-6} 166 {my} Q150 {my+3} 134 {my} Z", fill=lip)
            + P(f"M135 {my} Q150 {my+12} 165 {my} Q150 {my+4} 135 {my} Z", fill=lo)
            + E(150, my + 6, 6, 2.2, fill="#FFFFFF", opacity=".35"))

def head3(g, ti, s, style="Low taper", hcol=1, ecol=0, ears=1, beard=None, detail=None, makeup=None, lipc=None, beardc=None, expr=None, headwear=None, neg=0.0):
    sk = TONES[ti][1]
    dark = ti >= 5
    hl = mix(sk[0], "#FFE2C0", .55) if dark else "#FFFFFF"
    blush = "#B0503A" if dark else "#F08A7E"
    f = g == "f"
    d = s
    hc = HAIR_COLS[hcol][1]
    ec = EYE_COLS[ecol][1]
    defs = blur(d + "b2", 2) + blur(d + "b4", 4) + blur(d + "b8", 8)
    defs += rad(d + "skin", (0, sk[0]), (.6, sk[1]), (1, sk[2]), cx="40%", cy="34%", r="72%")
    defs += lin(d + "skinL", (0, sk[1]), (1, sk[2]), x2="1", y2="0")
    defs += lin(d + "tee", (0, "#E9EBEF"), (1, "#C9CDD4"), x2="1", y2="1")
    defs += lin(d + "hair", (0, hc[0]), (.35, hc[1]), (1, hc[3]))
    defs += lin(d + "hairb", (0, hc[2]), (1, hc[3]))
    defs += rad(d + "iris", (0, ec[0]), (.55, ec[1]), (1, ec[2]), cx="40%", cy="35%", r="65%")
    defs += lin(d + "bg", (0, "#D9DCE2"), (1, "#B3B7BF"))
    W = 60 if g == "m" else (57 if f else 58)
    back, front = hair(style, W, d, hc)
    if headwear == "Hijab":
        back = hijab(W, 15, 230, d)[0]
    o = R(0, -40, 300, 680, 0, fill=B(d + "bg")) + back
    S = 50 if g == "m" else (44 if f else 47)
    o += P(f"M{150-S-14} 330 L{150-S-14} 300 Q{150-S-10} 266 {150-S} 266 Q150 254 {150+S} 266 Q{150+S+10} 266 {150+S+14} 300 L{150+S+14} 330 Z", fill=B(d + "tee"))
    chinY, cw = 230, (20 if g == "m" else 15)
    o += P("M130 206 L130 246 Q127 258 108 268 L192 268 Q173 258 170 246 L170 206 Z", fill=B(d + "skinL")) + E(150, 230, 22, 11, fill=sk[3], opacity=".45", filter=B(d + "b4"))
    o += E(150, 236, 20, 10, fill=sk[3], opacity=".3", filter=B(d + "b4"))
    for sg in (-1, 1):
        o += ear(150 + sg * (W + 1), sg, ears, sk)
    face = (f"M{150-W} 140 C{150-W} 86 {150-W*.5} 68 150 68 C{150+W*.5} 68 {150+W} 86 {150+W} 140 "
            f"C{150+W} 176 {150+cw+18} {chinY-16} 150 {chinY} C{150-cw-18} {chinY-16} {150-W} 176 {150-W} 140 Z")
    o += P(face, fill=B(d + "skin"))
    o += P(f"M{150+W-14} 120 Q{150+W-2} 170 {150+cw+20} {chinY-14} Q{150+W-8} 172 {150+W-18} 128 Z", fill=sk[3], opacity=".35", filter=B(d + "b8"))
    o += E(124, 104, 26, 14, fill=hl, opacity=".45" if dark else ".3", filter=B(d + "b8"))
    bo = ".6" if detail == "Rosy cheeks" or makeup == "Natural" else ".3"
    o += E(150 - W * .55, 184, 15, 9, fill=blush, opacity=bo, filter=B(d + "b4"))
    o += E(150 + W * .55, 184, 15, 9, fill=blush, opacity=bo, filter=B(d + "b4"))
    # make-up under the eyes' lines
    if makeup == "Smoky eyes":
        for cx in (124, 176):
            o += E(cx, 146, 24, 13, fill="#2A1E26", opacity=".55", filter=B(d + "b4"))
    if neg and makeup in ("Bold liner", "Smoky eyes", "Long lashes", "Glitter", "Natural"):
        for cx in (124, 176):   # mascara runs and smudged liner
            o += E(cx, 164, 16, 6, fill="#1A1216", opacity=f"{min(.6, neg*.7):.2f}", filter=B(d + "b2"))
            for k in range(1 + int(neg * 2)):
                x = cx - 8 + k * 8
                o += P(f"M{x} 160 q2 {10+neg*14} -1 {20+neg*22}", fill="none", stroke="#1A1216", stroke_width=2.4, stroke_linecap="round", opacity=".75")
    if makeup == "Glitter":
        for cx in (124, 176):
            o += E(cx, 141, 18, 7, fill="#D9A6E6", opacity=".5", filter=B(d + "b2"))
            for k in range(7):
                o += C(cx - 14 + k * 4.6, 138 + (k % 3) * 2, 1.1, fill="#FFFFFF")
    if expr:
        o += expression(expr, f, d, sk, hc, hcol, hl)
    else:
        o += eye(124, 152, -1, 0, f or makeup in ("Bold liner", "Long lashes"), d, sk) + eye(176, 152, 1, 0, f or makeup in ("Bold liner", "Long lashes"), d, sk)
    if makeup == "Bold liner":
        for cx, sg in ((124, -1), (176, 1)):
            cy = 152
            ox, ix = cx + sg * 18, cx - sg * 18
            o += P(f"M{ix} {cy-2} C{ix+sg*8} {cy-14} {ox-sg*8} {cy-15} {ox} {cy-1} L{ox+sg*9} {cy-8} L{ox-sg*2} {cy-5} C{ox-sg*9} {cy-11} {ix+sg*9} {cy-11} {ix} {cy-2} Z", fill="#0E0A08")
    if makeup == "Long lashes":
        for cx, sg in ((124, -1), (176, 1)):
            for k in range(4):
                t = .45 + k * .17
                x = cx + sg * (t * 2 - 1) * 18
                y = 152 - 13 * (1 - (2 * t - 1) ** 2) - 1
                o += P(f"M{x:.1f} {y:.1f} q{sg*3} -4 {sg*6} -5", fill="none", stroke="#0E0A08", stroke_width=2, stroke_linecap="round")
    bc = brow_col(hcol, hc)
    if not expr:
        o += brow(-1, 0, bc, d) + brow(1, 0, bc, d)
    o += nose(0, sk, d, hl)
    lipcol = lipc
    if makeup == "Red lips":
        lipcol = "#C8222E"
    if not expr:
        o += lips(sk, f, lipcol)
        if neg and (makeup or lipc):
            lc = lipcol or "#C8606A"
            o += P("M134 206 Q128 212 132 222 Q142 214 136 208 Z", fill=lc, opacity=f"{min(.8, neg):.2f}")   # smeared lipstick
            o += P("M164 204 Q174 200 176 196", fill="none", stroke=lc, stroke_width=4, stroke_linecap="round", opacity=f"{min(.7, neg):.2f}")
    elif expr in ("Smug", "Sad", "Angry", "Confused"):
        o += expr_mouth(expr, sk, f)
    if detail == "Freckles":
        import math
        for k in range(26):
            x = 150 + (math.sin(k * 12.9898) * 43758.5453 % 1 - .5) * 90
            y = 168 + (math.sin(k * 78.233) * 43758.5453 % 1) * 26
            if abs(x - 150) < 6:
                continue
            o += C(x, y, 1.5, fill=mix(sk[3], "#8A4A2A", .4), opacity=".75")
    if detail == "Beauty mark":
        o += C(170, 196, 2.6, fill="#2A1A12")
    if detail == "Dimples":
        o += E(129, 210, 3.2, 4.6, fill=sk[3], opacity=".55", filter=B(d + "b2")) + E(171, 210, 3.2, 4.6, fill=sk[3], opacity=".55", filter=B(d + "b2"))
        o += E(131, 207, 2, 2, fill="#FFFFFF", opacity=".18", filter=B(d + "b2")) + E(169, 207, 2, 2, fill="#FFFFFF", opacity=".18", filter=B(d + "b2"))
    if detail == "Nose stud":
        o += C(158, 186, 2.4, fill="#E7E7EC") + C(157.4, 185.4, .9, fill="#FFFFFF")
    if beard:
        bcol = beardc or mix(hc[1], hc[2], .5)
        if neg:
            bcol = mix(mix(bcol, "#4A4128", min(1, neg * 1.5) * .5), "#D8D8D8", max(0, (neg - .5) * 1.6))
        o += facial(beard, W, cw, chinY, bcol, d)
        if neg:
            import math
            for k in range(int(neg * 40)):   # scruffy strays out of the beard
                a = math.pi * (.05 + .9 * (math.sin(k * 12.9898) * 43758.5453 % 1))
                x = 150 - math.cos(a) * (W + 2)
                y = 160 + math.sin(a) * (chinY - 140 + (24 if beard == "Full beard" else 6))
                o += P(f"M{x:.0f} {y:.0f} l{-math.cos(a)*(4+neg*8):.1f} {math.sin(a)*(4+neg*8):.1f}", fill="none", stroke=bcol, stroke_width=1.4, opacity=".9")
            for k in range(int(neg * 5)):   # bald patches and crumbs
                x = 132 + (math.sin(k * 7.1) * 43758.5453 % 1) * 36
                y = 222 + (math.sin(k * 3.3) * 43758.5453 % 1) * 14
                o += C(x, y, 2.2, fill="#D9B86A")
    if headwear in ("Hijab", "Turban"):
        front = ""
    o += front
    o += faith(headwear, W, cw, chinY, d)
    return o, defs

EXPRESSIONS = ["Happy", "Smug", "Sad", "Angry", "Disgusted", "Starving", "Sleepy", "Confused"]
INK = "#1F130B"

def _eyeball(cx, cy, d, sg, look=(0, 0), r=8.2, top_cut=0, bottom_cut=0, sk=None, white="#FBFAF7"):
    w = 18
    shape = f"M{cx-w} {cy} C{cx-10} {cy-11} {cx+10} {cy-12} {cx+w} {cy-2} C{cx+10} {cy+7} {cx-10} {cy+7} {cx-w} {cy} Z"
    if sg > 0:
        shape = f"M{cx+w} {cy} C{cx+10} {cy-11} {cx-10} {cy-12} {cx-w} {cy-2} C{cx-10} {cy+7} {cx+10} {cy+7} {cx+w} {cy} Z"
    o = P(shape, fill=white)
    ix, iy = cx + look[0], cy - 1 + look[1]
    o += C(ix, iy, r, fill=B(d + "iris")) + C(ix, iy, r * .48, fill="#0D0705") + C(ix + 3, iy - 3.5, 2.4, fill="#FFFFFF")
    if top_cut:   # lid comes down
        o += P(f"M{cx-w-1} {cy-16} L{cx+w+1} {cy-16} L{cx+w+1} {cy-14+top_cut} Q{cx} {cy-16+top_cut*1.25} {cx-w-1} {cy-14+top_cut} Z", fill=sk[1])
        o += P(f"M{cx-w} {cy-14+top_cut+ (2 if sg<0 else 0)} Q{cx} {cy-16+top_cut*1.25} {cx+w} {cy-14+top_cut}", fill="none", stroke=INK, stroke_width=3.4, stroke_linecap="round")
    else:
        top = f"M{cx-w} {cy} C{cx-10} {cy-11} {cx+10} {cy-12} {cx+w} {cy-2}" if sg < 0 else f"M{cx+w} {cy} C{cx+10} {cy-11} {cx-10} {cy-12} {cx-w} {cy-2}"
        o += P(top, fill="none", stroke=INK, stroke_width=3.4, stroke_linecap="round")
    if bottom_cut:   # cheeks push up (smiling eyes)
        o += P(f"M{cx-w-1} {cy+12} L{cx+w+1} {cy+12} L{cx+w+1} {cy+8-bottom_cut} Q{cx} {cy+2-bottom_cut} {cx-w-1} {cy+8-bottom_cut} Z", fill=sk[1])
        o += P(f"M{cx-w+3} {cy+7-bottom_cut} Q{cx} {cy+1-bottom_cut} {cx+w-3} {cy+7-bottom_cut}", fill="none", stroke=sk[3], stroke_width=1.6, opacity=".7")
    return o

def _brows(col, l, r, thick=4):
    """l, r: (outer_y, peak_y, inner_y) for viewer-left and viewer-right brows."""
    o = ""
    for (oy, py, iy), sg in ((l, -1), (r, 1)):
        ox, px, ix = 150 + sg * 46, 150 + sg * 28, 150 + sg * 8
        o += P(f"M{ox} {oy} Q{px} {py} {ix} {iy} L{ix} {iy+thick} Q{px} {py+thick} {ox} {oy+thick*.6} Z", fill=col)
    return o

def expression(kind, f, d, sk, hc, hcol, hl):
    col = brow_col(hcol, hc)
    lash = f
    o = ""
    if kind == "Happy":
        o += _eyeball(124, 152, d, -1, sk=sk, bottom_cut=3) + _eyeball(176, 152, d, 1, sk=sk, bottom_cut=3)
        o += _brows(col, (128, 114, 122), (128, 114, 122))
        from studio2 import cool_smile
        o += cool_smile(sk, f, d, 206, 1)
    elif kind == "Smug":
        o += _eyeball(124, 152, d, -1, sk=sk, top_cut=9, look=(4, 0)) + _eyeball(176, 152, d, 1, sk=sk, top_cut=9, look=(4, 0))
        o += _brows(col, (130, 124, 128), (118, 104, 122))
    elif kind == "Sad":
        o += _eyeball(124, 152, d, -1, sk=sk, look=(0, 4)) + _eyeball(176, 152, d, 1, sk=sk, look=(0, 4))
        o += _brows(col, (134, 128, 114), (134, 128, 114))
        o += P("M110 166 q-3 10 0 16 q3 -6 0 -16 Z", fill="#9FD8F2")
    elif kind == "Angry":
        o += _eyeball(124, 152, d, -1, sk=sk, top_cut=7) + _eyeball(176, 152, d, 1, sk=sk, top_cut=7)
        o += _brows(col, (120, 126, 140), (120, 126, 140), 5)
        o += E(150, 120, 30, 10, fill="#D9443A", opacity=".18", filter=B(d + "b4"))
    elif kind == "Disgusted":
        o += _eyeball(124, 152, d, -1, sk=sk, top_cut=6, bottom_cut=4) + _eyeball(176, 152, d, 1, sk=sk, top_cut=3)
        o += _brows(col, (126, 128, 136), (122, 114, 126))
        o += P("M140 170 l6 3 M160 170 l-6 3", fill="none", stroke=sk[3], stroke_width=1.8, opacity=".7")
        o += P("M132 206 Q140 200 150 203 Q160 194 168 198 Q158 210 150 210 Q140 212 132 206 Z", fill="#5A2626")
        o += P("M150 203 Q160 196 166 199 L164 202 Q158 199 150 205 Z", fill="#FBFAF4")
        o += P("M132 206 Q140 199 150 202 Q160 192 169 197", fill="none", stroke=mix(sk[2], "#C8606A", .4), stroke_width=3, stroke_linecap="round")
    elif kind == "Starving":
        o += _eyeball(124, 150, d, -1, sk=sk, r=11, look=(0, -1)) + _eyeball(176, 150, d, 1, sk=sk, r=11, look=(0, -1))
        o += C(124, 143, 1.8, fill="#FFFFFF") + C(176, 143, 1.8, fill="#FFFFFF")
        o += _brows(col, (128, 118, 112), (128, 118, 112))
        o += P("M134 204 Q150 198 166 204 Q164 224 150 226 Q136 224 134 204 Z", fill="#3A1414")
        o += P("M142 214 Q140 230 150 232 Q160 230 158 214 Z", fill="#E07A8C")
        o += P("M162 222 Q166 238 162 250 Q158 256 162 260", fill="none", stroke="#9FD8F2", stroke_width=3.5, stroke_linecap="round")
    elif kind == "Sleepy":
        for cx in (124, 176):
            o += P(f"M{cx-17} 152 Q{cx} 160 {cx+17} 152", fill="none", stroke=INK, stroke_width=3.4, stroke_linecap="round")
        o += _brows(col, (130, 124, 128), (130, 124, 128))
        o += E(150, 210, 7, 9, fill="#5A2626")
        o += P("M196 96 l12 0 l-12 14 l12 0 M214 76 l9 0 l-9 10 l9 0", fill="none", stroke="#6A7A9A", stroke_width=3, stroke_linecap="round", stroke_linejoin="round")
    elif kind == "Confused":
        o += _eyeball(124, 152, d, -1, sk=sk, look=(-5, -2)) + _eyeball(176, 152, d, 1, sk=sk, look=(-5, -2))
        o += _brows(col, (134, 128, 130), (120, 108, 124))
        o += P("M206 70 q0 -12 10 -12 q10 0 10 10 q0 8 -9 10 l0 8", fill="none", stroke="#6A7A9A", stroke_width=3.4, stroke_linecap="round") + C(217, 96, 2.4, fill="#6A7A9A")
    if lash and kind not in ("Sleepy",):
        for cx, sg in ((124, -1), (176, 1)):
            o += P(f"M{cx+sg*18} {150} l{sg*7} -5", fill="none", stroke=INK, stroke_width=3, stroke_linecap="round")
    return o

def expr_mouth(kind, sk, f):
    lip = mix(sk[2], "#C8606A", .45 if f else .25)
    if kind == "Smug":
        return P("M134 207 Q146 205 158 203 Q164 200 168 196 Q160 209 148 210 Q138 211 134 207 Z", fill=lip) + P("M168 196 q4 2 3 6", fill="none", stroke=sk[3], stroke_width=1.6, opacity=".6")
    if kind == "Sad":
        return P("M136 212 Q150 202 164 212 Q150 207 136 212 Z", fill=lip) + P("M136 212 Q150 203 164 212", fill="none", stroke=mix(lip, "#000000", .45), stroke_width=3, stroke_linecap="round")
    if kind == "Angry":
        return (P("M132 208 Q150 202 168 208 L166 216 Q150 212 134 216 Z", fill="#5A2626")
                + P("M134 208 Q150 203 166 208 L165 213 Q150 209 135 213 Z", fill="#FBFAF4")
                + P("M140 208 l0 5 M146 206 l0 5 M152 206 l0 5 M158 207 l0 5", fill="none", stroke="#C9C4B6", stroke_width=1))
    if kind == "Confused":
        return P("M134 207 Q141 202 148 207 Q155 212 166 204", fill="none", stroke=mix(lip, "#000000", .4), stroke_width=3.4, stroke_linecap="round")
    return ""

FAITH = ["Hijab", "Turban", "Kippah"]
def hijab(W, cw, chinY, d, full=True, col="#4E6E8E"):
    """Wrapped hijab. Returns (back, front): the front frames the face and wraps under the chin into the
    collar; the back falls behind the shoulders (drawn before the body)."""
    L, Rr = 150 - W, 150 + W
    dk, lt = mix(col, "#000000", .25), mix(col, "#FFFFFF", .18)
    back = P(f"M{L-12} 150 C{L-16} 70 {150-W*.6} 42 150 42 C{150+W*.6} 42 {Rr+16} 70 {Rr+12} 150 "
             f"L{Rr-2} 284 Q150 296 {L+2} 284 Z", fill=dk)
    # framed round the face, pinned under the chin, covering the neck; one end wraps across the neck
    # to the far shoulder and goes behind it (no drape over the chest)
    px, py = 150, chinY + 6                     # pin point under the chin: folds radiate from here
    outer = (f"M{L-14} 150 C{L-18} 66 {150-W*.62} 38 150 38 C{150+W*.62} 38 {Rr+18} 66 {Rr+14} 150 "
             f"C{Rr+12} 196 {Rr+2} 226 {150+34} 254 Q{150+30} 268 150 270 Q{150-30} 268 {150-34} 254 "
             f"C{L-2} 226 {L-12} 196 {L-14} 150 Z")
    hole = (f"M{L+3} 140 C{L+3} 98 {150-W*.5} 90 150 90 C{150+W*.5} 90 {Rr-3} 98 {Rr-3} 140 "
            f"C{Rr-4} 176 {150+cw+14} {chinY-18} 150 {chinY-1} C{150-cw-14} {chinY-18} {L+4} 176 {L+3} 140 Z")
    o = P(outer + " " + hole, fill=col, fill_rule="evenodd")
    o += P(f"M{L-10} 140 C{L-12} 70 {150-W*.5} 40 150 38 C{150+W*.2} 40 {150+W*.6} 56 {Rr-2} 84", fill="none", stroke=lt, stroke_width=10, opacity=".35", filter=B(d + "b8"))   # sheen on the crown
    o += P(f"M{Rr+10} 120 C{Rr+10} 180 {Rr} 214 {150+30} 246", fill="none", stroke=dk, stroke_width=8, opacity=".3", filter=B(d + "b4"))      # shade on the far side
    o += E(150, chinY + 10, cw + 14, 9, fill=dk, opacity=".45", filter=B(d + "b4"))                                                         # shadow under the chin
    for ex, ey in ((150 - 30, 262), (150 - 12, 268), (150 + 10, 268), (150 + 28, 260)):                                                     # folds from the pin
        o += P(f"M{px} {py} Q{(px+ex)/2 + (ex-px)*.15:.1f} {(py+ey)/2:.1f} {ex} {ey}", fill="none", stroke=dk, stroke_width=1.8, opacity=".45")
    # the wrapped end: comes round from the right side of the face, across the neck, to the left shoulder and behind
    band = (f"M{Rr+8} 200 C{Rr} 232 {150+10} 240 {150-30} 252 L{150-44} 268 C{150-4} 262 {Rr} 250 {Rr+9} 212 Z")
    o += P(band, fill=mix(col, "#FFFFFF", .05))
    o += P(f"M{Rr+8} 200 C{Rr} 232 {150+10} 240 {150-30} 252", fill="none", stroke=lt, stroke_width=2, opacity=".6")
    o += P(f"M{150-44} 268 C{150-4} 262 {Rr} 250 {Rr+9} 212", fill="none", stroke=dk, stroke_width=2.2, opacity=".6")
    o += P(f"M{Rr+4} 222 C{150+30} 246 {150} 252 {150-36} 260", fill="none", stroke=dk, stroke_width=1.6, opacity=".35")
    o += P(f"M{L+3} 138 C{L+3} 98 {150-W*.5} 90 150 90 C{150+W*.5} 90 {Rr-3} 98 {Rr-3} 138", fill="none", stroke="#1E1E24", stroke_width=6)  # underscarf band
    o += C(px, py + 2, 2.6, fill="#E6E2D8") + C(px - .8, py + 1.2, .9, fill="#FFFFFF")   # pin under the chin
    return back, o

def faith(kind, W, cw, chinY, d):
    if not kind:
        return ""
    L, Rr = 150 - W, 150 + W
    if kind == "Hijab":
        return hijab(W, cw, chinY, d)[1]
    if kind == "Turban":
        o = P(f"M{L-6} 128 Q{L-14} 52 150 36 Q{Rr+14} 52 {Rr+6} 128 Q150 98 {L-6} 128 Z", fill="#E0A21C")
        for k in range(4):
            y = 112 - k * 18
            o += P(f"M{L-4+k*5} {y+10} Q150 {y-14} {Rr+2-k*5} {y-4}", fill="none", stroke="#B07A10", stroke_width=2.6, opacity=".85")
        o += P(f"M150 98 Q140 70 150 40 Q162 70 150 98 Z", fill="#C88A12", opacity=".6")
        o += E(124, 60, 20, 8, fill="#FFFFFF", opacity=".25", filter=B(d + "b2"))
        return o
    if kind == "Kippah":
        o = P("M118 66 Q150 40 182 66 Q150 58 118 66 Z", fill="#2C3E6E")
        o += P("M120 64 Q150 46 180 64", fill="none", stroke="#E0C25A", stroke_width=2)
        return o
    return ""

def svg(inner, defs, label, w=130, vb="40 10 220 300"):
    x, y, vw, vh = map(float, vb.split())
    hgt = round(w * vh / vw)
    return (f'<svg viewBox="{vb}" width="{w}" height="{hgt}" role="img" aria-label="{label}" style="display:block;border-radius:14px">'
            + el("defs", {}, defs) + inner + "</svg>")

if __name__ == "__main__":
    import subprocess
    from PIL import Image
    tests = ([dict(g="m", ti=2, ears=i) for i in range(6)] + [dict(g="m", ti=(i*3)%8, beard=b, hcol=i % 3) for i, b in enumerate(FACIAL)]
             + [dict(g="f", ti=1, style="Bob", detail=x) for x in DETAILS] + [dict(g="f", ti=(i*2)%8, style="Long straight", makeup=m, hcol=2) for i, m in enumerate(MAKEUP)])
    Wd = Image.new("RGB", (6 * 140, 4 * 191), "white")
    for i, kw in enumerate(tests):
        g = kw.pop("g"); ti = kw.pop("ti")
        inner, defs = head3(g, ti, f"e{i}", **kw)
        s = svg(inner, defs, "x", 140).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
        open("/tmp/e.svg", "w").write(s)
        subprocess.run(["rsvg-convert", "-w", "140", "-h", "191", "/tmp/e.svg", "-o", "/tmp/e.png"], check=True)
        r, c = (i // 6, i % 6) if i < 12 else ((2, i - 12) if i < 17 else (3, i - 17))
        Wd.paste(Image.open("/tmp/e.png"), (c * 140, r * 191))
    Wd.save("/tmp/extras.png")
