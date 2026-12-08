import json, datetime

def el(tag, attrs, inner=""):
    a = " ".join(f'{k}="{v}"' for k, v in attrs.items())
    return f"<{tag} {a}>{inner}</{tag}>"

def st(**kw):
    return ";".join(f"{k.replace('_','-')}:{v}" for k, v in kw.items())

def P(d, **kw): return el("path", {"d": d, "style": st(**kw)})
def E(cx, cy, rx, ry, **kw): return el("ellipse", {"cx": cx, "cy": cy, "rx": rx, "ry": ry, "style": st(**kw)})
def C(cx, cy, r, **kw): return el("circle", {"cx": cx, "cy": cy, "r": r, "style": st(**kw)})
def R(x, y, w, h, rx=0, **kw): return el("rect", {"x": x, "y": y, "width": w, "height": h, "rx": rx, "style": st(**kw)})
def G(inner, transform=None):
    return el("g", {"transform": transform} if transform else {"style": "opacity:1"}, inner)

def grad(gid, c1, c2):
    return el("radialGradient", {"id": gid, "cx": "40%", "cy": "35%", "r": "75%"},
              el("stop", {"offset": "0", "style": f"stop-color:{c1}"}) + el("stop", {"offset": "1", "style": f"stop-color:{c2}"}))

def sparkle(x, y, s, col):
    return P(f"M{x} {y-s} Q{x} {y} {x+s} {y} Q{x} {y} {x} {y+s} Q{x} {y} {x-s} {y} Q{x} {y} {x} {y-s} Z", fill=col)

def stink(x, y, col, w=4):
    return P(f"M{x} {y} q10 -12 0 -24 q-10 -12 0 -24 q10 -12 0 -24", fill="none", stroke=col, stroke_width=w, stroke_linecap="round", opacity=".8")

def fly(x, y, ol=None):
    o = {"stroke": ol, "stroke_width": 1.6} if ol else {"stroke": "#9a9a9a", "stroke_width": .8}
    return (P(f"M{x-26} {y+14} q10 -22 20 -6 q8 14 16 -4", fill="none", stroke="#555", stroke_width=1.4, stroke_dasharray="2 4", opacity=".6")
            + E(x-4, y-5, 5, 3.5, fill="#ffffff", opacity=".85", **o) + E(x+4, y-5, 5, 3.5, fill="#ffffff", opacity=".85", **o)
            + E(x, y, 5, 4, fill="#1d1d1d"))

def svg(inner, defs, label):
    return (f'<svg viewBox="0 0 300 400" width="225" height="300" role="img" aria-label="{label}" style="display:block;overflow:visible">'
            + el("defs", {}, defs) + inner + "</svg>")

# ---------------- A: Soft Pop (male, brown skin, curly hair) ----------------
def styleA(rot):
    s = "ar" if rot else "af"
    skinL, skinD = ("#C9B679", "#98874F") if rot else ("#DDA375", "#B47A4E")
    hair, pants = "#2A1A12", "#33475B"
    shirt = "#1D8F84" if rot else "#22B8AA"
    defs = grad(s + "sk", skinL, skinD)
    o = E(150, 384, 84, 10, fill="#000", opacity=".12")
    o += R(122, 318, 22, 52, 10, fill=pants) + R(156, 318, 22, 52, 10, fill=pants)
    o += E(132, 372, 20, 9, fill="#222") + E(168, 372, 20, 9, fill="#222")
    if not rot:
        o += R(82, 238, 26, 74, 13, fill=shirt) + R(192, 238, 26, 74, 13, fill=shirt)
        o += C(95, 314, 12, fill=skinD) + C(205, 314, 12, fill=skinD)
        o += R(104, 226, 92, 100, 32, fill=shirt)
        o += P("M126 232 Q150 250 174 232", fill="none", stroke="#159488", stroke_width=4, stroke_linecap="round")
    else:
        o += R(66, 256, 26, 72, 13, fill=shirt) + R(208, 256, 26, 72, 13, fill=shirt)
        o += C(79, 330, 12, fill=skinD) + C(221, 330, 12, fill=skinD)
        o += E(150, 342, 50, 17, fill=skinD) + P("M146 348 q4 4 8 0", fill="none", stroke="#6E5F36", stroke_width=2.5)
        o += E(150, 286, 74, 60, fill=shirt)
        o += E(126, 266, 11, 7, fill="#6E5126", opacity=".55") + E(172, 300, 15, 8, fill="#6E5126", opacity=".5")
        o += P("M172 306 q2 10 -2 14", fill="none", stroke="#6E5126", stroke_width=4, stroke_linecap="round", opacity=".5")
    # head
    h = R(136, 198, 28, 36, 8, fill=skinD)
    h += E(78, 148, 14, 18, fill=skinD) + E(222, 148, 14, 18, fill=skinD)
    h += E(150, 140, 74, 80, fill=f"url(#{s}sk)")
    if rot:
        h += P("M104 194 Q150 240 196 194 Q150 224 104 194 Z", fill=skinD)
        h += P("M78 128 Q76 70 150 62 Q224 70 222 128 L212 150 L206 118 L196 140 L188 108 L176 132 L168 100 L156 126 L146 98 L134 124 L124 104 L112 140 L102 112 L90 146 Z", fill="#1E1A10")
        h += E(150, 70, 22, 9, fill=skinL)
        h += P("M104 92 Q124 76 138 78", fill="none", stroke="#6B6440", stroke_width=3, stroke_linecap="round", opacity=".8")
        h += P("M106 124 Q120 120 136 126", fill="none", stroke=hair, stroke_width=6, stroke_linecap="round")
        h += P("M164 114 Q178 104 194 114", fill="none", stroke=hair, stroke_width=6, stroke_linecap="round")
        for cx, ix in ((122, 131), (178, 169)):
            h += E(cx, 148, 16, 16, fill="#EFE6B8")
            h += C(ix, 152, 8, fill="#4A2C1A") + C(ix, 152, 4, fill="#111")
            h += P(f"M{cx-17} 148 A17 17 0 0 1 {cx+17} 148 Z", fill=skinL)
            h += P(f"M{cx-17} 148 L{cx+17} 148", fill="none", stroke=skinD, stroke_width=3, stroke_linecap="round")
            h += P(f"M{cx-14} 168 Q{cx} 175 {cx+14} 168", fill="none", stroke="#7D6A8A", stroke_width=2.5, opacity=".7")
        h += P("M148 158 Q140 176 150 180 Q156 181 158 177", fill="none", stroke=skinD, stroke_width=3, stroke_linecap="round")
        h += E(148, 202, 19, 14, fill="#3A1414")
        h += R(137, 189, 10, 10, 2, fill="#E2C44A") + R(150, 189, 9, 7, 2, fill="#CFAE36")
        h += E(150, 211, 10, 5, fill="#C0566A")
        h += P("M162 210 Q166 224 162 236 Q158 242 162 246", fill="none", stroke="#8FD0EE", stroke_width=4, stroke_linecap="round")
        h += C(162, 251, 4, fill="#8FD0EE")
        h += P("M208 100 q7 11 0 15 q-7 -4 0 -15 Z", fill="#8FD3FF")
        o += G(h, "translate(6 26) rotate(5 150 150)")
        o += stink(44, 318, "#8DBF3A") + stink(258, 318, "#8DBF3A") + stink(250, 226, "#8DBF3A")
        o += fly(64, 118) + fly(244, 78) + fly(236, 262)
    else:
        for cx, cy, r in ((90, 100, 26), (114, 76, 28), (150, 64, 30), (186, 76, 28), (210, 100, 26), (96, 124, 15), (204, 124, 15), (132, 70, 22), (168, 70, 22)):
            h += C(cx, cy, r, fill=hair)
        h += P("M108 122 Q122 112 136 120", fill="none", stroke=hair, stroke_width=6, stroke_linecap="round")
        h += P("M164 120 Q178 112 192 122", fill="none", stroke=hair, stroke_width=6, stroke_linecap="round")
        for cx, d in ((122, 2), (178, -2)):
            h += E(cx, 146, 15, 17, fill="#fff")
            h += C(cx + d, 148, 9, fill="#4A2C1A") + C(cx + d, 148, 4.5, fill="#111") + C(cx + d + 3, 144, 3, fill="#fff")
        h += P("M148 158 Q140 176 150 180 Q156 181 158 177", fill="none", stroke=skinD, stroke_width=3, stroke_linecap="round")
        h += E(106, 176, 12, 7, fill="#E8846B", opacity=".45") + E(194, 176, 12, 7, fill="#E8846B", opacity=".45")
        h += P("M126 190 Q150 216 174 190 Q150 200 126 190 Z", fill="#5A1E1E")
        h += P("M132 192 Q150 199 168 192 L166 197 Q150 203 134 197 Z", fill="#fff")
        o += h
        o += sparkle(56, 92, 9, "#FFC93C") + sparkle(246, 122, 7, "#FFC93C") + sparkle(240, 56, 11, "#FFC93C")
    return svg(o, defs, "Gary, Soft Pop style, " + ("neglected" if rot else "looked after"))

# ---------------- B: Sticker Grime (female, pale skin, orange ponytail, thick outlines) ----------------
OL = "#141414"
def k(**kw):
    kw.setdefault("stroke", OL); kw.setdefault("stroke_width", 5); kw.setdefault("stroke_linejoin", "round"); kw.setdefault("stroke_linecap", "round")
    return kw
def styleB(rot):
    skin = "#DCD49E" if rot else "#FFE0CC"
    hair = "#C9592A" if rot else "#FF6A2B"
    hood = "#5F48C2" if rot else "#7C5CFF"
    pants = "#1F2A44"
    o = E(150, 384, 84, 10, fill="#000", opacity=".14")
    o += R(124, 318, 20, 50, 6, **k(fill=pants)) + R(156, 318, 20, 50, 6, **k(fill=pants))
    o += R(114, 360, 34, 16, 8, **k(fill="#fff")) + R(152, 360, 34, 16, 8, **k(fill="#fff"))
    if not rot:
        o += R(80, 240, 26, 72, 13, **k(fill=hood)) + R(194, 240, 26, 72, 13, **k(fill=hood))
        o += C(93, 318, 11, **k(fill=skin)) + C(207, 318, 11, **k(fill=skin))
        o += P("M106 236 Q150 220 194 236 L200 326 Q150 336 100 326 Z", **k(fill=hood))
        o += P("M126 296 L174 296", **k(fill="none", stroke_width=4))
    else:
        o += R(64, 256, 26, 72, 13, **k(fill=hood)) + R(210, 256, 26, 72, 13, **k(fill=hood))
        o += C(77, 334, 11, **k(fill=skin)) + C(223, 334, 11, **k(fill=skin))
        o += P("M96 240 Q150 222 204 240 Q234 296 202 334 Q150 346 98 334 Q66 296 96 240 Z", **k(fill=hood))
        o += P("M116 330 Q150 358 184 330 Z", **k(fill=skin))
        o += P("M164 266 q14 -6 22 4 q6 12 -6 16 q-6 10 -14 2 q-10 -8 -2 -22 Z", fill="#9C7A3C", opacity=".75")
        o += P("M126 300 L172 300", **k(fill="none", stroke_width=4))
    h = R(138, 202, 24, 28, 6, **k(fill=skin))
    if rot:
        h += P("M196 86 L230 70 L226 90 L258 84 L244 108 L268 118 L246 132 L262 156 L238 156 L246 186 L222 172 L226 210 L208 150 Z", **k(fill=hair))
    else:
        h += P("M196 86 Q262 70 256 150 Q252 196 226 214 Q240 160 214 122 Z", **k(fill=hair))
        h += C(206, 98, 8, **k(fill="#FFE34D", stroke_width=4))
    h += R(82, 70, 136, 150, 62, **k(fill=skin))
    if rot:
        h += P("M82 150 Q76 66 150 60 Q224 66 218 150 L210 158 L204 112 L190 146 L182 104 L166 136 L156 100 L142 134 L130 102 L118 144 L106 108 L94 160 Z", **k(fill=hair))
        h += P("M112 78 Q132 70 146 72", fill="none", stroke="#FFD0A8", stroke_width=4, stroke_linecap="round")
        h += P("M106 124 Q122 132 138 128", **k(fill="none"))
        h += P("M162 118 Q176 106 194 116", **k(fill="none"))
        h += E(122, 152, 19, 22, **k(fill="#F3EDC0")) + C(114, 145, 8, fill=OL)
        h += E(178, 157, 11, 12, **k(fill="#F3EDC0")) + C(182, 161, 5, fill=OL)
        h += P("M104 140 l-9 -2", **k(fill="none", stroke_width=6))
        h += P("M150 162 Q146 174 152 178", **k(fill="none", stroke_width=4))
        h += P("M128 192 Q150 200 172 190 Q170 212 150 214 Q130 212 128 192 Z", **k(fill="#3B1010"))
        h += P("M146 206 Q140 230 154 232 Q168 230 160 206 Z", **k(fill="#FF6F91", stroke_width=4))
        h += R(136, 192, 9, 9, 2, **k(fill="#E8C640", stroke_width=3))
        h += P("M60 60 a6 6 0 1 1 6 6 a11 11 0 1 1 -11 -13", **k(fill="none", stroke_width=3.5))
        h += P("M214 96 q7 11 0 15 q-7 -4 0 -15 Z", **k(fill="#8FD3FF", stroke_width=3))
        o += G(h, "translate(4 22) rotate(-4 150 150)")
        o += stink(42, 318, "#4FA82A", 5) + stink(258, 320, "#4FA82A", 5) + stink(254, 236, "#4FA82A", 5)
        o += fly(64, 126, OL) + fly(246, 84, OL) + fly(236, 270, OL)
    else:
        h += P("M82 140 Q78 66 150 60 Q222 66 218 140 Q206 104 176 98 Q160 120 120 112 Q96 118 82 140 Z", **k(fill=hair))
        h += P("M110 128 Q124 120 138 126", **k(fill="none"))
        h += P("M162 126 Q176 120 190 128", **k(fill="none"))
        for cx, d, side in ((124, 2, -1), (176, -2, 1)):
            h += E(cx, 152, 16, 19, **k(fill="#fff"))
            h += C(cx + d, 155, 8, fill=OL) + C(cx + d + 3, 151, 3, fill="#fff")
            ox = cx + side * 15
            h += P(f"M{ox} 140 l{side*8} -6", **k(fill="none", stroke_width=4)) + P(f"M{ox - side*4} 135 l{side*5} -8", **k(fill="none", stroke_width=4))
        h += P("M150 162 Q146 174 152 178", **k(fill="none", stroke_width=4))
        h += P("M132 190 Q150 208 168 190 Q150 196 132 190 Z", **k(fill="#FF4F79", stroke_width=4))
        for x, y in ((104, 176), (112, 182), (100, 184), (196, 176), (188, 182), (200, 184)):
            h += C(x, y, 2.2, fill="#E39B76")
        o += h
        o += sparkle(52, 96, 11, "#fff") + sparkle(250, 60, 9, "#fff") + sparkle(60, 230, 7, "#fff")
    return svg(o, "", "Gina, Sticker Grime style, " + ("neglected" if rot else "looked after"))

# ---------------- C: Squish (neither, chibi blob) ----------------
def styleC(rot):
    s = "cr" if rot else "cf"
    skinL, skinD = ("#D8C48E", "#B3A06A") if rot else ("#FAD3AF", "#E8AE84")
    hair = "#1E2440" if rot else "#2B3566"
    top = "#C77E96" if rot else "#FF8FB1"
    defs = grad(s + "sk", skinL, skinD)
    o = ""
    if rot:
        o += E(150, 382, 96, 13, fill="#A9DDF2", opacity=".6")
    o += E(150, 384, 70, 9, fill="#000", opacity=".12")
    o += E(128, 368, 17, 10, fill="#3A3A5C") + E(172, 368, 17, 10, fill="#3A3A5C")
    if rot:
        o += E(88, 300, 12, 20, fill=top) + E(212, 300, 12, 20, fill=top)
        o += E(150, 312, 64, 54, fill=top)
        o += E(170, 306, 12, 8, fill="#6E5126", opacity=".55")
        h = E(150, 174, 98, 84, fill=f"url(#{s}sk)")
        h += P("M56 176 Q50 78 150 72 Q250 78 244 176 L232 194 L228 146 L214 176 L206 124 L190 152 L180 112 L166 140 L152 108 L138 140 L124 112 L110 152 L94 124 L86 176 L72 146 L66 196 Z", fill=hair)
        h += P("M112 92 Q132 82 150 84", fill="none", stroke="#59618C", stroke_width=4, stroke_linecap="round")
        h += E(120, 182, 10, 4, fill="#1b1b2b") + E(182, 194, 6, 8, fill="#1b1b2b") + C(184, 191, 2, fill="#fff")
        h += P("M108 194 Q120 200 132 194", fill="none", stroke="#7D6A8A", stroke_width=2.5, opacity=".7")
        h += P("M132 218 Q142 208 150 218 Q160 230 170 214", fill="none", stroke="#1b1b2b", stroke_width=3.5, stroke_linecap="round")
        h += R(146, 216, 8, 9, 2, fill="#E3C542")
        h += P("M168 218 Q172 234 168 246", fill="none", stroke="#8FD0EE", stroke_width=4, stroke_linecap="round")
        h += P("M226 120 q7 11 0 15 q-7 -4 0 -15 Z", fill="#8FD3FF")
        o += G(h, "rotate(-6 150 170)")
        o += stink(40, 330, "#8DBF3A") + stink(262, 330, "#8DBF3A") + stink(262, 250, "#8DBF3A")
        o += fly(58, 104, None) + fly(250, 70, None) + fly(52, 250, None)
    else:
        o += E(104, 292, 12, 20, fill=top) + E(196, 292, 12, 20, fill=top)
        o += R(108, 250, 84, 110, 40, fill=top)
        o += C(150, 160, 92, fill=f"url(#{s}sk)")
        o += P("M58 168 Q54 70 150 64 Q246 70 242 168 L230 192 L228 140 Q214 120 196 126 L186 112 L172 124 L160 108 L148 124 L134 110 L124 126 Q96 118 72 140 L70 192 Z", fill=hair)
        o += P("M96 98 Q124 76 156 76", fill="none", stroke="#4A5690", stroke_width=5, stroke_linecap="round")
        o += E(122, 176, 7, 9, fill="#1b1b2b") + C(124, 173, 2.5, fill="#fff")
        o += E(178, 176, 7, 9, fill="#1b1b2b") + C(180, 173, 2.5, fill="#fff")
        o += E(106, 198, 14, 8, fill="#FF8FA3", opacity=".55") + E(194, 198, 14, 8, fill="#FF8FA3", opacity=".55")
        o += P("M140 200 Q145 207 150 200 Q155 207 160 200", fill="none", stroke="#1b1b2b", stroke_width=3, stroke_linecap="round")
        o += sparkle(52, 90, 10, "#B07CFF") + sparkle(250, 110, 8, "#B07CFF") + sparkle(244, 50, 11, "#B07CFF")
    return svg(o, defs, "Bo, Squish style, " + ("neglected" if rot else "looked after"))

def board(title, h1, bg, panel, ink, font_h, char_fn, name, fresh_line, rot_line):
    bubble = ("display:flex;align-items:center;box-sizing:border-box;min-height:58px;width:100%;max-width:340px;"
              "background:#fff;border-radius:18px;padding:10px 16px;font-size:15px;line-height:1.35;color:#1b1b22;"
              "box-shadow:0 2px 0 rgba(0,0,0,.06)")
    def pnl(line, svgm, label):
        return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:10px;padding:20px 20px 18px;'
                f'background:{panel};border-radius:28px">'
                f'<p style="margin:0;{bubble}">{line}</p>{svgm}'
                f'<p style="margin:0;font-size:15px;font-weight:600;color:{ink}">{label}</p></div>')
    html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>
body{{margin:0}}
a{{color:#444}}a:hover{{color:#111}}
</style>
</helmet>
<div style="width:960px;height:620px;box-sizing:border-box;padding:32px 44px;background:{bg};font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:20px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:40px;line-height:1.05;color:{ink}">{h1}</h1>
<p style="margin:0;font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:24px;color:{ink}">Grumani</p>
</div>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px">
{pnl(fresh_line, char_fn(False), name + ", looked after")}
{pnl(rot_line, char_fn(True), name + ", 3 days neglected (hygiene, brain, fitness)")}
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":960,"height":620}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
    return html

if __name__ == "__main__":
    files = {
        "Main.dc.html": board("Option A, Soft Pop", "A · Soft Pop", "#DDEBFA", "rgba(255,255,255,.55)", "#16233A", "", styleA, "Gary",
                              "Fed, washed and quizzed. Marco, you&#39;re my favourite.",
                              "Marco hasn&#39;t washed me in 3 days. He&#39;s posted 4 stories though."),
        "StickerGrime.dc.html": board("Option B, Sticker Grime", "B · Sticker Grime", "#FFE34D", "rgba(255,255,255,.45)", "#141414", "", styleB, "Gina",
                              "Clean, clever and glowing. Thank you, Sofia.",
                              "Day 3 without a quiz. What&#39;s 2+2? Fish?"),
        "Squish.dc.html": board("Option C, Squish", "C · Squish", "#EEE3FF", "rgba(255,255,255,.6)", "#2A2147", "", styleC, "Bo",
                              "Squeezed, fed and very clever today.",
                              "Priya was on shower duty. I&#39;m now 40% fly."),
    }
    for name, html in files.items():
        open(f"project/{name}", "w").write(html)

    now = datetime.datetime.now(datetime.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    canvas = {"v": 3, "createdOnFiles": {"v": 1, "at": now}, "title": "Grumani: art style options",
              "launch": {"view": "canvas"}, "pages": [],
              "boards": {"Main.dc.html": {"x": 0, "y": 0, "w": 960, "h": 620, "title": "A · Soft Pop"},
                         "StickerGrime.dc.html": {"x": 1040, "y": 0, "w": 960, "h": 620, "title": "B · Sticker Grime"},
                         "Squish.dc.html": {"x": 2080, "y": 0, "w": 960, "h": 620, "title": "C · Squish"}},
              "order": ["Main.dc.html", "StickerGrime.dc.html", "Squish.dc.html"], "notes": {}, "designSystems": []}
    json.dump(canvas, open("project/canvas.json", "w"), indent=1)
    for n in files: print(n, len(open("project/" + n).read()))

