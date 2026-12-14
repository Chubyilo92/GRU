"""Shop pictures, part 2: shoes done in shopcut.py; here hats, accessories, hair and room pieces alone (cut out by comparing with the same render without them),
plus the head crops Sam wears them in on the item page. Output ../screens/sam_items/."""
import subprocess, tempfile
from PIL import Image, ImageChops, ImageFilter
import screenassets as sa
from screenassets import fixed, OUT
import room as RM, pieces as PZ
I = OUT + "sam_items/"
BASE = dict(top="White tee", bottom="Baggy grey jeans", shoes="White trainers")
HEAD = (40, 10, 260, 250)

def head(key, **kw): return fixed("m", key, HEAD, (880, 960), **{**BASE, **kw}).convert("RGBA")

def mask_cut(a, b, out, pad=8, grow=5, thr=14):
    d = ImageChops.difference(a.convert("RGB"), b.convert("RGB")).convert("L").point(lambda v: 255 if v > thr else 0)
    d = d.filter(ImageFilter.MaxFilter(grow)).filter(ImageFilter.MinFilter(3))
    m = ImageChops.multiply(d, a.getchannel("A")); bb = m.getbbox()
    res = Image.new("RGBA", a.size, (0, 0, 0, 0)); res.paste(a, (0, 0), m)
    res = res.crop((max(bb[0] - pad, 0), max(bb[1] - pad, 0), bb[2] + pad, bb[3] + pad)); res.save(I + out); print(out, res.size)

HATS = ["Backwards cap", "Cap", "Beanie", "Bucket hat", "Headband", "Durag", "Hijab", "Turban", "Kippah"]
for i, h in enumerate(HATS):
    mask_cut(head(f"ha{i}", hat=h), head(f"hb{i}"), f"c_hat_{i}.png", thr={0: 6, 2: 12, 7: 10}.get(i, 22))
    head(f"hw{i}", hat=h).save(I + f"hd_hat_{i}.png")
ACCS = ["Glasses", "Sunglasses", "Headphones", "Gold chain", "Hoops", "Watch"]
FULL = (0, 40, 300, 640)
for i, a in enumerate(ACCS):
    if a in ("Watch", "Gold chain"):   # on the wrist or chest: use the full body
        A = fixed("m", f"aa{i}", FULL, (900, 1800), acc=a, **BASE).convert("RGBA"); B = fixed("m", f"ab{i}", FULL, (900, 1800), **BASE).convert("RGBA")
        mask_cut(A, B, f"c_acc_{i}.png", pad=14, grow=9)
    else:
        mask_cut(head(f"aa{i}", acc=a), head(f"ab{i}"), f"c_acc_{i}.png")
    head(f"aw{i}", acc=a).save(I + f"hd_acc_{i}.png")
STY = ["Quiff", "Afro", "Curly top", "Man bun", "Mohawk", "Slicked back", "High top fade", "Side part", "Cornrows"]
for i, s in enumerate(STY):
    mask_cut(head(f"sa{i}", style=s), head(f"sb{i}", style="Bald"), f"c_hair_{i}.png", thr=28)
    head(f"sw{i}", style=s).save(I + f"hd_hair_{i}.png")

def room_png(spot, fn, col, w=900):
    S = PZ.SPOTS[spot]
    try: over = fn(col)
    except TypeError: over = fn()
    und = ""
    if over.startswith("<!--U-->"): und, over = over[8:], ""
    o, defs = RM.room("pz", day=10, hide=S["hide"], over=over, under=und)
    sv = RM.svg(o, defs, "room", 600).replace('width="600" height="600"', f'width="{w}" height="{w}"')
    p = tempfile.mktemp(suffix=".svg"); open(p, "w").write(sv)
    subprocess.run(["rsvg-convert", "-w", str(w), p, "-o", p + ".png"], check=True)
    return Image.open(p + ".png").convert("RGBA")

def empty(spot, w=900):
    S = PZ.SPOTS[spot]
    o, defs = RM.room("pz", day=10, hide=S["hide"], over="", under="")
    sv = RM.svg(o, defs, "room", 600).replace('width="600" height="600"', f'width="{w}" height="{w}"')
    p = tempfile.mktemp(suffix=".svg"); open(p, "w").write(sv)
    subprocess.run(["rsvg-convert", "-w", str(w), p, "-o", p + ".png"], check=True)
    return Image.open(p + ".png").convert("RGBA")

ROOM = [("corner", "Lava lamp", 1), ("corner", "Floor speaker", 0), ("corner", "Punch bag", 0), ("floor", "Round rug", 0), ("leftwall", "Clock", 0),
        ("seat", "Bean bag", 0), ("corner", "Arcade machine", 0), ("corner", "Mini fridge", 0), ("corner", "Gold statue", 0)]
for i, (spot, name, col) in enumerate(ROOM):
    S = PZ.SPOTS[spot]
    fn = next(f for n, f, c in S["points"] + S["premium"] if n == name)
    mask_cut(room_png(spot, fn, col), empty(spot), f"c_room_{i}.png", pad=6, grow=3)

# Premium shoes and hats alone
for i, sname in ((0, "Platform boots"), (2, "Cowboy boots")):
    A = fixed("m", f"ps{i}", (0, 40, 300, 640), (900, 1800), top="White tee", bottom="Baggy grey jeans", shoes=sname).convert("RGBA")
    B = fixed("m", f"pb{i}", (0, 40, 300, 640), (900, 1800), **BASE).convert("RGBA")
    mask_cut(A, B, f"c_pshoe_{i}.png", pad=10, grow=5, thr=14)
for i, hname in ((0, "Gold crown"), (1, "Cowboy hat")):
    mask_cut(head(f"pha{i}", hat=hname), head(f"phb{i}"), f"c_phat_{i}.png", thr=22)
fixed("m", "ftop", (0, 40, 300, 640), (400, 800), top="White tee", bottom="Baggy grey jeans", shoes="High-tops").save(I + "full_hightops.png")
