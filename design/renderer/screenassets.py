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
    im = Image.open(f"/tmp/{key}.png").convert("RGBA")
    a = im.getchannel("A").point(lambda v: 0 if v < 10 else v)   # drop faint blur haze so nothing tints the room behind
    im.putalpha(a)
    return im

def early(dd, key, expr=None, clean=False, w=700, washed=False):
    """days 0-6 (engine A, same call as pathtest); clean = washed, no flies or smell"""
    _, _, (h, y, b_, f_), fx = REC[dd]
    fx = dict(fx)
    if clean:
        y = 0.0; fx["flies"] = 0; fx["stink"] = False
    if washed:   # straight after a shower: same Sam, the smell and flies are gone
        fx["flies"] = 0; fx["stink"] = False; fx["washed"] = True
    inner, defs = avatar("m", -1, key, needs={"hunger": h, "hygiene": y, "brain": b_, "fitness": f_}, fx=fx, tone=SAM["tone"], hcol=SAM["hcol"], bg=False, expr=expr,
                         face=dict(ey=SAM["ey"], br=SAM["br"], no=SAM["no"], ecol=SAM["ecol"]))
    s = svgA(inner, defs, "x", 300).replace('viewBox="0 0 300 640"', 'viewBox="-60 0 420 640"', 1)
    return to_png(s, round(w * 1.4), round(w * 640 / 300), key)   # fixed frame: feet always at the same spot

def day(dd, key, w=700):
    """any day 0-30 on the approved path (same engines as pathtest), fixed frame"""
    if dd <= 6:
        return early(dd, key, w=w)
    bad = {7: .55, 8: .38, 9: .2}.get(dd, 0.0)
    return late(dd, key, w=w, bad=bad)

def late(dd, key, w=700, **kw):
    cfg = dict(SAM); cfg.update(kw)
    inner, defs = dress("m", cfg["tone"], key, top=cfg["top"], bottom=cfg["bottom"], shoes=cfg["shoes"], style=cfg["style"], hcol=cfg["hcol"], ecol=cfg["ecol"],
                        ey=cfg["ey"], br=cfg["br"], no=cfg["no"], mo=cfg["mo"], bg=False, bad=cfg.get("bad", 0.0), glow=max(0.0, (dd - 10) / 20), hat=cfg.get("hat", "None"))
    k = (632 - 96) / (632 - 68)
    inner = f'<g transform="translate(150 632) scale({k:.3f}) translate(-150 -632)">{inner}</g>'
    s = svg(inner, defs, "x", 300).replace('viewBox="0 0 300 640"', 'viewBox="-60 0 420 640"', 1)
    return to_png(s, round(w * 1.4), round(w * 640 / 300), key)   # fixed frame

def face(im, box):
    """square head crop; box = (x0, y0, size) in the 300x640 drawing's units"""
    k = im.size[1] / 640
    x0, y0, sz = box
    return im.crop((int((x0 + 60) * k), int(y0 * k), int((x0 + 60 + sz) * k), int((y0 + sz) * k))).resize((280, 280))

def posed(name, key, dd=6, expr=None, w=700):
    """days 0-6 Sam in a game pose (feed: mouth open looking up; gym; celebrate; tidy)"""
    import poses
    poses.confetti = lambda *a, **k: ""   # the app draws its own confetti in brand colours
    pose = poses.pose
    _, _, (h, y, b_, f_), fx = REC[dd]
    kw = dict(needs={"hunger": h, "hygiene": y, "brain": b_, "fitness": f_}, fx=dict(fx, flies=0), tone=SAM["tone"], hcol=SAM["hcol"], bg=False, expr=expr,
              face=dict(ey=SAM["ey"], br=SAM["br"], no=SAM["no"], ecol=SAM["ecol"]))
    if name == "rinse":   # hands in his hair under the water (the game draws the shower itself)
        inner, defs = avatar("m", -1, key, pose={"L": (100, 146, True), "R": (200, 146, True), "head": (0, 2, 0)}, **kw)
    else:
        inner, defs = avatar("m", -1, key, **kw) if name == "stand" else pose("m", -1, key, name, **kw)
    s = svgA(inner, defs, "x", 300).replace('viewBox="0 0 300 640"', 'viewBox="-60 0 420 640"', 1)
    return to_png(s, round(w * 1.4), round(w * 640 / 300), key)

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
    d0 = early(0, "a0"); d0.save(OUT + "sam_d0_t.png"); face(d0, (45, 145, 210)).save(OUT + "sam_d0_face.png")
    d6 = early(6, "a6"); d6.save(OUT + "sam_d6_t.png"); face(d6, (58, 122, 185)).save(OUT + "sam_d6_face.png")
    early(4, "a4").save(OUT + "sam_dirty_t.png")
    early(4, "a4c", clean=True).save(OUT + "sam_clean_t.png")
    early(4, "a4a", expr="Angry").save(OUT + "sam_angry_t.png")
    goal = late(30, "g30"); goal.save(OUT + "sam_goal_t.png"); face(goal, (76, 100, 150)).save(OUT + "sam_goal_face.png")
    # --- game poses (day 6) ---
    posed("stand", "gs", expr="Starving").save(OUT + "sam_g_feed.png")
    posed("gym", "gg").save(OUT + "sam_g_gym.png")
    posed("celebrate", "gc", expr="Happy").save(OUT + "sam_g_yay.png")
    posed("tidy", "gt").save(OUT + "sam_g_tidy.png")
    early(6, "gw").save(OUT + "sam_g_wash.png")
    for dd in (5, 7):
        day(dd, f"dy{dd}").save(OUT + f"sam_d{dd}_t.png")
    posed("rinse", "gr").save(OUT + "sam_g_rinse.png")
    early(6, "gcl", expr="Happy", washed=True).save(OUT + "sam_g_clean.png")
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


# ---- Sam while he is being built: only the picked parts in colour, the rest a light grey mannequin.
# Never a top-down reveal: any part can be picked first (shoes before hair is normal).
def _look(key, w=700, **over):
    cfg = dict(SAM); cfg.update(over)
    inner, defs = dress("m", cfg["tone"], key, top=cfg["top"], bottom=cfg["bottom"], shoes=cfg["shoes"], style=cfg["style"], hcol=cfg["hcol"], ecol=cfg["ecol"],
                        ey=cfg["ey"], br=cfg["br"], no=cfg["no"], mo=cfg["mo"], bg=False, top_c=cfg.get("top_c"), bottom_c=cfg.get("bottom_c"), shoes_c=cfg.get("shoes_c"))
    k = (632 - 96) / (632 - 68)
    inner = f'<g transform="translate(150 632) scale({k:.3f}) translate(-150 -632)">{inner}</g>'
    s = svg(inner, defs, "x", 300).replace('viewBox="0 0 300 640"', 'viewBox="-60 0 420 640"', 1)
    return to_png(s, round(w * 1.4), round(w * 640 / 300), key)

def partial(picked, out):
    from PIL import ImageChops
    full = _look("pf")
    def diff(**over):   # exact pixels of one part: what changes when only that part changes
        d = ImageChops.difference(full.convert("RGB"), _look("pd" + "".join(over), **over).convert("RGB")).convert("L")
        a = ImageChops.difference(full.getchannel("A"), _look("pa" + "".join(over), **over).getchannel("A"))
        return ImageChops.lighter(d, a).point(lambda v: 255 if v > 18 else 0)
    face = diff(tone=7)
    regions = {"hair": ImageChops.subtract(diff(style="Bald"), face), "face": face, "top": diff(top_c="#C0392B"),
               "bottoms": diff(bottom_c="#C0392B"), "shoes": diff(shoes_c="#C0392B")}
    L = full.convert("L").point(lambda v: int(v * .18 + 168))
    out_im = Image.merge("RGBA", (L, L, L, full.getchannel("A")))
    mask = Image.new("L", full.size, 0)
    for p in picked:
        mask = ImageChops.lighter(mask, regions[p])
    from PIL import ImageFilter
    mask = mask.filter(ImageFilter.MaxFilter(5))
    out_im.paste(full, (0, 0), ImageChops.multiply(mask, full.getchannel("A")))
    out_im.save(OUT + out)
