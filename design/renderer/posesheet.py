"""Sam's moods and poses for days 7-30 (engine B), boy and girl. Output: ../character/sam-moods-poses-day7-30.png"""
import subprocess, copy, sys
from outfit import dress, svg, POSES
from PIL import Image, ImageDraw, ImageFont
from onbassets import SAM
from extras import EXPRESSIONS
GIRL = dict(style="Long waves", hcol=2, tone=2, ecol=2, top="Knit sweater", bottom="Baggy light jeans", shoes="White trainers", ey=2, br=1, no=1, mo=2)
def one(g, cfg, day, key, expr=None, pose=None):
    c = dict(cfg); tn = c.pop("tone")
    bad = {7: .55, 8: .38, 9: .2}.get(day, 0.0)
    inner, defs = dress(g, tn, key, bg=False, glow=max(0, (day - 10) / 20), bad=bad, expr=expr, pose=copy.deepcopy(POSES[pose]) if pose else None, **c)
    sv = svg(inner, defs, "x", 300).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace('viewBox="0 0 300 640"', 'viewBox="-60 0 420 640"', 1)
    open("/tmp/ps.svg", "w").write(sv)
    subprocess.run(["rsvg-convert", "-w", "294", "-h", "448", "/tmp/ps.svg", "-o", "/tmp/ps.png"], check=True)
    return Image.open("/tmp/ps.png").convert("RGBA")
def sheet(out):
    F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
    rows = [("Moods · day 20 · boy", [("m", SAM, 20, e, None, e) for e in EXPRESSIONS]),
            ("Moods · day 20 · girl", [("f", GIRL, 20, e, None, e) for e in EXPRESSIONS]),
            ("Poses · day 10 and day 30 · boy", [("m", SAM, d, e, p, f"{p} · day {d}") for p, e in (("celebrate", "Happy"), ("gym", None), ("rinse", "Happy"), ("tidy", None)) for d in (10, 30)]),
            ("Poses and game faces · girl", [("f", GIRL, 20, e, p, lab) for p, e, lab in (("celebrate", "Happy", "celebrate"), ("gym", None, "gym"), ("rinse", "Happy", "rinse"), ("tidy", None, "tidy"), (None, "Starving", "feed (mouth open)"), (None, "Sleepy", "sleepy"), ("wave", "Happy", "wave"), (None, "Sad", "sad"))])]
    W = Image.new("RGB", (8 * 300 + 40, len(rows) * 520 + 20), "#F2F2F4")
    dr = ImageDraw.Draw(W)
    for r, (title, cells) in enumerate(rows):
        y0 = 20 + r * 520
        dr.text((24, y0), title, fill="#111111", font=F)
        for i, (g, cfg, day, e, p, lab) in enumerate(cells):
            im = one(g, cfg, day, f"s{r}{i}", e, p)
            x = 20 + i * 300
            dr.rounded_rectangle((x + 4, y0 + 36, x + 296, y0 + 500), 18, fill="#FFFFFF")
            W.paste(im, (x + 3, y0 + 40), im)
            dr.text((x + 16, y0 + 470), lab, fill="#55555F", font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 17))
    W.save(out)
if __name__ == "__main__":
    sheet(sys.argv[1] if len(sys.argv) > 1 else "../character/sam-moods-poses-day7-30.png")
