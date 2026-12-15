"""Golden reference drawings for the TypeScript port of the Sam engine.
Run:  python3 golden.py     (from design/renderer)   ->  design/golden/*.svg + manifest.json
The port must reproduce each SVG (compared as rendered pixels, small tolerance). Files here are the exact output of this Python engine."""
import os, json, hashlib, zlib
import pathtest as P
from pathtest import M, F, REC, PARTS, avatar, dress, svgA, svgB
import outfit, premium
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "golden")
os.makedirs(OUT + "/days", exist_ok=True); os.makedirs(OUT + "/items", exist_ok=True)
K = (632 - 96) / (632 - 68)          # days 7+ are scaled to match day 6 height
man = []

def marks(g, dd):
    m = dict(PARTS.get(dd, {}))
    if m and g == "f":
        m["stubble"] = 0   # girls get no face stubble
    return m or None

def fin(svgfn, inner, defs):
    return svgfn(inner, defs, "x", 300).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace("border-radius:16px", "").replace("border-radius:14px", "")

def day_svg(g, cfg, dd):
    key = f"g{g}{dd}"
    if dd <= 6:
        _, _, (h, y, b_, f_), fx = REC[dd]
        inner, defs = avatar(g, -1, key, needs={"hunger": h, "hygiene": y, "brain": b_, "fitness": f_}, fx=fx, tone=cfg["tone"], hcol=cfg["hcol"], bg=False,
                             face=dict(ey=cfg["ey"], br=cfg["br"], no=cfg["no"], ecol=cfg["ecol"]))
        return fin(svgA, inner, defs).replace('viewBox="0 0 300 640"', 'viewBox="-60 0 420 640"'), {"engine": "studio2.avatar", "level": dd, "viewBox": "-60 0 420 640"}
    bad = {7: .55, 8: .38, 9: .2}.get(dd, 0.0); glow = max(0.0, (dd - 10) / 20)
    inner, defs = dress(g, cfg["tone"], key, top=cfg["top"], bottom=cfg["bottom"], shoes=cfg["shoes"], style=cfg["style"], hcol=cfg["hcol"], ecol=cfg["ecol"],
                        ey=cfg["ey"], br=cfg["br"], no=cfg["no"], mo=cfg["mo"], bg=False, bad=bad, glow=glow,
                        marks=marks(g, dd))
    inner = f'<g transform="translate(150 632) scale({K:.3f}) translate(-150 -632)">{inner}</g>'
    return fin(svgB, inner, defs), {"engine": "outfit.dress", "bad": bad, "glow": glow, "scale": round(K, 3), "viewBox": "0 0 300 640"}

def put(path, svg, meta):
    open(f"{OUT}/{path}", "w").write(svg)
    meta.update(file=path, sha1=hashlib.sha1(svg.encode()).hexdigest()[:12]); man.append(meta)

for g, cfg in (M[0], F[0]):
    name = "male" if g == "m" else "female"
    for dd in range(31):
        svg, m = day_svg(g, cfg, dd); put(f"days/{name}-day-{dd:02d}.svg", svg, dict(kind="day", base=g, day=dd, config=cfg, **m))
    # every wearable on its own, on the day-30 body (and the day-7 neglect body for tops)
    def item(slot, val, tag, bad, glow):
        kw = dict(top=cfg["top"], bottom=cfg["bottom"], shoes=cfg["shoes"]); hat = "None"; acc = "None"
        if slot == "top": kw["top"] = val
        elif slot == "bottom": kw["bottom"] = val
        elif slot == "shoes": kw["shoes"] = val
        elif slot == "hat": hat = val
        else: acc = val
        key = f"i{g}{slot}{zlib.crc32(val.encode()) % 9999}{tag}"
        inner, defs = dress(g, cfg["tone"], key, style=cfg["style"], hcol=cfg["hcol"], ecol=cfg["ecol"], ey=cfg["ey"], br=cfg["br"], no=cfg["no"], mo=cfg["mo"], bg=False,
                            bad=bad, glow=glow, hat=hat, acc=acc, **kw)
        inner = f'<g transform="translate(150 632) scale({K:.3f}) translate(-150 -632)">{inner}</g>'
        slug = val.lower().replace(" ", "-").replace("'", "")
        put(f"items/{name}-{slot}-{slug}-{tag}.svg", fin(svgB, inner, defs), dict(kind="item", base=g, slot=slot, item=val, state=tag, bad=bad, glow=glow, scale=round(K, 3), config=cfg))
    for slot, vals in (("top", outfit.TOPS + premium.TOPS), ("bottom", outfit.BOTTOMS), ("shoes", outfit.SHOES), ("hat", [h for h in outfit.HATS if h != "None"] + premium.HATS), ("acc", [a for a in outfit.ACCS if a != "None"] + premium.ACCS)):
        for v in vals:
            item(slot, v, "day30", 0.0, 1.0)
            if slot == "top": item(slot, v, "day7", .55, 0.0)
json.dump({"about": "Golden Sam drawings from design/renderer. Each file lists its viewBox (days 0 to 6 use a wider one so nothing is clipped). Compare as rendered pixels.", "files": man}, open(f"{OUT}/manifest.json", "w"), indent=1)
print(len(man), "files", sum(os.path.getsize(f"{OUT}/{m['file']}") for m in man) // 1024, "KB")
