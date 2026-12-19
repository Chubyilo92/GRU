"""Golden reference drawings for M4b: Sam's 8 mood faces, his poses and the blink, made by the Python engine in
design/renderer (the source of truth), exactly as golden.py makes the day drawings. design/ is never changed.
Run:  python3 packages/avatar/golden/m4b/make.py   ->  packages/avatar/golden/m4b/*.svg + manifest.json"""
import os, sys, json, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "..", "design", "renderer"))
from pathtest import M, F, REC, PARTS, avatar, dress, svgA, svgB
import outfit, poses
K = (632 - 96) / (632 - 68)
man = []

def marks(g, dd):
    m = dict(PARTS.get(dd, {}))
    if m and g == "f":
        m["stubble"] = 0
    return m or None

def fin(svgfn, inner, defs):
    return svgfn(inner, defs, "x", 300).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace("border-radius:16px", "").replace("border-radius:14px", "")

def sam(g, cfg, dd, expr=None, pose=None, blink=False):
    key = f"g{g}{dd}"
    if dd <= 6:
        _, _, (h, y, b_, f_), fx = REC[dd]
        kw = dict(needs={"hunger": h, "hygiene": y, "brain": b_, "fitness": f_}, fx=dict(fx, blink=True) if blink else fx, tone=cfg["tone"], hcol=cfg["hcol"], bg=False,
                  face=dict(ey=cfg["ey"], br=cfg["br"], no=cfg["no"], ecol=cfg["ecol"]), expr=expr)
        inner, defs = poses.pose(g, -1, key, pose, **kw) if pose and pose != "idle" else avatar(g, -1, key, **kw)
        return fin(svgA, inner, defs).replace('viewBox="0 0 300 640"', 'viewBox="-60 0 420 640"')
    bad = {7: .55, 8: .38, 9: .2}.get(dd, 0.0); glow = max(0.0, (dd - 10) / 20)
    parts_pose = {"wave": "wave", "shower": "rinse", "gym": "gym", "tidy": "tidy", "reveal": "celebrate", "celebrate": "celebrate"}.get(pose)
    inner, defs = dress(g, cfg["tone"], key, top=cfg["top"], bottom=cfg["bottom"], shoes=cfg["shoes"], style=cfg["style"], hcol=cfg["hcol"], ecol=cfg["ecol"],
                        ey=cfg["ey"], br=cfg["br"], no=cfg["no"], mo=cfg["mo"], bg=False, bad=bad, glow=glow, marks=marks(g, dd), expr=expr,
                        pose=dict(outfit.POSES[parts_pose]) if parts_pose else None)
    inner = f'<g transform="translate(150 632) scale({K:.3f}) translate(-150 -632)">{inner}</g>'
    return fin(svgB, inner, defs)

def put(name, svg, meta):
    open(os.path.join(HERE, name), "w").write(svg)
    meta.update(file=name, sha1=hashlib.sha1(svg.encode()).hexdigest()[:12]); man.append(meta)

MOODS = ["Happy", "Smug", "Starving", "Disgusted", "Sleepy", "Angry", "Sad", "Confused"]
OLD_POSES = ["wave", "eat", "shower", "quiz", "gym", "tidy", "reveal", "celebrate", "slump"]
for g, cfg in (M[0], F[0]):
    name = "male" if g == "m" else "female"
    for dd in (0, 3, 6, 7, 10, 30):
        for mood in MOODS:
            put(f"{name}-day-{dd:02d}-mood-{mood.lower()}.svg", sam(g, cfg, dd, expr=mood), dict(base=g, day=dd, mood=mood.lower()))
    for dd in (0, 4):
        for p in OLD_POSES:
            put(f"{name}-day-{dd:02d}-pose-{p}.svg", sam(g, cfg, dd, pose=p), dict(base=g, day=dd, pose=p))
    for dd in (7, 30):
        for p in ("wave", "shower", "gym", "tidy", "celebrate"):
            put(f"{name}-day-{dd:02d}-pose-{p}.svg", sam(g, cfg, dd, pose=p), dict(base=g, day=dd, pose=p))
    for dd in (0, 6):
        put(f"{name}-day-{dd:02d}-blink.svg", sam(g, cfg, dd, blink=True), dict(base=g, day=dd, blink=True))
    for dd, mood, p in ((0, "Happy", "celebrate"), (3, "Smug", "gym"), (10, "Happy", "celebrate"), (30, "Disgusted", "tidy")):
        put(f"{name}-day-{dd:02d}-{p}-{mood.lower()}.svg", sam(g, cfg, dd, expr=mood, pose=p), dict(base=g, day=dd, mood=mood.lower(), pose=p))
json.dump({"about": "M4b golden drawings (mood faces, poses, blink) from design/renderer, made by make.py. Compare as rendered pixels.", "files": man}, open(os.path.join(HERE, "manifest.json"), "w"), indent=1)
print(len(man), "files", sum(os.path.getsize(os.path.join(HERE, m["file"])) for m in man) // 1024, "KB")
