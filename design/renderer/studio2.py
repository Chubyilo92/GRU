"""Parametric studio-look Grumani. level: -1 (day 30 neglected) .. 0 (normal) .. +1 (day 30 thriving).
viewBox 0 0 300 640."""
import math
from gen import el, P, E, C, R, G
from studio import lin, rad, blur, B

def hx(c):
    c = c.lstrip("#"); return [int(c[i:i + 2], 16) for i in (0, 2, 4)]
def mix(a, b, t):
    t = max(0, min(1, t)); A, Bc = hx(a), hx(b)
    return "#" + "".join(f"{round(A[i] + (Bc[i] - A[i]) * t):02X}" for i in range(3))
def rnd(seed):
    x = math.sin(seed * 12.9898) * 43758.5453
    return x - math.floor(x)

def fly(x, y, k):
    a = -20 + rnd(k) * 40
    return el("g", {"transform": f"rotate({a:.0f} {x} {y})"},
              P(f"M{x-22} {y+12} q9 -18 17 -5 q7 12 14 -4", fill="none", stroke="#555", stroke_width=1.2, stroke_dasharray="2 4", opacity=".55")
              + E(x - 4, y - 5, 5, 3.5, fill="#FFFFFF", opacity=".85", stroke="#9a9a9a", stroke_width=.8)
              + E(x + 4, y - 5, 5, 3.5, fill="#FFFFFF", opacity=".85", stroke="#9a9a9a", stroke_width=.8)
              + E(x, y, 5, 4, fill="#1d1d1d"))
def smell_lines(x, y, h=60, w=2.6, op=".8", col="#8C9A63"):
    """Standard cartoon smell lines (decided 15 Dec): three thin wavy lines rising side by side, the middle one tallest."""
    o = ""
    for dx, hh in ((-9, .8), (0, 1.0), (9, .8)):
        L = h * hh
        o += P(f"M{x+dx} {y} c6 {-L/6:.1f} -6 {-L/3:.1f} 0 {-L/2:.1f} c6 {-L/6:.1f} -6 {-L/3:.1f} 0 {-L/2:.1f}",
               fill="none", stroke=col, stroke_width=w, stroke_linecap="round", opacity=op)
    return o
def stink(x, y, w=4, op=.8):
    return smell_lines(x, y, 60, 2.6, f"{min(.85, op):.2f}")
def sparkle(x, y, s, col="#FFFFFF"):
    return P(f"M{x} {y-s} Q{x} {y} {x+s} {y} Q{x} {y} {x} {y+s} Q{x} {y} {x-s} {y} Q{x} {y} {x} {y-s} Z", fill=col)

def cool_smile(sk, f, d, my=206, u=1.0, lipc=None, cx=150):
    """Confident smile: corners clearly up, a band of top teeth, closed at the corners, right side a touch higher."""
    w = 17 + u * 2
    lipc = lipc or (mix(sk[2], "#D0606C", .5) if f else mix(sk[2], "#B85A50", .3))
    up_c, lo_c = mix(lipc, "#000000", .1), mix(lipc, "#FFFFFF", .06)
    L, Rr = cx - w, cx + w
    yl, yr, yc = my - 4, my - 6 - u * 1.5, my + 2          # corner heights and centre of the mouth line
    # opening: top teeth showing, closed at the corners
    h = P(f"M{L} {yl} Q{cx} {yc - 4} {Rr} {yr} Q{cx + w*.5} {yc + 6} {cx} {yc + 6} Q{cx - w*.5} {yc + 5} {L} {yl} Z", fill="#4A2020")
    h += P(f"M{L + 2} {yl} Q{cx} {yc - 4} {Rr - 2} {yr} Q{cx + w*.5} {yc + 3} {cx} {yc + 3} Q{cx - w*.5} {yc + 2.5} {L + 2} {yl} Z", fill="#FBFAF4")
    # upper lip with a soft cupid's bow
    h += P(f"M{L - 1} {yl} Q{cx - w*.55} {my - 9} {cx - 3} {my - 8} Q{cx} {my - 6.5} {cx + 3} {my - 8} Q{cx + w*.55} {my - 10} {Rr + 1} {yr} "
           f"Q{cx} {yc - 4} {L - 1} {yl} Z", fill=up_c)
    # lower lip
    h += P(f"M{L + 2} {yl + .5} Q{cx - w*.5} {yc + 5} {cx} {yc + 6} Q{cx + w*.5} {yc + 6} {Rr - 2} {yr + .5} "
           f"Q{cx + w*.45} {yc + 12} {cx} {yc + 12} Q{cx - w*.45} {yc + 11} {L + 2} {yl + .5} Z", fill=lo_c)
    h += E(cx + 1, yc + 9.5, 5, 1.6, fill="#FFFFFF", opacity=".3", filter=B(d + "b2"))
    # smile creases at the corners (right deeper)
    h += P(f"M{Rr + 1} {yr} q4 1 4 7", fill="none", stroke=sk[3], stroke_width=1.7, stroke_linecap="round", opacity=".6")
    h += P(f"M{L - 1} {yl} q-3 1 -3 6", fill="none", stroke=sk[3], stroke_width=1.4, stroke_linecap="round", opacity=".45")
    return h

def posed_arm(sg, P0, H, w, skc, sk_out, sleeve=None, m=0.0, hand=9.0):
    """two-segment arm from shoulder P0 to hand target H (simple IK, elbow bends outward/down)"""
    import math
    L1, L2 = 64.0, 62.0
    dx, dy = H[0] - P0[0], H[1] - P0[1]
    dist = max(4.0, min(L1 + L2 - 1, math.hypot(dx, dy)))
    base = math.atan2(dy, dx)
    off = math.acos(max(-1, min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist))))
    cands = [(P0[0] + L1 * math.cos(base + k * off), P0[1] + L1 * math.sin(base + k * off)) for k in (1, -1)]
    Ex, Ey = max(cands, key=lambda c: sg * (c[0] - 150) + c[1] * .3)   # outward, then lower
    Hx, Hy = Ex + L2 * math.cos(math.atan2(H[1] - Ey, H[0] - Ex)), Ey + L2 * math.sin(math.atan2(H[1] - Ey, H[0] - Ex))
    o = ""
    def tseg(x0, y0, r0, x1, y1, r1, col, op=1):
        a_ = math.atan2(y1 - y0, x1 - x0); nx, ny = -math.sin(a_), math.cos(a_)
        pth = (f"M{x0+nx*r0:.1f} {y0+ny*r0:.1f} L{x1+nx*r1:.1f} {y1+ny*r1:.1f} "
               f"L{x1-nx*r1:.1f} {y1-ny*r1:.1f} L{x0-nx*r0:.1f} {y0-ny*r0:.1f} Z")
        return P(pth, fill=col) + C(round(x0, 1), round(y0, 1), round(r0, 1), fill=col) + C(round(x1, 1), round(y1, 1), round(r1, 1), fill=col)
    r_sh, r_el, r_wr = w * .62, w * .46, w * .36
    mx, my = P0[0] + (Ex - P0[0]) * .45, P0[1] + (Ey - P0[1]) * .45
    fx, fy = Ex + (Hx - Ex) * .3, Ey + (Hy - Ey) * .3
    for col, grow in ((sk_out, 1.2), (skc, 0)):
        o += tseg(P0[0], P0[1], r_sh + grow, mx, my, r_el * (1.12 + m * .4) + grow, col)          # deltoid to biceps
        o += tseg(mx, my, r_el * (1.12 + m * .4) + grow, Ex, Ey, r_el + grow, col)              # biceps to elbow
        o += tseg(Ex, Ey, r_el + grow, fx, fy, r_el * (1.05 + m * .2) + grow, col)              # forearm swell
        o += tseg(fx, fy, r_el * (1.05 + m * .2) + grow, Hx, Hy, r_wr + grow, col)              # to wrist
    if m > .15:
        o += E(mx, my, r_el * .9, r_el * .5, fill="#FFFFFF", opacity=f"{m*.18:.2f}")
    if sleeve:
        o += tseg(P0[0], P0[1], r_sh + 2, P0[0] + (Ex - P0[0]) * .42, P0[1] + (Ey - P0[1]) * .42, r_el * 1.15 + 2, sleeve)
    # hand: palm and fingers pointing along the forearm, thumb on the inner side, two finger lines
    ang = math.degrees(math.atan2(Hy - Ey, Hx - Ex))
    hs = hand / 9.0
    tsg = -sg if Hy < P0[1] else sg
    hd = (f'<path d="M-2 -8 Q10 -10 17 -6 Q22 -2 22 2 Q21 7 15 9 Q6 11 -2 8 Z" fill="{skc}" stroke="{sk_out}" stroke-width="1.1"/>'
          f'<path d="M4 {-7*tsg} Q8 {-15*tsg} 13 {-14*tsg} Q15 {-11*tsg} 10 {-6*tsg}" fill="{skc}" stroke="{sk_out}" stroke-width="1.1"/>'
          f'<path d="M14 -2.5 L21 -1.5 M14 3 L20 4" fill="none" stroke="{sk_out}" stroke-width="1" opacity=".55" stroke-linecap="round"/>')
    o += f'<g transform="translate({Hx:.1f} {Hy:.1f}) rotate({ang:.0f}) scale({hs:.2f})">{hd}</g>'
    return o, (Hx, Hy)

HANDS = {}   # last posed hand positions, for props

REST = {}
def avatar(g, level, s, needs=None, tone=None, pose=None, fx=None, expr=None, hcol=None, bg=True, face=None):
    parts = face   # the group's chosen face parts (face is reused below for the head shape)
    """fx: per-effect overrides for the recovery days: flies (int), stink (bool), acne (0..1), teeth_missing (bool), yellow (0..1)"""
    pose = pose or {}
    fx = fx or {}
    late = ""
    f = g == "f"
    b = max(0.0, -level)   # badness 0..1
    u = max(0.0, level)    # goodness 0..1
    # per-need badness: hunger, hygiene, brain, fitness (all = b when not given)
    nd = needs or {}
    bH = nd.get("hunger", b); bY = nd.get("hygiene", b); bB = nd.get("brain", b); bF = nd.get("fitness", b)
    b = max(bH, bY, bB, bF)
    d = s
    # ---------- palette ----------
    if f:
        sk0 = ["#F7CFB2", "#EBB291", "#CF8E6C", "#B8775A"]
        hr0 = ["#C99A6B", "#9C6E47", "#6E4A2E", "#E2BE8F"]
        jean = ["#C9D3DE", "#9FAEBF", "#7D8DA0"]
    else:
        sk0 = ["#E9B48C", "#D69A70", "#B97A52", "#9C6240"]
        hr0 = ["#7A5136", "#5B3A25", "#3A2416", "#A77A55"]
        jean = ["#A9ADB4", "#878C94", "#666B73"]
    if hcol is not None:   # the group's chosen hair colour (decided 12 Dec: tufts and stubble in their colour)
        from hairkit import HAIR_COLS as _HC
        _c = _HC[hcol][1]
        hr0 = [_c[1], _c[2], _c[3], _c[0]]
    if tone is not None:
        from base import TONES
        sk0 = list(TONES[tone][1])
    dark_tone = tone is not None and tone >= 5
    # sallow tint keeps the skin's own lightness, so darker tones go olive, never grey
    def _sallow(c):
        r, g_, b_ = hx(c)
        L = .3 * r + .59 * g_ + .11 * b_
        t = [min(255, L * 1.03), min(255, L * 1.05), L * .72]
        return "#" + "".join(f"{round(v):02X}" for v in t)
    sick = [mix(sk0[i], _sallow(sk0[i]), .75) for i in range(4)] if tone is not None else ["#D6CE9B", "#BDB37C", "#9C925E", "#7D7448"]
    glow = ["#F7C9A2", "#E3A77C", "#C98458", "#A9683F"] if not f else ["#FAD6BA", "#F0B996", "#D69472", "#BB7A5C"]
    sk = [mix(mix(sk0[i], sick[i], max(bH, bY * .5)), glow[i] if tone is None else mix(sk0[i], "#FFE2C0", .12), u) for i in range(4)]
    grey = ["#D8D8D8", "#BDBDBD", "#9A9A9A", "#F2F2F2"]
    greasy = ["#4A3F2A", "#382F1E", "#221C11", "#8E8660"]
    hr = [mix(mix(hr0[i], greasy[i], min(1, bY * 2)), grey[i], max(0, (bY - .45) * 1.8)) for i in range(4)]
    if hcol is not None:   # their colour stays readable, just greasy
        hr = [mix(hr0[i], greasy[i], min(.45, bY * .6)) for i in range(4)]
    if u:
        hr[3] = mix(hr0[3], "#FFFFFF", u * .35)
    defs = blur(d + "b2", 2) + blur(d + "b4", 4) + blur(d + "b8", 8) + blur(d + "b14", 14)
    defs += rad(d + "skin", (0, sk[0]), (.6, sk[1]), (1, sk[2]), cx="40%", cy="34%", r="72%")
    defs += lin(d + "skinL", (0, sk[1]), (1, sk[2]), x2="1", y2="0")
    defs += lin(d + "hair", (0, hr[3]), (.35, hr[0]), (1, hr[2]))
    defs += lin(d + "hairb", (0, hr[1]), (1, hr[2]))
    if hcol is None:
        defs += lin(d + "white", (0, "#FFFFFF"), (1, "#CFCFCF"))
    else:   # tufts in their colour, a little dull and dusty
        defs += lin(d + "white", (0, mix(hr0[3], "#E8E8E8", .25)), (1, mix(hr0[1], "#9A9A9A", .25)))
    if face and parts.get("ecol") is not None:   # the group's chosen eye colour
        from hairkit import EYE_COLS as _EC
        _e = _EC[parts["ecol"]][1]
        defs += rad(d + "iris", (0, _e[0]), (.55, _e[1]), (1, _e[2]), cx="40%", cy="35%", r="65%")
    else:
        defs += rad(d + "iris", (0, "#9A6A3E"), (.55, "#5A3517"), (1, "#24130A"), cx="40%", cy="35%", r="65%")
    defs += lin(d + "jean", (0, jean[0]), (.5, jean[1]), (1, jean[2]), x2="1", y2="0")
    defs += lin(d + "vest", (0, mix("#FFFFFF", "#C9C6B4", bY * 1.4)), (1, mix("#D9DCE2", "#A8A48E", bY * 1.4)), x2="1", y2="1")
    defs += lin(d + "tee", (0, "#2A2B30"), (1, "#121215"), x2="1", y2="1")
    defs += lin(d + "shoe", (0, mix("#FFFFFF", "#D8D2B8", bY)), (1, mix("#D5D8DD", "#B0A98C", bY)))
    defs += lin(d + "bg", (0, "#D9DCE2"), (.62, "#AEB2BB"), (.62, "#C3C6CD"), (1, "#9EA2AA"))
    o = R(0, 0, 300, 640, 0, fill=B(d + "bg")) if bg else ""
    if u > .55:
        o += E(150, 330, 120, 260, fill="#FFF6D8", opacity=f"{(u - .55) * 1.1:.2f}", filter=B(d + "b14"))
    n_smell = fx["smell"] if "smell" in fx else (round(bY * 6) if fx.get("stink", True) else 0)   # recovery days give "smell" (6 down to 0)
    if "smell" in fx:   # the faint smell cloud fades with the lines
        if bY > .55 and n_smell > 0:
            o += E(150, 380, 150, 210, fill="#9CC23A", opacity=f"{(bY - .55) * .5 * n_smell / 6:.2f}", filter=B(d + "b14"))
    elif bY > .55 and fx.get("stink", True) and not fx.get("washed", False):
        o += E(150, 380, 150, 210, fill="#9CC23A", opacity=f"{(bY - .55) * .5:.2f}", filter=B(d + "b14"))
    o += E(150, 622, 92 + bF * 40, 12, fill="#000", opacity=".28", filter=B(d + "b8"))

    # ---------- body metrics ----------
    bS = bF                              # body size follows fitness only
    S = 50 + u * (14 if not f else 4) + bS * 14 - bH * (1 - bS) * 8
    T = 50 - u * (6 if not f else 4) + bS * 96 - bH * (1 - bS) * 14
    H = 52 + bS * 70 - bH * (1 - bS) * 6 - (u * 4 if not f else 0)
    waist = 396 + bS * 34
    belly_cy = 348 + bS * 22
    belly_ry = 66 + bS * 46
    arm_w = 13 + u * (9 if not f else 2.5) + bS * 10 - bH * (1 - bS) * 5

    hide = set(fx.get("hide", ()))   # parts left off while the group builds him (web build)
    _o_sh = o
    # ---------- shoes ----------
    sx = 34 + bS * 30
    for cx in (150 - sx, 150 + sx):
        o += E(cx, 624, 34, 9, fill="#AEB2BA")
        o += E(cx, 614, 32, 15, fill=B(d + "shoe"))
        o += P(f"M{cx-30} 620 Q{cx} 630 {cx+30} 620", fill="none", stroke="#C4C8CF", stroke_width=3)
        o += E(cx - 8, 608, 12, 5, fill="#FFFFFF", opacity=f"{1 - bY * .7:.2f}")
    if "shoes" in hide:   # bare feet
        o = _o_sh
        for cx in (150 - sx, 150 + sx):
            o += E(cx, 620, 24, 10, fill=sk[2])
    _o_je = o
    # ---------- jeans ----------
    gap = 3
    L = (f"M{150-H} {waist} Q{150-H-6} 480 {150-H-6} 560 Q{150-H-8} 592 {150-H-4} 606 L{150-gap} 606 "
         f"Q{150-gap} 540 {150-gap} {waist+50} L{150+gap} {waist+50} Q{150+gap} 540 {150+gap} 606 L{150+H+4} 606 "
         f"Q{150+H+8} 592 {150+H+6} 560 Q{150+H+6} 480 {150+H} {waist} Z")
    o += P(L, fill=B(d + "jean"))
    o += E(150 - H / 2, 480, 12 + bS * 10, 44, fill="#FFFFFF", opacity=".24", filter=B(d + "b8"))
    o += E(150 + H / 2, 480, 12 + bS * 10, 44, fill="#FFFFFF", opacity=".2", filter=B(d + "b8"))
    o += P(f"M150 {waist+50} L150 600", fill="none", stroke=jean[2], stroke_width=3, opacity=".7")
    for y in (566, 580, 594):
        o += P(f"M{150-H-4} {y} Q{150-H/2} {y-7} {147} {y}", fill="none", stroke=jean[2], stroke_width=2, opacity=".55")
        o += P(f"M{153} {y} Q{150+H/2} {y-7} {150+H+4} {y}", fill="none", stroke=jean[2], stroke_width=2, opacity=".55")
    if "trousers" in hide:   # bare legs and plain grey boxer shorts
        o = _o_je + P(L, fill=B(d + "skinL"))
        o += P(f"M{150-H-2} {waist} Q{150-H-8} {waist+60} {150-H-8} {waist+96} L{150-2} {waist+96} L150 {waist+60} L{150+2} {waist+96} L{150+H+8} {waist+96} Q{150+H+8} {waist+60} {150+H+2} {waist} Z", fill="#8C97A8")
        o += P(f"M{150-H} {waist+8} L{150+H} {waist+8}", fill="none", stroke="#6E7A8C", stroke_width=6)
    wash = fx.get("washed", False)   # instant effect of the wash task: surface dirt gone for the day
    for k in range(0 if wash else round(bY * 5)):
        x = 150 + (rnd(k + 40) - .5) * 2 * H
        o += E(x, 450 + rnd(k + 41) * 120, 7, 5, fill="#6E5126", opacity=".45")

    # ---------- long back hair (female, before day 30 baldness) ----------
    bald = bY >= .85
    hairlen = 1 + u * .12
    if f and not bald and parts is None:
        yb = 300 * hairlen + 130 * hairlen
        back = (f"M78 150 Q70 70 150 58 Q230 70 222 150 L{226+bS*8} 300 Q{230+bS*8} 380 214 {yb:.0f} L196 {yb-14:.0f} L186 {yb+6:.0f} L176 300 "
                f"L124 300 L114 {yb+6:.0f} L104 {yb-14:.0f} L86 {yb:.0f} Q{70-bS*8} 380 {74-bS*8} 300 Z")
        o += P(back, fill=B(d + "hairb"))
    # ---------- neck: on the body, reaching up to wherever the head sits ----------
    import math as _mm
    _ty = bS * 26 + bB * 6 + 10
    _rot = _mm.radians(bS * 6 + bB * 3)
    _chin_y = 230 + bS * 14
    nx = 150 + bS * 4 - (_chin_y - 170) * _mm.sin(_rot)
    ntop = 170 + (_chin_y - 170) * _mm.cos(_rot) + _ty - 22
    nw = (19 if not f else 16) + bS * 14 + (u * 4 if not f else u * 1) - bH * 3
    o += P(f"M{nx-nw:.1f} {ntop:.1f} Q{150-nw-1:.1f} {(ntop+272)/2:.1f} {150-nw-4:.1f} 274 Q150 282 {150+nw+4:.1f} 274 "
           f"Q{150+nw+1:.1f} {(ntop+272)/2:.1f} {nx+nw:.1f} {ntop:.1f} Z", fill=B(d + "skinL"))
    o += E(nx, ntop + 12, nw, 9, fill=sk[3], opacity=".35", filter=B(d + "b4"))
    if u > .3 and not f:   # trapezius slope into the shoulders
        o += P(f"M{150-nw} 252 Q{150-nw-14} 262 {150-S+4} 270 L{150+S-4} 270 Q{150+nw+14} 262 {150+nw} 252 Z", fill=sk[2], opacity=".55")
    o += E(nx, ntop + 22, nw + 2, 10, fill=sk[3], opacity=".4", filter=B(d + "b4"))   # shadow under the jaw
    # ---------- torso ----------
    top_fill = "#1A1A1E" if f else B(d + "tee")
    # tee: shoulders taper to a straight hem that sits just over the waistband, so body and jeans join
    hw = max(T, H + 3)
    torso = (f"M{150-S} 270 Q{150-S*.55} 258 150 257 Q{150+S*.55} 258 {150+S} 270 "
             f"C{150+S+2} 300 {150+hw+(S-hw)*.25} {waist-56} {150+hw} {waist+6} Q150 {waist+11} {150-hw} {waist+6} "
             f"C{150-hw-(S-hw)*.25} {waist-56} {150-S-2} 300 {150-S} 270 Z")
    if bS > .15:   # belly hanging out under the top
        o += E(150, waist - 10, T * 1.0, 22 + bS * 32, fill=B(d + "skin"))
        o += E(150 - T * .4, waist - 18 - bS * 14, T * .45, 10 + bS * 8, fill="#FFFFFF", opacity=".2", filter=B(d + "b8"))   # B-style belly volume
        o += E(150 + T * .1, waist + 10 + bS * 14, T * .9, 10, fill="#2A2212", opacity=".2", filter=B(d + "b8"))
        o += P(f"M146 {waist+4+bS*14} q4 5 8 0", fill="none", stroke=sk[3], stroke_width=2.5)
        torso = (f"M{150-S} 268 Q150 256 {150+S} 268 Q{150+T*1.05} {belly_cy-30} {150+T} {belly_cy+10} "
                 f"Q{150+T*.85} {waist-18-bS*20} 150 {waist-14-bS*22} Q{150-T*.85} {waist-18-bS*20} {150-T} {belly_cy+10} Q{150-T*1.05} {belly_cy-30} {150-S} 268 Z")
    if "top" in hide:   # plain white vest (tank top) underneath, never bare
        o += P(torso, fill=B(d + "skin"))
        o += P(f"M{150-S*.62} 262 L{150-S*.36} 262 Q150 312 {150+S*.36} 262 L{150+S*.62} 262 Q{150+S*.7} 300 {150+hw*.95} 330 L{150+hw} {waist+6} Q150 {waist+11} {150-hw} {waist+6} L{150-hw*.95} 330 Q{150-S*.7} 300 {150-S*.62} 262 Z", fill="#F2F2EE")
    else:
        o += P(torso, fill=top_fill)
    if f and u < .01 and b < .01 or (f and u > 0):
        o += P(f"M{150-S+8} 268 L{150-S+12} 248 M{150+S-8} 268 L{150+S-12} 248", fill="none", stroke="#1A1A1E", stroke_width=3)
    for k in range(0 if wash else round(bY * 6)):
        x = 150 + (rnd(k + 7) - .5) * 1.4 * T
        o += E(x, 300 + rnd(k + 9) * (waist - 330), 9 + rnd(k) * 6, 6 + rnd(k + 1) * 4, fill="#6E5126", opacity=".5")
    if bY > .3 and not wash:   # sweat patches
        o += E(150 - S + 6, 296, 10, 14, fill="#000", opacity=f"{bY*.25:.2f}") + E(150 + S - 6, 296, 10, 14, fill="#000", opacity=f"{bY*.25:.2f}")

    if not f and "top" not in hide:   # puffer vest panels: pushed out by the belly, then worn open over the tee as the muscles grow (never removed)
        k_open = max(0.0, min(1.0, u))
        for sg in (-1, 1):
            def X(x): return 150 + sg * x
            inner = 16 + bS * 26 + k_open * (S * .62 - 16)   # panels stay wide on a big belly, so the vest never shows as a thin flap
            hem_in = T * 0.98 - 18 - k_open * (T * .42)
            panel = (f"M{X(S)} 262 Q{X(S+6+bS*24)} 330 {X(T*0.98)} {belly_cy+30} L{X(hem_in)} {belly_cy+40} "
                     f"Q{X(inner+2)} 330 {X(inner)} 262 Z")
            o += P(panel, fill=B(d + "vest"))
            for y in (296, 330, 364):
                o += P(f"M{X(S+2)} {y} Q{X((S+inner)/2)} {y+6} {X(inner)} {y}", fill="none", stroke="#AEB3BC", stroke_width=2, opacity=".8")
        if bS < .3:
            o += P("M118 258 Q150 272 182 258 L184 268 Q150 284 116 268 Z", fill=mix("#E6E8EC", "#B8B4A0", bY * 1.4))
    if u > .2 and not f and "top" not in hide:   # pecs and abs through a tight tee
        for sg in (-1, 1):   # soft pec shading through the fabric, no drawn lines
            o += E(150 + sg * S * .4, 300, S * .3, 13, fill="#FFFFFF", opacity=f"{u*.1:.2f}", filter=B(d + "b8"))
            o += E(150 + sg * S * .38, 322, S * .32, 7, fill="#000000", opacity=f"{u*.3:.2f}", filter=B(d + "b4"))
        o += E(150, 372, H * .5, 30, fill="#000000", opacity=f"{u*.1:.2f}", filter=B(d + "b8"))
    if bH > .2:   # rumbling stomach (kept inside the frame on the biggest days, decided 15 Dec)
        for k in range(3):
            o += P(f"M{min(150+T+10, 326)+k*2} {336+k*12} q5 -5 10 0 q5 5 10 0", fill="none", stroke="#E08A3A", stroke_width=2.4, stroke_linecap="round", opacity=f"{min(1,bH*1.2):.2f}")
    if bY > .8:  # torn hem
        o += P(f"M{150-T*.6} {waist-30} l6 10 l6 -8 l6 10 l6 -8", fill="none", stroke="#555", stroke_width=2)

    # ---------- arms ----------
    crossed = f and b == 0 and not pose
    HANDS.clear()
    REST.clear()
    for sg in (-1, 1):
        def X(x): return 150 + sg * x
        ax = S + 2 + bS * 34            # shoulder joint offset
        if crossed:
            continue
        side = "L" if sg < 0 else "R"
        REST[side] = (X(ax - 1 + bS * 10), 406, X(ax - 6))
        if side in pose:
            tx, ty_, front = pose[side]
            m_ = u if not f else u * .35
            arm, hpos = posed_arm(sg, (X(ax - 9), 284), (tx, ty_), arm_w * 1.05 + 3, sk[1], sk[2],
                                  sleeve=None if (f or "top" in hide) else "#1E1F24", m=m_, hand=9 + bS * 4)
            HANDS[side] = hpos
            if front:
                late += arm
            else:
                o += arm
            continue
        a = arm_w
        m = u if not f else u * .35          # muscle definition
        # one continuous arm outline: deltoid, biceps, elbow, forearm, wrist
        outer = [(ax + a * (.35 + m * .25), 290), (ax + a * (.62 + m * .35) + bS * 6, 308), (ax + a * (.55 + m * .3) + bS * 8, 334),
                 (ax + a * (.42 + m * .05) + bS * 9, 356), (ax + a * (.5 + m * .22) + bS * 10, 372), (ax + a * .32 + bS * 10, 398)]
        inner = [(ax - a * .42 + bS * 10, 398), (ax - a * (.5 + m * .12) + bS * 8, 374), (ax - a * .38 + bS * 6, 356),
                 (ax - a * (.5 + m * .2) + bS * 4, 334), (ax - a * .5, 300)]
        if "top" in hide:   # bare arm: run the outline up over the shoulder so it joins the body
            outer = [(ax - a * .45, 262), (ax + a * .05, 262), (ax + a * (.5 + m * .25), 274), (ax + a * (.6 + m * .25), 292)] + outer[1:]
            inner = inner + [(ax - a * .75, 272)]
        pts = outer + inner
        dpath = f"M{X(pts[0][0]):.1f} {pts[0][1]}"
        for i in range(1, len(pts)):
            (x0, y0), (x1, y1) = pts[i - 1], pts[i]
            dpath += f" Q{X(x0):.1f} {y0} {X((x0 + x1) / 2):.1f} {(y0 + y1) / 2}"
        dpath += f" L{X(pts[-1][0]):.1f} {pts[-1][1]} Z"
        o += P(dpath, fill=B(d + "skinL"))
        if m > .15:   # soft muscle shading, not separate blobs
            o += E(X(ax + a * .2), 330, a * .32, 14, fill="#FFFFFF", opacity=f"{m*.22:.2f}", filter=B(d + "b4"))
            o += P(f"M{X(ax - a*.1):.1f} 352 Q{X(ax + a*.15):.1f} 356 {X(ax + a*.35):.1f} 352", fill="none", stroke=sk[3], stroke_width=1.6, opacity=f"{m*.5:.2f}")
        if not f and "top" not in hide:   # tee sleeve hugs the deltoid
            o += P(f"M{X(S-4)} 264 Q{X(ax + a*.6 + m*6)} 270 {X(ax + a*(.75 + m*.35) + bS*8)} 306 L{X(ax - a*.55)} 310 Q{X(S-6)} 288 {X(S-10)} 274 Z", fill=B(d + "tee"))
        hxp = X(ax + bS * 10)
        o += E(hxp, 406, 9 + bS * 4, 14, fill=sk[1])
    if (crossed or (f and u > 0)) and not pose:
        o += P(f"M{150-S} 268 Q{150-S-16} 292 {150-S-14} 330 L{150-S+2} 336 Q{150-S+2} 306 {150-S+10} 286 Z", fill=B(d + "skinL"))
        o += P(f"M{150+S} 268 Q{150+S+16} 292 {150+S+14} 330 L{150+S-2} 336 Q{150+S-2} 306 {150+S-10} 286 Z", fill=B(d + "skinL"))
        o += P("M92 330 Q140 350 196 318 L204 334 Q148 368 98 346 Z", fill=sk[1])
        o += P("M208 330 Q160 348 104 320 L98 334 Q150 366 202 346 Z", fill=B(d + "skin"))
        o += E(200, 338, 10, 9, fill=sk[1])

    # ---------- head ----------
    fat = bS
    W = 60 + fat * 22
    chinY = 230 + fat * 14
    cw = ((20 + u * 3) if not f else 15) + fat * 44
    h = ""
    gw = max(0.0, min(1.0, (bY - .3) / .7))   # male: side hair grows out and up as hygiene neglect builds
    wet = fx.get("wet", 0.0)                   # under the shower side hair darkens and hangs flat
    if gw > 0 and (not f or parts is not None):
        from hairkit import wild_sides
        side_col = B(d + "white") if bald else (mix(hr[1], "#EDEDED", gw * .7) if hcol is None else mix(hr0[0], "#BDBDBD", .2))
        if wet > 0: side_col = mix("#EDEDED" if bald else side_col, "#8C96A3", wet * .8)
        h += wild_sides(W, d, side_col, 104 - gw * 4 + wet * 20, (.45 + gw * 1.75) * (1 - .6 * wet))
    if bald and f and parts is None:
        k = 1 - .75 * wet
        for sg in (-1, 1):
            X0 = 150 + sg * (W - 6)
            h += P(f"M{X0} 120 Q{X0+sg*34*k} 220 {X0+sg*22*k} 330 Q{X0+sg*10*k} 420 {X0+sg*34*k} 480 L{X0+sg*8*k} 480 "
                   f"Q{X0-sg*12} 410 {X0-sg*2} 320 Q{X0+sg*8*k} 220 {X0-sg*8} 150 Z", fill=B(d + "white"))
            if wet > 0:
                h += P(f"M{X0} 120 Q{X0+sg*34*k} 220 {X0+sg*22*k} 330 Q{X0+sg*10*k} 420 {X0+sg*34*k} 480 L{X0+sg*8*k} 480 "
                       f"Q{X0-sg*12} 410 {X0-sg*2} 320 Q{X0+sg*8*k} 220 {X0-sg*8} 150 Z", fill="#7E8896", opacity=f"{wet*.75:.2f}")
                for j in range(3):   # drips running off the ends
                    h += E(X0 + sg * (12 + j * 8) * k, 488 + j * 9, 2.6, 4, fill="#8FD3FF", opacity=f"{wet*.9:.2f}")
            for kk in range(4):
                h += P(f"M{X0+sg*(kk*4-2)} 160 Q{X0+sg*(24+kk*3)*k} 260 {X0+sg*(12+kk*3)*k} 360 Q{X0+sg*(8+kk*2)*k} 430 {X0+sg*(22+kk*3)*k} 472",
                       fill="none", stroke="#A9A9A9" if wet < .3 else "#5E6774", stroke_width=1.4, opacity=".6")

    h += E(150, 236, 20, 10, fill=sk[3], opacity=".3", filter=B(d + "b4"))
    for sg in (-1, 1):
        x = 150 + sg * (W + 1)
        h += E(x, 156, 10, 16, fill=sk[1]) + P(f"M{x-sg} 148 Q{x+sg*4} 156 {x} 166", fill="none", stroke=sk[2], stroke_width=2.2, stroke_linecap="round")
        if f and bY < .5:
            h += C(x + sg, 178, 6, fill="none", stroke="#E7C36A", stroke_width=2)
    face = (f"M{150-W} 140 C{150-W} 86 {150-W*.5} 68 150 68 C{150+W*.5} 68 {150+W} 86 {150+W} 140 "
            f"C{150+W} {176+fat*30} {150+cw+18} {chinY-16} 150 {chinY} C{150-cw-18} {chinY-16} {150-W} {176+fat*30} {150-W} 140 Z")
    if fat > .25:   # double chin: one fold joined to the jaw (drawn first so the face sits over its top)
        lw = cw * (.42 + .28 * fat) + 4 * fat
        h += P(f"M{150-lw} {chinY-20} C{150-lw} {chinY+8+fat*20} {150-lw*.45} {chinY+14+fat*24} 150 {chinY+14+fat*24} C{150+lw*.45} {chinY+14+fat*24} {150+lw} {chinY+8+fat*20} {150+lw} {chinY-20} Z", fill=B(d + "skin"))
    h += P(face, fill=B(d + "skin"))
    if fat > .25:
        h += P(f"M{150-cw*.7} {chinY-2} Q150 {chinY+8} {150+cw*.7} {chinY-2}", fill="none", stroke=sk[3], stroke_width=2, opacity=".45")
    # B-style volume (decided 12 Dec): light from the top left, shadow on the right, soft cheek colour
    h += E(150 - W * .4, 98, W * .55, 26, fill="#FFFFFF", opacity=".3", filter=B(d + "b8"))
    h += E(150 + W * .78, 160, W * .32, 56, fill="#2A2212", opacity=".14", filter=B(d + "b8"))
    h += E(150 - W * .55, 188, 16, 10, fill="#E07A66", opacity=".26", filter=B(d + "b4")) + E(150 + W * .55, 188, 16, 10, fill="#E07A66", opacity=".26", filter=B(d + "b4"))
    h += E(150, chinY + 18, cw + 26, 12, fill="#2A2212", opacity=".22", filter=B(d + "b8"))
    # 3D shading
    h += P(f"M{150+W-14} 120 Q{150+W-2} 170 {150+cw+20} {chinY-14} Q{150+W-8} 172 {150+W-18} 128 Z", fill=sk[3], opacity=".35", filter=B(d + "b8"))
    h += E(124, 104, 26, 14, fill="#FFFFFF", opacity=f"{.28+u*.15:.2f}", filter=B(d + "b8"))
    if u > .2:  # cheekbones and jawline
        h += E(108, 166, 12, 6, fill="#FFFFFF", opacity=f"{u*.3:.2f}", filter=B(d + "b4"))
        h += E(192, 166, 12, 6, fill="#FFFFFF", opacity=f"{u*.3:.2f}", filter=B(d + "b4"))
        h += P(f"M{150-W+6} 176 Q{150-cw-10} {chinY-8} 150 {chinY-2} Q{150+cw+10} {chinY-8} {150+W-6} 176", fill="none", stroke=sk[3], stroke_width=3, opacity=f"{u*.35:.2f}", filter=B(d + "b2"))
    blush = mix("#B0503A" if dark_tone else "#F08A7E", "#9C925E", max(bH, bY))
    if bH > .1:   # gaunt: sunken cheeks and dark eye sockets
        hol = "#1A0E08" if dark_tone else sk[3]
        h += E(150 - W * .55, 196, 13, 18, fill=hol, opacity=f"{bH*.55:.2f}", filter=B(d + "b8"))
        h += E(150 + W * .55, 196, 13, 18, fill=hol, opacity=f"{bH*.55:.2f}", filter=B(d + "b8"))
        h += E(124, 152, 24, 18, fill="#4A3A4A", opacity=f"{bH*.35:.2f}", filter=B(d + "b8")) + E(176, 152, 24, 18, fill="#4A3A4A", opacity=f"{bH*.35:.2f}", filter=B(d + "b8"))
    h += E(150 - W * .55, 184, 15, 9, fill=blush, opacity=f"{.35+u*.15:.2f}", filter=B(d + "b4"))
    h += E(150 + W * .55, 184, 15, 9, fill=blush, opacity=f"{.35+u*.15:.2f}", filter=B(d + "b4"))
    # stubble
    if not f and bY > .1:
        for k in range(int(bY * 40)):
            x = 150 + (rnd(k + 300) - .5) * (cw * 2 + 40)
            y = chinY - 34 + rnd(k + 301) * 34
            h += C(x, y, 1.1, fill="#3A3420", opacity=".5")
    _h0 = h
    # eyes
    lid = max(bB * .9, bH * .45)
    cross = 0 if bB < .2 else min(1, bB) * 7
    for cx, sg in ((150 - 26, -1), (150 + 26, 1)):
        cy = 154
        if sg < 0:
            eye = f"M{cx-18} {cy} C{cx-10} {cy-11} {cx+10} {cy-12} {cx+18} {cy-2} C{cx+10} {cy+7} {cx-10} {cy+7} {cx-18} {cy} Z"
            top_line = f"M{cx-18} {cy} C{cx-10} {cy-11} {cx+10} {cy-12} {cx+18} {cy-2}"
        else:
            eye = f"M{cx+18} {cy} C{cx+10} {cy-11} {cx-10} {cy-12} {cx-18} {cy-2} C{cx-10} {cy+7} {cx+10} {cy+7} {cx+18} {cy} Z"
            top_line = f"M{cx+18} {cy} C{cx+10} {cy-11} {cx-10} {cy-12} {cx-18} {cy-2}"
        if parts:   # the group's chosen eye shape (decided 12 Dec), neglect lids and bags drawn over it
            from facekit import eye as _keye
            h += _keye(cx, cy, sg, parts.get("ey", 0), f, d, sk)
            h += P(eye, fill="#E6D9A0", opacity=f"{max(bY, bB) * .35:.2f}")
            if lid > .05:
                yl = cy - 14 + lid * 14
                h += P(f"M{cx-20} {cy+1} C{cx-10} {yl-2} {cx+10} {yl-2} {cx+20} {cy-1} L{cx+20} {cy-17} L{cx-20} {cy-17} Z", fill=sk[1])
                h += P(f"M{cx-19} {cy} Q{cx} {yl-4} {cx+19} {cy-1}", fill="none", stroke="#1F130B", stroke_width=3, stroke_linecap="round")
            bags = max(bY, bH, bB) * .8
            if bags > .05:
                h += P(f"M{cx-14} {cy+13} Q{cx} {cy+20+bags*4} {cx+14} {cy+13}", fill="none", stroke="#1E1218" if dark_tone else "#6E5A7A", stroke_width=2 + bags * 2, opacity=f"{.3+bags*.5:.2f}")
            continue
        if f and b < .3:
            h += E(cx, cy - 9, 20, 9, fill="#B07A62", opacity=".35", filter=B(d + "b4"))
        h += P(eye, fill=mix("#FBFAF7", "#E6D9A0", max(bY, bB) * .9))
        ix = cx - sg * cross
        h += C(ix, cy - 1.5, 8.2, fill=B(d + "iris")) + C(ix, cy - 1.5, 3.9, fill="#0D0705")
        if bB < .5:
            h += C(ix + 3, cy - 4.5, 2.4 + u * .6, fill="#FFFFFF") + C(ix - 3, cy + 3, 1.3, fill="#FFFFFF", opacity=".8")
        if lid > .05:
            yl = cy - 14 + lid * 14
            h += P(f"M{cx-19} {cy+1} C{cx-10} {yl-2} {cx+10} {yl-2} {cx+19} {cy-1} L{cx+19} {cy-16} L{cx-19} {cy-16} Z", fill=sk[1])
            h += P(f"M{cx-19} {cy} Q{cx} {yl-4} {cx+19} {cy-1}", fill="none", stroke="#1F130B", stroke_width=3, stroke_linecap="round")
        else:
            h += P(top_line, fill="none", stroke="#1F130B", stroke_width=3.4 if not f else 4.2, stroke_linecap="round")
            if f:
                wx = cx + sg * 18
                h += P(f"M{wx} {cy-2 if sg>0 else cy} l{sg*7} -5", fill="none", stroke="#1F130B", stroke_width=3, stroke_linecap="round")
        if u > .5:   # smiling lower lid
            h += P(f"M{cx-14} {cy+9} Q{cx} {cy+4} {cx+14} {cy+9}", fill="none", stroke=sk[2], stroke_width=1.6, opacity=".6")
        bags = max(bY, bH, bB) * .8
        if bags > .05:
            h += P(f"M{cx-14} {cy+13} Q{cx} {cy+20+bags*4} {cx+14} {cy+13}", fill="none", stroke="#1E1218" if dark_tone else "#6E5A7A", stroke_width=2 + bags * 2, opacity=f"{.3+bags*.5:.2f}")
    if "eyes" in hide: h = _h0
    # brows
    bc = hr[2] if not bald else "#CFCFCF"
    tilt = bB * 8
    if parts:   # chosen brows in their hair colour, tilted with worry
        from facekit import brow as _kbrow
        bcol = hr0[2] if hcol is not None else bc
        h += G(_kbrow(-1, parts.get("br", 0), bcol, d), f"rotate({tilt*.8:.1f} 142 126)") + G(_kbrow(1, parts.get("br", 0), bcol, d), f"rotate({-tilt*.8:.1f} 158 126)")
    else:
        h += P(f"M{104} {130+tilt*.3} Q122 {118+tilt} 142 {126+tilt*.6} L142 {130+tilt*.6} Q122 {124+tilt} 104 {134+tilt*.3} Z", fill=bc)
        h += P(f"M158 {126-tilt*.6} Q178 {118-tilt} 196 {130-tilt*.3} L196 {134-tilt*.3} Q178 {124-tilt} 158 {130-tilt*.6} Z", fill=bc)
    _hb = h
    # nose
    if parts:   # chosen nose, a little red from neglect
        from facekit import nose as _knose
        h += _knose(parts.get("no", 0), sk, d, "#FFFFFF")
        h += E(150, 186, 8, 5, fill="#D06A5A", opacity=f"{max(0, bY - .5) * .8:.2f}", filter=B(d + "b2"))
    else:
        h += P("M156 150 Q160 176 158 186", fill="none", stroke=sk[3], stroke_width=2, opacity=".35", filter=B(d + "b2"))
        h += E(150, 186, 9 + bS * 3, 6 + bS * 2, fill=mix(sk[1], "#D06A5A", max(0, bY - .5)))
        h += E(150, 183, 4, 3, fill="#FFFFFF", opacity=".35", filter=B(d + "b2"))
        h += E(144, 189, 2.6, 1.7, fill=sk[3], opacity=".7") + E(156, 189, 2.6, 1.7, fill=sk[3], opacity=".7")
    _hn = h
    _h_m = h
    # mouth
    my = 206 + fat * 6
    open_mouth = bB >= .3 or bH >= .5 or bY >= .6
    if open_mouth:
        o_w = 18 + max(bB, bH, bY) * 6
        h += P(f"M{150-o_w} {my-2} Q150 {my-8} {150+o_w} {my} Q{150+o_w-4} {my+22} 150 {my+24} Q{150-o_w+4} {my+22} {150-o_w} {my-2} Z", fill="#3A1414")
        teeth = [(-12, 8), (-3, 7), (6, 8)]
        for k, (tx, th) in enumerate(teeth):
            if fx.get("teeth_missing", bY >= .8) and k in (0, 2):
                continue  # two teeth fallen out
            h += R(150 + tx, my - 4, 8, th, 1.5, fill=mix("#F4F1E6", mix("#E2C44A", "#B8962A", fx.get("yellow", bY)), min(1, fx.get("yellow", bY) * 2.5)))
        h += E(150, my + 16, 9, 4, fill="#B4506A")
        if bB > .45 or bH > .4:
            h += P(f"M{150+o_w-6} {my+14} Q{150+o_w-2} {my+34} {150+o_w-6} {my+48} Q{150+o_w-10} {my+54} {150+o_w-6} {my+58}", fill="none", stroke="#9FD8F2", stroke_width=3.5, stroke_linecap="round")
    elif u >= .3:
        h += cool_smile(sk, f, d, my, u)
    else:
        lip = "#D9707A" if f else "#B86E5E"
        if b > 0:
            lip = mix(lip, "#8E7A5A", max(bH, bY) * 2)
        smile = u * 10 - b * 12
        up = f"M134 {my} Q142 {my-6} 150 {my-3} Q158 {my-6} 166 {my} Q150 {my+4-smile*.2} 134 {my} Z"
        lo = f"M135 {my} Q150 {my+12} 165 {my} Q150 {my+4} 135 {my} Z"
        h += P(up, fill=lip) + P(lo, fill=lip if f else "#C77E6A")
        h += P(f"M132 {my-1+ -smile*.3} Q134 {my+1} 136 {my}", fill="none", stroke=sk[3], stroke_width=1.4, opacity=".5")
        h += E(150, my + 6, 6, 2.2, fill="#FFFFFF", opacity=".45" if f else ".25", filter=B(d + "b2"))
    if "mouth" in hide: h = _h_m
    if expr:   # mood face replaces the neutral eyes, brows and mouth; nose and neglect marks stay
        from extras import expression, expr_mouth, _brows
        ef = expression(expr, f, d, sk, [bc]*4, 0, None)
        em = ef + expr_mouth(expr, sk, f)
        yel = fx.get("yellow", bY)
        if yel > 0:   # yellow teeth carry into every mood mouth until they heal
            em = em.replace("#FBFAF4", mix("#F4F1E6", mix("#E2C44A", "#B8962A", yel), min(1, yel * 2.5)))
        if fx.get("teeth_missing", bY >= .8):   # the two missing teeth stay missing in every mood
            gaps = {"Happy": [(140, 203, 5, 5.5), (155, 202.5, 5, 5.5)], "Angry": [(141, 205, 5, 8), (155, 205, 5, 8)],
                    "Disgusted": [(155, 199, 4, 5)]}.get(expr, [])
            em += "".join(R(x, y_, w_, h_, 1, fill="#3A1414") for x, y_, w_, h_ in gaps)
        h = _h0 + _hn[len(_hb):] + G(em, f"translate(0 {fat*6:.1f})" if expr not in ("Sleepy","Confused") else f"translate(0 {fat*3:.1f})")
    # acne
    for k in range(round(bY * 24 * fx.get("acne", 1))):
        x = 150 + (rnd(k + 100) - .5) * (W * 1.5)
        y = 100 + rnd(k + 200) * (chinY - 120)
        if 120 < x < 180 and 140 < y < 160:
            continue
        r = 2.2 + rnd(k + 50) * 1.6
        if dark_tone:   # raised bumps: darker ring, plum centre, bright head
            h += C(x, y, r + 1.6, fill="#2A1410", opacity=".45") + C(x, y, r, fill="#8E3A48") + C(x - .6, y - .6, r * .5, fill="#FFE9B8")
        else:
            h += C(x, y, r + 1.5, fill="#D9606A", opacity=".45") + C(x, y, r, fill="#C8434E") + C(x - .6, y - .6, r * .45, fill="#FFF3C8")
    _h_hr = h
    # ---------- hair ----------
    stub = fx.get("stubble", True) and (not f or parts is not None) and .55 < bY < .85   # regrowth as stubble instead of a thin grey cap
    if stub:
        k = (.85 - bY) / .3
        h += E(128, 86, 22, 10, fill="#FFFFFF", opacity=f"{.45 * (1 - k):.2f}", filter=B(d + "b4"))
        scol = mix("#8E8E8E", hr[2] if hcol is None else hr0[1], min(1, k * 1.2))
        h += P("M94 138 Q92 76 150 70 Q208 76 206 138 Q200 110 184 106 Q150 98 116 106 Q100 110 94 138 Z", fill=scol, opacity=f"{.12 + .35 * k:.2f}")   # shadow of the buzz cut
        for i_ in range(int(140 + k * 420)):
            ax = (rnd(i_ + 700) - .5) * 2; ay = rnd(i_ + 900)
            x = 150 + ax * 60
            top = 72 + (ax * ax) * 26
            y = top + ay * 52
            if y > 104 + (ax * ax) * 34: continue      # hairline: higher in the middle, down at the temples
            ln = 1.2 + k * 1.8
            h += P(f"M{x:.1f} {y:.1f} l{ax*.8:.1f} {-ln:.1f}", fill="none", stroke=scol, stroke_width=1.3, stroke_linecap="round", opacity=f"{.5 + .4*k:.2f}")
    elif bald:
        h += E(128, 86, 22, 10, fill="#FFFFFF", opacity=".5", filter=B(d + "b4"))   # shiny dome
        for sg in (-1, 1) if f else ():
            x0 = 150 + sg * W
            h += P(f"M{x0-sg*4} 104 Q{x0+sg*18} 120 {x0+sg*14} 170 Q{x0+sg*4} 140 {x0-sg*6} 128 Z", fill=B(d + "white"))
    elif f:
        clump = bY > .3
        part = "M86 150 Q84 66 150 58 Q216 66 214 150 Q206 104 172 96 Q150 92 150 92 Q150 92 128 96 Q94 104 86 150 Z"
        h += P(part, fill=B(d + "hair"))
        if clump:
            main = "M150 60 Q96 62 88 152 L96 132 L100 158 L108 112 L116 134 L122 96 L134 108 L150 74 Z"
            main2 = "M150 60 Q204 62 212 152 L204 132 L200 158 L192 112 L184 134 L178 96 L166 108 L150 74 Z"
        else:
            main = "M150 60 Q96 62 88 150 Q92 110 112 90 Q130 74 150 72 Z"
            main2 = "M150 60 Q204 62 212 150 Q208 110 188 90 Q170 74 150 72 Z"
        h += P(main, fill=B(d + "hair")) + P(main2, fill=B(d + "hair"))
        h += P("M90 132 Q94 196 108 240 L98 244 Q84 196 86 138 Z", fill=B(d + "hair")) + P("M210 132 Q206 196 192 240 L202 244 Q216 196 214 138 Z", fill=B(d + "hair"))
        yl = 404 * hairlen
        fl = f"M90 140 Q80 220 88 300 Q90 360 84 {yl:.0f} L106 {yl-12:.0f} Q104 330 108 280 Q104 210 104 150 Z"
        fr = f"M210 140 Q220 220 212 300 Q210 360 216 {yl:.0f} L194 {yl-12:.0f} Q196 330 192 280 Q196 210 196 150 Z"
        if clump:
            fl = "M90 140 Q80 220 88 300 L80 360 L94 340 L92 380 L104 330 Q104 210 104 150 Z"
            fr = "M210 140 Q220 220 212 300 L220 360 L206 340 L208 380 L196 330 Q196 210 196 150 Z"
        h += P(fl, fill=B(d + "hair")) + P(fr, fill=B(d + "hair"))
        for x in (94, 99, 206, 201):
            h += P(f"M{x} 170 Q{x-2 if x<150 else x+2} 260 {x} 360", fill="none", stroke=hr[3], stroke_width=2.2, opacity=".55")
        h += P("M120 78 Q134 68 148 66", fill="none", stroke="#FFFFFF", stroke_width=3 + u * 2, stroke_linecap="round", opacity=f"{.6+u*.3:.2f}")
        if u > .3:
            h += P("M184 74 Q196 96 200 128", fill="none", stroke="#FFFFFF", stroke_width=2.5, stroke_linecap="round", opacity=f"{u*.6:.2f}")
    else:
        vol = "M80 162 Q66 100 96 62 Q122 34 156 36 Q196 36 216 66 Q236 100 220 162 Q214 136 206 122 L94 122 Q86 136 80 162 Z"
        if u > 0:
            vol = f"M80 162 Q{64-u*4} 96 96 {60-u*6} Q122 {30-u*8} 156 {32-u*8} Q196 {32-u*6} 216 {64-u*4} Q{238+u*4} 100 220 162 Q214 136 206 122 L94 122 Q86 136 80 162 Z"
        h += P(vol, fill=B(d + "hairb"))
        if bY > .3:
            fr = ("M90 154 Q92 100 128 82 Q150 76 172 82 Q208 100 210 154 L204 128 L198 150 L192 112 L184 140 L178 106 L168 132 L160 102 "
                  "L152 128 L144 100 L136 130 L128 104 L120 138 L112 110 L106 146 L100 120 Z")
        else:
            fr = ("M88 156 Q90 98 128 80 Q150 74 172 80 Q210 98 212 156 Q206 132 196 130 Q194 112 182 118 "
                  "Q178 100 166 110 Q160 96 152 108 Q146 96 138 110 Q128 100 122 118 Q110 112 106 130 Q94 132 88 156 Z")
        h += P(fr, fill=B(d + "hair"))
        for (x1, y1, x2, y2) in ((112, 86, 104, 126), (128, 80, 122, 116), (146, 78, 140, 108), (160, 80, 166, 108), (176, 84, 182, 116), (190, 92, 196, 128)):
            h += P(f"M{x1} {y1} Q{(x1+x2)/2 - 4} {(y1+y2)/2} {x2} {y2}", fill="none", stroke=hr[3], stroke_width=2.2, stroke_linecap="round", opacity=".75")
        h += P("M108 58 Q130 44 156 44 M164 46 Q190 50 206 70", fill="none", stroke=hr[3], stroke_width=3 + u * 2, stroke_linecap="round", opacity=f"{.7+u*.3:.2f}")
    if not bald and not stub and bY > .45:   # thinning bald spot grows
        r = (bY - .45) / .4
        h += E(150, 60 + r * 8, 10 + r * 34, 5 + r * 14, fill=sk[0])
        h += E(146, 58 + r * 6, 6 + r * 12, 3 + r * 4, fill="#FFFFFF", opacity=".35", filter=B(d + "b2"))
    if bY > .1 and not bald and not stub:  # grease shine
        h += P("M112 70 Q128 58 144 58", fill="none", stroke="#F4F0C8", stroke_width=2.4, stroke_linecap="round", opacity=f"{min(.8,bY*1.5):.2f}")
    if not bald and not stub:
        h += E(150, 112, 50, 10, fill=hr[2], opacity=".25", filter=B(d + "b8"))
    if max(bY, bF) > .25:
        h += P(f"M{150+W-6} 104 q7 11 0 15 q-7 -4 0 -15 Z", fill="#9FD8F2")
    if "hair" in hide: h = _h_hr
    h += "<!--endhair-->"
    # ---------- place head ----------
    ty = bS * 26 + bB * 6 + 10
    rot = bS * 6 + bB * 3
    if fx.get("blush", 0) > 0:   # pink cheeks when he's being caressed
        for cx in (108, 192):
            h += E(cx, 192, 17, 10, fill="#FF7A9A", opacity=f"{fx['blush'] * .55:.2f}", filter=B(d + "b4"))
    if fx.get("blink"):   # eyelids closed for one frame of a blink
        for cx in (124, 176):
            h += E(cx, 151, 21, 12, fill=sk[1]) + P(f"M{cx-18} 153 Q{cx} 160 {cx+18} 153", fill="none", stroke="#1F130B", stroke_width=3.2, stroke_linecap="round")
    hp = pose.get("head", (0, 0, 0))
    hdx, hdy, hrot = hp[:3]
    turn = hp[3] if len(hp) > 3 else 0.0          # -1..1: face slides across the head (fake 3D turn), hair follows less
    hlag = hp[4] if len(hp) > 4 else 0.0          # extra degrees the hair trails behind the head
    if turn or hlag:
        i0, i1 = len(_h0), len(_h_hr)
        sk_, face_, rest_ = h[:i0], h[i0:i1], h[i1:]
        fxs = 1 - .07 * abs(turn)
        face_ = G(face_, f"translate({150 + turn*13:.1f} 0) scale({fxs:.3f} 1) translate(-150 0)")
        i2 = rest_.find("<!--endhair-->")
        hair_, tail_ = (rest_[:i2], rest_[i2:]) if i2 >= 0 else (rest_, "")
        hair_ = G(hair_, f"translate({turn*5:.1f} 0) rotate({hlag:.1f} 150 60)")
        tail_ = G(tail_, f"translate({turn*13:.1f} 0)")
        h = sk_ + face_ + hair_ + tail_
    o += G(h, f"translate({bS*4 + hdx:.1f} {ty + hdy:.1f}) rotate({rot + hrot:.1f} 150 170)")
    o += late
    # ---------- flies, stink, sparkles ----------
    nf = fx.get("flies", round(bY * 10))
    spots = [(58, 90), (246, 62), (250, 360), (56, 520), (40, 250), (262, 200), (100, 40), (210, 30), (34, 400), (270, 480)]
    for k in range(nf):
        x, y = spots[k]
        o += fly(x, y, k)
    for k in range(n_smell):
        xs = [40, 260, 30, 270, 50, 250][k]
        ys = [420, 420, 300, 300, 200, 200][k]
        o += stink(xs, ys, 4 + bY * 2, .5 + bY * .4)
    for k in range(round(u * 8)):
        xs = [52, 248, 40, 262, 70, 232, 30, 270][k]
        ys = [90, 70, 240, 260, 470, 450, 360, 160][k]
        o += sparkle(xs, ys, 6 + rnd(k) * 6, "#FFE680" if k % 2 else "#FFFFFF")
    return o, defs

def svg(inner, defs, label, w=150):
    h = round(w * 640 / 300)
    return (f'<svg viewBox="0 0 300 640" width="{w}" height="{h}" role="img" aria-label="{label}" style="display:block;border-radius:16px">'
            + el("defs", {}, defs) + inner + "</svg>")

DAYS = [0, 3, 7, 15, 20, 25, 30]

if __name__ == "__main__":
    import subprocess, sys
    from PIL import Image
    g = sys.argv[1] if len(sys.argv) > 1 else "m"
    rows = []
    for sign in (-1, 1):
        ims = []
        for i, dday in enumerate(DAYS):
            inner, defs = avatar(g, sign * dday / 30, f"t{i}")
            s = svg(inner, defs, "x", 300).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
            open(f"/tmp/t.svg", "w").write(s)
            subprocess.run(["rsvg-convert", "-w", "200", "-h", "427", "/tmp/t.svg", "-o", f"/tmp/t{i}.png"], check=True)
            ims.append(Image.open(f"/tmp/t{i}.png").copy())
        rows.append(ims)
    W = Image.new("RGB", (1400, 854), "white")
    for r, ims in enumerate(rows):
        for i, im in enumerate(ims):
            W.paste(im, (i * 200, r * 427))
    W.save(f"/tmp/strip_{g}.png")
