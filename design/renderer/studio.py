"""Studio-3D look avatars (soft render feel) drawn in SVG. viewBox 0 0 300 640."""
from gen import el, P, E, C, R, G, stink, fly

def stops(*cs):
    out = ""
    for off, col, *op in cs:
        style = f"stop-color:{col}" + (f";stop-opacity:{op[0]}" if op else "")
        out += el("stop", {"offset": str(off), "style": style})
    return out
def lin(i, *cs, x1="0", y1="0", x2="0", y2="1"):
    return el("linearGradient", {"id": i, "x1": x1, "y1": y1, "x2": x2, "y2": y2}, stops(*cs))
def rad(i, *cs, cx="42%", cy="36%", r="70%", fx=None, fy=None):
    a = {"id": i, "cx": cx, "cy": cy, "r": r}
    if fx: a.update({"fx": fx, "fy": fy})
    return el("radialGradient", a, stops(*cs))
def blur(i, sd):
    return el("filter", {"id": i, "x": "-50%", "y": "-50%", "width": "200%", "height": "200%"},
              el("feGaussianBlur", {"stdDeviation": str(sd)}))
def B(i):  # filter ref style kw
    return f"url(#{i})"

def avatar(g, rot, s, bg=True):
    f = g == "f"
    # ---------- palette ----------
    if f:
        sk = ["#F7CFB2", "#EBB291", "#CF8E6C", "#B8775A"]
        hr = ["#C99A6B", "#9C6E47", "#6E4A2E", "#E2BE8F"]   # light brown with honey highlight
        jean = ["#C9D3DE", "#9FAEBF", "#7D8DA0"]
    else:
        sk = ["#E9B48C", "#D69A70", "#B97A52", "#9C6240"]
        hr = ["#7A5136", "#5B3A25", "#3A2416", "#A77A55"]
        jean = ["#A9ADB4", "#878C94", "#666B73"]
    if rot:
        sk = ["#D6CE9B", "#BDB37C", "#9C925E", "#7D7448"]
        hr = ["#4A3F2A", "#382F1E", "#221C11", "#8E8660"]
    d = s
    defs = blur(d + "b2", 2) + blur(d + "b4", 4) + blur(d + "b8", 8) + blur(d + "b14", 14)
    defs += rad(d + "skin", (0, sk[0]), (.6, sk[1]), (1, sk[2]), cx="40%", cy="34%", r="72%")
    defs += lin(d + "skinL", (0, sk[1]), (1, sk[2]), x2="1", y2="0")
    defs += lin(d + "hair", (0, hr[3]), (.35, hr[0]), (1, hr[2]))
    defs += lin(d + "hairb", (0, hr[1]), (1, hr[2]))
    defs += rad(d + "iris", (0, "#9A6A3E" if not f else "#8A6A3A"), (.55, "#5A3517"), (1, "#24130A"), cx="40%", cy="35%", r="65%")
    defs += lin(d + "jean", (0, jean[0]), (.5, jean[1]), (1, jean[2]), x2="1", y2="0")
    defs += lin(d + "jeanv", (0, jean[1]), (1, jean[2]))
    defs += lin(d + "vest", (0, "#FFFFFF"), (1, "#D9DCE2"), x2="1", y2="1")
    defs += lin(d + "tee", (0, "#2A2B30"), (1, "#121215"), x2="1", y2="1")
    defs += lin(d + "shoe", (0, "#FFFFFF"), (1, "#D5D8DD"))
    defs += lin(d + "bg", (0, "#D9DCE2"), (.62, "#AEB2BB"), (.62, "#C3C6CD"), (1, "#9EA2AA"))
    o = ""
    if bg:
        o += R(0, 0, 300, 640, 0, fill=B(d + "bg"))
    o += E(150, 622, 92, 12, fill="#000", opacity=".28", filter=B(d + "b8"))

    # ---------- legs: baggy jeans ----------
    hem = 604
    L = "M98 392 Q94 470 90 560 Q88 590 92 606 L146 606 Q148 560 149 452 L152 452 Q152 560 154 606 L208 606 Q212 590 210 560 Q206 470 202 392 Z"
    if rot:
        L = "M94 404 Q90 480 88 560 Q86 590 90 606 L146 606 Q148 560 149 460 L152 460 Q152 560 154 606 L210 606 Q214 590 212 560 Q210 480 206 404 Z"
    # shoes first (under jeans hem)
    for cx in (118, 184):
        o += E(cx, 624, 34, 9, fill="#AEB2BA")
        o += E(cx, 614, 32, 15, fill=B(d + "shoe"))
        o += P(f"M{cx-30} 620 Q{cx} 630 {cx+30} 620", fill="none", stroke="#C4C8CF", stroke_width=3)
        o += E(cx - 8, 608, 12, 5, fill="#FFFFFF")
    o += P(L, fill=B(d + "jean"))
    # wash highlights + shadows
    o += E(120, 470, 12, 44, fill="#FFFFFF", opacity=".25", filter=B(d + "b8"))
    o += E(180, 470, 12, 44, fill="#FFFFFF", opacity=".22", filter=B(d + "b8"))
    o += P("M150 452 L150 600", fill="none", stroke=jean[2], stroke_width=3, opacity=".7")
    o += E(150, 448, 10, 26, fill=jean[2], opacity=".5", filter=B(d + "b4"))
    for y in (566, 580, 594):  # stacked folds at the ankles
        o += P(f"M94 {y} Q118 {y-7} 144 {y}", fill="none", stroke=jean[2], stroke_width=2, opacity=".55")
        o += P(f"M156 {y} Q182 {y-7} 206 {y}", fill="none", stroke=jean[2], stroke_width=2, opacity=".55")
    o += P("M104 506 Q118 512 132 504 M168 504 Q182 512 196 506", fill="none", stroke=jean[2], stroke_width=1.8, opacity=".5")

    # ---------- back hair (long, female) ----------
    if f:
        back = ("M78 150 Q70 70 150 58 Q230 70 222 150 L226 300 Q230 380 214 432 L196 418 L186 438 L176 300 "
                "L124 300 L114 438 L104 418 L86 432 Q70 380 74 300 Z")
        if rot:
            back = ("M78 150 Q70 70 150 58 Q230 70 222 150 L230 300 L218 410 L206 380 L198 430 L184 370 L176 300 "
                    "L124 300 L116 370 L102 430 L94 380 L82 410 L70 300 Z")
        o += P(back, fill=B(d + "hairb"))

    # ---------- torso ----------
    if f:
        top = "#1A1A1E"
        if rot:
            o += P("M100 270 Q150 256 200 270 Q232 340 214 404 Q150 420 86 404 Q68 340 100 270 Z", fill=top)
            o += E(150, 404, 52, 20, fill=B(d + "skin"))
            o += P("M146 404 q4 5 8 0", fill="none", stroke=sk[3], stroke_width=2.5)
            o += E(128, 330, 14, 9, fill="#6E5126", opacity=".55")
        else:
            o += P("M106 268 Q150 258 194 268 L202 396 Q150 408 98 396 Z", fill=top)
            o += P("M114 268 L118 248 M186 268 L182 248", fill="none", stroke=top, stroke_width=3)
            o += P("M98 392 Q150 404 202 392 L202 400 Q150 412 98 400 Z", fill=jean[2])
            o += E(130, 300, 16, 30, fill="#FFFFFF", opacity=".08", filter=B(d + "b8"))
    else:
        o += P("M100 266 Q150 254 200 266 L206 396 Q150 410 94 396 Z" if not rot else
               "M96 272 Q150 256 204 272 Q236 340 216 404 Q150 422 84 404 Q64 340 96 272 Z", fill=B(d + "tee"))
        if rot:
            o += E(150, 410, 56, 20, fill=B(d + "skin"))
            o += P("M146 412 q4 5 8 0", fill="none", stroke=sk[3], stroke_width=2.5)
        # puffer vest panels (open)
        vx = 10 if rot else 0
        for sg in (-1, 1):
            def X(x): return x if sg < 0 else 300 - x
            panel = (f"M{X(100-vx)} 262 Q{X(90-vx)} 330 {X(94-vx)} 400 L{X(140-vx//2)} 404 "
                     f"Q{X(138-vx//2)} 330 {X(134-vx//2)} 262 Z")
            o += P(panel, fill=B(d + "vest") if not rot else "#C9C6B4")
            for y in (296, 330, 364):
                o += P(f"M{X(94-vx)} {y} Q{X(116-vx)} {y+6} {X(138-vx//2)} {y}", fill="none", stroke="#AEB3BC" if not rot else "#9A9682", stroke_width=2.2)
            o += P(f"M{X(134-vx//2)} 264 L{X(140-vx//2)} 402", fill="none", stroke="#C3C7CE", stroke_width=2)
        o += E(118, 320, 10, 40, fill="#FFFFFF", opacity=".35", filter=B(d + "b8"))
        if rot:
            o += E(112, 340, 12, 8, fill="#7A5A2E", opacity=".6") + E(190, 372, 9, 6, fill="#7A5A2E", opacity=".55")
            o += P("M190 378 q2 10 -2 14", fill="none", stroke="#7A5A2E", stroke_width=4, stroke_linecap="round", opacity=".5")
        # collar
        o += P("M118 258 Q150 272 182 258 L184 268 Q150 284 116 268 Z", fill="#E6E8EC" if not rot else "#B8B4A0")

    # ---------- arms ----------
    def arm(sg, crossed=False):
        def X(x): return x if sg < 0 else 300 - x
        dx = (-10 if sg < 0 else 10) if rot else 0
        a = ""
        if not f:
            a += P(f"M{X(100)+dx} 266 Q{X(86)+dx} 274 {X(84)+dx} 300 L{X(108)+dx} 304 Q{X(110)+dx} 284 {X(112)+dx} 272 Z", fill=B(d + "tee"))
            a += P(f"M{X(86)+dx} 298 Q{X(82)+dx} 350 {X(84)+dx} 392 L{X(98)+dx} 392 Q{X(104)+dx} 348 {X(106)+dx} 302 Z", fill=B(d + "skinL"))
        else:
            if crossed:
                return ""
            a += P(f"M{X(104)+dx} 268 Q{X(88)+dx} 290 {X(86)+dx} 330 Q{X(84)+dx} 360 {X(88)+dx} 392 L{X(100)+dx} 392 Q{X(102)+dx} 360 {X(104)+dx} 330 Q{X(106)+dx} 300 {X(112)+dx} 284 Z", fill=B(d + "skinL"))
        hx = X(91) + dx
        a += E(hx, 402, 9, 14, fill=sk[1]) + P(f"M{hx-6} 410 L{hx-6} 418 M{hx-1} 412 L{hx-1} 420 M{hx+4} 410 L{hx+4} 417", fill="none", stroke=sk[2], stroke_width=2.2, stroke_linecap="round")
        return a
    if f and not rot:
        # arms crossed under the chest
        o += P("M104 268 Q88 292 88 330 L104 336 Q104 306 112 286 Z", fill=B(d + "skinL"))
        o += P("M196 268 Q212 292 212 330 L196 336 Q196 306 188 286 Z", fill=B(d + "skinL"))
        o += P("M92 330 Q140 350 196 318 L204 334 Q148 368 98 346 Z", fill=sk[1])
        o += P("M208 330 Q160 348 104 320 L98 334 Q150 366 202 346 Z", fill=B(d + "skin"))
        o += E(200, 338, 10, 9, fill=sk[1]) + E(100, 326, 9, 8, fill=sk[2], opacity=".6")
        o += P("M104 330 Q150 352 196 336", fill="none", stroke=sk[2], stroke_width=1.4, opacity=".5")
    else:
        o += arm(-1) + arm(1)

    # ---------- head ----------
    h = ""
    h += P("M136 222 L136 264 Q150 274 164 264 L164 222 Z", fill=B(d + "skinL"))
    h += E(150, 236, 20, 10, fill=sk[3], opacity=".3", filter=B(d + "b4"))
    for x, sg in ((88, -1), (212, 1)):
        h += E(x, 156, 10, 16, fill=sk[1]) + P(f"M{x-sg*1} 148 Q{x+sg*4} 156 {x} 166", fill="none", stroke=sk[2], stroke_width=2.2, stroke_linecap="round")
        if f and not rot:
            h += C(x + sg * 1, 178, 6, fill="none", stroke="#E7C36A", stroke_width=2)
    face = "M88 142 C88 86 120 68 150 68 C180 68 212 86 212 142 C212 188 196 218 170 230 C160 235 140 235 130 230 C104 218 88 188 88 142 Z"
    if rot:
        face = "M88 146 C88 90 120 70 150 70 C180 70 212 90 212 146 C212 196 200 226 174 238 C162 246 138 246 126 238 C100 226 88 196 88 146 Z"
    h += P(face, fill=B(d + "skin"))
    # soft 3D shading
    h += P("M196 120 Q208 170 186 214 Q200 172 192 128 Z", fill=sk[3], opacity=".35", filter=B(d + "b8"))
    h += E(124, 104, 26, 14, fill="#FFFFFF", opacity=".28", filter=B(d + "b8"))
    h += E(116, 182, 15, 9, fill="#F08A7E" if not rot else "#9C925E", opacity=".35", filter=B(d + "b4"))
    h += E(184, 182, 15, 9, fill="#F08A7E" if not rot else "#9C925E", opacity=".35", filter=B(d + "b4"))
    h += E(150, 226, 18, 6, fill="#FFFFFF", opacity=".18", filter=B(d + "b4"))
    if rot:
        h += P("M118 216 Q150 252 182 216 Q150 238 118 216 Z", fill=sk[2], opacity=".6")
        for x, y in ((112, 196), (190, 120), (178, 198)):
            h += C(x, y, 2.6, fill="#C2505A", opacity=".8")
        if not f:
            for x, y in ((130, 214), (140, 220), (160, 220), (170, 214), (150, 224), (122, 204), (178, 204), (134, 226), (166, 226)):
                h += C(x, y, 1.2, fill="#3A3420", opacity=".55")
    # eyes
    for cx, sg in ((124, -1), (176, 1)):
        cy = 152
        eye = f"M{cx-18} {cy} C{cx-10} {cy-14} {cx+10} {cy-14} {cx+18} {cy-2} C{cx+10} {cy+10} {cx-10} {cy+10} {cx-18} {cy} Z"
        if sg > 0:
            eye = f"M{cx+18} {cy} C{cx+10} {cy-14} {cx-10} {cy-14} {cx-18} {cy-2} C{cx-10} {cy+10} {cx+10} {cy+10} {cx+18} {cy} Z"
        if f and not rot:
            h += E(cx, cy - 9, 20, 9, fill="#B07A62", opacity=".35", filter=B(d + "b4"))
        h += P(eye, fill="#FBFAF7" if not rot else "#EDE4BE")
        ix = cx + (sg * -6 if rot else 0)
        h += C(ix, cy - 1, 9.5, fill=B(d + "iris")) + C(ix, cy - 1, 4.6, fill="#0D0705")
        if not rot:
            h += C(ix + 3, cy - 5, 3, fill="#FFFFFF") + C(ix - 3, cy + 3, 1.3, fill="#FFFFFF", opacity=".8")
        h += P(f"M{cx-18} {cy} C{cx-10} {cy-14} {cx+10} {cy-14} {cx+18} {cy-2}" if sg < 0 else
               f"M{cx+18} {cy} C{cx+10} {cy-14} {cx-10} {cy-14} {cx-18} {cy-2}", fill="none", stroke="#1F130B", stroke_width=3.4 if not f else 4.2, stroke_linecap="round")
        if f and not rot:
            wx = cx + sg * 18
            h += P(f"M{wx} {cy-2 if sg>0 else cy} l{sg*7} -5", fill="none", stroke="#1F130B", stroke_width=3, stroke_linecap="round")
        h += P(f"M{cx-15} {cy-16} Q{cx} {cy-24} {cx+15} {cy-17}", fill="none", stroke=sk[3], stroke_width=1.4, opacity=".55")
        if rot:
            h += P(f"M{cx-19} {cy+1} C{cx-10} {cy-16} {cx+10} {cy-16} {cx+19} {cy-1} L{cx+19} {cy-6} C{cx+10} {cy-20} {cx-10} {cy-20} {cx-19} {cy-4} Z", fill=sk[1])
            h += P(f"M{cx-19} {cy} Q{cx} {cy-8} {cx+19} {cy-1}", fill="none", stroke="#1F130B", stroke_width=3, stroke_linecap="round")
            h += P(f"M{cx-14} {cy+13} Q{cx} {cy+20} {cx+14} {cy+13}", fill="none", stroke="#6E5A7A", stroke_width=2.4, opacity=".7")
    # brows
    bc = hr[2]
    if rot:
        h += P("M104 128 Q122 126 142 132 L142 135 Q122 130 104 132 Z", fill=bc)
        h += P("M158 124 Q178 112 198 122 L198 126 Q178 117 158 128 Z", fill=bc)
    else:
        h += P("M104 130 Q122 118 142 126 L142 130 Q122 124 104 134 Z", fill=bc)
        h += P("M158 126 Q178 118 196 130 L196 134 Q178 124 158 130 Z", fill=bc)
    # nose
    h += P("M156 150 Q160 176 158 186 Q152 182 152 182", fill="none", stroke=sk[3], stroke_width=2, opacity=".35", filter=B(d + "b2"))
    h += E(150, 186, 9, 6, fill=sk[1])
    h += E(150, 183, 4, 3, fill="#FFFFFF", opacity=".35", filter=B(d + "b2"))
    h += E(144, 189, 2.6, 1.7, fill=sk[3], opacity=".7") + E(156, 189, 2.6, 1.7, fill=sk[3], opacity=".7")
    # mouth
    if rot:
        h += P("M132 204 Q150 198 170 206 Q166 226 150 228 Q134 226 132 204 Z", fill="#3A1414")
        h += R(140, 203, 8, 8, 1.5, fill="#E2C44A") + R(151, 203, 7, 6, 1.5, fill="#C9A936")
        h += E(150, 221, 9, 4, fill="#B4506A")
        h += P("M164 222 Q168 240 164 254 Q160 260 164 264", fill="none", stroke="#9FD8F2", stroke_width=3.5, stroke_linecap="round")
        h += C(164, 268, 3.5, fill="#9FD8F2")
    else:
        lip = "#D9707A" if f else "#B86E5E"
        up = "M134 206 Q142 200 150 203 Q158 200 166 206 Q150 210 134 206 Z" if not f else "M132 205 Q141 197 150 201 Q159 197 168 205 Q150 210 132 205 Z"
        lo = "M135 206 Q150 218 165 206 Q150 210 135 206 Z" if not f else "M133 205 Q150 222 167 205 Q150 211 133 205 Z"
        h += P(up, fill=lip) + P(lo, fill=lip if f else "#C77E6A")
        h += E(150, 212, 6, 2.2, fill="#FFFFFF", opacity=".45" if f else ".25", filter=B(d + "b2"))
    # ---------- front hair ----------
    if f:
        main = "M150 60 Q96 62 88 150 Q92 110 112 90 Q130 74 150 72 Z"
        main2 = "M150 60 Q204 62 212 150 Q208 110 188 90 Q170 74 150 72 Z"
        if rot:
            main = "M150 60 Q96 62 88 152 L96 132 L100 158 L108 112 L116 134 L122 96 L134 108 L150 74 Z"
            main2 = "M150 60 Q204 62 212 152 L204 132 L200 158 L192 112 L184 134 L178 96 L166 108 L150 74 Z"
        h += P("M86 150 Q84 66 150 58 Q216 66 214 150 Q206 104 172 96 Q150 92 150 92 Q150 92 128 96 Q94 104 86 150 Z", fill=B(d + "hair"))
        h += P(main, fill=B(d + "hair")) + P(main2, fill=B(d + "hair"))
        h += P("M90 132 Q94 196 108 240 L98 244 Q84 196 86 138 Z", fill=B(d + "hair")) + P("M210 132 Q206 196 192 240 L202 244 Q216 196 214 138 Z", fill=B(d + "hair"))
        # front strands over the shoulders
        fl = "M90 140 Q80 220 88 300 Q90 360 84 404 L106 392 Q104 330 108 280 Q104 210 104 150 Z"
        fr = "M210 140 Q220 220 212 300 Q210 360 216 404 L194 392 Q196 330 192 280 Q196 210 196 150 Z"
        if rot:
            fl = "M90 140 Q80 220 88 300 L80 360 L94 340 L92 380 L104 330 Q104 210 104 150 Z"
            fr = "M210 140 Q220 220 212 300 L220 360 L206 340 L208 380 L196 330 Q196 210 196 150 Z"
        h += P(fl, fill=B(d + "hair")) + P(fr, fill=B(d + "hair"))
        for x in (94, 99, 206, 201):
            h += P(f"M{x} 170 Q{x-2 if x<150 else x+2} 260 {x} 360", fill="none", stroke=hr[3] if not rot else "#A8A07A", stroke_width=2.2, opacity=".55")
        h += P("M120 78 Q134 68 148 66", fill="none", stroke="#FFFFFF" if not rot else "#C8C29A", stroke_width=3, stroke_linecap="round", opacity=".6")
        h += P("M150 62 L150 74", fill="none", stroke=hr[2], stroke_width=2)
    else:
        # fluffy curtain hair: big volume + fringe of rounded locks
        vol = "M80 162 Q66 100 96 62 Q122 34 156 36 Q196 36 216 66 Q236 100 220 162 Q214 136 206 122 L94 122 Q86 136 80 162 Z"
        h += P(vol, fill=B(d + "hairb"))
        if rot:
            fr = "M90 154 Q92 100 128 82 Q150 76 172 82 Q208 100 210 154 L204 128 L198 150 L192 112 L184 140 L178 106 L168 132 L160 102 L152 128 L144 100 L136 130 L128 104 L120 138 L112 110 L106 146 L100 120 Z"
        else:
            fr = ("M88 156 Q90 98 128 80 Q150 74 172 80 Q210 98 212 156 Q206 132 196 130 Q194 112 182 118 "
                  "Q178 100 166 110 Q160 96 152 108 Q146 96 138 110 Q128 100 122 118 Q110 112 106 130 Q94 132 88 156 Z")
        h += P(fr, fill=B(d + "hair"))
        for k, (x1, y1, x2, y2) in enumerate(((112, 86, 104, 126), (128, 80, 122, 116), (146, 78, 140, 108), (160, 80, 166, 108), (176, 84, 182, 116), (190, 92, 196, 128))):
            h += P(f"M{x1} {y1} Q{(x1+x2)/2 - 4} {(y1+y2)/2} {x2} {y2}", fill="none", stroke=hr[3] if not rot else "#A8A07A", stroke_width=2.2, stroke_linecap="round", opacity=".75")
        h += P("M108 58 Q130 44 156 44 M164 46 Q190 50 206 70", fill="none", stroke=hr[3] if not rot else "#A8A07A", stroke_width=3, stroke_linecap="round", opacity=".7")
        if rot:
            h += E(150, 50, 18, 7, fill=sk[0])
    # hair shadow on forehead
    h += E(150, 112, 50, 10, fill=hr[2], opacity=".25", filter=B(d + "b8"))
    if rot:
        h += P("M206 104 q7 11 0 15 q-7 -4 0 -15 Z", fill="#9FD8F2")
        o += G(h, "translate(6 18) rotate(5 150 170)")
        o += stink(44, 420, "#8DBF3A") + stink(258, 420, "#8DBF3A") + stink(262, 300, "#8DBF3A")
        o += fly(58, 90) + fly(246, 62) + fly(250, 360) + fly(56, 520)
    else:
        o += h
    return o, defs

def svg(inner, defs, label, w=220):
    h = round(w * 640 / 300)
    return (f'<svg viewBox="0 0 300 640" width="{w}" height="{h}" role="img" aria-label="{label}" style="display:block;border-radius:22px">'
            + el("defs", {}, defs) + inner + "</svg>")

if __name__ == "__main__":
    import subprocess
    from PIL import Image
    ims = []
    for i, (g, r) in enumerate((("m", False), ("f", False), ("m", True), ("f", True))):
        inner, defs = avatar(g, r, f"s{i}")
        s = svg(inner, defs, "x", 300).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
        open(f"/tmp/s{i}.svg", "w").write(s)
        subprocess.run(["rsvg-convert", "-w", "300", "-h", "640", f"/tmp/s{i}.svg", "-o", f"/tmp/s{i}.png"], check=True)
        ims.append(Image.open(f"/tmp/s{i}.png"))
    W = Image.new("RGB", (1200, 640), "white")
    for i, im in enumerate(ims):
        W.paste(im, (i * 300, 0))
    W.save("/tmp/studio.png")
