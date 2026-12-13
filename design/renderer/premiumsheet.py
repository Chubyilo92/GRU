"""Renders the 19 new premium items on Sam (male and female) as a review sheet."""
import subprocess, sys
from PIL import Image, ImageDraw, ImageFont
from outfit import dress, svg
import premium

ITEMS = ([("top", t) for t in premium.TOPS] + [("bottom", t) for t in premium.BOTTOMS] + [("shoes", t) for t in premium.SHOES]
         + [("hat", t) for t in premium.HATS] + [("acc", t) for t in premium.ACCS])
BASE = dict(top="White tee", bottom="Baggy grey jeans", shoes="White trainers", hat="None", acc="None")

def render(g, tone, slot, name, key, w=200):
    kw = dict(BASE)
    if slot == "bottom":
        kw["top"] = "White tee"
    if slot == "shoes":
        kw["bottom"] = "Dark jeans"
    kw[slot] = name
    inner, defs = dress(g, tone, key, bg=True, **kw)
    s = svg(inner, defs, "x", w).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace("border-radius:14px", "")
    open(f"/tmp/{key}.svg", "w").write(s)
    subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(round(w * 640 / 300)), f"/tmp/{key}.svg", "-o", f"/tmp/{key}.png"], check=True)
    return Image.open(f"/tmp/{key}.png").convert("RGB")

def sheet(out, cols=7):
    w = 200; h = round(w * 640 / 300); lab = 30
    rows = (len(ITEMS) + cols - 1) // cols
    W = Image.new("RGB", (cols * w, rows * (h + lab) ), "#ECEDF1")
    dr = ImageDraw.Draw(W)
    f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
    for i, (slot, name) in enumerate(ITEMS):
        g, tone = ("m", 2) if i % 2 == 0 else ("f", 3)
        im = render(g, tone, slot, name, f"pi{i}", w)
        x, y = (i % cols) * w, (i // cols) * (h + lab)
        W.paste(im, (x, y + lab))
        dr.text((x + w / 2, y + 15), name, fill="#111", font=f, anchor="mm")
    W.save(out)
    print(W.size)

if __name__ == "__main__":
    sheet(sys.argv[1] if len(sys.argv) > 1 else "/tmp/premium.png")
