"""shop.html: the Shop grid, and what opens when you tap an item. Every item (points or Premium) opens a try-on first; room items show the whole room."""
import sys, os, subprocess, tempfile
sys.path.insert(0, "../renderer")
import room as RM, pieces as PZ
from build_p1 import CSS, phone, cell, page, tabs, ic, ICON, plus
from build_reward import coin, CSS2 as RCSS

def render(spot, name, colour, out):
    S = PZ.SPOTS[spot]
    fn = next(f for n, f, c in S["points"] + S["premium"] if n == name)
    try: over = fn(colour)
    except TypeError: over = fn()
    und = ""
    if over.startswith("<!--U-->"): und, over = over[8:], ""
    o, defs = RM.room("pz", day=10, hide=S["hide"], over=over, under=und)
    sv = RM.svg(o, defs, "room", 600).replace('viewBox="0 0 600 600"', 'viewBox="0 0 600 600"').replace('width="600" height="600"', 'width="1000" height="1000"')
    p = tempfile.mktemp(suffix=".svg"); open(p, "w").write(sv)
    subprocess.run(["rsvg-convert", "-w", "1000", p, "-o", out], check=True)
render("corner", "Lava lamp", 1, "shop_lava.png")
render("corner", "Gold speaker", 0, "shop_gold.png")

CSSX = RCSS + """
.pv{position:relative;margin:8px 16px 0;height:372px;border-radius:24px;overflow:hidden;background:#E9E9E9}
.pv .r{position:absolute;inset:0;background-size:cover;background-position:center}
.pv img{position:absolute;left:53%;transform:translateX(-50%);bottom:92px;height:214px}
.tag{position:absolute;left:12px;top:12px;z-index:3;background:#111111;color:#fff;font-weight:800;font-size:12px;border-radius:10px;padding:5px 10px}
.dots{display:flex;gap:12px;margin:14px 20px 0}.dots i{width:30px;height:30px;border-radius:50%;display:block}
.chips{display:flex;gap:8px;margin:10px 16px 0;overflow:hidden}.chips b{flex:none;font-size:14px;font-weight:700;padding:9px 16px;border-radius:20px;background:#EDEDED;color:#555555}.chips b.on{background:#111111;color:#fff}
.gr{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 16px 0}.gc{background:#fff;border-radius:16px;padding:6px;position:relative}
.gc .im{height:112px;border-radius:12px;background:#EDEDED;position:relative;overflow:hidden}
.gc b{display:block;font-size:12.5px;margin:6px 2px 0}.gc span{display:block;font-size:12px;margin:1px 2px 2px;font-weight:700;color:#555555}.gc .ok{color:#1F8A4C}
.gc em{position:absolute;left:10px;top:10px;font-style:normal;font-size:10px;font-weight:800;background:#111111;color:#fff;border-radius:7px;padding:3px 7px;z-index:2}
.alt{margin:10px 16px 0;border:1.5px solid #E6E6E6;border-radius:16px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;background:#fff}
"""
TOPHOME = '<div class="top"><div class="pill"><div class="av" style="background-image:url(sam_d6_face.png)"></div>Sam ▾</div><div class="coin"><div class="c"></div>620</div></div>'
TOP = '<div class="top"><div style="display:flex;align-items:center;gap:6px;background:#fff;border-radius:24px;padding:0 16px 0 10px;height:42px;font-weight:700;font-size:16px;box-shadow:0 2px 10px rgba(0,0,0,.08)"><span style="font-size:28px;line-height:1;margin-top:-3px">&lsaquo;</span>Shop</div><div class="coin"><div class="c"></div>620</div></div>'
SEG = ''
SEGSHOP = '<div class="seg" style="margin:10px 16px 0"><div class="on">Shop</div><div>Wardrobe</div></div>'
def dots(cols, sel=0): return '<div class="dots">' + "".join(f'<i style="background:{c};{"box-shadow:0 0 0 2px #fff,0 0 0 4px #111111" if k==sel else ""}"></i>' for k, c in enumerate(cols)) + '</div>'
def preview(img, tag, prem=False):
    return f'<div class="pv" style="{"box-shadow:0 0 0 3px #D4AF37" if prem else ""}"><div class="r" style="background-image:url({img})"></div><img src="sam_d10_t.png"><span class="tag">{tag}</span></div>'
def head(name, sub, price=""): return f'<div style="display:flex;justify-content:space-between;align-items:baseline;margin:14px 20px 0"><b style="font-family:Archivo;font-size:26px;letter-spacing:-.5px">{name}</b><b style="font-size:22px">{price}</b></div><div class="muted" style="margin:3px 20px 0;font-size:14px">{sub}</div>'
BTN = lambda t, st="": f'<div class="btn" style="margin:16px 16px 0;font-size:17px;padding:16px;{st}">{t}</div>'

def gc(img, name, line, prem=False, ok=False):
    return f'<div class="gc"><div class="im"{" style=&quot;box-shadow:inset 0 0 0 2px #D4AF37&quot;" if prem else ""}>{"<em>Premium</em>" if prem else ""}<img src="sam_items/{img}" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:84%;max-height:88%;height:auto"></div><b>{name}</b><span class="{"ok" if ok else ""}">{line}</span></div>'.replace("&quot;", '"')
C = coin(14)
grid = phone(TOPHOME + SEGSHOP + '<div style="display:flex;justify-content:space-between;background:#fff;border-radius:14px;padding:10px 14px;margin:10px 16px 0;font-size:13px"><span>Your points <b>620</b></span><span>Group pot <b>820</b></span></div>'
    + '<div class="chips"><b class="on">Tops</b><b>Bottoms</b><b>Shoes</b><b>Hats</b><b>Extras</b></div><div class="gr">'
    + gc("c_top_0.png", "White tee", "&check; In wardrobe", ok=True) + gc("c_top_1.png", "Graphic tee", C + " 50") + gc("c_top_2.png", "Tank top", C + " 150")
    + gc("c_top_3.png", "Hoodie", C + " 150") + gc("c_top_4.png", "Zip hoodie", "Grumani+", True) + gc("c_top_5.png", "Puffer vest", "&check; In wardrobe", ok=True)
    + gc("c_top_6.png", "Puffer jacket", "Grumani+", True) + gc("c_top_7.png", "Varsity jacket", "Grumani+", True) + gc("c_top_8.png", "Knit sweater", C + " 150")
    + '</div>' + tabs("Shop"), bg="#F5F5F5")
def bodypv(img, tag, prem=False):
    return f'<div class="pv" style="{"box-shadow:0 0 0 3px #D4AF37" if prem else ""}"><img src="sam_items/{img}" style="left:50%;bottom:-6px;height:360px"><span class="tag">{tag}</span></div>'
hoodie = phone(TOP + bodypv("full_hoodie.png", "On Sam") + head("Hoodie", "Tops", '<i style="display:inline-block;width:20px;height:20px;border-radius:50%;background:#F5B800;vertical-align:-3px;margin-right:6px"></i>' + "150")
    + '<div class="dots"><i style="background:#8A8A8A;box-shadow:0 0 0 2px #fff,0 0 0 4px #111111"></i><i style="background:#1F3F8A"></i><i style="background:#7A1F2B"></i></div>'
    + BTN("Buy with my points") + '<div class="alt" style="margin-top:10px;justify-content:center;font-weight:700">Ask the group &middot; pot has 820</div>' + tabs("Shop"), bg="#F5F5F5")
varsity = phone(TOP + bodypv("full.png", "Premium", True) + head("Varsity jacket", "Tops &middot; Premium", "&pound;1.99")
    + '<div class="dots"><i style="background:#2F5D3A;box-shadow:0 0 0 2px #fff,0 0 0 4px #111111"></i><i style="background:#1F3F8A"></i><i style="background:#7A1F2B"></i></div>'
    + BTN("Buy &middot; &pound;1.99") + '<div class="alt"><div><b style="font-size:15px">Take it with Grumani+</b><div class="muted" style="font-size:12px;margin-top:2px">2 premium items a week &middot; &pound;3.99 a month</div></div><i class="chev"></i></div>' + tabs("Shop"), bg="#F5F5F5")

def gridof(active, tiles, extra=""):
    chips = "".join(f'<b class="on">{c}</b>' if c == active else f"<b>{c}</b>" for c in ["Tops", "Bottoms", "Shoes", "Hats", "Extras"])
    return phone(TOPHOME + SEGSHOP + '<div style="display:flex;justify-content:space-between;background:#fff;border-radius:14px;padding:10px 14px;margin:10px 16px 0;font-size:13px"><span>Your points <b>620</b></span><span>Group pot <b>820</b></span></div>'
        + f'<div class="chips">{chips}</div><div class="gr">' + tiles + '</div>' + tabs("Shop"), bg="#F5F5F5")
bottoms = gridof("Bottoms", gc("c_bot_1.png", "Grey jeans", "&check; In wardrobe", ok=True) + gc("c_bot_0.png", "Light jeans", C + " 150") + gc("c_bot_2.png", "Dark jeans", C + " 150")
    + gc("c_bot_3.png", "Cargo pants", C + " 150") + gc("c_bot_4.png", "Joggers", C + " 150") + gc("c_bot_5.png", "Shorts", C + " 50")
    + gc("c_prem_bot_0.png", "Parachute pants", "Grumani+", True) + gc("c_prem_bot_1.png", "Leather trousers", "Grumani+", True) + gc("c_bot_6.png", "Pink joggers", C + " 150"))
cargo = phone(TOP + bodypv("full_cargo.png", "On Sam") + head("Cargo pants", "Bottoms", '<i style="display:inline-block;width:20px;height:20px;border-radius:50%;background:#F5B800;vertical-align:-3px;margin-right:6px"></i>' + "150")
    + '<div class="dots"><i style="background:#B8A27A;box-shadow:0 0 0 2px #fff,0 0 0 4px #111111"></i><i style="background:#3A4A3A"></i><i style="background:#1F1F1F"></i></div>'
    + BTN("Buy with my points") + '<div class="alt" style="margin-top:10px;justify-content:center;font-weight:700">Ask the group &middot; pot has 820</div>' + tabs("Shop"), bg="#F5F5F5")
# room piece, points
s1 = phone(TOP + SEG + preview("shop_lava.png", "Trying it in his room")
    + head("Lava lamp", "Corner", '<i style="display:inline-block;width:20px;height:20px;border-radius:50%;background:#F5B800;vertical-align:-3px;margin-right:6px"></i>' + "400") + dots(["#E8483C", "#2FB3A6", "#F0A020"], 1)
    + BTN("Buy with my points") + '<div class="alt" style="margin-top:10px;justify-content:center;font-weight:700">Ask the group</div>' + tabs("Shop"), bg="#F5F5F5")
# 2 · a Premium item, not subscribed
s2 = phone(TOP + SEG + preview("shop_gold.png", "Premium", True)
    + head("Gold speaker", "Corner · Premium", "&pound;1.99") + BTN("Buy &middot; &pound;1.99")
    + '<div class="alt"><div><b style="font-size:15px">Take it with Grumani+</b><div class="muted" style="font-size:12px;margin-top:2px">2 premium items a week &middot; &pound;3.99 a month</div></div><i class="chev"></i></div>' + tabs("Shop"), bg="#F5F5F5")
# 3 · a Premium item, already subscribed, with the one-line confirm
s3 = phone(TOP + SEG + preview("shop_gold.png", "Premium", True)
    + head("Gold speaker", "Corner · Premium", "&pound;1.99") + BTN("Buy &middot; &pound;1.99")
    + '<div class="alt"><div><b style="font-size:15px">Take it with Grumani+</b><div class="muted" style="font-size:12px;margin-top:2px">1 of 2 left this week</div></div><i class="chev"></i></div>'
    + '<div class="sheetbg"></div><div class="sheet" style="z-index:50;padding-bottom:26px"><div class="grab"></div><div style="font-family:Archivo;font-size:24px;letter-spacing:-.5px;margin:6px 2px">Take the Gold speaker?</div>'
    + '<p style="font-size:15px;color:#555555;line-height:1.45;margin:8px 2px 18px">It uses 1 of your 2 Grumani+ items this week. You will have 1 left until Monday.</p>'
    + '<div class="btn" style="font-size:18px;padding:17px">Take it</div><div class="btn" style="background:#fff;color:#111111;border:1.5px solid #D0D0D0;margin-top:10px">Not now</div></div>', bg="#F5F5F5")
html = page("Grumani shop", [
    cell("1 · Shop: Tops", "Each item alone, so you see what you are buying. Points, or Grumani+ for Premium. The chips switch category.", grid),
    cell("2 · Shop: Bottoms", "Same grid for trousers. Shoes, Hats and Extras work the same way.", bottoms),
    cell("3 · Tap an item: Sam tries it on", "Only now does Sam wear it. Nothing is bought until a button is pressed. Back returns to the grid.", hoodie),
    cell("4 · Item: bottoms", "Same page for trousers: Sam in full, the item on him.", cargo),
    cell("5 · Item: Premium", "Gold outline and tag. Buy for 1.99, or the quiet Grumani+ row under it.", varsity),
    cell("6 · Room item", "A room piece opens in his whole room, so you can see what it sits next to.", s1),
    cell("7 · Premium room item", "Same page, gold outline. The piece glows in the room.", s2),
    cell("8 · Premium, already on Grumani+", "The row shows how many are left. One line to confirm so a mis-tap cannot use one up. Not now closes it.", s3),
    cell("9 · Grumani+", "From the Grumani+ row. Price, what you get, renewal and cancel wording, Terms, Privacy, Restore. The cross closes it.", plus)])
html = html.replace("</head>", "<style>@font-face{font-family:Archivo;src:url(../brand/archivo-black-latin-400-normal.woff2)}</style></head>", 1)
html = html.replace(f"<style>{CSS}</style>", f"<style>{CSS}{CSSX}</style>")
NEUT = {"#F6F6F7": "#F5F5F5", "#7a7a86": "#777777", "#E2E2E6": "#E2E2E2", "#EDEDEF": "#EDEDED", "#E6E6EA": "#E6E6E6", "#A3A3AE": "#A3A3A3", "#ECECF0": "#ECECEC", "#55555F": "#555555", "#4b4b57": "#4B4B4B"}
for a, b in NEUT.items(): html = html.replace(a, b).replace(a.lower(), b)
open("shop.html", "w").write(html)
print("ok")
