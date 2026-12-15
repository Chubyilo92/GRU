import subprocess, sys
from PIL import Image, ImageDraw, ImageFont
from studio2 import avatar, svg as svgA
from outfit import dress, svg as svgB
from recovery import DAYS as REC, PARTS

DAYS = list(range(0, 11)) + [15, 20, 25, 30]
def marks(g, dd):
    m = dict(PARTS.get(dd, {}))
    if m and g == "f":
        m["stubble"] = 0   # girls get no face stubble
    return m or None

def png(inner, defs, path, svgf):
    s = svgf(inner, defs, "x", 300).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
    s = s.replace("border-radius:16px", "").replace("border-radius:14px", "")
    open("/tmp/p.svg", "w").write(s)
    subprocess.run(["rsvg-convert", "-w", "150", "-h", "320", "/tmp/p.svg", "-o", path], check=True)
    return Image.open(path).convert("RGBA")

def frame(g, cfg, dd, key):
    if dd <= 6:
        _, _, (h, y, b_, f_), fx = REC[dd]
        return png(*avatar(g, -1, key, needs={"hunger": h, "hygiene": y, "brain": b_, "fitness": f_}, fx=fx,
                           tone=cfg["tone"], hcol=cfg["hcol"], bg=False, face=dict(ey=cfg["ey"], br=cfg["br"], no=cfg["no"], ecol=cfg["ecol"])), f"/tmp/{key}.png", svgA)
    bad = {7: .55, 8: .38, 9: .2}.get(dd, 0.0)
    glow = max(0.0, (dd - 10) / 20)
    inner, defs = dress(g, cfg["tone"], key, top=cfg["top"], bottom=cfg["bottom"], shoes=cfg["shoes"], style=cfg["style"],
                      hcol=cfg["hcol"], ecol=cfg["ecol"], ey=cfg["ey"], br=cfg["br"], no=cfg["no"], mo=cfg["mo"], bg=False, bad=bad, glow=glow,
                        marks=marks(g, dd))
    k = (632 - 96) / (632 - 68)   # same height as day 6 (head top to feet)
    inner = f'<g transform="translate(150 632) scale({k:.3f}) translate(-150 -632)">{inner}</g>'
    return png(inner, defs, f"/tmp/{key}.png", svgB)

def sheet(rows, out):
    cw, ch, lw = 170, 320, 0
    W = Image.new("RGB", (cw * len(DAYS), 40 + len(rows) * (ch + 34)), "#ECEDF1")
    dr = ImageDraw.Draw(W)
    try:
        fb = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
        fs = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
    except Exception:
        fb = fs = None
    for i, dd in enumerate(DAYS):
        dr.text((i * cw + cw / 2, 20), f"Day {dd}", fill="#222", font=fb, anchor="mm")
    for r, (g, cfg) in enumerate(rows):
        y0 = 40 + r * (ch + 34)
        dr.text((10, y0 + 6), cfg["label"], fill="#444", font=fs)
        for i, dd in enumerate(DAYS):
            im = frame(g, cfg, dd, f"{g}{r}d{dd}")
            W.paste(im, (i * cw + 10, y0 + 30), im)
    W.save(out)

M = [("m", dict(label="Male · Curly top · black hair · brown skin · hoodie", style="Curly top", hcol=0, tone=5, ecol=0, top="Hoodie", bottom="Baggy grey jeans", shoes="White trainers", ey=1, br=2, no=2, mo=1)),
     ("m", dict(label="Male · Man bun · ginger · fair skin · puffer vest", style="Man bun", hcol=4, tone=1, ecol=3, top="Puffer vest", bottom="Baggy grey jeans", shoes="White trainers", ey=4, br=5, no=3, mo=5)),
     ("m", dict(label="Male · Buzz cut · blonde · medium skin · graphic tee", style="Buzz cut", hcol=6, tone=3, ecol=4, top="Graphic tee", bottom="Baggy grey jeans", shoes="White trainers", ey=3, br=1, no=1, mo=2))]
F = [("f", dict(label="Female · Long waves · dark brown · light skin · knit sweater", style="Long waves", hcol=1, tone=2, ecol=2, top="Knit sweater", bottom="Baggy grey jeans", shoes="White trainers", ey=0, br=3, no=4, mo=4)),
     ("f", dict(label="Female · Pixie · pink · tan skin · crop top", style="Pixie", hcol=8, tone=4, ecol=1, top="Crop top", bottom="Baggy grey jeans", shoes="White trainers", ey=2, br=0, no=0, mo=0)),
     ("f", dict(label="Female · Box braids · black · deep skin · denim jacket", style="Box braids", hcol=0, tone=7, ecol=0, top="Denim jacket", bottom="Baggy grey jeans", shoes="White trainers", ey=5, br=4, no=5, mo=3))]
if __name__ == "__main__":
    which = sys.argv[1]
    sheet(M if which == "m" else F, f"/tmp/path_{which}.png")
