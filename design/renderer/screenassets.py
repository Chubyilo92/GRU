"""Every Sam picture the mock screens use, all from the current renderer (Sam = the onboarding look). Output to ../screens/."""
import subprocess, os
from PIL import Image
import onbassets as ob
from onbassets import SAM, OUT
import outfit, studio2
from outfit import dress, svg
from studio2 import avatar, svg as svgA
from recovery import DAYS as REC

def to_png(sv, w, h, key):
    sv = sv.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace("border-radius:16px", "").replace("border-radius:14px", "")
    open(f"/tmp/{key}.svg", "w").write(sv)
    subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(h), f"/tmp/{key}.svg", "-o", f"/tmp/{key}.png"], check=True)
    return Image.open(f"/tmp/{key}.png").convert("RGBA")

def early(dd, key, expr=None, clean=False, w=700):
    """days 0-6 (engine A, same call as pathtest); clean = washed, no flies or smell"""
    _, _, (h, y, b_, f_), fx = REC[dd]
    fx = dict(fx)
    if clean:
        y = 0.0; fx["flies"] = 0; fx["stink"] = False
    inner, defs = avatar("m", -1, key, needs={"hunger": h, "hygiene": y, "brain": b_, "fitness": f_}, fx=fx, tone=SAM["tone"], hcol=SAM["hcol"], bg=False, expr=expr,
                         face=dict(ey=SAM["ey"], br=SAM["br"], no=SAM["no"], ecol=SAM["ecol"]))
    s = svgA(inner, defs, "x", 300).replace('viewBox="0 0 300 640"', 'viewBox="-60 0 420 640"', 1)
    im = to_png(s, round(w * 1.4), round(w * 640 / 300), key)
    return im.crop(im.getbbox())

def late(dd, key, w=700, **kw):
    cfg = dict(SAM); cfg.update(kw)
    inner, defs = dress("m", cfg["tone"], key, top=cfg["top"], bottom=cfg["bottom"], shoes=cfg["shoes"], style=cfg["style"], hcol=cfg["hcol"], ecol=cfg["ecol"],
                        ey=cfg["ey"], br=cfg["br"], no=cfg["no"], mo=cfg["mo"], bg=False, bad=0.0, glow=max(0.0, (dd - 10) / 20), hat=cfg.get("hat", "None"))
    k = (632 - 96) / (632 - 68)
    inner = f'<g transform="translate(150 632) scale({k:.3f}) translate(-150 -632)">{inner}</g>'
    s = svg(inner, defs, "x", 300).replace('viewBox="0 0 300 640"', 'viewBox="-60 0 420 640"', 1)
    im = to_png(s, round(w * 1.4), round(w * 640 / 300), key)
    return im.crop(im.getbbox())

def face(im, frac_top=0.0, side=0.62):
    """square head crop from the top of a full-body picture"""
    w, h = im.size
    s = int(w * side)
    x0 = (w - s) // 2
    return im.crop((x0, int(h * frac_top), x0 + s, int(h * frac_top) + s)).resize((280, 280))

def fixed(g, key, crop, size, **kw):
    """fixed-frame render (300x640 viewbox) cropped to the same area every time; used for shop thumbnails"""
    w = 900
    inner, defs = dress(g, SAM["tone"], key, bg=False, **{**{k: v for k, v in SAM.items() if k != "tone"}, **kw})
    k = (632 - 96) / (632 - 68)
    inner = f'<g transform="translate(150 632) scale({k:.3f}) translate(-150 -632)">{inner}</g>'
    im = to_png(svg(inner, defs, "x", 300), w, round(w * 640 / 300), key)
    c = w / 300
    return im.crop(tuple(int(v * c) for v in crop)).resize(size)

def main():
    # --- journey pictures ---
    d0 = early(0, "a0"); d0.save(OUT + "sam_d0_t.png"); face(d0, 0.09, .5).save(OUT + "sam_d0_face.png")
    d6 = early(6, "a6"); d6.save(OUT + "sam_d6_t.png"); face(d6, 0.04, .5).save(OUT + "sam_d6_face.png")
    early(4, "a4").save(OUT + "sam_dirty_t.png")
    early(4, "a4c", clean=True).save(OUT + "sam_clean_t.png")
    early(4, "a4a", expr="Angry").save(OUT + "sam_angry_t.png")
    goal = late(30, "g30"); goal.save(OUT + "sam_goal_t.png"); face(goal, 0.0, .5).save(OUT + "sam_goal_face.png")
    # --- shop pictures ---
    os.makedirs(OUT + "sam_items", exist_ok=True)
    I = OUT + "sam_items/"
    tops = ["White tee", "Graphic tee", "Tank top", "Hoodie", "Zip hoodie", "Puffer vest", "Puffer jacket", "Varsity jacket", "Knit sweater"]
    for i, t in enumerate(tops):
        fixed("m", f"t{i}", (10, 60, 290, 440), (300, 409), top=t, bottom="Baggy grey jeans").save(I + f"t{i}.png")
    hats = ["Backwards cap", "Cap", "Beanie", "Bucket hat", "Headband", "Durag", "Hijab", "Turban", "Kippah"]
    for i, hname in enumerate(hats):
        fixed("m", f"h{i}", (40, 20, 260, 294), (300, 381), top="White tee", hat=hname).save(I + f"h{i}.png")
    fixed("m", "fc", (80, 80, 220, 240), (120, 122), top="White tee").save(I + "face.png")
    for nm, t in (("full", "Varsity jacket"), ("full_hoodie", "Hoodie")):
        fixed("m", nm, (0, 40, 300, 640), (400, 800), top=t, bottom="Baggy grey jeans", shoes="White trainers").save(I + nm + ".png")

if __name__ == "__main__":
    main()
