"""The room's pieces for the shop and Decorate (M5), drawn by design/renderer (room.py, pieces*.py, marks.py: the approved
art, never changed) and saved as WebP pictures in apps/mobile/assets/room-pieces/. Each picture is cut to its own box in the
600 x 600 room, so the phone stacks them: walls and floor, wall and floor coverings, the window, his Grumani mark, the
starter furniture (left out where a piece takes its spot), the day's mess, then the pieces.
Also writes two lists: packages/config/src/roomPieces.ts (what each spot offers, for the shop and the server) and
apps/mobile/src/shared/roomArt.ts (the pictures and their boxes).
Run:  python3 apps/mobile/scripts/make-room-pieces.py
Needs rsvg-convert, Pillow and the fonts Archivo Black, Poppins, Pacifico, Fredoka and Dancing Script installed."""
import os, sys, re, json, shutil, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..", "..")
sys.path.insert(0, os.path.join(ROOT, "design", "renderer"))
sys.dont_write_bytecode = True
import room as R, pieces as PZ, pieces_c as PC, marks as MK
from PIL import Image

OUT = os.path.join(HERE, "..", "assets", "room-pieces")
SCALE = 1.6
ALL = ("print", "rug", "bed", "desk", "tv", "plant")
scarf_fn = R.grumani_scarf
R.grumani_scarf = lambda d, m=0.0, c=0: "<!--S-->"

src = open(os.path.join(ROOT, "design", "renderer", "room.py")).read()
marker = "n = round(m * 18 + f_ * 16)"
assert marker in src
tidy_ns = {"__name__": "room_tidy", "__file__": os.path.join(ROOT, "design", "renderer", "room.py")}
exec(compile(src.replace(marker, "n = 0"), "room_tidy", "exec"), tidy_ns)
tidy_ns["grumani_scarf"] = R.grumani_scarf

def parts(day, hide=ALL, fn=None, wallc=None):
    """The room of a day cut at its two seams: (walls and floor, window, light and everything after), and its defs."""
    o, defs = (fn or R.room)("r", day=day, hide=hide, under="<!--U-->", over="<!--O-->", wallc=wallc)
    shell, rest = o.split("<!--U-->")
    window, after = rest.split("<!--S-->")
    return shell, window, after.replace("<!--O-->", ""), defs

shell10, window10, light, DEFS = parts(10)
def starter(name):
    """One piece of starter furniture on day 10: what appears when only it is shown."""
    if name == "print":
        w = parts(10, tuple(h for h in ALL if h != name))[1]
        assert w.startswith(window10); return w[len(window10):]
    a = parts(10, tuple(h for h in ALL if h != name and not (name == "tv" and h == "desk")))[2]
    base = parts(10, tuple(h for h in ALL if h != "desk"))[2] if name == "tv" else light
    k = 0
    while k < len(base) and a[k] == base[k]: k += 1
    tail = len(base) - k
    return a[k:len(a) - tail] if tail else a[k:]

jobs = []   # (file name, svg inner, defs)
def add(name, inner, defs=DEFS): jobs.append((name, inner, defs))

for day in (7, 8, 9, 10):
    s, w, after, defs = parts(day)
    add(f"shell-{day}", s, defs); add(f"window-{day}", w + light, defs)
    if day < 10:
        assert after.startswith(light); add(f"mess-{day}", after[len(light):], defs)
        _, _, ta, tdefs = parts(day, fn=tidy_ns["room"]); add(f"mess-{day}-tidy", ta[len(light):], tdefs)
for n in ALL: add(f"starter-{n}", starter(n))

slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
HIDES = {"rightwall": ["print"], "floor": ["rug"], "bed": ["bed"], "desk": ["tv"], "corner": ["plant"], "flooring": [], "walls": []}
TIERS = [50, 150, 150, 400]
ORDER = ["backwall", "leftwall", "rightwall", "window", "ceiling", "bed", "desk", "seat", "floor", "flooring", "corner", "walls"]
FLOORING = {"Concrete": 50, "Wooden planks": 150, "Carpet": 150, "Tiles": 400}
catalogue = []
def piece(spot, name, price, colours, draw):
    i = slug(name)
    catalogue.append(dict(id=i, name=name, spot=spot, price=price, colours=colours))
    for k in range(len(colours)):
        inner, defs = draw(k)
        add(f"{i}-{k}", inner, defs)

# More colours for the pieces for points (owner, 23 Dec: at least 80% of what the shop shows is for points). A piece is
# drawn by the same code in each of its own 3 colours, so whatever differs between them is its colour, and only that is
# painted; the rest (wood, soil, faces, balls) stays as drawn. The approved drawings themselves are not touched.
import colorsys
MORE = {"Red": "#C8323C", "Sage": "#8FB08C", "Navy": "#2F3F66", "Rose": "#E58FA6", "Mustard": "#E0A92E", "Teal": "#1F9A94", "Sky": "#7DB8E0", "Forest": "#2C6B4A", "Orange": "#E8813A", "Mint": "#8FD4B4"}
HEX = re.compile(r"#[0-9A-Fa-f]{6}\b")
def _hls(h): return colorsys.rgb_to_hls(*(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)))
BY_BODY = {"football", "mapprint", "discoball", "speaker"}
def paint(fn, target):
    """fn's drawing in a colour of ours: the places where its own colours differ take the target's hue, keeping light and dark."""
    drawings = [fn(k) for k in range(3)]
    toks = [HEX.findall(d) for d in drawings]
    base = drawings[0]
    if len({len(t) for t in toks}) != 1: raise SystemExit(f"{fn.__name__}: colours change the drawing itself")
    spots = [i for i in range(len(toks[0])) if len({t[i].upper() for t in toks}) > 1]
    if fn.__name__ == "bed_gaming": spots = [i for i in spots if _hls(toks[0][i])[1] > 0.35]   # the lights, not the dark cover
    ls = sorted(_hls(toks[0][i])[1] for i in spots)
    mid = _hls(toks[0][spots[0]])[1] if fn.__name__ in BY_BODY else ls[len(ls) // 2]
    th, tl, ts = _hls(target)
    place, n = set(spots), [-1]
    def sub(m):
        n[0] += 1
        if n[0] not in place: return m.group(0)
        l = max(0.08, min(0.95, tl + (_hls(m.group(0))[1] - mid) * 0.8))
        return "#" + "".join(f"{round(v * 255):02X}" for v in colorsys.hls_to_rgb(th, l, ts))
    return HEX.sub(sub, base)
def more_for(name, cols, count):
    have = {c.lower() for c in cols} | {"blue" if c in ("Sky", "Navy") else c.lower() for c in cols}
    near = {"Rose": "pink", "Mustard": "yellow", "Forest": "green", "Sage": "green", "Sky": "cyan", "Navy": "charcoal"}
    free = [c for c in MORE if c.lower() not in have and near.get(c, "") not in have]
    start = sum(map(ord, name)) % len(free)
    return list(dict.fromkeys(free[(start + 3 * k) % len(free)] for k in range(3 * len(free))))[:count]
AS_DRAWN = {"City view"}   # day, sunset and night are three different drawings
# Lights glow in bright colours only; bare floors come in the colours such floors really have.
GLOW = {"Red": "#FF5A66", "Orange": "#FF9A3C", "Green": "#4FE08A", "Blue": "#5AA6FF"}
OWN = {n: GLOW for n in ("Neon sign", "Fairy-light net", "Fairy-light curtains", "Star stickers")}
OWN["Gaming duvet"] = {"Red": "#FF5A66", "Green": "#4FE08A", "Blue": "#5AA6FF", "Pink": "#FF7FB8"}
OWN["Concrete"] = {"Sand": "#D6C6A2", "Sage": "#A3B49E", "Rose": "#D8B3AE", "Charcoal": "#5A5B62"}
OWN["Wooden planks"] = {"White": "#E9E4D8", "Black": "#3A3532", "Honey": "#DDA54E", "Cherry": "#96492F"}

for spot in ORDER:
    S = PZ.SPOTS[spot]
    if spot == "walls":
        for c, n in zip(PC.PAINTS, PC.PAINT_NAMES):
            piece(spot, n + " paint", 50, [n], lambda k, c=c: (lambda p: (p[0], p[3]))(parts(10, wallc=c)))
        for n, fn, cols in S["points"]:
            piece(spot, n + " wallpaper", 150, list(cols), lambda k, fn=fn: (fn(k).replace("<!--U-->", ""), ""))
        for c, n in (("#E3C16F", "Metallic gold"), ("#E8B4A0", "Rose gold"), ("#0F1B3D", "Midnight metallic"), ("#0F6B4B", "Emerald metallic")):
            piece(spot, n + " paint", None, [n], lambda k, c=c: (lambda p: (p[0] + PC._trim(), p[3]))(parts(10, wallc=c)))
        continue
    for t, (n, fn, cols) in enumerate(S["points"]):
        paints = OWN.get(n, MORE)
        extra = [] if n in AS_DRAWN else list(paints) if n in OWN else more_for(n, cols, 4)
        piece(spot, n, FLOORING[n] if spot == "flooring" else TIERS[t], list(cols) + extra,
              lambda k, fn=fn, extra=extra, paints=paints: ((fn(k) if k < 3 else paint(fn, paints[extra[k - 3]])).replace("<!--U-->", ""), ""))
    for n, fn, cols in S["premium"]:
        piece(spot, n, None, list(cols or ["Classic"]), lambda k, fn=fn, cols=cols: ((fn(k) if cols else fn()).replace("<!--U-->", ""), ""))

# The Grumani mark above the bed: the scarf (12 colours at 50 points, 8 Premium) and the ten softer marks (5 at 150, 5 Premium).
# More scarves for points (owner, 23 Dec), in the same drawing: a body colour and the colour of its stripes and "GR".
BODY = {"Black": "#141414", "Red": "#C8102E", "Blue": "#1D4FA8", "Navy": "#16223F", "Green": "#1F7A3E", "Claret": "#7A1E34", "Orange": "#F07A1A", "Pink": "#EE7FA8", "Teal": "#12807A", "Sky blue": "#6CB4E4", "White": "#F4F2EC", "Brown": "#5A3A26"}
STRIPE = {"white": "#FFFFFF", "yellow": "#F2C230", "red": "#E0303E", "pink": "#F6A6C4", "sky": "#8FC6EA", "mint": "#A8E6CC", "orange": "#F08A3A", "navy": "#16223F", "green": "#1F7A3E", "black": "#141414"}
PAIRS = {"Black": "white red pink sky mint orange", "Red": "yellow black sky", "Blue": "yellow red orange", "Navy": "white red pink sky", "Green": "yellow red black", "Claret": "yellow white pink", "Orange": "white navy", "Pink": "black navy red", "Teal": "white yellow orange", "Sky blue": "navy yellow", "White": "red navy green orange", "Brown": "sky pink"}
R.SCARVES += [(f"{b} and {e}", BODY[b], STRIPE[e], STRIPE[e], "#141414" if b in ("Orange", "Pink", "Sky blue", "White") else "#FFFFFF", 0) for b, es in PAIRS.items() for e in es.split()]
for k, s in enumerate(R.SCARVES):
    piece("mark", f"{s[0]} scarf", None if s[5] else 50, [s[0]], lambda c, k=k: (scarf_fn("r", 0.0, k), DEFS))
MARK_PREMIUM = {"Neon script", "Fairy-light wire", "Embroidery hoop", "Flower garland", "Polaroid string"}
for k, n in enumerate(MK.NAMES):
    piece("mark", n, None if n in MARK_PREMIUM else 150, ["Classic"], lambda c, k=k: (MK.mark("r", k), DEFS))
assert len({c["id"] for c in catalogue}) == len(catalogue)

shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
W = round(600 * SCALE)
def render(job):
    name, inner, defs = job
    with tempfile.TemporaryDirectory() as t:
        p = os.path.join(t, "a.svg")
        open(p, "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="{W}" height="{W}"><defs>{defs}</defs>{inner}</svg>')
        subprocess.run(["rsvg-convert", p, "-o", p + ".png"], check=True)
        im = Image.open(p + ".png").convert("RGBA")
    box = im.getchannel("A").point(lambda v: 255 if v > 3 else 0).getbbox()
    if not box: raise SystemExit(f"{name} draws nothing")
    if box[2] - box[0] >= W - 2 and box[3] - box[1] >= W - 2: box = (0, 0, W, W)
    im = im.crop(box)
    if im.getchannel("A").getextrema()[0] == 255: im = im.convert("RGB")
    im.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=80, method=6, alpha_quality=90)
    return name, [round(v / SCALE, 1) for v in (box[0], box[1], box[2] - box[0], box[3] - box[1])]
with ThreadPoolExecutor(4) as ex: boxes = dict(ex.map(render, jobs))

GEN = "// GENERATED by apps/mobile/scripts/make-room-pieces.py from design/renderer. Do not edit; run the script.\n"
q = lambda v: json.dumps(v, ensure_ascii=False)
with open(os.path.join(ROOT, "packages", "config", "src", "roomPieces.ts"), "w") as f:
    f.write(GEN + "/** Every room piece the shop offers (GRUMANI.md section 11 \"Room items\"): its spot, price in points (null = Premium) and colours. */\n")
    f.write("export const roomPieces: readonly { id: string; name: string; spot: string; price: 50 | 150 | 400 | null; colours: readonly string[] }[] = [\n")
    for c in catalogue: f.write(f"  {{ id: {q(c['id'])}, name: {q(c['name'])}, spot: {q(c['spot'])}, price: {q(c['price'])}, colours: {q(c['colours'])} }},\n")
    f.write("];\n")
with open(os.path.join(HERE, "..", "src", "shared", "roomArt.ts"), "w") as f:
    f.write(GEN + "/* eslint-disable @typescript-eslint/no-require-imports -- React Native bundles pictures through require */\n")
    f.write("/** Each picture and its box (x, y, width, height) in the 600 x 600 room. Pieces are \"<item id>-<colour number>\". */\n")
    f.write("export const roomArt: Record<string, { source: number; box: readonly [number, number, number, number] }> = {\n")
    for n, b in boxes.items(): f.write(f"  {q(n)}: {{ source: require('../../assets/room-pieces/{n}.webp'), box: {q(b)} }},\n")
    f.write("};\n")
size = sum(os.path.getsize(os.path.join(OUT, x)) for x in os.listdir(OUT))
prem = sum(1 for c in catalogue if c["price"] is None)
print(f"{len(catalogue)} pieces ({prem} Premium), {len(jobs)} pictures, {size/1e6:.2f} MB; largest:", sorted(((os.path.getsize(os.path.join(OUT, x)), x) for x in os.listdir(OUT)), reverse=True)[:5])
