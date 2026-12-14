"""Contact sheets for the room pieces: rows = 3 colours of the points pieces, last row = Premium (gold frame). Usage: python3 piecessheet.py spot [out.png]"""
import sys, subprocess, tempfile, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import room as RM, pieces as PZ
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
F2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17)

def tile(spot, over, w=300):
    x0, y0, x1, y1 = PZ.SPOTS[spot]["crop"]
    und = ""
    if over.startswith("<!--U-->"): und, over = over[8:], ""
    o, defs = RM.room("pz", day=10, hide=PZ.SPOTS[spot]["hide"], over=over, under=und)
    sv = RM.svg(o, defs, "room", w).replace('viewBox="0 0 600 600"', f'viewBox="{x0} {y0} {x1-x0} {y1-y0}"').replace(f'width="{w}" height="{w}"', f'width="{w}" height="{round(w*(y1-y0)/(x1-x0))}"')
    p = tempfile.mktemp(suffix=".svg"); open(p, "w").write(sv)
    subprocess.run(["rsvg-convert", "-w", str(w * 2), p, "-o", p + ".png"], check=True)
    return Image.open(p + ".png").convert("RGB").resize((w, round(w * (y1 - y0) / (x1 - x0))), Image.LANCZOS)

def sheet(spot, out):
    S = PZ.SPOTS[spot]; tw = 300
    th = tile(spot, "").height
    lab = 150; gap = 12
    nr = 3 + ((3 if any(c for _, _, c in S['premium']) else 1) if S['premium'] else 0)
    W = lab + max(4, len(S['premium'])) * (tw + gap) + gap; H = 70 + nr * (th + 36 + gap) + 20
    im = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(im)
    d.text((gap, 18), f"{S['label']}: 4 pieces for points (3 colours each) and 4 Premium", fill="#111", font=F)
    for r in range(3):
        y = 70 + r * (th + 36 + gap)
        d.text((gap, y + th / 2 - 10), ("Colour " + str(r + 1)), fill="#555", font=F2)
        for k, (name, fn, cols) in enumerate(S["points"]):
            x = lab + gap + k * (tw + gap)
            if r == 0: d.text((x, y - 24), name, fill="#111", font=F2)
            im.paste(tile(spot, fn(r), tw), (x, y)); d.text((x, y + th + 4), cols[r], fill="#555", font=F2)
    nrow = (3 if any(c for _, _, c in S["premium"]) else 1) if S["premium"] else 0
    y = 70 + 3 * (th + 36 + gap)
    d.rectangle((0, y - 8, W, y + nrow * (th + 36 + gap) - 6), fill="#FFF6D6")
    d.text((gap, y + th / 2 - 18), "PREMIUM", fill="#9A7B1E", font=F)
    for r in range(nrow):
        yy = y + r * (th + 36 + gap)
        for k, (name, fn, cols) in enumerate(S["premium"]):
            if r > 0 and not cols: continue
            x = lab + gap + k * (tw + gap)
            t = tile(spot, fn(r) if cols else fn(), tw); im.paste(t, (x, yy))
            d.rectangle((x - 2, yy - 2, x + tw + 1, yy + th + 1), outline="#D4AF37", width=3)
            d.text((x, yy + th + 6), name + ("" if not cols else ", " + cols[r]), fill="#7A5E10", font=F2)
    im.save(out)

if __name__ == "__main__":
    sheet(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else f"/tmp/pieces-{sys.argv[1]}.png")
