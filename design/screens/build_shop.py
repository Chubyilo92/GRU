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
    return f'<div class="gc"><div class="im"{" style=&quot;box-shadow:inset 0 0 0 2px #D4AF37&quot;" if prem else ""}>{"<em>Premium</em>" if prem else ""}<img src="sam_items/{img}" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:84%;max-height:88%;height:auto;filter:drop-shadow(0 2px 3px rgba(0,0,0,.28))"></div><b>{name}</b><span class="{"ok" if ok else ""}">{line}</span></div>'.replace("&quot;", '"')
C = coin(14)
grid = phone(TOPHOME + SEGSHOP + '<div style="display:flex;justify-content:space-between;background:#fff;border-radius:14px;padding:10px 14px;margin:10px 16px 0;font-size:13px"><span>Your points <b>620</b></span><span>Group pot <b>820</b></span></div>'
    + '<div class="chips"><b class="on">Tops</b><b>Bottoms</b><b>Shoes</b><b>Hats</b><b>Accessories</b><b>Hair</b><b>Room</b></div><div class="gr">'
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
    chips = "".join(f'<b class="on">{c}</b>' if c == active else f"<b>{c}</b>" for c in ["Tops", "Bottoms", "Shoes", "Hats", "Accessories", "Hair", "Room"])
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
    cell("2 · Shop: Bottoms", "Same grid for trousers. The other categories work the same way (next sheet).", bottoms),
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


# ---------------------------------------------------------------- second sheet: Shoes, Hats, Accessories, Hair, Room
CD = '<i style="display:inline-block;width:20px;height:20px;border-radius:50%;background:#F5B800;vertical-align:-3px;margin-right:6px"></i>'
def headpv(img, tag):
    return f'<div class="pv"><img src="sam_items/{img}" style="left:50%;bottom:-4px;height:372px"><span class="tag">{tag}</span></div>'
def itempage(pv, name, cat, price, dots_html, note=""):
    return phone(TOP + pv + head(name, cat, CD + str(price)) + dots_html + BTN("Buy with my points")
        + '<div class="alt" style="margin-top:10px;justify-content:center;font-weight:700">Ask the group &middot; pot has 820</div>' + note + tabs("Shop"), bg="#F5F5F5")
def dd(cols): return '<div class="dots">' + "".join(f'<i style="background:{c}' + (';box-shadow:0 0 0 2px #fff,0 0 0 4px #111111' if k == 0 else '') + '"></i>' for k, c in enumerate(cols)) + '</div>'
shoes = gridof("Shoes", gc("c_shoe_0.png", "White trainers", "&check; In wardrobe", ok=True) + gc("c_shoe_1.png", "Black trainers", C + " 50") + gc("c_shoe_2.png", "High-tops", C + " 150")
    + gc("c_shoe_3.png", "Slides and socks", C + " 50") + gc("c_shoe_4.png", "Boots", C + " 150") + gc("c_shoe_5.png", "Bunny slippers", C + " 50")
    + gc("c_shoe_7.png", "Running shoes", C + " 150") + gc("c_pshoe_0.png", "Platform boots", "Grumani+", True) + gc("c_pshoe_2.png", "Cowboy boots", "Grumani+", True))
hats = gridof("Hats", gc("c_hat_1.png", "Cap", C + " 50") + gc("c_hat_2.png", "Beanie", C + " 50") + gc("c_hat_3.png", "Bucket hat", C + " 150")
    + gc("c_hat_0.png", "Backwards cap", C + " 50") + gc("c_hat_4.png", "Headband", C + " 50") + gc("c_hat_5.png", "Durag", C + " 150")
    + gc("c_hat_7.png", "Turban", C + " 150") + gc("c_phat_0.png", "Gold crown", "Grumani+", True) + gc("c_phat_1.png", "Cowboy hat", "Grumani+", True))
acc = gridof("Accessories", gc("c_acc_0.png", "Glasses", C + " 150") + gc("c_acc_1.png", "Sunglasses", C + " 150") + gc("c_acc_2.png", "Headphones", C + " 150")
    + gc("c_acc_3.png", "Gold chain", C + " 400") + gc("c_acc_4.png", "Hoops", C + " 150") + gc("c_acc_5.png", "Watch", C + " 150"))
hair = gridof("Hair", gc("c_hair_0.png", "Quiff", C + " 150") + gc("c_hair_1.png", "Afro", C + " 150") + gc("c_hair_2.png", "Curly top", C + " 150")
    + gc("c_hair_3.png", "Man bun", C + " 150") + gc("c_hair_4.png", "Mohawk", C + " 150") + gc("c_hair_5.png", "Slicked back", C + " 150")
    + gc("c_hair_6.png", "High top fade", C + " 150") + gc("c_hair_7.png", "Side part", C + " 150") + gc("c_hair_8.png", "Cornrows", C + " 150"))
room = gridof("Room", gc("c_room_0.png", "Lava lamp", C + " 400") + gc("c_room_1.png", "Floor speaker", C + " 400") + gc("c_room_2.png", "Punch bag", C + " 400")
    + gc("c_room_3.png", "Round rug", C + " 150") + gc("c_room_4.png", "Clock", C + " 150") + gc("c_room_5.png", "Bean bag", C + " 150")
    + gc("c_room_6.png", "Arcade machine", C + " 400") + gc("c_room_7.png", "Mini fridge", "Grumani+", True) + gc("c_room_8.png", "Gold statue", "Grumani+", True))
p_shoes = itempage('<div class="pv"><img src="sam_items/full_hightops.png" style="left:50%;bottom:8px;height:600px"><span class="tag">On Sam</span></div>', "High-tops", "Shoes", 150, dd(["#F2F2F2", "#111111", "#C0392B"]))
p_hat = itempage(headpv("hd_hat_2.png", "On Sam"), "Beanie", "Hats", 50, dd(["#E4B84A", "#1F3F8A", "#2A2B30"]))
p_acc = itempage(headpv("hd_acc_2.png", "On Sam"), "Headphones", "Accessories", 150, dd(["#F2F2F2", "#111111"]))
p_hair = itempage(headpv("hd_hair_0.png", "On Sam"), "Quiff", "Hair", 150, dd(["#5A3A22", "#111111", "#C9A24A"]))
html2 = page("Grumani shop: shoes, hats, accessories, hair, room", [
    cell("1 · Shoes", "Each item alone. Same grid for every category.", shoes),
    cell("2 · Hats", "", hats),
    cell("3 · Accessories", "", acc),
    cell("4 · Hair", "", hair),
    cell("5 · Room", "Room pieces for every spot. Decorate then offers Get more, filtered to that spot.", room),
    cell("6 · Item: shoes", "Tap an item: Sam wears it, in full.", p_shoes),
    cell("7 · Item: hat", "Hats, hair and accessories show his head, bigger.", p_hat),
    cell("8 · Item: accessory", "", p_acc),
    cell("9 · Item: hair", "", p_hair)])
html2 = html2.replace(f"<style>{CSS}</style>", f"<style>{CSS}{CSSX}</style>")
open("shop-more.html", "w").write(html2)
print("more ok")


# ---------------------------------------------------------------- Wardrobe and Decorate
SEGW = '<div class="seg" style="margin:10px 16px 0"><div>Shop</div><div class="on">Wardrobe</div></div>'
def owned(img, name, sel=False, off=""):
    st = ' style="opacity:.42"' if off else ""
    ring = "box-shadow:inset 0 0 0 2.5px #111111;" if sel else ""
    tick = '<em style="background:#111111;left:auto;right:10px">&check;</em>' if sel else ""
    return (f'<div class="gc"{st}><div class="im" style="{ring}">{tick}<img src="sam_items/{img}" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:84%;max-height:88%;height:auto;filter:drop-shadow(0 2px 3px rgba(0,0,0,.28))"></div>'
            f'<b>{name}</b><span style="color:#777777;font-weight:600">{off if off else ("Wearing" if sel else "Owned")}</span></div>')
def wprev(img, tag="He is wearing", h=252):
    return f'<div class="pv" style="height:{h}px"><img src="sam_items/{img}" style="left:50%;{'bottom:-6px;height:%dpx' % (h+80) if img.startswith('hd_') else 'top:6px;height:%dpx' % (h*2+40)}"><span class="tag">{tag}</span></div>'
def note(t, locked=False):
    bg = "#EDEDED" if locked else "#fff"
    return f'<div style="margin:10px 16px 0;background:{bg};border-radius:14px;padding:10px 14px;font-size:13px;font-weight:600;display:flex;gap:8px;align-items:center">{t}</div>'
CHIPS = lambda a: '<div class="chips">' + "".join(f'<b class="on">{c}</b>' if c == a else f"<b>{c}</b>" for c in ["Tops", "Bottoms", "Shoes", "Hats", "Accessories", "Hair"]) + "</div>"
w1 = phone(TOPHOME + SEGW + wprev("full_hoodie.png") + note("You can change his outfit once a day") + CHIPS("Tops")
    + '<div class="gr">' + owned("c_top_0.png", "White tee") + owned("c_top_3.png", "Hoodie", True) + owned("c_top_5.png", "Puffer vest") + '</div>'
    + BTN("Wear now") + tabs("Shop"), bg="#F5F5F5")
w2 = phone(TOPHOME + SEGW + wprev("full_hoodie.png") + note("Locked by Sara's outfit for 1h 12m", True) + CHIPS("Tops")
    + '<div class="gr">' + owned("c_top_0.png", "White tee") + owned("c_top_3.png", "Hoodie", True) + owned("c_top_5.png", "Puffer vest") + '</div>'
    + BTN("Wear now", "background:#DADADA;color:#8A8A8A") + tabs("Shop"), bg="#F5F5F5")
w3 = phone(TOPHOME + SEGW + wprev("hd_hat_1.png", h=252) + note("You can change his outfit once a day") + CHIPS("Accessories")
    + '<div class="gr">' + owned("c_acc_0.png", "Glasses") + owned("c_acc_2.png", "Headphones", False, "No headphones with a cap") + owned("c_acc_5.png", "Watch") + '</div>'
    + BTN("Wear now") + tabs("Shop"), bg="#F5F5F5")

SPOTS12 = [("ceiling", 200, 95), ("window", 253, 170), ("backwall", 95, 195), ("leftwall", 28, 265), ("rightwall", 372, 235), ("bed", 95, 340), ("desk", 350, 330),
           ("seat", 255, 412), ("floor", 170, 425), ("corner", 372, 405), ("walls", 372, 150), ("flooring", 300, 435)]
def marks(sel=None):
    h = ""
    for n, x, y in SPOTS12:
        on = n == sel
        h += (f'<div style="position:absolute;left:{x-16}px;top:{y-16}px;width:32px;height:32px;border-radius:50%;background:{"#111111" if on else "#fff"};'
              f'box-shadow:0 0 0 3px {"#B8E62E" if on else "rgba(255,255,255,.6)"},0 3px 10px rgba(0,0,0,.25);z-index:6;display:flex;align-items:center;justify-content:center">'
              f'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="{"#fff" if on else "#111111"}" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></div>')
    return h
DONE = '<div class="top"><div style="display:flex;align-items:center;gap:6px;background:#fff;border-radius:24px;padding:0 16px 0 10px;height:42px;font-weight:700;font-size:16px;box-shadow:0 2px 10px rgba(0,0,0,.08)"><span style="font-size:28px;line-height:1;margin-top:-3px">&lsaquo;</span>Done</div></div>'
ROOMTOP = '<div style="position:absolute;left:0;top:0;width:402px;height:452px;background:url(home/c_d6.png) 0 0/402px 452px"></div><img src="sam_d6_t.png" style="position:absolute;left:236px;top:183px;height:255px;transform:translateX(-50%);z-index:3">'
PANEL = lambda inner: f'<div style="position:absolute;left:0;right:0;top:432px;bottom:84px;background:#F5F5F5;border-radius:24px 24px 0 0;z-index:7;padding:18px 18px 0;box-shadow:0 -6px 20px rgba(0,0,0,.08)">{inner}</div>'
d1 = phone(ROOMTOP + DONE + marks() + PANEL('<div style="font-family:Archivo;font-size:24px;letter-spacing:-.4px">Decorate</div><p style="font-size:14px;color:#555555;margin:6px 0 0;line-height:1.4">Tap a spot to change it. The Grumani mark above the bed stays.</p>'
    '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><span class="chip w">12 spots</span></div>') + tabs("Home"), bg="#F5F5F5")
def trayitem(img, name, state, on=False):
    ring = "box-shadow:inset 0 0 0 2.5px #111111;" if on else ""
    return (f'<div style="width:96px;flex:none"><div style="height:96px;border-radius:14px;background:#fff;position:relative;{ring}">'
            f'<img src="sam_items/{img}" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:80%;max-height:84%;filter:drop-shadow(0 2px 3px rgba(0,0,0,.28))"></div>'
            f'<div style="font-size:12.5px;font-weight:700;margin-top:6px">{name}</div><div style="font-size:12px;color:#777777;font-weight:600">{state}</div></div>')
more = ('<div style="width:96px;flex:none"><div style="height:96px;border-radius:14px;background:#111111;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px;text-align:center;line-height:1.2">Get<br>more</div></div>')
d2 = phone(ROOMTOP + DONE + marks("corner") + PANEL('<div style="display:flex;justify-content:space-between;align-items:baseline"><div style="font-family:Archivo;font-size:24px;letter-spacing:-.4px">Corner</div><span class="muted" style="font-size:13px">Tap one to place it</span></div>'
    '<div style="display:flex;gap:10px;margin-top:14px;overflow:hidden">' + trayitem("c_room_0.png", "Lava lamp", "In the room", True) + trayitem("c_room_1.png", "Floor speaker", "Owned") + trayitem("c_room_2.png", "Punch bag", "Owned") + more + '</div>') + tabs("Home"), bg="#F5F5F5")
html3 = page("Grumani wardrobe", [
    cell("1 · Wardrobe", "The second segment of the Shop tab. Everything he owns. Tap to try it, Wear now to put it on. Back is the Shop segment above.", w1),
    cell("2 · Locked", "After someone dresses him, the outfit is locked for 2 hours and says whose it is and for how long.", w2),
    cell("3 · A clash", "An item that cannot go with what he wears is greyed, with the reason.", w3)])
html3 = html3.replace(f"<style>{CSS}</style>", f"<style>{CSS}{CSSX}</style>")
open("wardrobe.html", "w").write(html3)
html4 = page("Grumani decorate", [
    cell("1 · Decorate", "The pencil on Home opens this. The 12 spots light up; Done (top left) leaves. The Grumani mark above the bed is always there.", d1),
    cell("2 · A spot", "Tap a spot: a tray of what he owns for it. Get more opens the Shop on that spot.", d2)])
html4 = html4.replace(f"<style>{CSS}</style>", f"<style>{CSS}{CSSX}</style>")
open("decorate.html", "w").write(html4)
print("wardrobe ok")
