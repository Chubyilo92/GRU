"""Step 1: base bodies (male / female / neither) x 8 skin tones, neutral outfit, day 0."""
from gen import el, P, E, C, R
from studio import lin, rad, blur, B
from studio2 import mix

TONES = [
    ("Porcelain", ["#FBE3D2", "#F2CBB3", "#D9A88C", "#BE8A70"]),
    ("Fair",      ["#F6D2B6", "#EBB898", "#CF9677", "#B47A5E"]),
    ("Light",     ["#F0C39E", "#E2A981", "#C58761", "#A86B4A"]),
    ("Medium",    ["#E3AE84", "#D1966A", "#B2774E", "#925C38"]),
    ("Tan",       ["#CFA071", "#BB8758", "#9A6A40", "#7D532F"]),
    ("Brown",     ["#B07A52", "#9A653F", "#7C4E2D", "#5F3A20"]),
    ("Dark",      ["#8A5A3A", "#74482C", "#5A351E", "#432614"]),
    ("Deep",      ["#6A432B", "#563420", "#412617", "#2E190E"]),
]

def base(g, ti, s):
    sk = TONES[ti][1]
    dark = ti >= 5
    hl = mix(sk[0], "#FFE2C0", .55) if dark else "#FFFFFF"
    hl_op = ".45" if dark else ".3"
    blush = "#B0503A" if dark else "#F08A7E"
    d = s
    f, n = g == "f", g == "n"
    defs = blur(d + "b2", 2) + blur(d + "b4", 4) + blur(d + "b8", 8)
    defs += rad(d + "skin", (0, sk[0]), (.6, sk[1]), (1, sk[2]), cx="40%", cy="34%", r="72%")
    defs += lin(d + "skinL", (0, sk[1]), (1, sk[2]), x2="1", y2="0")
    defs += lin(d + "tee", (0, "#E9EBEF"), (1, "#C9CDD4"), x2="1", y2="1")
    defs += lin(d + "jog", (0, "#8E939C"), (.5, "#777C85"), (1, "#5F646C"), x2="1", y2="0")
    defs += lin(d + "shoe", (0, "#FFFFFF"), (1, "#D5D8DD"))
    defs += lin(d + "hair", (0, "#5A4232"), (.4, "#3A2A1F"), (1, "#1E150F"))
    defs += rad(d + "iris", (0, "#9A6A3E"), (.55, "#5A3517"), (1, "#24130A"), cx="40%", cy="35%", r="65%")
    defs += lin(d + "bg", (0, "#D9DCE2"), (.62, "#AEB2BB"), (.62, "#C3C6CD"), (1, "#9EA2AA"))
    o = R(0, 0, 300, 640, 0, fill=B(d + "bg"))
    o += E(150, 622, 92, 12, fill="#000", opacity=".28", filter=B(d + "b8"))
    S = 50 if g == "m" else (44 if f else 47)     # shoulders
    Hh = 46 if g == "m" else (50 if f else 47)    # hips
    # shoes
    for cx in (118, 182):
        o += E(cx, 624, 32, 9, fill="#AEB2BA") + E(cx, 614, 30, 14, fill=B(d + "shoe"))
        o += P(f"M{cx-28} 620 Q{cx} 630 {cx+28} 620", fill="none", stroke="#C4C8CF", stroke_width=3)
        o += E(cx - 8, 608, 11, 5, fill="#FFFFFF")
    # joggers: tapered with cuffs
    o += P(f"M{150-Hh} 392 Q{150-Hh-4} 470 {150-Hh+8} 560 L{150-Hh+12} 590 L148 590 L149 452 L151 452 L152 590 "
           f"L{150+Hh-12} 590 L{150+Hh-8} 560 Q{150+Hh+4} 470 {150+Hh} 392 Z", fill=B(d + "jog"))
    o += R(150 - Hh + 10, 586, Hh - 12, 18, 6, fill="#5F646C") + R(152, 586, Hh - 12, 18, 6, fill="#5F646C")
    o += E(150 - Hh / 2, 470, 10, 40, fill="#FFFFFF", opacity=".18", filter=B(d + "b8"))
    o += P("M150 452 L150 584", fill="none", stroke="#5A5F67", stroke_width=2.5, opacity=".7")
    o += P(f"M{150-Hh+2} 400 L{150+Hh-2} 400", fill="none", stroke="#5F646C", stroke_width=6)
    # arms (skin) behind the tee sleeves
    for sg in (-1, 1):
        o_ = 150 + sg * (S + 16)
        i_ = 150 + sg * (S + 1)
        o += P(f"M{o_} 296 Q{o_+sg*3} 350 {o_-sg*1} 398 L{i_+sg*5} 398 Q{i_+sg*1} 350 {i_} 300 Z", fill=B(d + "skinL"))
        o += E(150 + sg * (S + 9), 408, 9, 14, fill=sk[1])
        o += P(f"M{150+sg*(S+4)} 414 L{150+sg*(S+4)} 421 M{150+sg*(S+9)} 416 L{150+sg*(S+9)} 423", fill="none", stroke=sk[2], stroke_width=2, stroke_linecap="round")
    # tee
    waist = S - (6 if f else 2)
    o += P(f"M{150-S} 266 Q150 254 {150+S} 266 L{150+waist+4} 396 Q150 406 {150-waist-4} 396 Z", fill=B(d + "tee"))
    for sg in (-1, 1):
        x = 150 + sg * S
        o += P(f"M{x-sg*4} 264 Q{x+sg*16} 270 {x+sg*20} 304 L{x-sg*2} 308 Q{x-sg*6} 286 {x-sg*12} 274 Z", fill=B(d + "tee"))
    o += P("M130 262 Q150 276 170 262", fill="none", stroke="#B9BDC4", stroke_width=4)
    o += E(132, 320, 12, 36, fill="#FFFFFF", opacity=".35", filter=B(d + "b8"))
    o += E(172, 340, 10, 40, fill="#9EA3AB", opacity=".35", filter=B(d + "b8"))
    if f:
        o += P(f"M{150-26} 300 Q150 318 {150+26} 300", fill="none", stroke="#B9BDC4", stroke_width=2, opacity=".7")
    # ---- head ----
    W = 60 if g == "m" else (57 if f else 58)
    chinY = 230
    cw = 13 if g == "m" else 10
    h = P("M137 222 L137 264 Q150 272 163 264 L163 222 Z", fill=B(d + "skinL"))
    h += E(150, 236, 20, 10, fill=sk[3], opacity=".3", filter=B(d + "b4"))
    for sg in (-1, 1):
        x = 150 + sg * (W + 1)
        h += E(x, 156, 10, 16, fill=sk[1]) + P(f"M{x-sg} 148 Q{x+sg*4} 156 {x} 166", fill="none", stroke=sk[2], stroke_width=2.2, stroke_linecap="round")
    face = (f"M{150-W} 140 C{150-W} 86 {150-W*.5} 68 150 68 C{150+W*.5} 68 {150+W} 86 {150+W} 140 "
            f"C{150+W} 176 {150+cw+18} {chinY-16} 150 {chinY} C{150-cw-18} {chinY-16} {150-W} 176 {150-W} 140 Z")
    h += P(face, fill=B(d + "skin"))
    h += P(f"M{150+W-14} 120 Q{150+W-2} 170 {150+cw+20} {chinY-14} Q{150+W-8} 172 {150+W-18} 128 Z", fill=sk[3], opacity=".35", filter=B(d + "b8"))
    h += E(124, 104, 26, 14, fill=hl, opacity=hl_op, filter=B(d + "b8"))
    h += E(150 - W * .55, 184, 15, 9, fill=blush, opacity=".3", filter=B(d + "b4"))
    h += E(150 + W * .55, 184, 15, 9, fill=blush, opacity=".3", filter=B(d + "b4"))
    for cx, sg in ((124, -1), (176, 1)):
        cy = 152
        if sg < 0:
            eye = f"M{cx-18} {cy} C{cx-10} {cy-14} {cx+10} {cy-14} {cx+18} {cy-2} C{cx+10} {cy+10} {cx-10} {cy+10} {cx-18} {cy} Z"
            tl = f"M{cx-18} {cy} C{cx-10} {cy-14} {cx+10} {cy-14} {cx+18} {cy-2}"
        else:
            eye = f"M{cx+18} {cy} C{cx+10} {cy-14} {cx-10} {cy-14} {cx-18} {cy-2} C{cx-10} {cy+10} {cx+10} {cy+10} {cx+18} {cy} Z"
            tl = f"M{cx+18} {cy} C{cx+10} {cy-14} {cx-10} {cy-14} {cx-18} {cy-2}"
        h += P(eye, fill="#FBFAF7")
        h += C(cx, cy - 1, 9.5, fill=B(d + "iris")) + C(cx, cy - 1, 4.6, fill="#0D0705")
        h += C(cx + 3, cy - 5, 3, fill="#FFFFFF") + C(cx - 3, cy + 3, 1.3, fill="#FFFFFF", opacity=".8")
        h += P(tl, fill="none", stroke="#1F130B", stroke_width=4 if f else 3.4, stroke_linecap="round")
        if f:
            wx = cx + sg * 18
            h += P(f"M{wx} {cy-2 if sg>0 else cy} l{sg*7} -5", fill="none", stroke="#1F130B", stroke_width=3, stroke_linecap="round")
        h += P(f"M{cx-15} {cy-16} Q{cx} {cy-24} {cx+15} {cy-17}", fill="none", stroke=sk[3], stroke_width=1.4, opacity=".55")
    bw = 4 if g == "m" else 3
    h += P(f"M104 130 Q122 118 142 126 L142 {126+bw} Q122 {118+bw} 104 {130+bw} Z", fill="#2E2118")
    h += P(f"M158 126 Q178 118 196 130 L196 {130+bw} Q178 {118+bw} 158 {126+bw} Z", fill="#2E2118")
    h += P("M156 150 Q160 176 158 186", fill="none", stroke=sk[3], stroke_width=2, opacity=".35", filter=B(d + "b2"))
    h += E(150, 186, 9, 6, fill=sk[1]) + E(150, 183, 4, 3, fill=hl, opacity=".35", filter=B(d + "b2"))
    h += E(144, 189, 2.6, 1.7, fill=sk[3], opacity=".7") + E(156, 189, 2.6, 1.7, fill=sk[3], opacity=".7")
    lip = mix(sk[2], "#C8606A", .45 if f else .25)
    my = 206
    h += P(f"M134 {my} Q142 {my-6} 150 {my-3} Q158 {my-6} 166 {my} Q150 {my+3} 134 {my} Z", fill=lip)
    h += P(f"M135 {my} Q150 {my+12} 165 {my} Q150 {my+4} 135 {my} Z", fill=mix(lip, sk[1], .3))
    h += P(f"M132 {my-2} Q134 {my+1} 136 {my}  M168 {my-2} Q166 {my+1} 164 {my}", fill="none", stroke=sk[3], stroke_width=1.4, opacity=".5")
    h += E(150, my + 6, 6, 2.2, fill="#FFFFFF", opacity=".3", filter=B(d + "b2"))
    # short neutral crop (placeholder until hair parts exist)
    h += P(f"M{150-W-2} 142 Q{150-W-6} 70 150 60 Q{150+W+6} 70 {150+W+2} 142 Q{150+W-6} 112 {150+W-16} 104 "
           f"Q176 92 150 94 Q124 92 {150-W+16} 104 Q{150-W+6} 112 {150-W-2} 142 Z", fill=B(d + "hair"))
    h += P("M118 76 Q136 66 156 66", fill="none", stroke="#7A5E4C", stroke_width=2.6, stroke_linecap="round", opacity=".8")
    h += E(150, 108, 44, 8, fill="#1E150F", opacity=".2", filter=B(d + "b8"))
    o += h
    return o, defs

def svg(inner, defs, label, w=120):
    hgt = round(w * 640 / 300)
    return (f'<svg viewBox="0 0 300 640" width="{w}" height="{hgt}" role="img" aria-label="{label}" style="display:block;border-radius:14px">'
            + el("defs", {}, defs) + inner + "</svg>")

if __name__ == "__main__":
    import subprocess
    from PIL import Image
    W = Image.new("RGB", (8 * 150, 3 * 320), "white")
    for r, g in enumerate("mfn"):
        for i in range(8):
            inner, defs = base(g, i, f"q{r}{i}")
            s = svg(inner, defs, "x", 300).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
            open("/tmp/q.svg", "w").write(s)
            subprocess.run(["rsvg-convert", "-w", "150", "-h", "320", "/tmp/q.svg", "-o", "/tmp/q.png"], check=True)
            W.paste(Image.open("/tmp/q.png"), (i * 150, r * 320))
    W.save("/tmp/bases.png")
