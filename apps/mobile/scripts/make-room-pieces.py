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
        piece(spot, n, FLOORING[n] if spot == "flooring" else TIERS[t], list(cols), lambda k, fn=fn: (fn(k).replace("<!--U-->", ""), ""))
    for n, fn, cols in S["premium"]:
        piece(spot, n, None, list(cols or ["Classic"]), lambda k, fn=fn, cols=cols: ((fn(k) if cols else fn()).replace("<!--U-->", ""), ""))

# The Grumani mark above the bed: the scarf (12 colours at 50 points, 8 Premium) and the ten softer marks (5 at 150, 5 Premium).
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
