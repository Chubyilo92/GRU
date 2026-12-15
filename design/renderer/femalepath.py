"""Female Sam, every day 0 to 30 (same engine and config as pathtest.py row 1). Outputs design/character/female/day-NN.png and sam-female-day0-to-30.png"""
import os, subprocess
from PIL import Image, ImageDraw, ImageFont
import pathtest as P
from pathtest import F, REC, avatar, dress, svgA, svgB

g, cfg = F[0]
OUT = os.path.join(os.path.dirname(__file__), "..", "character")
os.makedirs(OUT + "/female", exist_ok=True)

def render(dd, w=450):
    key = f"fem{dd}"
    if dd <= 6:
        _, _, (h, y, b_, f_), fx = REC[dd]
        inner, defs = avatar(g, -1, key, needs={"hunger": h, "hygiene": y, "brain": b_, "fitness": f_}, fx=fx, tone=cfg["tone"], hcol=cfg["hcol"], bg=False,
                             face=dict(ey=cfg["ey"], br=cfg["br"], no=cfg["no"], ecol=cfg["ecol"])); svgf = svgA
    else:
        bad = {7: .55, 8: .38, 9: .2}.get(dd, 0.0); glow = max(0.0, (dd - 10) / 20)
        inner, defs = dress(g, cfg["tone"], key, top=cfg["top"], bottom=cfg["bottom"], shoes=cfg["shoes"], style=cfg["style"], hcol=cfg["hcol"], ecol=cfg["ecol"],
                            ey=cfg["ey"], br=cfg["br"], no=cfg["no"], mo=cfg["mo"], bg=False, bad=bad, glow=glow)
        k = (632 - 96) / (632 - 68)
        inner = f'<g transform="translate(150 632) scale({k:.3f}) translate(-150 -632)">{inner}</g>'; svgf = svgB
    s = svgf(inner, defs, "x", 300).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace("border-radius:16px", "").replace("border-radius:14px", "")
    open(f"/tmp/f{dd}.svg", "w").write(s)
    p = f"{OUT}/female/day-{dd:02d}.png"
    subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(int(w * 320 / 150)), f"/tmp/f{dd}.svg", "-o", p], check=True)
    return Image.open(p).convert("RGBA")

LAB = {0: "Rock bottom", 1: "Smell fading", 2: "Fitter", 3: "Acne half gone", 4: "Hair growing back", 5: "Double chin gone", 6: "Teeth whiter", 7: "Her own look arrives", 8: "Slimmer", 9: "Skin healthy", 10: "Back to normal", 30: "The goal"}
if __name__ == "__main__":
    ims = [render(d) for d in range(31)]
    cols, cw, ch = 8, 190, 470
    rows = (31 + cols - 1) // cols
    W = Image.new("RGB", (cols * cw, 70 + rows * (ch + 10)), "#F5F5F5")
    dr = ImageDraw.Draw(W)
    fb = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22); fs = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
    dr.text((20, 30), "Female Sam, every day from 0 to 30", fill="#111", font=fb, anchor="lm")
    for i, im in enumerate(ims):
        r, c = divmod(i, cols); x, y = c * cw, 70 + r * (ch + 10)
        t = im.resize((cw - 20, int((cw - 20) * im.height / im.width)), Image.LANCZOS)
        W.paste(t, (x + 10, y + 50), t)
        dr.text((x + cw / 2, y + 12), f"Day {i}", fill="#111", font=fb if False else ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 17), anchor="mm")
        if i in LAB: dr.text((x + cw / 2, y + 36), LAB[i], fill="#777", font=fs, anchor="mm")
    W.save(OUT + "/sam-female-day0-to-30.png")
    print(W.size)
