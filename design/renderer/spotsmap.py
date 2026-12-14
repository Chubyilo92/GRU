"""Where the room spots are, and examples of pieces placed in the room. Usage: python3 spotsmap.py"""
import sys, subprocess, tempfile, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import room as RM, pieces as PZ
from PIL import Image, ImageDraw, ImageFont
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 20)
F2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17)

def render(w, over="", hide=(), day=10, extra=""):
    o, defs = RM.room("sp", day=day, hide=hide, over=over)
    sv = RM.svg(o + extra, defs, "room", w)
    p = tempfile.mktemp(suffix=".svg"); open(p, "w").write(sv)
    subprocess.run(["rsvg-convert", "-w", str(w * 2), p, "-o", p + ".png"], check=True)
    return Image.open(p + ".png").convert("RGB").resize((w, w), Image.LANCZOS)

SPOTS = [("Back wall", 207, 168, "poster, photos, map, neon sign"), ("Left wall", 62, 250, "clock, shelves, mirror, guitar"),
         ("Right wall", 528, 190, "cork board, bookshelf, lights, trophies"), ("Window", 368, 178, "blinds, curtains, plants, view"),
         ("Ceiling", 300, 26, "lantern, disco ball, stars, fan"), ("Bed", 160, 436, "duvet, throw, bigger bed"),
         ("Desk", 440, 410, "lamp, gaming setup, record player"), ("Seat", 400, 478, "bean bag, gaming chair, cushions"),
         ("Floor", 300, 520, "rugs"), ("Corner", 540, 536, "plant, punch bag, lava lamp, arcade"),
         ("Wall colour", 36, 420, "paints and wallpapers")]

def spots_map(out):
    w = 700
    im = Image.new("RGB", (w + 560, w + 20), "white"); d = ImageDraw.Draw(im)
    im.paste(render(w), (10, 10)); k = w / 600
    # the part of the room a phone shows
    d.rectangle((10 + 40 * k, 10, 10 + 560 * k, 10 + 546 * k), outline="#B8E62E", width=4)
    for n, (name, x, y, _) in enumerate(SPOTS, 1):
        cx, cy = 10 + x * k, 10 + y * k
        d.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), fill="#111111", outline="white", width=3)
        d.text((cx, cy), str(n), fill="white", font=FB, anchor="mm")
    # scarf marker
    cx, cy = 10 + 208 * k, 10 + 346 * k
    d.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), fill="#B8E62E", outline="#111111", width=3); d.text((cx, cy), "M", fill="#111111", font=FB, anchor="mm")
    x0 = w + 40
    d.text((x0, 24), "Where the room pieces go", fill="#111", font=FB)
    d.text((x0, 56), "Each number is one spot. A spot holds ONE piece at a time.", fill="#555", font=F2)
    y = 100
    for n, (name, _, _, what) in enumerate(SPOTS, 1):
        d.ellipse((x0, y, x0 + 34, y + 34), fill="#111111"); d.text((x0 + 17, y + 17), str(n), fill="white", font=FB, anchor="mm")
        d.text((x0 + 50, y - 2), name, fill="#111", font=F); d.text((x0 + 50, y + 22), what, fill="#666", font=F2)
        y += 52
    d.ellipse((x0, y, x0 + 34, y + 34), fill="#B8E62E", outline="#111", width=2); d.text((x0 + 17, y + 17), "M", fill="#111", font=FB, anchor="mm")
    d.text((x0 + 50, y - 2), "Grumani mark", fill="#111", font=F); d.text((x0 + 50, y + 22), "scarf, always there", fill="#666", font=F2)
    y += 70
    d.rectangle((x0, y + 4, x0 + 34, y + 30), outline="#B8E62E", width=4)
    d.text((x0 + 50, y), "What the phone shows", fill="#111", font=F); d.text((x0 + 50, y + 24), "almost all of the room", fill="#666", font=F2)
    im.save(out)

def examples(out):
    w = 560
    cases = [("Starting room (day 10)", "", (), "Free starter pieces only."),
             ("A group that bought with points", PZ.football(0) + PZ.bed_stripes(0), ("bed",), "Football poster (back wall) + Striped duvet (bed)"),
             ("A group that bought Premium", PZ.goldrecord() + PZ.bed_racecar(), ("bed",), "Gold record (back wall) + Race-car bed (bed)")]
    im = Image.new("RGB", (3 * w + 60, w + 130), "white"); d = ImageDraw.Draw(im)
    for k, (t, over, hide, sub) in enumerate(cases):
        x = 15 + k * (w + 15)
        d.text((x, 12), t, fill="#111", font=FB); d.text((x, 44), sub, fill="#555", font=F2)
        im.paste(render(w, over, hide), (x, 90))
    im.save(out)

if __name__ == "__main__":
    spots_map("/tmp/where-spots.png"); examples("/tmp/in-room-examples.png")
