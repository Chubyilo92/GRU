"""Shop grid pictures: each item alone (cut out of the same render, nothing else), so the grid shows the thing you are buying.
Output: ../screens/sam_items/c_top_N.png, c_bot_N.png, c_shoe_N.png, c_hat_N.png"""
import os
from PIL import Image, ImageChops, ImageFilter
import screenassets as sa
from screenassets import fixed, OUT
I = OUT + "sam_items/"
BASE = dict(top="White tee", bottom="Baggy grey jeans", shoes="White trainers")
FULL = (0, 40, 300, 640)

def render(key, **kw):
    return fixed("m", key, FULL, (900, 1800), **{**BASE, **kw}).convert("RGBA")

def cut(item_kw, probe_kw, key, out, pad=10):
    a = render(key + "a", **item_kw)
    b = render(key + "b", **{**item_kw, **probe_kw})
    d = ImageChops.difference(a.convert("RGB"), b.convert("RGB")).convert("L").point(lambda v: 255 if v > 14 else 0)
    d = d.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3))
    m = ImageChops.multiply(d, a.getchannel("A"))
    bb = m.getbbox()
    res = Image.new("RGBA", a.size, (0, 0, 0, 0)); res.paste(a, (0, 0), m)
    res = res.crop((max(bb[0] - pad, 0), max(bb[1] - pad, 0), bb[2] + pad, bb[3] + pad))
    res.save(I + out); print(out, res.size)

tops = ["White tee", "Graphic tee", "Tank top", "Hoodie", "Zip hoodie", "Puffer vest", "Puffer jacket", "Varsity jacket", "Knit sweater"]
for i, t in enumerate(tops): cut({"top": t}, {"top_c": "#C0392B"}, f"ct{i}", f"c_top_{i}.png")
for i, b in enumerate(outfit_b := sa.outfit.BOTTOMS): cut({"bottom": b}, {"bottom_c": "#C0392B"}, f"cb{i}", f"c_bot_{i}.png")
for i, s in enumerate(sa.outfit.SHOES): cut({"shoes": s}, {"shoes_c": "#C0392B"}, f"cs{i}", f"c_shoe_{i}.png")
for i, b in enumerate(["Parachute pants", "Leather trousers", "Pleated tennis skirt"]): cut({"bottom": b}, {"bottom_c": "#C0392B"}, f"cp{i}", f"c_prem_bot_{i}.png")
fixed("m", "full_cargo", (0, 40, 300, 640), (400, 800), top="White tee", bottom="Cargo pants", shoes="White trainers").save(I + "full_cargo.png")
