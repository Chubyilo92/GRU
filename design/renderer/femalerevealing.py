"""Female Sam in the more revealing outfits across days, to check shoulders, arms, midriff and legs."""
import subprocess
from PIL import Image, ImageDraw, ImageFont
import pathtest as P
from pathtest import F, dress, svgB
g, base = F[0]
OUTFITS = [("Crop top + Shorts", "Crop top", "Shorts", "White trainers"),
           ("Tank top + Mini skirt", "Tank top", "Mini skirt", "White trainers"),
           ("Tank top + Shorts", "Tank top", "Shorts", "Slides and socks"),
           ("Crop top + Mini skirt", "Crop top", "Mini skirt", "High-tops"),
           ("Crop top + Baggy grey jeans", "Crop top", "Baggy grey jeans", "Running shoes")]
DAYS = [7, 8, 10, 20, 30]
def render(dd, top, bottom, shoes, key):
    bad = {7: .55, 8: .38, 9: .2}.get(dd, 0.0); glow = max(0.0, (dd - 10) / 20)
    inner, defs = dress(g, base["tone"], key, top=top, bottom=bottom, shoes=shoes, style=base["style"], hcol=base["hcol"], ecol=base["ecol"], ey=base["ey"], br=base["br"], no=base["no"], mo=base["mo"], bg=False, bad=bad, glow=glow)
    k = (632 - 96) / (632 - 68)
    inner = f'<g transform="translate(150 632) scale({k:.3f}) translate(-150 -632)">{inner}</g>'
    s = svgB(inner, defs, "x", 300).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace("border-radius:16px", "").replace("border-radius:14px", "")
    open(f"/tmp/{key}.svg", "w").write(s); p = f"/tmp/{key}.png"
    subprocess.run(["rsvg-convert", "-w", "300", "-h", "640", f"/tmp/{key}.svg", "-o", p], check=True)
    return Image.open(p).convert("RGBA")
cw, ch = 300, 640
W = Image.new("RGB", (len(DAYS) * cw + 200, 60 + len(OUTFITS) * (ch + 10)), "#F5F5F5"); dr = ImageDraw.Draw(W)
fb = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22); fs = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 17)
for i, d in enumerate(DAYS): dr.text((200 + i * cw + cw / 2, 30), f"Day {d}", fill="#111", font=fb, anchor="mm")
for r, (lab, t, b, s) in enumerate(OUTFITS):
    y = 60 + r * (ch + 10)
    dr.text((10, y + ch / 2), lab.replace(" + ", "\n+ "), fill="#111", font=fs, anchor="lm")
    for i, d in enumerate(DAYS):
        im = render(d, t, b, s, f"rv{r}d{d}"); W.paste(im, (200 + i * cw, y), im)
W.save("../character/sam-female-revealing-outfits.png"); print(W.size)
