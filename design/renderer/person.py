from gen import el, st, P, E, C, R, G, sparkle, stink, fly

def lg(gid, c1, c2, x2="0", y2="1"):
    return el("linearGradient", {"id": gid, "x1": "0", "y1": "0", "x2": x2, "y2": y2},
              el("stop", {"offset": "0", "style": f"stop-color:{c1}"}) + el("stop", {"offset": "1", "style": f"stop-color:{c2}"}))
def rg(gid, c1, c2, cx="45%", cy="38%", r="70%"):
    return el("radialGradient", {"id": gid, "cx": cx, "cy": cy, "r": r},
              el("stop", {"offset": "0", "style": f"stop-color:{c1}"}) + el("stop", {"offset": "1", "style": f"stop-color:{c2}"}))

def person(gender, rot, sid):
    """Full-body semi-realistic avatar on viewBox 0 0 300 600."""
    f = gender == "f"
    # palette
    if f:
        skin = ("#F6D3BE", "#E3AE90", "#C98B6C")
        hairc = ("#5A3524", "#3A2016", "#8A5638")
        top = ("#F25F5C", "#C9403E")
        bottom = ("#2E3A59", "#1E2740")
    else:
        skin = ("#D9A07A", "#BE8258", "#9C6440")
        hairc = ("#2B1D16", "#140D09", "#4A362A")
        top = ("#3FA7D6", "#2A7FA8")
        bottom = ("#3B4F6B", "#273650")
    if rot:
        skin = ("#CFC38E", "#AFA26C", "#8A7E4E")
        hairc = ("#1E1A10", "#0F0D07", "#55502F")
        top = ("#2E7A9C", "#225C76") if not f else ("#B5504D", "#8E3B39")
    s = sid
    defs = (rg(s + "sk", skin[0], skin[1]) + lg(s + "top", top[0], top[1]) + lg(s + "bot", bottom[0], bottom[1])
            + lg(s + "hr", hairc[2], hairc[1]) + rg(s + "ir", "#8A5A2E" if not f else "#3E7A5A", "#2A170A" if not f else "#173A27", "40%", "35%", "60%")
            + lg(s + "sh", "#FFFFFF", "#DCDCDC"))
    o = E(150, 584, 80, 10, fill="#000", opacity=".13")
    # ---- legs & shoes ----
    sh = 0 if rot else 10
    top0 = 360 if f else 350
    bl = dict(fill=f"url(#{s}bot)", stroke=bottom[1], stroke_width=1.6, stroke_linejoin="round")
    o += P(f"M{116 if f else 112} {top0} L{112 if f else 110} 548 L{140 if f else 142} 548 L150 372 Z", **bl)
    o += P(f"M150 372 L{158+sh} 548 L{188+sh if f else 190+sh} 548 L{184 if f else 188} {top0} Z", **bl)
    o += P(f"M{110} 528 L{142} 528 M{158+sh} 528 L{190+sh} 528", fill="none", stroke=bottom[0], stroke_width=5, opacity=".6")
    if not f:
        o += P(f"M118 440 Q128 446 138 440 M{164+sh/2} 440 Q{174+sh/2} 446 {184+sh/2} 440", fill="none", stroke="#2A3A55", stroke_width=2, opacity=".6")
    for x in (126, 174 + sh):
        sgn = -1 if x < 150 else 1
        o += P(f"M{x-22} 546 Q{x-26} 568 {x-18} 576 L{x+20+sgn*10} 576 Q{x+30+sgn*10} 570 {x+22} 556 Q{x+12} 544 {x} 544 Z", fill=f"url(#{s}sh)", stroke="#BDBDBD", stroke_width=1.2)
        o += P(f"M{x-15} 571 L{x+20+sgn*6} 571", fill="none", stroke="#E8E8E8", stroke_width=4)
        o += P(f"M{x-12} 558 L{x+8} 556", fill="none", stroke=top[0], stroke_width=3, stroke_linecap="round")
    # ---- torso ----
    if rot:
        o += E(150, 352, 54, 22, fill=skin[1])
        o += P("M146 356 q4 5 8 0", fill="none", stroke=skin[2], stroke_width=2.5)
        o += P("M98 222 Q150 204 202 222 Q236 290 214 352 Q150 368 86 352 Q64 290 98 222 Z", fill=f"url(#{s}top)", stroke=top[1], stroke_width=1.6)
        o += P("M130 268 q16 -8 26 4 q6 14 -8 18 q-8 10 -16 0 q-10 -10 -2 -22 Z", fill="#6E5126", opacity=".45")
        o += P("M176 316 q10 -4 14 4 q2 8 -6 10 q-8 2 -8 -6 Z", fill="#6E5126", opacity=".4")
        arms = [(84, 236, -1), (216, 236, 1)]
    else:
        if f:
            o += P("M104 214 Q150 198 196 214 L204 300 Q150 312 96 300 Z", fill=f"url(#{s}top)", stroke=top[1], stroke_width=1.6)
            o += P("M100 296 Q150 308 200 296 L198 316 Q150 326 102 316 Z", fill=top[1])
            o += P("M114 310 Q150 322 186 310 L186 362 Q150 370 114 362 Z", fill=f"url(#{s}bot)")
        else:
            o += P("M102 216 Q150 198 198 216 L204 352 Q150 366 96 352 Z", fill=f"url(#{s}top)", stroke=top[1], stroke_width=1.6)
            o += P("M116 300 Q150 306 184 300 L182 336 Q150 342 118 336 Z", fill=top[1], opacity=".55")
            o += P("M96 346 Q150 360 204 346 L204 358 Q150 372 96 358 Z", fill=top[1])
            o += P("M138 224 L134 262 M162 224 L166 262", fill="none", stroke="#F4F4F4", stroke_width=2.5, stroke_linecap="round")
        o += P("M124 240 Q130 270 126 296 M176 240 Q170 270 174 296", fill="none", stroke=top[1], stroke_width=2, opacity=".5")
        arms = [(96, 222, -1), (204, 222, 1)]
    for ax, ay, sg in arms:
        dx = 0 if not rot else sg * 14
        fx = 4 if f else 0
        def X(x):
            return x if sg < 0 else 300 - x
        so = dict(fill=f"url(#{s}top)", stroke=top[1], stroke_width=1.6, stroke_linejoin="round")
        if not rot and not f and sg < 0:
            # hand in hoodie pocket
            o += P("M102 218 Q82 236 80 288 Q84 314 118 332 L126 316 Q102 300 101 284 Q102 262 110 250 Z", **so)
            o += P("M116 330 L128 314", fill="none", stroke=top[1], stroke_width=6, stroke_linecap="round")
            o += P("M116 302 Q150 310 184 302", fill="none", stroke=top[1], stroke_width=2.2)
            continue
        if not rot and f and sg > 0:
            # hand on hip
            o += E(203, 306, 10, 12, fill=skin[1], stroke=skin[2], stroke_width=1.2)
            o += P("M196 212 Q228 226 242 270 Q238 290 214 306 L206 294 Q222 282 220 270 Q212 250 194 242 Z", **so)
            o += P("M206 292 L216 306", fill="none", stroke=top[1], stroke_width=6, stroke_linecap="round")
            continue
        sleeve = (f"M{X(102+fx)+dx} 218 Q{X(80+fx)+dx} 232 {X(74+fx)+dx} 290 L{X(70+fx)+dx} 334 L{X(94+fx)+dx} 336 "
                  f"L{X(98+fx)+dx} 292 Q{X(100+fx)+dx} 262 {X(110+fx)+dx} 250 Z")
        o += P(sleeve, **so)
        o += P(f"M{X(69+fx)+dx} 330 L{X(95+fx)+dx} 332 L{X(95+fx)+dx} 342 L{X(68+fx)+dx} 340 Z", fill=top[1])
        o += E(X(82+fx) + dx, 354, 11, 15, fill=skin[1], stroke=skin[2], stroke_width=1.2)
        o += E(X(91+fx) + dx, 348, 4, 7, fill=skin[1])
        o += P(f"M{X(76+fx)+dx} 360 Q{X(82+fx)+dx} 366 {X(88+fx)+dx} 360", fill="none", stroke=skin[2], stroke_width=1.4, opacity=".7")
    # ---- neck ----
    head = P("M136 176 L136 214 Q150 224 164 214 L164 176 Z", fill=skin[1])
    head += P("M136 196 Q150 210 164 196 L164 186 Q150 198 136 186 Z", fill=skin[2], opacity=".5")
    if f:
        head += P("M118 210 Q150 232 182 210", fill="none", stroke=top[1], stroke_width=5)
        if not rot:
            head += P("M130 204 Q150 222 170 204", fill="none", stroke="#F5C542", stroke_width=1.6) + C(150, 214, 3.2, fill="#F5C542")
    else:
        head += P("M112 214 Q150 236 188 214 Q170 206 150 214 Q130 206 112 214 Z", fill=top[1])
    # back hair (female long hair)
    if f:
        if rot:
            head += P("M86 100 Q80 30 150 26 Q220 30 214 100 L222 250 L206 214 L210 262 L190 220 L188 196 L112 196 L108 224 L94 262 L96 216 L80 248 Z", fill=f"url(#{s}hr)")
        else:
            head += P("M88 100 Q80 26 150 24 Q220 26 212 100 Q224 150 218 196 Q234 226 216 254 Q204 266 194 252 Q206 228 194 208 Q188 198 186 190 L114 190 Q112 198 106 208 Q94 228 106 252 Q96 266 84 254 Q66 226 82 196 Q76 150 88 100 Z", fill=f"url(#{s}hr)", stroke=hairc[1], stroke_width=1.6, stroke_linejoin="round")
            head += P("M214 120 Q222 170 212 210 Q226 232 210 250 M86 120 Q78 170 88 210 Q74 232 90 250", fill="none", stroke=hairc[2], stroke_width=2.5, stroke_linecap="round", opacity=".7")
    # ears
    for x, sg in ((92, -1), (208, 1)):
        head += E(x, 128, 10, 17, fill=skin[1], stroke=skin[2], stroke_width=1.4)
        head += P(f"M{x+sg*-1} 118 Q{x+sg*5} 128 {x} 140", fill="none", stroke=skin[2], stroke_width=2.5, stroke_linecap="round")
        if f and not rot:
            head += C(x + sg * 1, 147, 3.2, fill="#F5C542")
    # face
    face = "M94 104 C94 50 206 50 206 104 C206 142 200 166 178 182 C166 192 134 192 122 182 C100 166 94 142 94 104 Z" if not f else \
           "M96 104 C96 52 204 52 204 104 C204 140 196 162 176 178 C164 188 136 188 124 178 C104 162 96 140 96 104 Z"
    head += P(face, fill=f"url(#{s}sk)", stroke=skin[2], stroke_width=1.6)
    if rot:
        head += P("M114 176 Q150 214 186 176 Q150 198 114 176 Z", fill=skin[1])
        for x, y in ((128, 172), (136, 178), (164, 178), (172, 172), (150, 184), (142, 182), (158, 182), (120, 164), (180, 164)):
            head += C(x, y, 1.3, fill="#3A3420", opacity=".6")
    # cheek & jaw shading
    head += P("M100 130 Q104 160 124 178 Q108 158 106 128 Z", fill=skin[2], opacity=".25")
    head += P("M200 130 Q196 160 176 178 Q192 158 194 128 Z", fill=skin[2], opacity=".25")
    if not rot:
        head += E(116, 146, 12, 7, fill="#F08A7E", opacity=".25" if not f else ".35")
        head += E(184, 146, 12, 7, fill="#F08A7E", opacity=".25" if not f else ".35")
    # eyes
    for cx, sg in ((126, -1), (174, 1)):
        if rot:
            ix = cx + (-sg) * 5
            head += P(f"M{cx-16} 120 Q{cx} 108 {cx+16} 120 Q{cx} 130 {cx-16} 120 Z", fill="#EFE7C2")
            head += C(ix, 121, 6.5, fill=f"url(#{s}ir)") + C(ix, 121, 3, fill="#0B0B0B")
            head += P(f"M{cx-17} 121 Q{cx} 106 {cx+17} 121 L{cx+17} 117 Q{cx} 104 {cx-17} 117 Z", fill=skin[1])
            head += P(f"M{cx-17} 120 Q{cx} 113 {cx+17} 120", fill="none", stroke="#2A1D12", stroke_width=2.6, stroke_linecap="round")
            head += P(f"M{cx-13} 132 Q{cx} 139 {cx+13} 132", fill="none", stroke="#6E5A7A", stroke_width=2.2, opacity=".7")
            head += P(f"M{cx-11} 136 Q{cx} 142 {cx+11} 136", fill="none", stroke="#6E5A7A", stroke_width=1.6, opacity=".45")
        else:
            head += P(f"M{cx-19} 121 Q{cx-2} 101 {cx+19} 118 Q{cx+2} 136 {cx-19} 121 Z", fill="#FFFFFF")
            head += C(cx + sg * 1, 120, 9, fill=f"url(#{s}ir)") + C(cx + sg * 1, 120, 4.2, fill="#0B0B0B")
            head += C(cx + sg * 1 + 3, 116, 2.8, fill="#FFFFFF") + C(cx + sg * 1 - 3, 124, 1.2, fill="#FFFFFF")
            head += P(f"M{cx-20} 121 Q{cx-2} 99 {cx+20} 118", fill="none", stroke="#1E140C", stroke_width=3.4 if not f else 4, stroke_linecap="round")
            head += P(f"M{cx-12} 127 Q{cx} 131 {cx+12} 125", fill="none", stroke=skin[2], stroke_width=1.2, opacity=".7")
            head += P(f"M{cx-15} 113 Q{cx} 103 {cx+15} 111", fill="none", stroke=skin[2], stroke_width=1.4, opacity=".6")
            if f:
                ox = cx + sg * 19
                head += P(f"M{ox} {119 if sg>0 else 121} l{sg*6} -5 M{ox-sg*4} {115} l{sg*5} -6", fill="none", stroke="#1E140C", stroke_width=2, stroke_linecap="round")
    # brows
    if rot:
        head += P("M108 104 Q124 102 140 106 L140 109 Q124 106 108 108 Z", fill=hairc[1])
        head += P("M160 100 Q176 90 192 98 L192 102 Q176 95 160 104 Z", fill=hairc[1])
    elif f:
        head += P("M110 104 Q124 94 140 100 L140 103 Q124 99 110 107 Z", fill=hairc[1])
        head += P("M160 100 Q176 94 190 104 L190 107 Q176 99 160 103 Z", fill=hairc[1])
    else:
        head += P("M108 104 Q124 94 141 99 L141 104 Q124 101 108 108 Z", fill=hairc[1])
        head += P("M159 99 Q176 94 192 104 L192 108 Q176 101 159 104 Z", fill=hairc[1])
    # nose
    head += P("M152 112 Q150 136 143 148", fill="none", stroke=skin[2], stroke_width=1.6, opacity=".55")
    head += P("M141 148 Q144 156 150 156 Q156 156 159 148", fill="none", stroke=skin[2], stroke_width=2.4, stroke_linecap="round")
    head += E(144, 151, 2.4, 1.6, fill=skin[2], opacity=".7") + E(156, 151, 2.4, 1.6, fill=skin[2], opacity=".7")
    head += E(150, 142, 4, 7, fill="#FFFFFF", opacity=".18")
    # mouth
    if rot:
        head += P("M132 166 Q150 160 168 168 Q164 186 150 188 Q136 186 132 166 Z", fill="#3A1414")
        head += R(140, 165, 8, 8, 1.5, fill="#E2C44A") + R(150, 165, 7, 6, 1.5, fill="#C9A936")
        head += E(150, 182, 9, 4, fill="#B4506A")
        head += P("M162 182 Q166 200 162 214 Q158 220 162 224", fill="none", stroke="#8FD0EE", stroke_width=3.5, stroke_linecap="round")
        head += C(162, 228, 3.5, fill="#8FD0EE")
    else:
        lip = "#D96C78" if f else "#A8604A"
        head += P("M134 166 Q142 161 150 164 Q158 161 166 166 Q150 172 134 166 Z", fill=lip)
        head += P("M135 166 Q150 182 165 166 Q150 172 135 166 Z", fill="#FFFFFF")
        head += P("M136 168 Q150 186 164 168 Q150 180 136 168 Z", fill=lip if f else "#B86E58")
        head += P("M132 165 Q134 163 136 166 M168 165 Q166 163 164 166", fill="none", stroke=skin[2], stroke_width=1.6, stroke_linecap="round")
    # front hair
    if f:
        if rot:
            head += P("M94 112 Q86 40 150 38 Q214 40 206 112 L198 120 L194 80 L182 108 L176 72 L162 100 L154 66 L144 98 L134 70 L124 104 L116 76 L106 120 Z", fill=f"url(#{s}hr)")
            head += P("M120 54 Q140 44 160 46", fill="none", stroke="#8A8458", stroke_width=3, stroke_linecap="round", opacity=".8")
        else:
            head += P("M150 36 Q96 36 92 118 Q100 86 116 70 Q132 56 150 50 Z", fill=f"url(#{s}hr)", stroke=hairc[1], stroke_width=1.6, stroke_linejoin="round")
            head += P("M150 36 Q204 36 208 118 Q200 86 184 70 Q168 56 150 50 Z", fill=f"url(#{s}hr)", stroke=hairc[1], stroke_width=1.6, stroke_linejoin="round")
            head += P("M146 40 Q114 48 104 90 M154 40 Q186 48 196 90 M136 44 Q118 58 112 78", fill="none", stroke=hairc[2], stroke_width=3, stroke_linecap="round", opacity=".9")
            head += P("M128 42 Q140 38 148 40", fill="none", stroke="#B07A55", stroke_width=2.2, stroke_linecap="round")
            head += P("M206 104 Q214 150 210 196 M94 110 Q86 150 92 196", fill="none", stroke=hairc[1], stroke_width=2, opacity=".5")
    else:
        if rot:
            head += P("M94 112 Q90 46 150 42 Q210 46 206 112 L198 118 L194 84 L184 104 L178 74 L166 96 L158 66 L146 92 L136 70 L126 98 L118 76 L106 118 Z", fill=f"url(#{s}hr)")
            head += E(150, 52, 18, 7, fill=skin[0])
            head += P("M112 70 Q124 60 136 62", fill="none", stroke="#6B6440", stroke_width=2.6, stroke_linecap="round")
        else:
            head += P("M93 120 Q90 96 96 80 L102 118 Z M207 120 Q210 96 204 80 L198 118 Z", fill=hairc[1], opacity=".55")
            head += P("M94 108 Q88 58 112 38 Q130 16 162 18 Q192 16 206 40 Q216 62 206 108 Q202 90 192 82 Q178 70 160 76 Q138 68 120 78 Q102 86 94 108 Z", fill=f"url(#{s}hr)", stroke=hairc[1], stroke_width=1.6, stroke_linejoin="round")
            head += P("M116 34 Q150 4 194 30 Q174 24 160 32 Q138 24 116 34 Z", fill=hairc[0])
            head += P("M106 62 Q124 38 150 36 M152 32 Q178 28 198 46 M118 74 Q138 56 160 60 M166 66 Q186 56 200 72", fill="none", stroke=hairc[2], stroke_width=3, stroke_linecap="round")
            head += P("M132 38 Q150 28 170 32", fill="none", stroke="#7A5E4C", stroke_width=2, stroke_linecap="round", opacity=".8")
    if rot:
        head += P("M200 70 q6 10 0 13 q-6 -3 0 -13 Z", fill="#8FD3FF")
        o += G(head, "translate(6 22) rotate(6 150 140)")
        o += stink(48, 380, "#8DBF3A") + stink(254, 380, "#8DBF3A") + stink(258, 260, "#8DBF3A")
        o += fly(56, 90) + fly(246, 56) + fly(244, 300) + fly(60, 470)
    else:
        o += head
    return o, defs

def svg(inner, defs, label, w=240):
    h = int(w * 2)
    return (f'<svg viewBox="0 0 300 600" width="{w}" height="{h}" role="img" aria-label="{label}" style="display:block;overflow:visible">'
            + el("defs", {}, defs) + inner + "</svg>")

if __name__ == "__main__":
    import subprocess
    from PIL import Image
    ims = []
    for i, (g, r) in enumerate((("m", False), ("f", False), ("m", True), ("f", True))):
        inner, defs = person(g, r, f"p{i}")
        s = svg(inner, defs, "x").replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
        open(f"/tmp/p{i}.svg", "w").write(s)
        subprocess.run(["rsvg-convert", "-w", "300", "-h", "600", "-b", "white", f"/tmp/p{i}.svg", "-o", f"/tmp/p{i}.png"], check=True)
        ims.append(Image.open(f"/tmp/p{i}.png"))
    W = Image.new("RGB", (1200, 600), "white")
    for i, im in enumerate(ims):
        W.paste(im, (i * 300, 0))
    W.save("/tmp/people.png")
