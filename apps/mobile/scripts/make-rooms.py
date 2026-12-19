"""Sam's room for Home and the mini-games (M4b), drawn by design/renderer/room.py (the approved room, GRUMANI 11 "The
room from day 0 to day 10"), cut the way design/screens/build_home.py cuts it for Home, and saved as WebP pictures
in apps/mobile/assets/rooms/. design/ is never changed: the tidied variant (GRUMANI 3: tidy clears the loose rubbish)
is made by running room.py with its loose-rubbish count set to none, in memory.
Run:  python3 apps/mobile/scripts/make-rooms.py   (needs rsvg-convert and Pillow)"""
import os, sys, subprocess, json, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
REN = os.path.join(HERE, "..", "..", "..", "design", "renderer")
OUT = os.path.join(HERE, "..", "assets", "rooms")
sys.path.insert(0, REN)
import room as R
from PIL import Image

src = open(os.path.join(REN, "room.py")).read()
marker = "n = round(m * 18 + f_ * 16)"
assert marker in src
tidy_ns = {"__name__": "room_tidy", "__file__": os.path.join(REN, "room.py")}
exec(compile(src.replace(marker, "n = 0"), "room_tidy", "exec"), tidy_ns)

X0, X1 = 40, 560            # build_home.py: the crop of the 600 x 600 room that fills the phone's width
H = 546                     # build_home.py: (X1 - X0) * (RH - PAD) / W with W 402, RH 452, PAD 30
SCALE = 2                   # pixels per room unit (1040 x 1092)

def render(fn, day, path):
    o, defs = fn("r", day=day)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{X0} 0 {X1 - X0} {H}" width="{(X1 - X0) * SCALE}" height="{H * SCALE}"><defs>{defs}</defs>{o}</svg>'
    with tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False) as f:
        f.write(svg)
    png = path + ".png"
    subprocess.run(["rsvg-convert", f.name, "-o", png], check=True)
    im = Image.open(png).convert("RGB")
    top = im.getpixel((im.width // 2, 2))
    im.save(path, "WEBP", quality=82, method=6)
    os.remove(png); os.remove(f.name)
    return "#%02X%02X%02X" % top

meta = {}
for day in range(11):
    meta[f"day{day}"] = render(R.room, day, os.path.join(OUT, f"room-{day:02d}.webp"))
    if day < 10:
        render(tidy_ns["room"], day, os.path.join(OUT, f"room-{day:02d}-tidy.webp"))
json.dump({"about": "Ceiling colour at the top of each room picture (the room runs up behind the status bar).", "crop": [X0, 0, X1, H], "ceiling": meta}, open(os.path.join(OUT, "rooms.json"), "w"), indent=1)
print("rooms", sorted(os.listdir(OUT)))
