from build_flows import STYLE, phone, cell, page, WBAR
from PIL import Image
full = Image.open("sam_goal_t.png"); a = full.getchannel("A")
sil = Image.new("RGBA", full.size, (40, 40, 46, 255)); sil.putalpha(a); sil.save("opt_silhouette.png")
S = STYLE + ".tl3{border-radius:16px;height:84px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;font-weight:700;position:relative;overflow:hidden}"
S += ".tl3.on{background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.08)}.tl3.off{border:2px dashed #D6D6DC;color:#9a9aa6}.tl3 small{font-size:10px;color:#7a7a86;font-weight:600}"
def ico(p): return f'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">{p}</svg>'
picked = {"Face": ('<div style="width:34px;height:34px;border-radius:50%;background:url(sam_goal_face.png) center/cover"></div>', "Mark"),
          "Hair": ('<div style="width:34px;height:34px;border-radius:10px;background:url(onb_hair_0.png) center/cover"></div>', "Sara"),
          "Top": (ico('<path d="M8 4l-4 3 2 4 2-1v10h8V10l2 1 2-4-4-3a4 4 0 0 1-8 0z"/>'), "Jon"),
          "Shoes": (ico('<path d="M3 16v-3l5-1 3-4 3 2-1 3 7 2v1H3z"/><path d="M3 16h18"/>'), "Dan")}
names = ["Face", "Eyes", "Eye colour", "Brows", "Nose", "Mouth", "Hair", "Hair colour", "Top", "Bottoms", "Shoes", "Extra"]
tiles = ""
for n in names:
    if n in picked:
        im, who = picked[n]; tiles += f'<div class="tl3 on">{im}{n}<small>{who}</small></div>'
    else:
        tiles += f'<div class="tl3 off"><span style="font-size:20px;font-weight:800">?</span>{n}</div>'
A = phone('<div class="pg"><div class="t" style="margin-top:8px">Sam is being built</div><p class="lead" style="margin-bottom:10px">7h 12m left · 4 of 12 parts</p>'
    + '<div style="height:200px;border-radius:24px;background:#EEF7CF;position:relative;overflow:hidden;margin-bottom:12px"><img src="opt_silhouette.png" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-6px;height:118%">'
    + '<span style="position:absolute;right:14px;top:14px;background:#111;color:#B8E62E;font-weight:800;font-size:13px;border-radius:12px;padding:6px 11px">Revealed at birth</span></div>'
    + f'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">{tiles}</div></div><div class="foot"><div class="btn">Nudge the chat</div></div>')
def img(src, h=104): return f'<div style="height:440px;border-radius:24px;background:#EDEDEF;position:relative;overflow:hidden;margin-bottom:12px"><img src="{src}" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-4px;height:{h}%"></div>'
tags = '<div style="display:flex;flex-wrap:wrap;gap:6px">' + "".join(f'<span style="background:#EEF7CF;border-radius:10px;padding:5px 9px;font-size:12px;font-weight:700">{n} · {w}</span>' for n, w in (("Hair", "Sara"), ("Face", "Mark"), ("Top", "Jon"), ("Shoes", "Dan"))) + "</div>"
B = phone('<div class="pg"><div class="t" style="margin-top:8px">Sam is being built</div><p class="lead" style="margin-bottom:10px">7h 12m left · 4 of 12 parts</p>' + img("opt_default.png") + tags + '<p class="hint" style="margin-top:8px">The rest is a plain stand-in until someone picks it.</p></div><div class="foot"><div class="btn">Nudge the chat</div></div>')
C = phone('<div class="pg"><div class="t" style="margin-top:8px">Sam is being built</div><p class="lead" style="margin-bottom:10px">7h 12m left · 4 of 12 parts</p>' + img("opt_sketch.png") + tags + '</div><div class="foot"><div class="btn">Nudge the chat</div></div>')
open("buildopts.html", "w").write(page("options", [cell("A · Mystery until birth", "No body yet: a dark silhouette and the 12 cards. Each card fills in when picked (any order). He's seen for the first time at the reveal.", A),
    cell("B · Plain stand-in", "A normal plain person; each picked part replaces the plain one, so he changes piece by piece.", B),
    cell("C · Sketch being coloured in", "A pencil drawing of him; each picked part is coloured in.", C)]).replace(f"<style>{STYLE}</style>", f"<style>{S}</style>"))
