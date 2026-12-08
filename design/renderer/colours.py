"""Colour variants for clothes, hats and accessories: recolour an item's own drawing onto a target colour,
keeping its shading (lighter and darker parts stay lighter and darker)."""
import re, colorsys
PALETTE = [("Black", "#24252A"), ("White", "#EEF0F3"), ("Grey", "#9CA1AA"), ("Navy", "#2E3D6B"), ("Red", "#C8323C"),
           ("Pink", "#F2A0C0"), ("Lilac", "#B49AE0"), ("Sage", "#9DB89A"), ("Butter", "#F2D57A"), ("Camel", "#C49A6C")]
METALS = [("Gold", "#E2B64A"), ("Silver", "#C9CDD4"), ("Rose gold", "#E6A58E")]
KEEP = {"#FFFFFF", "#FFF", "#000", "#000000"}
HX = re.compile(r"#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b")

def _rgb(h):
    h = h.lstrip("#")
    if len(h) == 3: h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

def _hex(r, g, b):
    return "#" + "".join(f"{max(0, min(255, round(v * 255))):02X}" for v in (r, g, b))

def recolor(*parts, target):
    """parts: svg strings belonging to one item (drawing and its gradient defs). Returns them recoloured."""
    if not target:
        return parts if len(parts) > 1 else parts[0]
    cols = {c.upper() for p in parts for c in HX.findall(p)} - KEEP
    if not cols:
        return parts if len(parts) > 1 else parts[0]
    ls = sorted(colorsys.rgb_to_hls(*_rgb(c))[1] for c in cols)
    main = ls[len(ls) // 2]
    th, tl, ts = colorsys.rgb_to_hls(*_rgb(target))
    span = .6 if tl > .85 or tl < .2 else 1.0   # very light / very dark targets compress the shading
    def sub(m):
        c = m.group(0).upper()
        if c in KEEP:
            return m.group(0)
        h, l, s = colorsys.rgb_to_hls(*_rgb(c))
        nl = max(.04, min(.97, tl + (l - main) * span))
        return _hex(*colorsys.hls_to_rgb(th, nl, ts))
    out = tuple(HX.sub(sub, p) for p in parts)
    return out if len(out) > 1 else out[0]
