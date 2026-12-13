"""Pictures for the onboarding screens: boy/girl/neither bases and hair-option heads. Output to ../screens/."""
import subprocess
from PIL import Image
from outfit import dress, svg

OUT = "../screens/"
def render(g, key, w, crop=None, **kw):
    inner, defs = dress(g, kw.pop("tone", 3), key, bg=False, **kw)
    s = svg(inner, defs, "x", w).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace("border-radius:14px", "")
    open(f"/tmp/{key}.svg", "w").write(s)
    subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(round(w * 640 / 300)), f"/tmp/{key}.svg", "-o", f"/tmp/{key}.png"], check=True)
    im = Image.open(f"/tmp/{key}.png").convert("RGBA")
    if crop:
        k = w / 300
        im = im.crop(tuple(int(v * k) for v in crop))
    return im

if __name__ == "__main__":
    for g, name in (("m", "m"), ("f", "f"), ("n", "n")):
        render(g, "who" + name, 500, top="Hoodie", bottom="Baggy grey jeans", shoes="White trainers", hcol=1).save(OUT + f"onb_who_{name}.png")
    for i, st in enumerate(["Quiff", "Curly top", "Afro", "Man bun", "Buzz cut", "Side part", "Mohawk", "Short twists"]):
        render("m", f"hr{i}", 500, crop=(56, 24, 244, 232), style=st, hcol=1).save(OUT + f"onb_hair_{i}.png")


# ---- the group's Sam on day 0 (old head, rock bottom) and day 30 (the finished look), same engines as pathtest.py ----
def path_sam(dd, cfg, w=700, sparkles=True):
    import outfit, pathtest
    from studio2 import avatar, svg as svgA
    from recovery import DAYS as REC
    if not sparkles:
        outfit.sparkle = lambda *a, **k: ""
    if dd <= 6:
        _, _, (h, y, b_, f_), fx = REC[dd]
        inner, defs = avatar("m", -1, "pp", needs={"hunger": h, "hygiene": y, "brain": b_, "fitness": f_}, fx=fx, tone=cfg["tone"], hcol=cfg["hcol"], bg=False,
                             face=dict(ey=cfg["ey"], br=cfg["br"], no=cfg["no"], ecol=cfg["ecol"]))
        sv = svgA
    else:
        inner, defs = dress("m", cfg["tone"], "pp", top=cfg["top"], bottom=cfg["bottom"], shoes=cfg["shoes"], style=cfg["style"], hcol=cfg["hcol"], ecol=cfg["ecol"],
                            ey=cfg["ey"], br=cfg["br"], no=cfg["no"], mo=cfg["mo"], bg=False, bad=0.0, glow=max(0.0, (dd - 10) / 20))
        k = (632 - 96) / (632 - 68)
        inner = f'<g transform="translate(150 632) scale({k:.3f}) translate(-150 -632)">{inner}</g>'
        sv = svg
    s = sv(inner, defs, "x", 300).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace("border-radius:16px", "").replace("border-radius:14px", "")
    s = s.replace('viewBox="0 0 300 640"', 'viewBox="-60 0 420 640"', 1)   # a little room either side so tufts and glow are not clipped
    open("/tmp/pp.svg", "w").write(s)
    subprocess.run(["rsvg-convert", "-w", str(round(w * 1.4)), "-h", str(round(w * 640 / 300)), "/tmp/pp.svg", "-o", "/tmp/pp.png"], check=True)
    im = Image.open("/tmp/pp.png").convert("RGBA")
    return im.crop(im.getbbox())

SAM = dict(style="Quiff", hcol=1, tone=3, ecol=1, top="Hoodie", bottom="Baggy grey jeans", shoes="White trainers", ey=1, br=2, no=2, mo=1)

def onboarding_sam():
    goal = path_sam(30, SAM, sparkles=False)
    goal.save(OUT + "onb_goal.png")
    import importlib, outfit
    importlib.reload(outfit)
    d0 = path_sam(0, SAM)
    d0.save(OUT + "onb_d0.png")
    w = d0.width
    d0.crop((int(w * .28), int(d0.height * .09), int(w * .72), int(d0.height * .09) + int(w * .44))).resize((280, 280)).save(OUT + "onb_d0_face.png")
    print(goal.size, d0.size)
