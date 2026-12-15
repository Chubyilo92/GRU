"""Step 4: outfits. Layered full-body renderer on the base proportions. viewBox 0 0 300 640."""
from gen import el, P, E, C, R, sparkle
from studio import lin, rad, blur, B
from studio2 import mix
from base import TONES
from facekit import eye, brow, nose, mouth
from colours import recolor
from hairkit import hair, HAIR_COLS, EYE_COLS, brow_col, LONG, TEXTURED, ROPES
import premium

TOPS = ["White tee", "Graphic tee", "Tank top", "Hoodie", "Zip hoodie", "Puffer vest", "Puffer jacket", "Varsity jacket",
        "Knit sweater", "Crop top", "Open shirt", "Denim jacket"]
BOTTOMS = ["Baggy light jeans", "Baggy grey jeans", "Dark jeans", "Cargo pants", "Joggers", "Shorts", "Pink sweatpants", "Mini skirt"]
SHOES = ["White trainers", "Black trainers", "High-tops", "Slides and socks", "Boots", "Bunny slippers", "Monster slippers", "Running shoes"]
HATS = ["None", "Backwards cap", "Cap", "Beanie", "Bucket hat", "Headband", "Durag", "Hijab", "Turban", "Kippah"]
# clash rules: these pairs can't be worn together; the builder greys out the second item
CLASH = {("Cap", "Headphones"), ("Backwards cap", "Headphones"), ("Bucket hat", "Headphones"),
         ("Hijab", "Headphones"), ("Turban", "Headphones"), ("Hijab", "Hoops")}
def clashes(hat, acc):
    return (hat, acc) in CLASH
ACCS = ["None", "Glasses", "Sunglasses", "Headphones", "Gold chain", "Hoops", "Watch"]

def g3(d, name, c1, c2):
    return lin(d + name, (0, c1), (1, c2), x2="1", y2="1")

def dress(g, ti, s, top="White tee", bottom="Baggy grey jeans", shoes="White trainers", hat="None", acc="None",
          style=None, hcol=1, ecol=0, bg=True, neg=0.0, glow=0.0, ey=0, br=0, no=0, mo=0,
          top_c=None, bottom_c=None, shoes_c=None, hat_c=None, acc_c=None, bad=0.0, expr=None, pose=None, _core=False, marks=None):
    """marks (days 7 to 9 of the path): flies, smell, grime (False = no stains), acne and stubble counts that carry on
    counting down from day 6 instead of following bad (decided 15 Dec)."""
    marks = marks or {}
    sk = TONES[ti][1]
    if bad:   # neglect: sallow skin that keeps the tone's own lightness
        def _sal(c):
            r_, g_, b_ = int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16)
            L = .3 * r_ + .59 * g_ + .11 * b_
            return "#" + "".join(f"{round(min(255, v)):02X}" for v in (L * 1.03, L * 1.05, L * .66))
        sk = [mix(c, _sal(c), .85 * bad) for c in sk]
        neg = max(neg, bad)
    gl = glow
    dark = ti >= 5
    hl = mix(sk[0], "#FFE2C0", .55) if dark else "#FFFFFF"
    blush = "#B0503A" if dark else "#F08A7E"
    f = g == "f"
    d = s
    hc = HAIR_COLS[hcol][1]
    ec = EYE_COLS[ecol][1]
    style = style or ("Long straight" if f else ("Low taper" if g == "m" else "Bob"))
    defs = blur(d + "b2", 2) + blur(d + "b4", 4) + blur(d + "b8", 8)
    defs += rad(d + "skin", (0, sk[0]), (.6, sk[1]), (1, sk[2]), cx="40%", cy="34%", r="72%")
    defs += lin(d + "skinL", (0, sk[1]), (1, sk[2]), x2="1", y2="0")
    defs += lin(d + "hair", (0, hc[0]), (.35, hc[1]), (1, hc[3]))
    defs += lin(d + "hairb", (0, hc[2]), (1, hc[3]))
    defs += rad(d + "iris", (0, ec[0]), (.55, ec[1]), (1, ec[2]), cx="40%", cy="35%", r="65%")
    defs += lin(d + "bg", (0, "#D9DCE2"), (.62, "#AEB2BB"), (.62, "#C3C6CD"), (1, "#9EA2AA"))
    S = (50 if g == "m" else (44 if f else 47)) + gl * (6 if g == "m" else (3 if f else 4)) + bad * 66
    aw = 15 + gl * (0 if g == "m" else (0 if f else 0)) + bad * 33
    Hh = (46 if g == "m" else (50 if f else 47)) + bad * 40
    W = (60 if g == "m" else (57 if f else 58)) + bad * 34
    o = R(0, -40, 300, 700, 0, fill=B(d + "bg")) if bg else ""
    o += E(150, 622, 92, 12, fill="#000", opacity=".28", filter=B(d + "b8"))
    if gl > .55:
        o += E(150, 330, 124, 270, fill="#FFF6D8", opacity=f"{(gl - .55) * 1.1:.2f}", filter=B(d + "b14"))
        defs += blur(d + "b14", 14)
    under, o = o, ""   # background, floor shadow and glow stay put when the arms move
    if clashes(hat, acc):
        acc = "None"
    back_hair, front_hair = hair(style, W, d, hc)
    if hat in ("Hijab", "Turban"):
        back_hair, front_hair = "", ""   # all hair covered
    if hat == "Hijab":
        from extras import hijab
        back_hair = recolor(hijab(W, 15, 230, d)[0], target=hat_c)
    if hat in ("Beanie", "Bucket hat", "Durag", "Backwards cap", "Cap"):
        front_hair = ""   # hair tucked under the hat; long back hair still shows
        if style in ("Afro", "Curls", "Afro puff", "High top fade", "Mohawk", "Top bun", "Space buns", "Man bun", "Half-up bun", "Locs fade"):
            back_hair = ""
    o += back_hair

    # ---------- skin legs (shown by shorts / skirt) ----------
    bare_legs = bottom in ("Shorts", "Mini skirt", "Pleated tennis skirt")
    if bare_legs:
        th = 19 if f else 18   # thigh half-width at the top
        for sg in (-1, 1):
            x = 150 + sg * 32
            lw = lambda dx: x + dx   # keeps the path readable
            o += P(f"M{x-th} 436 C{x-th-1} 470 {x-th+4} 496 {x-12} 520 C{x-14} 532 {x-15} 548 {x-14} 562 C{x-12} 580 {x-10} 592 {x-9} 604 L{x+9} 604 "
                   f"C{x+10} 592 {x+12} 580 {x+14} 562 C{x+15} 548 {x+14} 532 {x+12} 520 C{x+th-4} 496 {x+th+1} 470 {x+th} 436 Z", fill=B(d + "skinL"))
            o += E(x - 5 * sg * -1 if False else x - 4, 478, 5, 30, fill=hl, opacity=".2", filter=B(d + "b4"))
            o += E(x, 523, 9, 4, fill=sk[3], opacity=".22", filter=B(d + "b2"))                      # knee
            o += E(x + sg * 8, 560, 4, 22, fill=sk[3], opacity=".16", filter=B(d + "b4"))           # calf shade
            o += E(x - 4, 556, 4, 16, fill=hl, opacity=".16", filter=B(d + "b4"))
    # ---------- shoes ----------
    _sl = shoe_layer(shoes, d, defs_add := [])
    _sl, _sd = recolor(_sl, "".join(defs_add), target=shoes_c)
    o += _sl
    defs += _sd
    o += shoe_grime(shoes, neg, d) if marks.get("grime", True) else ""
    # ---------- bottoms ----------
    _bl = bottom_layer(bottom, Hh, d, defs_add2 := [])
    _bl, _bd = recolor(_bl, "".join(defs_add2), target=bottom_c)
    o += _bl
    defs += _bd
    o += bottom_grime(bottom, Hh, neg, d) if marks.get("grime", True) else ""
    # ---------- arms (skin) ----------
    # torso under the top: neck base, sloping trapezius, rounded shoulder, down to the waist (so the shoulder is one connected shape)
    _nw0 = (20 if g == "m" else (16 if f else 18)) + gl * (9 if g == "m" else 2) + bad * 34
    _sw = S + 1 + aw * .55
    _t = f"M{150-_nw0-4} 252 C{150-_nw0-24} 262 {150-_sw+10} 266 {150-_sw} 290 C{150-_sw-4} 310 {150-S+2} 330 {150-S+4} 392 L{150+S-4} 392 C{150+S-2} 330 {150+_sw+4} 310 {150+_sw} 290 C{150+_sw-10} 266 {150+_nw0+24} 262 {150+_nw0+4} 252 Z"
    o += P(_t, fill=B(d + "skinL"))
    for sg in (-1, 1):
        o_ = 150 + sg * (S + 1 + aw)
        i_ = 150 + sg * (S + 1)
        bu = gl * (4 if g == "m" else 3.4) + bad * 9   # biceps / forearm swell (or flab)
        # arm grows out of the shoulder: rounded deltoid cap, then upper arm, elbow, forearm
        o += P(f"M{i_-sg*aw*.55:.1f} 292 Q{i_-sg*aw*.2:.1f} 270 {i_+sg*aw*.55:.1f} 273 Q{o_} 280 {o_} 306 Q{o_+sg*(3+bu)} 330 {o_+sg*bu*.3} 352 Q{o_+sg*(1+bu*.6)} 372 {o_-sg*(1+bu*.4)} 398 L{i_+sg*5} 398 Q{i_+sg*(1-bu*.4)} 350 {i_-sg*aw*.2:.1f} 310 Z", fill=B(d + "skinL"))
        o += P(f"M{i_-sg*aw*.3:.1f} 300 Q{i_+sg*aw*.4:.1f} 288 {o_+sg*1} 300", fill="none", stroke=sk[3], stroke_width=1.6, opacity=".25", filter=B(d + "b2"))
        if gl > .2:
            o += E(150 + sg * (S + 1 + aw * .55), 330, aw * .22, 18, fill=hl, opacity=f"{gl*.35:.2f}", filter=B(d + "b4"))
        hx = 150 + sg * (S + 1 + aw / 2 + 1)
        o += E(hx, 408, 9 + gl * 1.5, 14, fill=sk[1])
        o += P(f"M{hx-sg*5} 414 L{hx-sg*5} 421 M{hx} 416 L{hx} 423", fill="none", stroke=sk[2], stroke_width=2, stroke_linecap="round")
    # ---------- neck under the top ----------
    nw = (20 if g == "m" else (16 if f else 18)) + gl * (9 if g == "m" else 2) + bad * 34
    # human neck: wider, flares into the trapezius, shadow under the jaw
    o += P(f"M{150-nw} 206 L{150-nw} 246 Q{150-nw-3} 260 {150-nw-26} 270 L{150+nw+26} 270 Q{150+nw+3} 260 {150+nw} 246 L{150+nw} 206 Z", fill=B(d + "skinL"))
    o += E(150, 230, nw + 2, 11, fill=sk[3], opacity=".45", filter=B(d + "b4"))
    for sg in (-1, 1):
        o += P(f"M{150+sg*(nw-5)} 236 Q{150+sg*(nw-9)} 252 {150+sg*4} 266", fill="none", stroke=sk[3], stroke_width=2.4, opacity=".22", filter=B(d + "b2"))
    # ---------- top ----------
    if .05 < bad <= .6:   # chubby belly for the recovery days: round, low, hanging over the waistband from under the top
        bw2 = min(S * .82, Hh + 2)
        top_y, low = 372, 412 + bad * 100
        wt = S - 6
        o += P(f"M{150-wt} 330 C{150-wt} 350 {150-bw2+2} 360 {150-bw2} {top_y+4} C{150-bw2-9} {top_y+30} {150-bw2*.8} {low} 150 {low} "
               f"C{150+bw2*.8} {low} {150+bw2+9} {top_y+30} {150+bw2} {top_y+4} C{150+bw2-2} 360 {150+wt} 350 {150+wt} 330 Z", fill=B(d + "skinL"))
        o += E(150 - bw2 * .3, low - 26, bw2 * .38, 9, fill=hl, opacity=".16", filter=B(d + "b8"))
        o += E(150, low - 14, 2.4, 3.6, fill=sk[3])
        o += P(f"M{150-bw2*.7} {low-6} Q150 {low+6} {150+bw2*.7} {low-6}", fill="none", stroke=sk[3], stroke_width=2.4, opacity=".3", filter=B(d + "b2"))
    global _AWX, _NWX
    _AWX = max(0, aw - 15); premium.AWX = _AWX
    _NWX = _nw0 - (20 if g == "m" else (16 if f else 18)); premium.NWX = _NWX
    tl, td = top_layer(top, S, f, d)
    tl, td = recolor(tl, td, target=top_c)
    o += tl
    defs += td
    o += top_grime(top, S, f, neg, d) if marks.get("grime", True) else ""
    if bad > .6:   # chest sagging under the top, with sweat soaking through
        for sg in (-1, 1):
            o += E(150 + sg * S * .45, 326, S * .36, 26, fill="#000", opacity=f"{.10*bad:.2f}", filter=B(d + "b8"))
            o += P(f"M{150+sg*S*.12} 336 Q{150+sg*S*.45} 356 {150+sg*S*.8} 334", fill="none", stroke="#000", stroke_width=3, opacity=f"{.13*bad:.2f}", filter=B(d + "b2"))
            o += E(150 + sg * (S - 8), 300, 16, 24, fill="#C9B35A", opacity=f"{.35*bad:.2f}", filter=B(d + "b8"))
    if bad > .6:   # belly (rock-bottom size): the top rides up and the belly hangs over the waistband
        by = 372 - bad * 14
        bw = min(S * (.86 + .2 * bad), Hh + 2)   # never wider than the legs below it
        drop = 26 + bad * 80
        o += P(f"M{150-bw} {by} Q{150-bw-6} {by+drop*.7} {150-bw*.55} {by+drop} Q150 {by+drop+10} {150+bw*.55} {by+drop} Q{150+bw+6} {by+drop*.7} {150+bw} {by} Q150 {by-10} {150-bw} {by} Z", fill=B(d + "skin"))
        o += P(f"M{150-bw*.8} {by+drop*.86} Q150 {by+drop+6} {150+bw*.8} {by+drop*.86}", fill="none", stroke=sk[3], stroke_width=3, opacity=".45", filter=B(d + "b2"))
        o += E(150 - bw * .35, by + drop * .35, bw * .3, drop * .22, fill=hl, opacity=".18", filter=B(d + "b8"))
        o += E(150, by + drop * .55, 2.6, 4, fill=sk[3])
        rr_ = _rnd.Random(5)
        for _ in range(round(10 * bad) if marks.get("grime", True) else 0):   # grime on the skin
            o += E(round(150 + rr_.uniform(-bw * .8, bw * .8), 1), round(by + rr_.uniform(drop * .2, drop * .9), 1), round(rr_.uniform(5, 10), 1), round(rr_.uniform(3, 6), 1), fill="#6E5A2E", opacity=".45")
        o += P(f"M{150-bw} {by} Q150 {by-12} {150+bw} {by}", fill="none", stroke="#000", stroke_width=5, opacity=".12", filter=B(d + "b2"))
    if gl:
        o += E(150 - S * .45, 300, S * .3, 22, fill="#FFFFFF", opacity=f"{gl*.22:.2f}", filter=B(d + "b8"))   # crisp, fresh fabric
    # ---------- head ----------
    chinY, cw = 230 + bad * 14, (20 if g == "m" else 15) + bad * 46
    o += E(150, 236, 20, 10, fill=sk[3], opacity=".3", filter=B(d + "b4"))
    for sg in (-1, 1):
        x = 150 + sg * (W + 1)
        o += E(x, 156, 10, 16, fill=sk[1]) + P(f"M{x-sg} 148 Q{x+sg*4} 156 {x} 166", fill="none", stroke=sk[2], stroke_width=2.2, stroke_linecap="round")
    if bad > .25:   # double chin: a second fold of the same skin, joined to the jaw
        dc = 6 + bad * 10
        fw = cw * .7
        o += P(f"M{150-fw} {chinY-14} C{150-fw} {chinY+dc*.8} {150-fw*.4} {chinY+dc} 150 {chinY+dc} C{150+fw*.4} {chinY+dc} {150+fw} {chinY+dc*.8} {150+fw} {chinY-14} Z", fill=B(d + "skinL"))
    face = (f"M{150-W} 140 C{150-W} 86 {150-W*.5} 68 150 68 C{150+W*.5} 68 {150+W} 86 {150+W} 140 "
            f"C{150+W} 176 {150+cw+18} {chinY-16} 150 {chinY} C{150-cw-18} {chinY-16} {150-W} 176 {150-W} 140 Z")
    o += P(face, fill=B(d + "skin"))
    if bad > .25:
        o += P(f"M{150-cw*.62} {chinY-3} Q150 {chinY+5} {150+cw*.62} {chinY-3}", fill="none", stroke=sk[3], stroke_width=2.2, opacity=".4", filter=B(d + "b2"))
    o += P(f"M{150+W-14} 120 Q{150+W-2} 170 {150+cw+20} {chinY-14} Q{150+W-8} 172 {150+W-18} 128 Z", fill=sk[3], opacity=".35", filter=B(d + "b8"))
    o += E(124, 104, 26, 14, fill=hl, opacity=".45" if dark else ".3", filter=B(d + "b8"))
    o += E(150 - W * .55, 184, 15, 9, fill=blush, opacity=".3", filter=B(d + "b4"))
    o += E(150 + W * .55, 184, 15, 9, fill=blush, opacity=".3", filter=B(d + "b4"))
    if gl > .15:   # glow: cheekbones, jawline, healthy sheen
        for sg in (-1, 1):
            o += E(150 + sg * 42, 166, 12, 6, fill=hl, opacity=f"{gl*.35:.2f}", filter=B(d + "b4"))
        o += P(f"M{150-W+6} 176 Q{150-cw-10} {chinY-8} 150 {chinY-2} Q{150+cw+10} {chinY-8} {150+W-6} 176", fill="none", stroke=sk[3], stroke_width=3, opacity=f"{gl*.3:.2f}", filter=B(d + "b2"))
        o += E(150, 176, 3, 8, fill=hl, opacity=f"{gl*.4:.2f}", filter=B(d + "b2"))
    bc = brow_col(hcol, hc)
    if expr:   # mood face (same eye and mouth places as days 0-6): replaces eyes, brows and mouth; the nose stays
        from extras import expression, expr_mouth
        o += expression(expr, f, d, sk, [bc] * 4, 0, None) + nose(no, sk, d, hl) + expr_mouth(expr, sk, f)
    else:
        o += eye(124, 152, -1, ey, f, d, sk) + eye(176, 152, 1, ey, f, d, sk)
        o += brow(-1, br, bc, d) + brow(1, br, bc, d) + nose(no, sk, d, hl)
        if bad > .55:
            o += bad_mouth(sk, d, bad)
        else:
            o += glow_smile(sk, f, d, gl) if gl >= .6 else mouth(mo, sk, f, d)
    if bad:
        o += neglect_face(W, chinY, cw, sk, d, bad, marks.get("acne"), marks.get("stubble"))
    o += front_hair
    if bad > .5 and style == "Bald" and hat == "None":
        o += wild_sides(W, hc, d, bad, f)
    if gl and hat == "None":   # hair shine (or a polished head when bald)
        if style == "Bald":
            o += E(128, 90, 18, 8, fill="#FFFFFF", opacity=f"{gl*.45:.2f}", filter=B(d + "b4"))
        elif style in LONG | TEXTURED | ROPES:
            o += P("M114 78 Q132 66 154 66", fill="none", stroke="#FFFFFF", stroke_width=3 + gl * 2, stroke_linecap="round", opacity=f"{gl*.45:.2f}", filter=B(d + "b2"))
    o += recolor(hat_layer(hat, W, d), target=hat_c)
    o += recolor(acc_layer(acc, W, S, d), target=acc_c)
    if bad:
        o += flies_and_smell(bad, S, d, marks.get("flies"), marks.get("smell"))
    if _core:
        return o, defs
    if pose:   # the arms are cut from a copy without hair, so long hair stays on the head and does not swing with the arms
        src, _ = dress(g, ti, s, top=top, bottom=bottom, shoes=shoes, hat="None", acc="None", style="Bald", hcol=hcol, ecol=ecol, bg=False,
                       neg=neg, glow=glow, ey=ey, br=br, no=no, mo=mo, top_c=top_c, bottom_c=bottom_c, shoes_c=shoes_c, bad=bad, _core=True)
        o, extra_defs = pose_arms(o, pose, S, aw, d, src)
        defs += extra_defs
    return under + o, defs

# ---------------- poses: cut each arm at the shoulder and elbow and turn it, so any top works ----------------
import math as _m
def _rot(px, py, cx, cy, deg):
    a = _m.radians(deg); dx, dy = px - cx, py - cy
    return cx + dx * _m.cos(a) - dy * _m.sin(a), cy + dx * _m.sin(a) + dy * _m.cos(a)

def pose_arms(o, pose, S, aw, d, src=None):
    src = src or o
    """pose = {"L": (upper_deg, fore_deg), "R": (...), "prop": name}. L is the viewer's left arm.
    Positive degrees turn clockwise on screen. Returns (svg, defs) and stores the hand points in pose["hands"]."""
    defs = ""
    holes = ""
    parts = ""
    hands = {}
    sy, ey_, hy = 298, 352, 412          # shoulder pivot, elbow, hand
    for side, sg in (("L", -1), ("R", 1)):
        up, fo = pose.get(side, (0, 0))
        cx = 150 + sg * (S + 1 + aw / 2)
        x_in, x_out = 150 + sg * (S + 1), 150 + sg * (S + aw + 30)
        lo, hi = min(x_in, x_out), max(x_in, x_out)
        if not (up or fo):
            hands[side] = (cx, hy)
            continue
        holes += f"M{lo} {sy} H{hi} V426 H{lo} Z "
        cu, cf = f"{d}cu{side}", f"{d}cf{side}"
        defs += f'<clipPath id="{cu}"><path d="M{lo} {sy} H{hi} V{ey_} H{lo} Z"/></clipPath>'
        defs += f'<clipPath id="{cf}"><path d="M{lo} {ey_-2} H{hi} V426 H{lo} Z"/></clipPath>'
        ex, eyy = _rot(cx, ey_, cx, sy, up)
        fore = f'<g transform="rotate({up} {cx:.1f} {sy}) rotate({fo} {cx:.1f} {ey_})"><g clip-path="url(#{cf})">{src}</g></g>'
        upper = f'<g transform="rotate({up} {cx:.1f} {sy})"><g clip-path="url(#{cu})">{src}</g></g>'
        joint = f'<circle cx="{cx:.1f}" cy="{ey_}" r="{aw*.5+2:.1f}"/>'
        defs += f'<clipPath id="{cf}j">{joint}</clipPath>'
        elbow = f'<g transform="rotate({up} {cx:.1f} {sy})"><g clip-path="url(#{cf}j)">{src}</g></g>'
        parts += fore + upper + elbow
        hx, hyy = _rot(cx, hy, cx, ey_, fo)
        hands[side] = _rot(hx, hyy, cx, sy, up)
    pose["hands"] = hands
    if not parts:
        return o, defs
    body_clip = f"{d}body"
    defs += f'<clipPath id="{body_clip}"><path clip-rule="evenodd" d="M-200 -200 H600 V900 H-200 Z {holes}"/></clipPath>'
    shoulder = f"{d}sh"
    caps = "".join(f'<circle cx="{150 + sg * (S + 1 + aw / 2):.1f}" cy="{sy}" r="{aw*.62+3:.1f}"/>' for side, sg in (("L", -1), ("R", 1)) if pose.get(side, (0, 0)) != (0, 0))
    defs += f'<clipPath id="{shoulder}">{caps}</clipPath>'
    out = f'<g clip-path="url(#{body_clip})">{o}</g>' + parts + f'<g clip-path="url(#{shoulder})">{o}</g>'
    return out + props(pose, d), defs

def props(pose, d):
    name = pose.get("prop"); hands = pose["hands"]
    o = ""
    if name == "dumbbells":
        for side in ("L", "R"):
            x, y = hands[side]
            o += (f'<g transform="translate({x:.1f} {y:.1f}) rotate(0)"><rect x="-22" y="-4" width="44" height="8" rx="3" fill="#5C6068"/>'
                  '<rect x="-30" y="-13" width="11" height="26" rx="3" fill="#2E3138"/><rect x="19" y="-13" width="11" height="26" rx="3" fill="#2E3138"/>'
                  '<rect x="-28" y="-11" width="3" height="22" rx="1.5" fill="#5C6068"/><rect x="21" y="-11" width="3" height="22" rx="1.5" fill="#5C6068"/></g>')
    if name == "binbag":
        x, y = hands["R"]
        o += (f'<g transform="translate({x:.1f} {y-4:.1f})"><path d="M-6 0 Q-30 18 -34 60 Q-30 96 0 100 Q30 96 34 60 Q30 18 6 0 Z" fill="#2B2D33"/>'
              '<path d="M-6 0 Q-10 -10 0 -12 Q10 -10 6 0" fill="none" stroke="#2B2D33" stroke-width="6" stroke-linecap="round"/>'
              '<path d="M-18 40 Q-22 70 -10 88" stroke="#4A4D55" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/></g>')
    return o

POSES = {
    "celebrate": {"L": (150, -25), "R": (-150, 25)},
    "gym": {"L": (40, -150), "R": (-40, 150), "prop": "dumbbells"},
    "rinse": {"L": (95, 85), "R": (-95, -85)},
    "tidy": {"L": (0, 0), "R": (-8, 0), "prop": "binbag"},
    "wave": {"L": (0, 0), "R": (-150, -20)},
}

def glow_smile(sk, f, d, u):
    from studio2 import cool_smile
    return cool_smile(sk, f, d, 206, u)

# ---------------- tops ----------------
_NWX = 0
_AWX = 0   # extra arm width (chubby days): sleeves grow with the arms so the shoulders never poke out
def top_layer(kind, S, f, d):
    if kind in premium.TOPS:
        return premium.top(kind, S, f, d)
    defs = ""
    waist = S - (6 if f else 2)
    _nw = (16 if f else 20) + _NWX
    body = (f"M{150-S-1} 290 C{150-S} 268 {150-_nw-26} 256 {150-_nw-4} 247 Q150 262 {150+_nw+4} 247 C{150+_nw+26} 256 {150+S} 268 {150+S+1} 290 "
            f"L{150+waist+4} 396 Q150 406 {150-waist-4} 396 Z")
    long_body = (f"M{150-S-2} 290 C{150-S} 268 {150-_nw-26} 256 {150-_nw-4} 247 Q150 262 {150+_nw+4} 247 C{150+_nw+26} 256 {150+S+2} 268 {150+S+3} 290 "
                 f"L{150+waist+10} 412 Q150 422 {150-waist-10} 412 Z")
    def short_sleeves(fill):
        o = ""
        for sg in (-1, 1):
            x = 150 + sg * S
            o += P(f"M{x-sg*8} 258 C{x+sg*(10+_AWX)} 258 {x+sg*(19+_AWX)} 272 {x+sg*(20+_AWX)} 304 L{x-sg*2} 308 Q{x-sg*6} 286 {x-sg*12} 274 Z", fill=fill)
        return o
    def long_sleeves(fill, cuff):
        o = ""
        for sg in (-1, 1):
            o_ = 150 + sg * (S + 19 + _AWX)
            i_ = 150 + sg * (S - 2)
            o += P(f"M{150+sg*(S-8)} 258 C{150+sg*(S+12+_AWX)} 258 {o_+sg*3} 276 {o_+sg*2} 322 Q{o_+sg*3} 370 {o_} 396 L{i_+sg*7} 396 Q{i_+sg*2} 350 {i_} 300 Z", fill=fill)
            o += R(min(o_, i_ + sg * 7) - 1 if sg < 0 else i_ + 7 - 1, 390, abs(o_ - (i_ + sg * 7)) + 2, 10, 4, fill=cuff)
        return o
    shine = lambda: E(132, 320, 12, 36, fill="#FFFFFF", opacity=".3", filter=B(d + "b8")) + E(172, 340, 10, 40, fill="#000", opacity=".12", filter=B(d + "b8"))
    o = ""
    if kind in ("White tee", "Graphic tee"):
        defs += g3(d, "t", "#F4F5F7", "#CDD1D8")
        o += P(body, fill=B(d + "t")) + short_sleeves(B(d + "t")) + shine()
        o += P("M130 262 Q150 276 170 262", fill="none", stroke="#B9BDC4", stroke_width=4)
        if kind == "Graphic tee":
            o += C(150, 318, 22, fill="#FFC23A") + P("M138 322 Q150 336 162 322", fill="none", stroke="#1E1E22", stroke_width=4, stroke_linecap="round") + C(142, 312, 3, fill="#1E1E22") + C(158, 312, 3, fill="#1E1E22")
            o += R(126, 346, 48, 7, 3, fill="#1E1E22")
    elif kind == "Tank top":
        o += P(f"M{150-S+10} 268 L{150-S+14} 252 L{150-S+20} 252 L{150-S+20} 280 Q150 300 {150+S-20} 280 L{150+S-20} 252 L{150+S-14} 252 L{150+S-10} 268 L{150+waist+4} 396 Q150 406 {150-waist-4} 396 Z", fill="#1E1E22")
        o += E(132, 330, 10, 34, fill="#FFFFFF", opacity=".1", filter=B(d + "b8"))
    elif kind in ("Hoodie", "Zip hoodie"):
        col = ("#9EA3AC", "#6E737C") if kind == "Hoodie" else ("#3E4A6E", "#283252")
        defs += g3(d, "h", *col)
        if kind == "Zip hoodie":
            defs += g3(d, "t", "#F4F5F7", "#CDD1D8")
            o += P(body, fill=B(d + "t"))
            for sg in (-1, 1):
                o += P(f"M{150+sg*(S+1)} 290 Q{150+sg*(S+6)} 330 {150+sg*(waist+10)} 412 L{150+sg*20} 416 Q{150+sg*16} 330 {150+sg*14} 262 L{150+sg*(_nw+4)} 247 C{150+sg*(_nw+26)} 256 {150+sg*S} 268 {150+sg*(S+1)} 290 Z", fill=B(d + "h"))
        else:
            o += P(long_body, fill=B(d + "h"))
            o += P("M118 350 L182 350 L188 396 L112 396 Z", fill=col[1], opacity=".55")
        o += long_sleeves(B(d + "h"), col[1])
        o += P("M112 256 Q150 236 188 256 Q182 280 150 286 Q118 280 112 256 Z", fill=col[1])
        o += P("M140 280 L138 318 M160 280 L162 318", fill="none", stroke="#F4F4F4", stroke_width=2.5, stroke_linecap="round")
        o += shine()
    elif kind in ("Puffer vest", "Puffer jacket"):
        if kind == "Puffer vest":
            defs += g3(d, "t", "#2A2B30", "#121215") + g3(d, "v", "#FFFFFF", "#D2D6DD")
            o += P(body, fill=B(d + "t")) + short_sleeves(B(d + "t"))
            V, line = B(d + "v"), "#AEB3BC"
        else:
            defs += g3(d, "v", "#3A3B42", "#16161A")
            V, line = B(d + "v"), "#55575F"
            o += long_sleeves(V, "#16161A")
            for sg in (-1, 1):
                for y in (300, 330, 360):
                    o += P(f"M{150+sg*(S+2)} {y} Q{150+sg*(S+10)} {y+5} {150+sg*(S+18)} {y}", fill="none", stroke=line, stroke_width=2)
        for sg in (-1, 1):
            o += P(f"M{150+sg*(S+1)} 290 Q{150+sg*(S+10)} 330 {150+sg*(waist+12)} 410 L{150+sg*4} 414 Q{150+sg*4} 330 {150+sg*6} 260 L{150+sg*(_nw+4)} 247 C{150+sg*(_nw+26)} 256 {150+sg*S} 268 {150+sg*(S+1)} 290 Z", fill=V)
            for y in (296, 330, 364, 396):
                o += P(f"M{150+sg*(S+8)} {y} Q{150+sg*((S+8)/2+3)} {y+6} {150+sg*5} {y}", fill="none", stroke=line, stroke_width=2.2)
        if kind == "Puffer jacket":   # stand-up collar zipped round the neck
            o += P("M122 236 Q150 244 178 236 L184 266 Q150 278 116 266 Z", fill=V)
            o += P("M122 236 Q150 244 178 236", fill="none", stroke=line, stroke_width=2)
            o += P("M119 251 Q150 260 181 251", fill="none", stroke=line, stroke_width=2, opacity=".8")
            o += P("M150 242 L150 412", fill="none", stroke=line, stroke_width=2)
            o += R(146, 244, 8, 12, 2, fill="#C9CDD4")
        else:
            o += P("M114 252 Q150 268 186 252 L188 268 Q150 286 112 268 Z", fill=line)
            o += P("M150 270 L150 412", fill="none", stroke=line, stroke_width=2)
        o += E(126, 320, 10, 40, fill="#FFFFFF", opacity=".3", filter=B(d + "b8"))
    elif kind == "Varsity jacket":
        defs += g3(d, "t", "#F4F5F7", "#CDD1D8") + g3(d, "vb", "#3F7A5A", "#264D38") + g3(d, "vs", "#F2EBDD", "#CFC6B2")
        o += P(body, fill=B(d + "t"))
        o += long_sleeves(B(d + "vs"), "#264D38")
        for sg in (-1, 1):
            o += P(f"M{150+sg*(S+1)} 290 Q{150+sg*(S+6)} 330 {150+sg*(waist+10)} 408 L{150+sg*18} 410 Q{150+sg*14} 330 {150+sg*12} 262 L{150+sg*(_nw+4)} 247 C{150+sg*(_nw+26)} 256 {150+sg*S} 268 {150+sg*(S+1)} 290 Z", fill=B(d + "vb"))
        o += P(f"M{150-waist-10} 398 L{150-18} 400 L{150-18} 410 L{150-waist-10} 408 Z M{150+waist+10} 398 L{150+18} 400 L{150+18} 410 L{150+waist+10} 408 Z", fill="#F2EBDD")
        o += P("M116 256 Q150 272 184 256 L186 266 Q150 284 114 266 Z", fill="#F2EBDD")
        sx, sy = 150 + S - 18, 312
        o += P(f"M{sx} {sy-11} L{sx+3} {sy-3} L{sx+11} {sy-3} L{sx+5} {sy+2} L{sx+7} {sy+10} L{sx} {sy+5} L{sx-7} {sy+10} L{sx-5} {sy+2} L{sx-11} {sy-3} L{sx-3} {sy-3} Z", fill="#F2EBDD")
        for y in (300, 330, 360, 390):
            o += C(130, y, 2.4, fill="#E2DCCB")
        o += shine()
    elif kind == "Knit sweater":
        defs += g3(d, "k", "#9A3A48", "#62202C")
        o += P(long_body, fill=B(d + "k")) + long_sleeves(B(d + "k"), "#62202C")
        o += P("M124 260 Q150 276 176 260", fill="none", stroke="#62202C", stroke_width=6)
        for x in range(112, 190, 9):
            o += P(f"M{x} 290 l0 110", fill="none", stroke="#62202C", stroke_width=1.6, opacity=".5")
        o += P("M104 404 L196 404", fill="none", stroke="#62202C", stroke_width=7)
        o += shine()
    elif kind == "Crop top":
        o += P(f"M{150-S-1} 290 C{150-S} 268 {150-_nw-26} 256 {150-_nw-4} 247 Q150 262 {150+_nw+4} 247 C{150+_nw+26} 256 {150+S} 268 {150+S+1} 290 L{150+waist+2} 330 Q150 338 {150-waist-2} 330 Z", fill="#F2A6B8")
        o += short_sleeves("#F2A6B8")
        o += P(f"M{150-waist-2} 330 Q150 338 {150+waist+2} 330 L{150+waist+4} 396 Q150 406 {150-waist-4} 396 Z", fill=B(d + "skin"))
        o += P("M146 362 q4 5 8 0", fill="none", stroke="#000", stroke_width=1.5, opacity=".25")
        o += P("M130 262 Q150 276 170 262", fill="none", stroke="#D98A9C", stroke_width=4)
    elif kind == "Open shirt":
        defs += g3(d, "t", "#2A2B30", "#121215") + g3(d, "sh", "#FFFFFF", "#D9DCE2")
        o += P(body, fill=B(d + "t"))
        o += long_sleeves(B(d + "sh"), "#C9CDD4")
        for sg in (-1, 1):
            o += P(f"M{150+sg*(S+1)} 290 Q{150+sg*(S+6)} 330 {150+sg*(waist+8)} 404 L{150+sg*16} 406 Q{150+sg*12} 330 {150+sg*10} 262 L{150+sg*(_nw+4)} 247 C{150+sg*(_nw+26)} 256 {150+sg*S} 268 {150+sg*(S+1)} 290 Z", fill=B(d + "sh"))
            o += P(f"M{150+sg*10} 262 L{150+sg*(_nw+4)} 247 L{150+sg*(_nw+10)} 256 L{150+sg*(30+_NWX)} 276 Z", fill="#E6E8EC")
    elif kind == "Denim jacket":
        defs += g3(d, "t", "#F4F5F7", "#CDD1D8") + g3(d, "dj", "#6F95C2", "#3E6496")
        o += P(body, fill=B(d + "t"))
        o += long_sleeves(B(d + "dj"), "#3E6496")
        for sg in (-1, 1):
            o += P(f"M{150+sg*(S+1)} 290 Q{150+sg*(S+6)} 330 {150+sg*(waist+8)} 400 L{150+sg*16} 402 Q{150+sg*12} 330 {150+sg*10} 262 L{150+sg*(_nw+4)} 247 C{150+sg*(_nw+26)} 256 {150+sg*S} 268 {150+sg*(S+1)} 290 Z", fill=B(d + "dj"))
            o += R(150 + sg * 30 - 10, 300, 20, 16, 3, fill="none", stroke="#E8C88A", stroke_width=1.6)
            o += P(f"M{150+sg*10} 262 L{150+sg*28} 252 L{150+sg*32} 280 Z", fill="#3E6496")
        o += P(f"M{150-waist-8} 380 L{150+waist+8} 380", fill="none", stroke="#E8C88A", stroke_width=1.4, stroke_dasharray="4 3")
    return o, defs

# ---------------- bottoms ----------------
def bottom_layer(kind, Hh, d, defs_out):
    if kind in premium.BOTTOMS:
        return premium.bottom(kind, Hh, d, defs_out)
    def jean(c1, c2, c3, baggy=True):
        defs_out.append(lin(d + "j", (0, c1), (.5, c2), (1, c3), x2="1", y2="0"))
        H = Hh + (8 if baggy else 0)
        if baggy:
            pth = (f"M{150-H} 392 Q{150-H-6} 480 {150-H-6} 560 Q{150-H-8} 592 {150-H-4} 606 L147 606 Q147 540 148 452 L152 452 "
                   f"Q153 540 153 606 L{150+H+4} 606 Q{150+H+8} 592 {150+H+6} 560 Q{150+H+6} 480 {150+H} 392 Z")
        else:
            pth = (f"M{150-H} 392 Q{150-H-2} 480 {150-H+10} 590 L148 590 L149 452 L151 452 L152 590 L{150+H-10} 590 Q{150+H+2} 480 {150+H} 392 Z")
        o = P(pth, fill=B(d + "j"))
        o += E(150 - H / 2, 480, 12, 44, fill="#FFFFFF", opacity=".22", filter=B(d + "b8"))
        o += P("M150 452 L150 600", fill="none", stroke=c3, stroke_width=3, opacity=".6")
        if baggy:
            for y in (566, 580, 594):
                o += P(f"M{150-H-4} {y} Q{150-H/2} {y-7} 147 {y} M153 {y} Q{150+H/2} {y-7} {150+H+4} {y}", fill="none", stroke=c3, stroke_width=2, opacity=".5")
        o += P(f"M{150-H+2} 400 L{150+H-2} 400", fill="none", stroke=c3, stroke_width=5)
        return o
    if kind == "Baggy light jeans": return jean("#D4DEEA", "#A9B9CC", "#8597AE")
    if kind == "Baggy grey jeans": return jean("#B4B8BF", "#8F949C", "#6D727A")
    if kind == "Dark jeans": return jean("#4A5A7E", "#33405E", "#222C44", baggy=False)
    if kind == "Cargo pants":
        o = jean("#B9A882", "#9A8A66", "#7A6C4E")
        for sg in (-1, 1):
            o += R(150 + sg * (Hh + 2) - (16 if sg > 0 else 0), 470, 16, 30, 3, fill="#8A7A58") + P(f"M{150+sg*(Hh+2)-(16 if sg>0 else 0)} 476 l16 0", fill="none", stroke="#6E6044", stroke_width=2)
        return o
    if kind == "Joggers":
        defs_out.append(lin(d + "j", (0, "#8E939C"), (.5, "#777C85"), (1, "#5F646C"), x2="1", y2="0"))
        o = P(f"M{150-Hh} 392 Q{150-Hh-4} 470 {150-Hh+8} 560 L{150-Hh+12} 590 L148 590 L149 452 L151 452 L152 590 L{150+Hh-12} 590 L{150+Hh-8} 560 Q{150+Hh+4} 470 {150+Hh} 392 Z", fill=B(d + "j"))
        o += R(150 - Hh + 10, 586, Hh - 12, 18, 6, fill="#5F646C") + R(152, 586, Hh - 12, 18, 6, fill="#5F646C")
        o += P(f"M{150-Hh+2} 400 L{150+Hh-2} 400", fill="none", stroke="#5F646C", stroke_width=6)
        return o
    if kind == "Pink sweatpants":
        defs_out.append(lin(d + "j", (0, "#F6C9D6"), (.5, "#E9A9BC"), (1, "#D58BA2"), x2="1", y2="0"))
        H = Hh + 8
        o = P(f"M{150-H} 392 Q{150-H-6} 480 {150-H-4} 590 L147 590 L148 452 L152 452 L153 590 L{150+H+4} 590 Q{150+H+6} 480 {150+H} 392 Z", fill=B(d + "j"))
        o += R(150 - H - 4, 584, H - 1, 18, 7, fill="#D58BA2") + R(153, 584, H - 1, 18, 7, fill="#D58BA2")
        o += P("M140 404 L138 430 M160 404 L162 430", fill="none", stroke="#FFFFFF", stroke_width=2.4)
        o += P(f"M{150-H+2} 400 L{150+H-2} 400", fill="none", stroke="#D58BA2", stroke_width=7)
        return o
    if kind == "Shorts":
        o = P(f"M{150-Hh-4} 392 L{150-Hh-10} 478 L147 478 L148 440 L152 440 L153 478 L{150+Hh+10} 478 L{150+Hh+4} 392 Z", fill="#1E1E22")
        o += P(f"M{150-Hh-8} 470 L{150-Hh+28} 470 M{150+Hh+8} 470 L{150+Hh-28} 470", fill="none", stroke="#FFFFFF", stroke_width=2.4)
        return o
    if kind == "Mini skirt":
        o = P(f"M{150-Hh} 392 L{150-Hh-18} 470 Q150 480 {150+Hh+18} 470 L{150+Hh} 392 Z", fill="#2E2E36")
        for x in range(112, 192, 12):
            o += P(f"M{x} 400 L{x+(x-150)*.35} 472", fill="none", stroke="#16161A", stroke_width=1.6, opacity=".7")
        return o
    return ""

# ---------------- shoes ----------------
def shoe_layer(kind, d, defs_out):
    if kind in premium.SHOES:
        return premium.shoes(kind, d, defs_out)
    o = ""
    for cx in (118, 182):
        sg = -1 if cx < 150 else 1
        if kind in ("White trainers", "Black trainers", "Running shoes"):
            top_c, sole = {"White trainers": ("#FFFFFF", "#AEB2BA"), "Black trainers": ("#2A2B30", "#F2F2F2"), "Running shoes": ("#4A7FE0", "#F2F2F2")}[kind]
            o += E(cx, 624, 32, 9, fill=sole) + E(cx, 614, 30, 14, fill=top_c)
            o += E(cx - 8, 608, 11, 5, fill="#FFFFFF", opacity=".6")
            if kind == "Running shoes":
                o += P(f"M{cx-18} 616 Q{cx} 606 {cx+20} 612", fill="none", stroke="#FF8A3D", stroke_width=4)
        elif kind == "High-tops":
            o += E(cx, 624, 30, 9, fill="#F2F2F2") + P(f"M{cx-26} 620 L{cx-22} 580 L{cx+18} 580 L{cx+28} 620 Z", fill="#E8E8EC")
            o += P(f"M{cx-22} 590 L{cx+18} 590 M{cx-22} 602 L{cx+22} 602", fill="none", stroke="#2A2B30", stroke_width=2)
            o += P(f"M{cx-4} 584 l6 0 M{cx-4} 592 l6 0 M{cx-4} 600 l6 0", fill="none", stroke="#C8323C", stroke_width=2)
        elif kind == "Slides and socks":
            o += R(cx - 13, 560, 26, 52, 10, fill="#FFFFFF") + P(f"M{cx-13} 572 L{cx+13} 572", fill="none", stroke="#D0D3DA", stroke_width=3)
            o += E(cx, 614, 21, 10, fill="#FFFFFF") + E(cx, 624, 29, 7, fill="#2A2B30")
            o += P(f"M{cx-23} 611 Q{cx} 599 {cx+23} 611 L{cx+22} 617 Q{cx} 606 {cx-22} 617 Z", fill="#2A2B30")
        elif kind == "Boots":
            o += P(f"M{cx-20} 560 L{cx+16} 560 L{cx+18} 606 Q{cx+34} 610 {cx+32} 624 L{cx-24} 624 Z", fill="#A0744A")
            o += R(cx - 26, 618, 60, 8, 3, fill="#4A3424") + P(f"M{cx-20} 572 L{cx+16} 572", fill="none", stroke="#7A5634", stroke_width=3)
        elif kind == "Bunny slippers":
            o += E(cx, 614, 32, 16, fill="#F4F0EC") + E(cx - 10, 590, 6, 18, fill="#F4F0EC") + E(cx + 10, 590, 6, 18, fill="#F4F0EC")
            o += E(cx - 10, 590, 3, 12, fill="#F2B8C4") + E(cx + 10, 590, 3, 12, fill="#F2B8C4")
            o += C(cx - 7, 608, 2.4, fill="#2A2B30") + C(cx + 7, 608, 2.4, fill="#2A2B30") + E(cx, 616, 3, 2, fill="#F28CA0")
        elif kind == "Monster slippers":
            for k in range(14):
                import math
                a = math.pi * k / 13
                o += C(cx + math.cos(a) * 26, 616 - math.sin(a) * 12, 7, fill="#3D4FD0")
            o += E(cx, 616, 30, 13, fill="#3D4FD0")
            for ex in (-10, 10):
                o += C(cx + ex, 602, 7, fill="#FFFFFF") + C(cx + ex + 1, 603, 3.2, fill="#111")
    return o

# ---------------- hats ----------------
def hat_layer(kind, W, d):
    if kind in premium.HATS:
        return premium.hat(kind, W, d)
    L, Rr = 150 - W, 150 + W
    o = ""
    if kind == "Hijab":
        from extras import hijab
        return hijab(W, 15, 230, d)[1]
    if kind in ("Turban", "Kippah"):
        from extras import faith
        return faith(kind, W, 13, 230, d)
    if kind in ("Backwards cap", "Cap"):
        col, dk = ("#2A2B30", "#141417") if kind == "Backwards cap" else ("#C8323C", "#8E1F27")
        o += P(f"M{L-4} 116 Q{L-6} 50 150 44 Q{Rr+6} 50 {Rr+4} 116 Q150 100 {L-4} 116 Z", fill=col)
        o += E(130, 62, 18, 8, fill="#FFFFFF", opacity=".18", filter=B(d + "b2"))
        if kind == "Cap":
            o += P(f"M{L-6} 112 Q150 96 {Rr+6} 112 Q{Rr+14} 128 {Rr} 128 Q150 116 {L} 128 Q{L-14} 128 {L-6} 112 Z", fill=dk)
            o += C(150, 46, 4, fill=dk)
        else:
            o += P("M130 112 Q150 92 170 112 L166 116 Q150 102 134 116 Z", fill="#E6E8EC")
            o += P(f"M{L-4} 116 Q150 100 {Rr+4} 116", fill="none", stroke=dk, stroke_width=5)
    elif kind == "Beanie":
        o += P(f"M{L-6} 118 Q{L-8} 36 150 30 Q{Rr+8} 36 {Rr+6} 118 Z", fill="#E2B64A")
        o += R(L - 8, 100, 2 * W + 16, 22, 8, fill="#C99A30")
        for x in range(int(L) - 4, int(Rr) + 6, 7):
            o += P(f"M{x} 102 l0 18", fill="none", stroke="#A87E22", stroke_width=1.6)
        o += E(130, 56, 16, 8, fill="#FFFFFF", opacity=".2", filter=B(d + "b2"))
    elif kind == "Bucket hat":
        o += P(f"M{L-2} 110 Q{L} 48 150 44 Q{Rr} 48 {Rr+2} 110 Z", fill="#E8E1CF")
        o += P(f"M{L-22} 128 Q150 98 {Rr+22} 128 L{Rr+8} 108 Q150 92 {L-8} 108 Z", fill="#D8CFB8")
        o += P(f"M{L-2} 106 Q150 94 {Rr+2} 106", fill="none", stroke="#BCB19A", stroke_width=4)
    elif kind == "Headband":
        o += P(f"M{L-2} 104 Q150 76 {Rr+2} 104 L{Rr+2} 116 Q150 88 {L-2} 116 Z", fill="#1E1E22")
    elif kind == "Durag":
        o += P(f"M{L-4} 118 Q{L-8} 52 150 46 Q{Rr+8} 52 {Rr+4} 118 Q150 104 {L-4} 118 Z", fill="#2C2C7A")
        o += E(134, 66, 20, 10, fill="#FFFFFF", opacity=".25", filter=B(d + "b2"))
        o += P(f"M{Rr} 110 Q{Rr+30} 160 {Rr+18} 240 L{Rr+6} 236 Q{Rr+14} 170 {Rr-6} 118 Z", fill="#24246A")
        o += P(f"M150 50 L150 104", fill="none", stroke="#1E1E5C", stroke_width=2.4)
    return o

# ---------------- accessories ----------------
def acc_layer(kind, W, S, d):
    if kind in premium.ACCS:
        return premium.acc(kind, W, S, d)
    o = ""
    if kind in ("Glasses", "Sunglasses"):
        fill = "none" if kind == "Glasses" else "#1A1A1E"
        op = "1" if kind == "Glasses" else ".92"
        for cx in (124, 176):
            o += R(cx - 21, 138, 42, 30, 9, fill=fill, stroke="#1E1E22", stroke_width=3.4, opacity=op)
            if kind == "Sunglasses":
                o += P(f"M{cx-14} 146 l10 -4", fill="none", stroke="#FFFFFF", stroke_width=2.4, opacity=".5")
        o += P("M145 150 Q150 146 155 150", fill="none", stroke="#1E1E22", stroke_width=3)
        o += P(f"M103 148 L{150-W} 146 M197 148 L{150+W} 146", fill="none", stroke="#1E1E22", stroke_width=3)
    elif kind == "Headphones":
        o += P(f"M{150-W-6} 150 Q{150-W-12} 32 150 30 Q{150+W+12} 32 {150+W+6} 150", fill="none", stroke="#E8E8EC", stroke_width=9)
        for sg in (-1, 1):
            o += R(150 + sg * (W + 4) - 13, 128, 26, 46, 12, fill="#F4F4F6", stroke="#C9CCD2", stroke_width=2)
    elif kind == "Gold chain":
        o += P("M122 262 Q150 300 178 262", fill="none", stroke="#E7C04E", stroke_width=5, stroke_dasharray="5 2")
        o += P("M126 266 Q150 296 174 266", fill="none", stroke="#C99A30", stroke_width=1.4)
    elif kind == "Hoops":
        for sg in (-1, 1):
            o += C(150 + sg * (W + 2), 182, 10, fill="none", stroke="#E7C04E", stroke_width=3)
    elif kind == "Watch":
        o += R(150 - S - 20, 384, 24, 14, 4, fill="#1E1E22") + R(150 - S - 15, 386, 14, 10, 3, fill="#6FA8D6")
    return o

def svg(inner, defs, label, w=120, vb="0 0 300 640"):
    x, y, vw, vh = map(float, vb.split())
    hgt = round(w * vh / vw)
    return (f'<svg viewBox="{vb}" width="{w}" height="{hgt}" role="img" aria-label="{label}" style="display:block;border-radius:14px">'
            + el("defs", {}, defs) + inner + "</svg>")

if __name__ == "__main__":
    import subprocess
    from PIL import Image
    Wd = Image.new("RGB", (12 * 120, 256 * 2), "white")
    for i, t in enumerate(TOPS):
        g = "mf"[i % 2]
        inner, defs = dress(g, (i * 3) % 8, f"o{i}", top=t)
        s = svg(inner, defs, "x", 120).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
        open("/tmp/o.svg", "w").write(s)
        subprocess.run(["rsvg-convert", "-w", "120", "-h", "256", "/tmp/o.svg", "-o", "/tmp/o.png"], check=True)
        Wd.paste(Image.open("/tmp/o.png"), (i * 120, 0))
    for i, b in enumerate(BOTTOMS):
        g = "fm"[i % 2]
        inner, defs = dress(g, (i * 5) % 8, f"p{i}", bottom=b, shoes=SHOES[i], top="White tee")
        s = svg(inner, defs, "x", 120).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
        open("/tmp/o.svg", "w").write(s)
        subprocess.run(["rsvg-convert", "-w", "120", "-h", "256", "/tmp/o.svg", "-o", "/tmp/o.png"], check=True)
        Wd.paste(Image.open("/tmp/o.png"), (i * 120, 256))
    Wd.save("/tmp/outfits.png")

# ================= clothing neglect (item-specific) =================
import math as _m
def _r(k):
    x = _m.sin(k * 12.9898) * 43758.5453
    return x - _m.floor(x)
_SC = [1.0]
def blob(x, y, r, col, k=0, op=".8"):
    r = r * _SC[0]
    pts = []
    for i in range(9):
        a = i / 9 * 2 * _m.pi
        rr = r * (.7 + .5 * _r(k * 10 + i))
        pts.append((x + _m.cos(a) * rr, y + _m.sin(a) * rr * .8))
    d = "M" + " ".join(f"{px:.1f} {py:.1f}" for px, py in pts) + " Z"
    return P(d, fill=col, opacity=op)
def drip(x, y, ln, col):
    return P(f"M{x} {y} q2 {ln*.5} -1 {ln}", fill="none", stroke=col, stroke_width=3, stroke_linecap="round", opacity=".75")
def tear(x, y, w, inner="#F2EEE6", k=0):
    w = w * 1.5
    zig = " ".join(f"L{x - w/2 + i*w/5:.1f} {y + (4 if i % 2 else -4) + _r(k+i)*3:.1f}" for i in range(6))
    return P(f"M{x-w/2} {y} {zig} L{x+w/2} {y} Q{x} {y+10} {x-w/2} {y} Z", fill=inner) + P(f"M{x-w/2} {y} {zig}", fill="none", stroke="#2A2A2A", stroke_width=2, opacity=".8")
def feathers(x, y, n, k=0):
    o = ""
    for i in range(n):
        a = -_m.pi / 2 + (_r(k + i) - .5) * 2.2
        o += P(f"M{x} {y} q{_m.cos(a)*6:.1f} {_m.sin(a)*10:.1f} {_m.cos(a)*12:.1f} {_m.sin(a)*14:.1f}", fill="none", stroke="#FFFFFF", stroke_width=2.6, stroke_linecap="round")
    return o
BROWN, KETCHUP, COFFEE, MUD, SWEAT, GREASE = "#7A5A2E", "#B8322A", "#5A3A1E", "#6A5233", "#C9B060", "#4A4030"

def top_grime(kind, S, f, n, d):
    if n <= 0: return ""
    _SC[0] = .6 + n * 1.0
    waist = S - (6 if f else 2)
    o = ""
    big = n >= .9
    if kind in ("White tee", "Graphic tee"):
        for sg in (-1, 1):
            o += E(150 + sg * (S - 8), 300, 10 + n * 6, 14 + n * 8, fill=SWEAT, opacity=f"{.25+n*.35:.2f}", filter=B(d + "b4"))
        o += P("M130 264 Q150 278 170 264", fill="none", stroke=SWEAT, stroke_width=3 + n * 3, opacity=f"{.3+n*.4:.2f}")
        o += blob(138, 340, 5 + n * 4, KETCHUP, 1) + drip(138, 344, 6 + n * 10, KETCHUP)
        if n > .4: o += blob(166, 370, 6 + n * 5, BROWN, 2) + blob(124, 380, 4, COFFEE, 3)
        if big: o += tear(160, 396, 18, "#000000" if False else mix("#F2EEE6", "#CFAE8C", .5), 4)
    elif kind == "Tank top":
        for sg in (-1, 1):
            o += E(150 + sg * (S - 12), 300, 6, 18, fill="#FFFFFF", opacity=f"{.15+n*.35:.2f}", filter=B(d + "b2"))
        for i in range(int(n * 14)):
            o += C(130 + _r(i) * 40, 320 + _r(i + 5) * 60, 1.4, fill="#D9C79A", opacity=".8")
        if big: o += P(f"M{150-waist} 396 Q150 420 {150+waist} 396", fill="#1E1E22")
    elif kind in ("Hoodie", "Zip hoodie"):
        for sg in (-1, 1):
            o += R(150 + sg * (S + 10) - 13, 388, 26, 12, 4, fill=GREASE, opacity=f"{n*.6:.2f}")
        o += blob(150, 370, 6 + n * 6, BROWN, 6) + blob(134, 330, 4 + n * 3, KETCHUP, 7)
        o += P("M140 300 L138 318 M160 300 L162 330", fill="none", stroke="#8A8478", stroke_width=3, opacity=f"{n:.2f}")
        for i in range(int(n * 30)):
            o += C(110 + _r(i * 3) * 80, 290 + _r(i * 7) * 110, 1.3, fill="#FFFFFF", opacity=".5")
        if big: o += tear(150 - S - 10, 344, 14, mix("#F2EEE6", "#CFAE8C", .5), 9)
    elif kind in ("Puffer vest", "Puffer jacket"):
        o += blob(128, 344, 7 + n * 5, MUD, 11, ".55") + blob(176, 380, 6 + n * 4, MUD, 12, ".5")
        o += tear(124, 314, 10 + n * 6, "#FFFFFF", 13) + feathers(124, 312, int(2 + n * 5), 14)
        if n > .4: o += tear(178, 348, 12 + n * 6, "#FFFFFF", 15) + feathers(178, 346, int(2 + n * 5), 16)
        if big: o += feathers(150 + S + 6, 300, 6, 17) + feathers(150 - S - 6, 360, 5, 18)
    elif kind == "Varsity jacket":
        for sg in (-1, 1):
            o += P(f"M{150+sg*(S+6)} 300 Q{150+sg*(S+12)} 350 {150+sg*(S+10)} 392", fill="none", stroke="#A89A6E", stroke_width=10, opacity=f"{n*.5:.2f}")
        o += blob(150 - S - 8, 340, 6 + n * 4, KETCHUP, 21) + blob(150 + S + 8, 372, 5 + n * 4, COFFEE, 22)
        if big: o += P(f"M{150+S-26} 300 l14 -6 l2 10 Z", fill="#F2EBDD")
    elif kind == "Knit sweater":
        for i in range(int(2 + n * 6)):
            x, y = 116 + _r(i * 4) * 68, 300 + _r(i * 9) * 90
            o += P(f"M{x} {y} q3 8 -1 14", fill="none", stroke="#C46070", stroke_width=1.8)
        o += C(166, 336, 3 + n * 5, fill="#1E0E12", opacity=".8")
        if n > .4: o += C(128, 372, 3 + n * 4, fill="#1E0E12", opacity=".8")
        for i in range(int(n * 16)):
            o += C(124 + _r(i) * 52, 300 + _r(i + 3) * 30, 1.4, fill="#D9C79A")
        if big: o += tear(150 + S + 8, 350, 12, "#1E0E12", 23)
    elif kind == "Crop top":
        o += blob(140, 300, 4 + n * 4, KETCHUP, 31)
        for sg in (-1, 1):
            o += E(150 + sg * (S - 10), 296, 7, 10, fill=SWEAT, opacity=f"{n*.5:.2f}", filter=B(d + "b2"))
        o += E(150, 366, 22, 16, fill=GREASE, opacity=f"{n*.25:.2f}", filter=B(d + "b4"))
        for i in range(int(n * 12)):
            o += C(130 + _r(i * 5) * 40, 344 + _r(i * 2) * 40, 1.2, fill="#5A4A2A", opacity=".7")
        if big: o += P("M134 334 l6 6 M154 336 l5 -6", fill="none", stroke="#C46070", stroke_width=2)
    elif kind == "Open shirt":
        o += P("M124 262 L138 256 M176 262 L162 256", fill="none", stroke=SWEAT, stroke_width=4, opacity=f"{n*.7:.2f}")
        for i in range(int(2 + n * 5)):
            y = 300 + i * 18
            o += P(f"M{150-S-12} {y} l6 4 l6 -4 l6 4", fill="none", stroke="#AEB3BC", stroke_width=1.4)
        o += blob(150 - S + 4, 350, 6 + n * 5, COFFEE, 41) + drip(150 - S + 4, 356, 8 + n * 8, COFFEE)
        if big: o += P(f"M{150+S+6} 300 l10 14", fill="none", stroke="#555", stroke_width=1.4)
    elif kind == "Denim jacket":
        o += E(150 - S - 4, 392, 18, 8, fill=MUD, opacity=f"{n*.6:.2f}", filter=B(d + "b2")) + E(150 + S + 4, 392, 18, 8, fill=MUD, opacity=f"{n*.6:.2f}", filter=B(d + "b2"))
        o += blob(150 + 30, 330, 5 + n * 4, GREASE, 51, ".6")
        for i in range(int(n * 10)):
            x = 150 - S - 16 + i * 4
            o += P(f"M{x} 400 l1 {4 + _r(i)*6:.1f}", fill="none", stroke="#9AB4D6", stroke_width=1.2)
    return o

def bottom_grime(kind, Hh, n, d):
    if n <= 0: return ""
    _SC[0] = .6 + n * 1.0
    o = ""
    big = n >= .9
    if kind in ("Baggy light jeans", "Baggy grey jeans", "Dark jeans", "Cargo pants", "Joggers", "Pink sweatpants"):
        for sg in (-1, 1):
            x = 150 + sg * Hh / 2 + sg * 6
            o += E(x, 500, 16, 14, fill=MUD, opacity=f"{n*.45:.2f}", filter=B(d + "b4"))
            o += E(x, 596, 26, 10, fill=MUD, opacity=f"{n*.6:.2f}", filter=B(d + "b2"))
        stain_col = COFFEE if kind != "Pink sweatpants" else KETCHUP
        o += blob(150 - Hh / 2, 440, 5 + n * 5, stain_col, 61, ".7")
        if kind == "Pink sweatpants":
            o += blob(150 + Hh / 2, 470, 6 + n * 6, COFFEE, 62, ".75") + drip(150 + Hh / 2, 476, 8 + n * 8, COFFEE)
        if big and kind != "Joggers":
            o += tear(150 - Hh / 2 - 4, 504, 20, "#C98E6A", 63) + tear(150 + Hh / 2 + 4, 512, 16, "#C98E6A", 64)
        if kind == "Cargo pants" and n > .4:
            o += P(f"M{150-Hh-2} 470 l14 6", fill="none", stroke="#6E6044", stroke_width=3)
    elif kind == "Shorts":
        o += blob(136, 430, 5 + n * 4, BROWN, 71, ".7") + E(150, 450, 30, 10, fill=SWEAT, opacity=f"{n*.2:.2f}", filter=B(d + "b4"))
        for sg in (-1, 1):
            o += E(150 + sg * 32, 560, 10, 20, fill=MUD, opacity=f"{n*.4:.2f}", filter=B(d + "b4"))
    elif kind == "Mini skirt":
        o += blob(140, 440, 5 + n * 4, "#C9B8A0", 81, ".6")
        for i in range(int(n * 8)):
            x = 116 + i * 9
            o += P(f"M{x} 474 l1 {4 + _r(i)*7:.1f}", fill="none", stroke="#16161A", stroke_width=1.4)
        for sg in (-1, 1):
            o += E(150 + sg * 32, 560, 10, 24, fill=MUD, opacity=f"{n*.4:.2f}", filter=B(d + "b4"))
    return o

def shoe_grime(kind, n, d):
    if n <= 0: return ""
    _SC[0] = .6 + n * 1.0
    o = ""
    big = n >= .9
    for cx in (118, 182):
        if kind in ("White trainers", "Running shoes", "High-tops"):
            o += E(cx, 620, 30, 8, fill=MUD, opacity=f"{n*.7:.2f}") + E(cx + 6, 610, 14, 6, fill=MUD, opacity=f"{n*.45:.2f}", filter=B(d + "b2"))
            o += E(cx, 612, 26, 10, fill="#E8D8A0", opacity=f"{n*.35:.2f}")
            if big: o += P(f"M{cx-2} 600 q-14 10 -20 24 M{cx+4} 600 q12 12 22 22", fill="none", stroke="#EEE" if kind != "High-tops" else "#2A2B30", stroke_width=2)
        elif kind == "Black trainers":
            o += E(cx, 620, 30, 8, fill="#C9B48A", opacity=f"{n*.6:.2f}") + E(cx - 6, 610, 12, 5, fill="#C9B48A", opacity=f"{n*.4:.2f}", filter=B(d + "b2"))
        elif kind == "Slides and socks":
            o += R(cx - 13, 560, 26, 52, 10, fill="#8A7A5A", opacity=f"{n*.6:.2f}")
            if n > .4: o += C(cx - 4, 606, 4 + n * 3, fill="#C98E6A")
            if big: o += C(cx + 6, 590, 4, fill="#C98E6A")
        elif kind == "Boots":
            o += P(f"M{cx-24} 624 L{cx+32} 624 L{cx+28} {612-n*20} Q{cx} {600-n*24} {cx-20} {606-n*20} Z", fill=MUD, opacity=".75")
        elif kind == "Bunny slippers":
            o += E(cx, 614, 32, 16, fill="#8A8478", opacity=f"{n*.55:.2f}")
            for i in range(int(n * 10)):
                o += P(f"M{cx-24+i*5} 606 l2 -5", fill="none", stroke="#6E6A60", stroke_width=1.4)
            if n > .4: o += E(cx + 10, 600, 18, 5, fill="#F4F0EC")   # floppy ear
        elif kind == "Monster slippers":
            o += E(cx, 616, 30, 13, fill="#3A3F5A", opacity=f"{n*.5:.2f}")
            if n > .4: o += P(f"M{cx+10} 604 q4 10 2 18", fill="none", stroke="#EEE", stroke_width=1.4) + C(cx + 12, 624, 5, fill="#FFFFFF")
    return o


# ================= neglect (rock bottom) =================
import random as _rnd
def bad_mouth(sk, d, bad):
    """Open, grumpy mouth with yellow teeth and two missing."""
    my = 208
    o = P(f"M134 {my-4} Q150 {my-9} 166 {my-4} Q164 {my+12} 150 {my+14} Q136 {my+12} 134 {my-4} Z", fill="#4A1E22")
    o += P(f"M140 {my+8} Q150 {my+13} 160 {my+8} Q150 {my+11} 140 {my+8} Z", fill="#C2566A", opacity=".85")
    yel = mix("#F4F1E6", "#D9B84A", bad)
    for k, x in enumerate((137, 143.5, 150, 156.5)):
        if k in (1, 3):
            continue   # two teeth missing
        o += R(x, my - 5, 6, 7, 1.5, fill=yel)
    o += P(f"M133 {my-5} Q150 {my-11} 167 {my-5}", fill="none", stroke=mix(sk[2], "#6A3A3A", .4), stroke_width=2.4, stroke_linecap="round")
    return o
def neglect_face(W, chinY, cw, sk, d, bad, n_acne=None, n_stubble=None):
    rnd = _rnd.Random(7)
    o = ""
    for sg in (-1, 1):   # dark bags under the eyes
        o += E(150 + sg * 26, 168, 14, 5, fill="#6E5A7E", opacity=f"{.35*bad:.2f}", filter=B(d + "b2"))
    for _ in range(round(16 * bad) if n_acne is None else n_acne):   # acne
        x = 150 + rnd.uniform(-W * .75, W * .75); y = rnd.uniform(110, chinY - 18)
        if abs(x - 150) < 16 and 140 < y < 200:
            continue
        o += C(round(x, 1), round(y, 1), round(rnd.uniform(1.8, 3.2), 1), fill="#D4504C", opacity=".8")
        o += C(round(x - .6, 1), round(y - .7, 1), .8, fill="#FFD9D2", opacity=".8")
    for _ in range(round(90 * bad) if n_stubble is None else n_stubble):   # stubble
        a = rnd.uniform(0, 3.14159); rr = rnd.uniform(.55, 1)
        y = chinY - 30 + rnd.uniform(0, 24); half = (cw + 6) * (1 - max(0, y - (chinY - 18)) / 30)
        x = 150 + rnd.uniform(-half, half)
        o += C(round(x, 1), round(y, 1), .9, fill="#4A3A2C", opacity=".55")
    o += E(150 + W * .62, 118, 3, 4.5, fill="#BFE3F2", opacity=f"{.8*bad:.2f}")   # a bead of sweat
    if bad > .6:
        k = (bad - .6) / .4
        for sg, ex in ((-1, 124), (1, 176)):   # heavy, droopy eyelids (half asleep)
            lid = 144 + 4 * k
            o += P(f"M{ex-16} 146 Q{ex} 132 {ex+16} 146 Q{ex+8} {lid+1} {ex} {lid+2} Q{ex-8} {lid+1} {ex-16} 146 Z", fill=sk[1])
            o += P(f"M{ex-16} 146 Q{ex-8} {lid+1} {ex} {lid+2} Q{ex+8} {lid+1} {ex+16} 146", fill="none", stroke=sk[3], stroke_width=2.2, opacity=".85")
        o += P(f"M162 214 Q165 {226+10*k} 163 {236+16*k}", fill="none", stroke="#CFE6F2", stroke_width=3.2, stroke_linecap="round", opacity=".85")   # drool
        o += C(163, 238 + 16 * k, 3.2, fill="#CFE6F2", opacity=".85")
        for sg in (-1, 1):   # messy, overgrown brows
            for j in range(9):
                x = 150 + sg * (14 + j * 3.4)
                o += P(f"M{x:.1f} {126+j*.2:.1f} l{sg*rnd.uniform(1,4):.1f} {-rnd.uniform(4,8):.1f}", fill="none", stroke="#2A1E14", stroke_width=1.6, stroke_linecap="round", opacity=".8")
    return o
def wild_sides(W, hc, d, bad, f):
    """Bald on top; the side hair grows out and UP in big messy tapered tufts, greying (mad-scientist)."""
    rnd = _rnd.Random(11)
    light = mix(hc[1], "#F2F2F4", .92 * bad)
    mid = mix(hc[2], "#D6D6DA", .85 * bad)
    dark = mix(hc[3], "#A8A8AE", .7 * bad)
    o = ""
    for sg in (-1, 1):
        bx = 150 + sg * (W - 6)
        tufts = []
        for k in range(15):
            ang = -1.75 + k * .1 + rnd.uniform(-.1, .1)   # mostly up and out
            ln = (26 + 70 * bad) * (1.1 - abs(k - 5) / 16) + rnd.uniform(-8, 12)
            y0 = 112 + k * 3.2 + rnd.uniform(-2, 2)
            tufts.append((ln, ang, y0, k))
        for ln, ang, y0, k in sorted(tufts, key=lambda q: -q[0]):
            wdt = 6 + rnd.uniform(0, 4)
            x1 = bx + sg * ln * _m.cos(ang); y1 = y0 + ln * _m.sin(ang)
            bend = rnd.uniform(-.45, .45)
            cx = bx + sg * ln * .55 * _m.cos(ang + bend); cy = y0 + ln * .55 * _m.sin(ang + bend)
            nx = wdt * abs(_m.sin(ang)); ny = wdt * abs(_m.cos(ang))
            col = (light, mid, light, dark)[k % 4]
            o += P(f"M{bx-nx*sg:.1f} {y0-ny:.1f} Q{cx-nx*sg*.4:.1f} {cy-ny*.4:.1f} {x1:.1f} {y1:.1f} Q{cx+nx*sg*.4:.1f} {cy+ny*.4:.1f} {bx+nx*sg:.1f} {y0+ny:.1f} Z", fill=col)
    return o
def flies_and_smell(bad, S, d, n_flies=None, n_smell=None):
    from studio2 import smell_lines
    o = ""
    for k, (x, y) in enumerate([(58, 96), (246, 132), (40, 300), (262, 350), (86, 470), (230, 520), (120, 60), (196, 250), (20, 420), (280, 470)][:round(10 * bad) if n_flies is None else n_flies]):
        o += P(f"M{x-7} {y-5} Q{x-3} {y-13} {x} {y-3} Q{x+3} {y-13} {x+7} {y-5}", fill="#DCE6F0", opacity=".85")
        o += E(x, y, 4.5, 3.5, fill="#1C1C20")
    for k, (x, y) in enumerate([(150 - S - 40, 330), (150 + S + 36, 300), (150 + S + 30, 430)][:round(3 * bad) if n_smell is None else n_smell]):
        o += smell_lines(x, y, 50, 2.2, ".7")
    return o
