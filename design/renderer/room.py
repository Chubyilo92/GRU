"""The room: Sam's home. One-point perspective box, slot-based furniture, mess overlay. viewBox 0 0 600 600."""
import math, re
from gen import el, P, E, C, R, sparkle
from studio import lin, rad, blur, B
from studio2 import mix, avatar

VP = (300, 236)          # vanishing point
BACK = (120, 80, 480, 380)   # back wall rect

def fp(x, z):
    """floor point: x -1..1 across, z 0 (front edge) .. 1 (back wall)"""
    hw = 300 - 120 * z
    return 300 + x * hw, 600 - 220 * z

def sc(z):
    return 1 - .6 * z      # size scale with depth

def box(x0, x1, z0, z1, h, top, front, side, extra=""):
    """furniture block standing on the floor; h in px at the front"""
    a, b = fp(x0, z0), fp(x1, z0)
    c, d = fp(x1, z1), fp(x0, z1)
    hf, hb = h * sc(z0) / sc(0), h * sc(z1) / sc(0)
    hf, hb = h * sc(z0), h * sc(z1)
    o = ""
    # side face (the one facing the centre)
    if (x0 + x1) / 2 < 0:
        o += P(f"M{b[0]} {b[1]} L{c[0]} {c[1]} L{c[0]} {c[1]-hb} L{b[0]} {b[1]-hf} Z", fill=side)
    else:
        o += P(f"M{a[0]} {a[1]} L{d[0]} {d[1]} L{d[0]} {d[1]-hb} L{a[0]} {a[1]-hf} Z", fill=side)
    o += P(f"M{a[0]} {a[1]-hf} L{b[0]} {b[1]-hf} L{c[0]} {c[1]-hb} L{d[0]} {d[1]-hb} Z", fill=top)
    o += P(f"M{a[0]} {a[1]} L{b[0]} {b[1]} L{b[0]} {b[1]-hf} L{a[0]} {a[1]-hf} Z", fill=front)
    return o

def rnd(k):
    return (math.sin(k * 12.9898 + 4.1) * 43758.5453) % 1

def room(s, kind="normal", mess=0.0, gary=None, day=None, scarf=0, mark=None, hide=(), over="", under="", wallc=None):
    """kind: 'bottom' (born here), 'normal' (day 10), 'decorated' (example after weeks of points).
    mess 0..1 is neglect piled on top of whatever is there."""
    d = s
    bot, dec = kind == "bottom", kind == "decorated"
    m = max(mess, 1.0 if bot else 0)
    # what the room looks like on each day 0-10 (day 0 = rock bottom, day 10 = clean and basic)
    if day is not None:
        bot = day == 0
        m = max(mess, (10 - day) / 10)
        st = dict(board=day <= 2, crack=day <= 5, oldframe=day <= 5, poster=day <= 3, bare_wall=4 <= day <= 6, bulb=day <= 5,
                  mattress=day <= 3, box=day <= 4, tv=day >= 7, rug=day >= 6, dead_plant=day <= 6, filth=max(0, (3 - day) / 3))
    else:
        st = dict(board=bot, crack=bot, oldframe=bot, poster=bot, bare_wall=False, bulb=bot, mattress=bot, box=bot, tv=not bot, rug=not bot,
                  dead_plant=bot or m > .5, filth=1.0 if bot else 0.0)
    f_ = st["filth"]
    defs = blur(d + "b2", 2) + blur(d + "b4", 4) + blur(d + "b8", 8) + blur(d + "b14", 14)
    wall = "#E9E4DA" if not dec else "#EDE6DA"
    wall = wallc or wall
    wall = mix(wall, "#A89E78", m * .55)
    back = "#3D4A6E" if dec else wall
    floor_c = mix("#C69B6D", "#7E6A4A", m * .6)
    defs += lin(d + "wallL", (0, mix(wall, "#000000", .12)), (1, wall), x2="1", y2="0")
    defs += lin(d + "wallR", (0, wall), (1, mix(wall, "#000000", .12)), x2="1", y2="0")
    defs += lin(d + "back", (0, mix(back, "#FFFFFF", .06)), (1, mix(back, "#000000", .08)), x2="0", y2="1")
    defs += lin(d + "floor", (0, mix(floor_c, "#000000", .15)), (1, floor_c), x2="0", y2="1")
    defs += rad(d + "light", (0, "#FFF4D6"), (1, "#FFF4D6"), cx="50%", cy="40%", r="60%")
    x0, y0, x1, y1 = BACK
    o = ""
    # ---------- shell ----------
    o += P(f"M0 0 L600 0 L{x1} {y0} L{x0} {y0} Z", fill=mix(wall, "#FFFFFF", .3))                      # ceiling
    o += P(f"M0 0 L{x0} {y0} L{x0} {y1} L0 600 Z", fill=B(d + "wallL"))
    o += P(f"M600 0 L{x1} {y0} L{x1} {y1} L600 600 Z", fill=B(d + "wallR"))
    o += R(x0, y0, x1 - x0, y1 - y0, 0, fill=B(d + "back"))
    o += P(f"M{x0} {y1} L{x1} {y1} L600 600 L0 600 Z", fill=B(d + "floor"))
    for k in range(1, 9):   # floorboards converge on the vanishing point
        xa = x0 + (x1 - x0) * k / 9
        xb = 600 * k / 9
        o += P(f"M{xa:.1f} {y1} L{xb:.1f} 600", fill="none", stroke="#000", stroke_width=1.2, opacity=".12")
    o += P(f"M{x0} {y1} L{x1} {y1}", fill="none", stroke="#000", stroke_width=2, opacity=".15")
    if dec:   # skirting + LED strip
        o += P(f"M{x0} {y0+2} L{x1} {y0+2}", fill="none", stroke="#FFE9B0", stroke_width=4, opacity=".9")
        o += R(x0, y0, x1 - x0, 30, 0, fill="#FFE9B0", opacity=".18", filter=B(d + "b8"))
    if m > .3:   # damp stains and cracks on the walls
        for k in range(round(m * 5)):
            cx, cy = [(150, 120), (430, 110), (60, 200), (540, 240), (300, 96)][k]
            o += E(cx, cy, 30 + rnd(k) * 20, 18 + rnd(k + 1) * 12, fill="#6E6136", opacity=f"{m*.3:.2f}", filter=B(d + "b8"))
        o += P("M455 92 l-8 18 l6 10 l-10 22", fill="none", stroke="#5A5030", stroke_width=2, opacity=f"{m*.6:.2f}")
        o += P(f"M{x0} {y0} l18 4 l-4 12 M{x0} {y0} l4 18 M{x0} {y0} l14 14", fill="none", stroke="#FFFFFF", stroke_width=1, opacity=f"{m*.7:.2f}")   # cobweb
        o += P(f"M{x1} {y0} l-18 4 l4 12 M{x1} {y0} l-4 18 M{x1} {y0} l-14 14", fill="none", stroke="#FFFFFF", stroke_width=1, opacity=f"{m*.7:.2f}")
    o += under   # wallpaper and other wall coverings (previews)
    # ---------- window (back wall) ----------
    wx, wy, ww, wh = 300, 118, 136, 122   # window on the right of the back wall (the scarf hangs on the left)
    o += R(wx - 6, wy - 6, ww + 12, wh + 12, 6, fill="#F7F5F0" if not st["oldframe"] else "#9A9070")
    defs += lin(d + "sky", (0, "#9FD3F5" if not dec else "#2B2F66"), (1, "#E2F3FF" if not dec else "#4A6296"), x2="0", y2="1")
    o += R(wx, wy, ww, wh, 2, fill=B(d + "sky"))
    if dec:
        for k in range(6):
            o += C(wx + 15 + rnd(k) * 100, wy + 12 + rnd(k + 3) * 60, 1.6, fill="#FFFFFF")
        o += C(wx + 100, wy + 30, 12, fill="#FFF3C4")
    else:
        o += E(wx + 40, wy + 80, 30, 10, fill="#FFFFFF", opacity=".8") + E(wx + 64, wy + 74, 24, 9, fill="#FFFFFF", opacity=".8")
    o += P(f"M{wx+ww/2} {wy} L{wx+ww/2} {wy+wh} M{wx} {wy+wh/2} L{wx+ww} {wy+wh/2}", fill="none", stroke="#F7F5F0" if not st["oldframe"] else "#9A9070", stroke_width=6)
    if m > .2:   # grime on the glass
        o += R(wx, wy, ww, wh, 2, fill="#7A6A3A", opacity=f"{m*.45:.2f}")
    if st["crack"]:      # cracked pane
        o += P(f"M{wx+20} {wy+10} l14 22 l-6 14 l18 20 M{wx+34} {wy+32} l16 -8", fill="none", stroke="#FFFFFF", stroke_width=1.6)
    if st["board"]:      # a board nailed across
        o += P(f"M{wx-14} {wy+wh-30} L{wx+ww+14} {wy+30} L{wx+ww+16} {wy+48} L{wx-12} {wy+wh-12} Z", fill="#8A6A40")
        o += C(wx - 4, wy + wh - 20, 2.5, fill="#444") + C(wx + ww + 4, wy + 40, 2.5, fill="#444")
    if dec:      # curtains
        for sg, cx in ((-1, wx - 6), (1, wx + ww + 6)):
            o += P(f"M{cx-sg*2} {wy-14} Q{cx+sg*18} {wy+60} {cx+sg*6} {wy+wh+24} L{cx-sg*22} {wy+wh+24} Q{cx-sg*14} {wy+60} {cx-sg*22} {wy-14} Z", fill="#E8C07A")
        o += R(wx - 30, wy - 18, ww + 60, 6, 3, fill="#B8954E")
    # ---------- wall art slot ----------
    if "print" in hide:
        pass
    elif dec:   # a small gallery of framed prints on the right wall (the scarf is the only Grumani mark in the room)
        g = ""
        for k, (px, py, w_, h_, col) in enumerate(((496, 128, 40, 54, "#F2C14E"), (544, 136, 34, 44, "#7FD39B"), (500, 196, 34, 44, "#78B8F0"), (542, 192, 40, 54, "#E8836B"))):
            g += R(px, py, w_, h_, 2, fill="#2E2E33") + R(px + 3, py + 3, w_ - 6, h_ - 6, 1, fill=col)
        o += '<g transform="matrix(1,-0.6,0,1,0,0) translate(0 300)">' + g + "</g>"
    elif st["bare_wall"]:   # poster gone: a paler patch and an empty pin
        o += '<g transform="matrix(1,-0.6,0,1,0,0) translate(0 300)">' + R(500, 150, 54, 78, 2, fill="#FFFFFF", opacity=".14") + C(502, 156, 2.4, fill="#777") + "</g>"
    elif st["poster"]:  # torn poster hanging off one pin
        o += ('<g transform="matrix(1,-0.6,0,1,0,0) translate(0 300)">' + P("M500 152 L552 148 L556 214 L516 220 Z", fill="#D8CDB0", opacity=".95")
              + P("M516 220 L506 204 L512 192 L502 178", fill="none", stroke="#BDB090", stroke_width=2) + C(502, 154, 3, fill="#C0392B") + "</g>")
    else:      # one simple framed print, on the right wall
        o += ('<g transform="matrix(1,-0.6,0,1,0,0) translate(0 300)">' + R(500, 150, 54, 78, 3, fill="#2E2E33") + R(505, 155, 44, 68, 1, fill="#F4EFE6")
              + C(527, 182, 12, fill="#F2B84B") + P("M508 216 L522 198 L534 208 L546 194 L546 220 L508 220 Z", fill="#7FA88A") + "</g>")
    # ---------- the Grumani scarf: always there, hung in a soft arc on the back wall above the head of the bed (decided 13 Dec) ----------
    if mark is None:
        o += grumani_scarf(d, m, scarf)
    else:
        import marks
        o += marks.mark(d, mark, m)
    # ---------- ceiling light ----------
    if st["bulb"]:
        o += P("M300 0 L300 40", fill="none", stroke="#333", stroke_width=2) + C(300, 48, 9, fill="#E8E2B0", opacity=".7")
    else:
        o += E(300, 18, 46, 10, fill="#F5F2EA") + E(300, 120, 260, 170, fill=B(d + "light"), opacity=".22" if not dec else ".08", filter=B(d + "b14"))
    # ---------- rug ----------
    if "rug" in hide:
        pass
    elif dec:
        rx, ry = fp(0, .42)
        o += E(rx, ry, 150, 36, fill="#E7B7C8") + E(rx, ry, 120, 26, fill="none", stroke="#C98AA2", stroke_width=4)
    elif st["rug"]:
        rx, ry = fp(0, .42)
        o += E(rx, ry, 110, 26, fill=mix("#B9BFC9", "#7A6A3A", m * .7))
    # ---------- bed (left, against back wall) ----------
    if "bed" in hide:
        pass
    elif st["mattress"]:   # bare stained mattress on the floor
        o += box(-.98, -.5, .62, .98, 24, "#CFC6A0", "#B8AE88", "#A89E78")
        bx, by = fp(-.74, .8)
        o += E(bx, by - 12, 34, 9, fill="#8E7A3A", opacity=".55") + E(bx + 20, by - 6, 18, 6, fill="#7A6A30", opacity=".5")
    else:
        o += box(-.98, -.5, .55, .98, 44, "#8A6A4A", "#6E5236", "#5E452C")
        o += box(-.97, -.51, .56, .97, 62, "#F7F5F0" if not dec else "#F3F1EC", "#E6E3DC", "#DAD6CE")
        duvet = "#9AA3B2" if not dec else "#6C7FD6"
        if m > .2:
            duvet = mix(duvet, "#7A6A3A", m * .6)
        a, b2, c, d2 = fp(-.97, .55), fp(-.51, .55), fp(-.51, .82), fp(-.97, .82)
        h0, h1 = 62 * sc(.55), 62 * sc(.82)
        o += P(f"M{a[0]} {a[1]-h0+2} L{b2[0]} {b2[1]-h0+2} L{c[0]} {c[1]-h1} L{d2[0]} {d2[1]-h1} Z", fill=duvet)
        o += P(f"M{a[0]} {a[1]-h0+2} L{b2[0]} {b2[1]-h0+2} L{b2[0]} {b2[1]-h0+16} L{a[0]} {a[1]-h0+16} Z", fill=mix(duvet, "#000000", .15))
        px, py = fp(-.74, .9)
        o += E(px, py - 62 * sc(.9) - 4, 40, 9, fill="#FFFFFF")
        if m > .4:   # unmade: duvet thrown half off
            o += P(f"M{b2[0]-10} {b2[1]-h0+4} Q{b2[0]+18} {b2[1]-10} {b2[0]+4} {b2[1]+8} L{b2[0]-30} {b2[1]+4} Z", fill=duvet)
    # ---------- desk / TV (right, against back wall) ----------
    if "desk" in hide:
        pass
    elif st["box"]:   # a cardboard box as a table, old phone on it
        o += box(.55, .85, .78, .98, 34, "#C9A46A", "#B08A50", "#9C7A44")
        tx, ty = fp(.7, .88)
        o += R(tx - 10, ty - 40, 20, 8, 2, fill="#333")
    else:
        o += box(.5, .96, .8, .99, 52, "#E7E2D8" if not dec else "#2E2E36", "#D2CCC0" if not dec else "#232329", "#C2BCB0" if not dec else "#1B1B20")
        tx, ty = fp(.73, .9)
        tvw = 70 if dec else 44
        if (st["tv"] or dec) and "tv" not in hide:
            o += R(tx - tvw / 2, ty - 52 * sc(.9) - 50, tvw, 44, 3, fill="#1A1A1E")
        if dec and "tv" not in hide:
            o += R(tx - tvw / 2 + 4, ty - 52 * sc(.9) - 46, tvw - 8, 36, 2, fill="#5E7BEA", opacity=".85")
            o += C(tx, ty - 52 * sc(.9) - 28, 8, fill="#FFFFFF", opacity=".7")   # a game on screen
        if (st["tv"] or dec) and "tv" not in hide:
            o += R(tx - 3, ty - 52 * sc(.9) - 8, 6, 8, 0, fill="#1A1A1E")
    # ---------- plant (front right) ----------
    px, py = fp(.9, .3)
    _pl = P(f"M{px-18} {py-34} L{px+18} {py-34} L{px+13} {py} L{px-13} {py} Z", fill="#D86F4A" if not st["dead_plant"] else "#8A6A50")
    if st["dead_plant"]:   # dead and drooping
        for k in range(4):
            _pl += P(f"M{px} {py-34} Q{px-20+k*12} {py-60} {px-28+k*18} {py-30}", fill="none", stroke="#8A6A3A", stroke_width=3, stroke_linecap="round")
    else:
        lf = "#4E9A5A"
        for k in range(6 if dec else 4):
            ang = -2.6 + k * (2.2 / (5 if dec else 3))
            ex, ey = px + math.cos(ang) * 40, py - 34 + math.sin(ang) * 50
            _pl += P(f"M{px} {py-34} Q{(px+ex)/2-6} {(py-34+ey)/2} {ex:.0f} {ey:.0f} Q{(px+ex)/2+8} {(py-34+ey)/2+6} {px} {py-34} Z", fill=lf)
    if "plant" not in hide:
        o += _pl
    # ---------- decorated extras: gaming chair, string lights, beanbag ----------
    if dec:
        cx, cy = fp(.45, .62)
        o += box(.36, .56, .56, .7, 26, "#C8323C", "#A3252E", "#8E1F27")
        o += R(cx - 22, cy - 92, 44, 60, 14, fill="#C8323C") + R(cx - 14, cy - 84, 28, 40, 10, fill="#1A1A1E")
        for k in range(10):
            lx = 130 + k * 36
            o += C(lx, 96 + (6 if k % 2 else 0), 4, fill=["#FFE680", "#FF9ED9", "#9EE7FF"][k % 3]) + C(lx, 96 + (6 if k % 2 else 0), 9, fill="#FFE680", opacity=".25", filter=B(d + "b4"))
        o += P("M130 96 Q166 108 202 96 Q238 108 274 96 Q310 108 346 96 Q382 108 418 96 Q454 108 470 96", fill="none", stroke="#555", stroke_width=1)
        bx, by = fp(-.55, .25)
        o += E(bx, by - 22, 50, 34, fill="#F2C14E") + E(bx - 10, by - 34, 22, 10, fill="#FFFFFF", opacity=".3", filter=B(d + "b4"))
    # ---------- day 0 filth: mould, stains, bin bags, mouldy plates, a mouse ----------
    if f_:
        for k, (cx, cy, rx_, ry_) in enumerate(((20, 40, 70, 50), (580, 60, 60, 70), (300, 6, 120, 18), (40, 560, 60, 40), (565, 420, 40, 80), (128, 360, 30, 22), (470, 368, 34, 20))):
            o += E(cx, cy, rx_, ry_, fill="#2F3A22", opacity=f"{.55*f_:.2f}", filter=B(d + "b8"))   # black mould
            for j in range(5):
                o += C(cx + (rnd(k * 9 + j) - .5) * rx_ * 1.4, cy + (rnd(k * 7 + j + 3) - .5) * ry_ * 1.2, 2 + rnd(j + k) * 4, fill="#1E2616", opacity=f"{.7*f_:.2f}")
        for k in range(3):   # peeling wallpaper strips
            px_, py_ = [(60, 150), (540, 170), (210, 92)][k]
            o += P(f"M{px_} {py_} l12 0 l-4 46 q-6 10 -14 4 Z", fill="#D8CFAE", opacity=f"{.9*f_:.2f}") + P(f"M{px_} {py_} l12 0", fill="none", stroke="#8E8566", stroke_width=2, opacity=f"{f_:.2f}")
        for k in range(5):   # sticky stains on the floor
            X, Y = fp(-.7 + k * .35, .15 + rnd(k + 40) * .55)
            o += E(X, Y, 36 * sc(.4), 10, fill="#4A3A1E", opacity=f"{.45*f_:.2f}", filter=B(d + "b2"))
        bx, by = fp(-.78, .2)   # bin bags piled in the front-left corner
        for k, (dx, dy, r1, r2) in enumerate(((0, 0, 34, 28), (40, 8, 30, 26), (18, -26, 28, 24))):
            o += E(bx + dx, by + dy - r2, r1, r2, fill="#24262B", opacity=f"{min(1, f_*1.5):.2f}") + E(bx + dx - 8, by + dy - r2 - 10, 9, 5, fill="#FFFFFF", opacity=f"{.18*f_:.2f}")
        for k in range(3):   # dirty plates with mould
            X, Y = fp(-.3 + k * .32, .62 + k * .05)
            o += E(X, Y - 4, 20 * sc(.6), 7, fill="#EDE9DD", opacity=f"{f_:.2f}") + E(X, Y - 5, 11 * sc(.6), 4, fill="#7E9A3A", opacity=f"{f_:.2f}")
        X, Y = fp(.25, .18)   # a mouse
        o += f'<g opacity="{f_:.2f}">' + E(X, Y - 8, 14, 9, fill="#6E6A66") + C(X + 13, Y - 13, 6, fill="#6E6A66") + C(X + 11, Y - 19, 4, fill="#9C8A86") + C(X + 16, Y - 14, 1.3, fill="#111") + P(f"M{X-14} {Y-6} q-16 4 -22 -6", fill="none", stroke="#6E6A66", stroke_width=2, stroke_linecap="round") + "</g>"
    # ---------- the mess ----------
    rubbish = []
    n = round(m * 18 + f_ * 16)
    for k in range(n):
        x = -.85 + rnd(k + 10) * 1.7
        z = .1 + rnd(k + 20) * .75
        if -.25 < x < .25 and z < .45:
            x += .6 if x > 0 else -.6   # keep Gary's spot clear
        rubbish.append((z, x, k))
    for z, x, k in sorted(rubbish, reverse=True):
        X, Y = fp(x, z)
        s_ = sc(z) * 1.7
        t = k % 4
        if t == 0:   # pizza box
            o += P(f"M{X-26*s_} {Y} L{X+26*s_} {Y} L{X+20*s_} {Y-10*s_} L{X-32*s_} {Y-10*s_} Z", fill="#D9B57A")
            o += C(X - 6 * s_, Y - 6 * s_, 3 * s_, fill="#C0392B")
        elif t == 1:  # crushed can
            o += R(X - 5 * s_, Y - 14 * s_, 10 * s_, 14 * s_, 2, fill=["#C8323C", "#3A7BD5", "#4E9A5A"][k % 3])
        elif t == 2:  # pile of clothes
            o += E(X, Y - 6 * s_, 24 * s_, 10 * s_, fill=["#6C7FD6", "#B9BFC9", "#2A2B30"][k % 3]) + E(X + 8 * s_, Y - 12 * s_, 14 * s_, 7 * s_, fill="#E6E3DC")
        else:        # banana peel / crisp packet
            o += P(f"M{X-12*s_} {Y} Q{X} {Y-16*s_} {X+12*s_} {Y} Q{X} {Y-6*s_} {X-12*s_} {Y} Z", fill="#E2C44A")
    if m > .5:   # overflowing bin by the desk
        bx, by = fp(.42, .9)
        o += P(f"M{bx-14} {by-34} L{bx+14} {by-34} L{bx+11} {by} L{bx-11} {by} Z", fill="#6A6A70")
        o += E(bx, by - 36, 18, 8, fill="#D9B57A") + E(bx + 10, by - 40, 8, 6, fill="#B9BFC9")
    for k in range(round(m * 8 + f_ * 8)):   # flies and smell
        fx, fy = 60 + rnd(k + 70) * 480, 140 + rnd(k + 80) * 320
        o += E(fx, fy, 3, 2.2, fill="#222") + E(fx - 2, fy - 3, 3, 2, fill="#FFFFFF", opacity=".7") + E(fx + 2, fy - 3, 3, 2, fill="#FFFFFF", opacity=".7")
    for k in range(round(m * 4)):
        sx = [90, 520, 200, 420][k]
        o += P(f"M{sx} 520 q10 -14 0 -28 q-10 -14 0 -28 q10 -14 0 -28", fill="none", stroke="#9CC23A", stroke_width=4, stroke_linecap="round", opacity=f"{.4+m*.4:.2f}")
    if m > .2:
        o += R(0, 0, 600, 600, 0, fill="#6E6136", opacity=f"{m*.12 + f_*.06:.2f}")    # dingy light
    o += over   # room pieces drawn by pieces.py (previews)
    # ---------- Gary ----------
    if gary is not None:
        g_, lvl = gary
        inner, gdefs = avatar(g_, lvl, d + "g")
        inner = re.sub(r'^<rect[^>]*></rect>', '', inner)   # drop the studio background
        defs += gdefs
        gx, gy = fp(0, .26)
        scl = .44
        o += f'<g transform="translate({gx - 150*scl:.1f} {gy - 622*scl:.1f}) scale({scl})">{inner}</g>'
    if dec and not m:
        for k in range(5):
            o += sparkle([110, 500, 80, 520, 300][k], [300, 280, 470, 480, 60][k], 7, "#FFE680" if k % 2 else "#FFFFFF")
    return o, defs

# Scarf colours (proposal 13 Dec): 12 for points, 8 Premium. (name, scarf, edge stripes, "GR", "UMANI", premium)
SCARVES = [
    ("Black and lime", "#141414", "#B8E62E", "#B8E62E", "#FFFFFF", 0),
    ("Red and white", "#C8102E", "#FFFFFF", "#FFFFFF", "#FFFFFF", 0),
    ("Blue and white", "#1D4FA8", "#FFFFFF", "#FFFFFF", "#FFFFFF", 0),
    ("Navy and yellow", "#16223F", "#F2C230", "#F2C230", "#FFFFFF", 0),
    ("Green and white", "#1F7A3E", "#FFFFFF", "#FFFFFF", "#FFFFFF", 0),
    ("Sky blue and white", "#6CB4E4", "#FFFFFF", "#FFFFFF", "#16223F", 0),
    ("Claret and blue", "#7A1E34", "#8FC6EA", "#8FC6EA", "#FFFFFF", 0),
    ("Orange and black", "#F07A1A", "#141414", "#141414", "#141414", 0),
    ("Yellow and black", "#F2C230", "#141414", "#141414", "#141414", 0),
    ("Pink and white", "#EE7FA8", "#FFFFFF", "#FFFFFF", "#FFFFFF", 0),
    ("Grey and white", "#6E7178", "#FFFFFF", "#FFFFFF", "#FFFFFF", 0),
    ("White and black", "#F4F2EC", "#141414", "#141414", "#141414", 0),
    ("Gold", "#C9A227", "#FFF1B8", "#141414", "#141414", 1),
    ("Silver", "#B8BCC4", "#FFFFFF", "#141414", "#141414", 1),
    ("Black and gold", "#141414", "#D4AF37", "#D4AF37", "#D4AF37", 1),
    ("Neon green", "#39FF6A", "#141414", "#141414", "#141414", 1),
    ("Velvet red and gold", "#8E0F1F", "#D4AF37", "#D4AF37", "#D4AF37", 1),
    ("Royal blue and gold", "#1C2F8C", "#D4AF37", "#D4AF37", "#D4AF37", 1),
    ("Camo", "#5A6B3A", "#2F3A1E", "#E8E2C8", "#E8E2C8", 1),
    ("Diamond white", "#EEF2F6", "#9FB4C8", "#5C7A96", "#5C7A96", 1),
]

def grumani_scarf(d, m=0.0, c=0):
    """A football-style scarf pinned at both ends: black, lime stripes along the edges, GRUMANI knitted in, fringed ends hanging down.
    Symmetrical; on bad days it is grimy (never crooked)."""
    import math as _m
    L, Rr, top, sag, wdt = 140, 276, 262, 22, 26
    _, base, edge, c1, c2, prem = SCARVES[c]
    mid = (L + Rr) / 2
    def q(t, off=0.0):   # point on the arc (quadratic), offset along the normal
        x = (1 - t) ** 2 * L + 2 * (1 - t) * t * mid + t * t * Rr
        y = (1 - t) ** 2 * top + 2 * (1 - t) * t * (top + sag * 2) + t * t * top
        dx = 2 * (1 - t) * (mid - L) + 2 * t * (Rr - mid)
        dy = 2 * (1 - t) * (sag * 2) + 2 * t * (-sag * 2)
        n = _m.hypot(dx, dy)
        return x - dy / n * off, y + dx / n * off, _m.degrees(_m.atan2(dy, dx))
    def band(off0, off1, steps=40):
        pts = [q(k / steps, off0)[:2] for k in range(steps + 1)] + [q(1 - k / steps, off1)[:2] for k in range(steps + 1)]
        return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + " Z"
    o = f'<path d="{band(-wdt/2, wdt/2)}" fill="#000" opacity=".16" transform="translate(2 5)" filter="url(#{d}b2)"/>'
    o += f'<path d="{band(-wdt/2, wdt/2)}" fill="{base}"/>'
    o += f'<path d="{band(-wdt/2+2.5, -wdt/2+5)}" fill="{edge}"/><path d="{band(wdt/2-5, wdt/2-2.5)}" fill="{edge}"/>'
    word = [("G", c1), ("R", c1), ("U", c2), ("M", c2), ("A", c2), ("N", c2), ("I", c2)]
    samples = [q(k / 400)[:2] for k in range(401)]   # place letters by distance along the arc, so the spacing is even
    acc = [0.0]
    for k in range(1, 401):
        acc.append(acc[-1] + _m.hypot(samples[k][0] - samples[k - 1][0], samples[k][1] - samples[k - 1][1]))
    widths = {"G": 13, "R": 12, "U": 12, "M": 15, "A": 12, "N": 12, "I": 6}
    gap = 2.2
    total = sum(widths[c] for c, _ in word) + gap * (len(word) - 1)
    pos = acc[-1] / 2 - total / 2
    for k, (ch, col) in enumerate(word):
        centre = pos + widths[ch] / 2
        pos += widths[ch] + gap
        idx = min(range(401), key=lambda i: abs(acc[i] - centre))
        x, y, ang = q(idx / 400)
        o += f'<text x="{x:.1f}" y="{y:.1f}" transform="rotate({ang:.1f} {x:.1f} {y:.1f})" font-family="Archivo Black" font-size="15" text-anchor="middle" dy="5.3" fill="{col}">{ch}</text>'
    for x in (L, Rr):   # hanging ends, folded over the pins
        x0 = x - wdt / 2
        o += f'<rect x="{x0}" y="{top-6}" width="{wdt}" height="70" rx="3" fill="{base}"/>'
        for k, (yy, hh, col) in enumerate(((top + 16, 5, edge), (top + 27, 7, c2 if c2 != base else edge), (top + 40, 5, edge))):
            o += f'<rect x="{x0}" y="{yy}" width="{wdt}" height="{hh}" fill="{col}"/>'
        o += f'<rect x="{x0}" y="{top-6}" width="{wdt}" height="6" rx="3" fill="#000" opacity=".25"/>'
        for f in range(8):   # fringe
            fx = x0 + 2 + f * (wdt - 4) / 7
            o += f'<path d="M{fx:.1f} {top+63} l{(f-3.5)*.35:.1f} 12" stroke="{base}" stroke-width="2.2" stroke-linecap="round"/>'
        o += f'<circle cx="{x}" cy="{top-1}" r="2.6" fill="#9A9AA2"/>'   # pin
    o += f'<path d="{band(-wdt/2, wdt/2)}" fill="none" stroke="#FFFFFF" stroke-opacity=".06" stroke-width="1"/>'
    if prem:   # Premium: a soft sheen along the scarf
        o += f'<path d="{band(-wdt/2+1, -wdt/2+4)}" fill="#FFFFFF" opacity=".28"/>'
    if m > .05:   # grime
        o += f'<path d="{band(-wdt/2, wdt/2)}" fill="#6E5A2E" opacity="{m*.42:.2f}"/>'
        for x in (L, Rr):
            o += f'<rect x="{x-wdt/2}" y="{top-6}" width="{wdt}" height="70" fill="#6E5A2E" opacity="{m*.42:.2f}"/>'
        o += f'<ellipse cx="{mid-24}" cy="{top+sag+8}" rx="14" ry="6" fill="#4A3A1E" opacity="{m*.4:.2f}"/>'
    return o

def svg(inner, defs, label, w=360):
    return (f'<svg viewBox="0 0 600 600" width="{w}" height="{w}" role="img" aria-label="{label}" style="display:block;border-radius:18px">'
            + el("defs", {}, defs) + inner + "</svg>")
