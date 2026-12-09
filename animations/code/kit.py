"""Shared kit for the Grumani animations: Gary frames (Python -> SVG -> PNG) and phone screens (HTML stepped frame by frame)."""
import math, re, os, sys, subprocess, asyncio
sys.path.insert(0, "/home/claude/grumani"); sys.path.insert(0, "/home/claude/grumani/anim")
from studio2 import avatar, REST, HANDS
from recovery import DAYS
from done_gary import flies_smell, render, clamp, ease_io, ease_back, lerp
FPS = 30
def day_state(day, **over):
    _, _, (h, y, b, f), fx = DAYS[day]
    n = {"hunger": h, "hygiene": y, "brain": b, "fitness": f}
    n.update({k: v for k, v in over.items() if k in n})
    fx = dict(fx, flies=0, stink=False)
    fx.update({k: v for k, v in over.items() if k not in n})
    return n, fx
def rest(day, level=-1, **over):
    n, fx = day_state(day, **over)
    if level != -1: n, fx = None, {}       # built looks have no needs: probe the slim body, not day-0's
    avatar("m", level, "probe", needs=n, fx=fx)
    return REST["L"], REST["R"]
def gary(path, day, t, i, pose=None, expr=None, level=-1, flies=0, smell=0, extra="", under="", sq=0.0, hop=0.0, rot=0.0,
         blink=False, vb="-40 -100 380 740", width=560, **over):
    """One Gary frame. extra is drawn over him, under behind him (both in his own coordinates)."""
    n, fx = day_state(day, **over)
    if level != -1: n, fx = None, {}
    avatar("m", level, "probe", needs=n, fx=fx); RL, RR = REST["L"], REST["R"]
    inner, defs = avatar("m", level, f"k{i}", needs=n, fx=dict(fx, blink=blink), pose=dict({"L": (RL[0], RL[1], False), "R": (RR[0], RR[1], False)}, **(pose or {})), expr=expr)
    hands = dict(HANDS)
    inner = re.sub(r'^<rect[^>]*></rect>', '', inner)
    fs = flies_smell(t, flies, smell, RL, RR, i) if (flies or smell) else ""
    breath = .012 * math.sin(2 * math.pi * t / 4)
    g = f'{under}<g transform="translate(150 {620 + hop:.1f}) rotate({rot:.2f}) scale({1 + sq:.4f} {1 - sq + breath:.4f}) translate(-150 -620)">{inner}</g>{fs}{extra}'
    x0, y0, w0, h0 = map(float, vb.split())
    render(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w0:.0f}" height="{h0:.0f}"><defs>{defs}</defs>{g}</svg>', path, width)
    return hands
def fly_svg(x, y, ang, i, k):
    w = 3.5 if (i + k) % 2 else 6.5
    return (f'<g transform="translate({x:.1f} {y:.1f}) rotate({ang:.0f}) scale(1.9)"><ellipse cx="-1" cy="-4" rx="5.5" ry="{w/2}" fill="#E8F4FF" opacity=".9" stroke="#8a8a8a" stroke-width=".6"/>'
            f'<ellipse cx="-1" cy="4" rx="5.5" ry="{w/2}" fill="#E8F4FF" opacity=".9" stroke="#8a8a8a" stroke-width=".6"/><ellipse cx="0" cy="0" rx="6" ry="4" fill="#1d1d1d"/><circle cx="5" cy="0" r="2.6" fill="#111"/></g>')
def sparkles(t, n=6, cx=150, cy=300, rx=170, ry=280, col="#FFE680"):
    o = ""
    for k in range(n):
        a = k * 2 * math.pi / n + .4
        tw = .5 + .5 * math.sin(t * 4 + k * 1.7)
        x, y = cx + rx * math.cos(a), cy + ry * math.sin(a) * .8
        s = 10 + 9 * tw
        o += (f'<path d="M{x} {y-s} Q{x} {y} {x+s} {y} Q{x} {y} {x} {y+s} Q{x} {y} {x-s} {y} Q{x} {y} {x} {y-s} Z" fill="{col}" opacity="{.35 + .6*tw:.2f}"/>')
    return o
b23 = open("/home/claude/grumani/build23.py").read()
exec(b23[b23.index("STATUS = "):b23.index("def chip")])
HEAD = '''<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&display=swap">
<style>body{margin:0;background:#2B2E35;width:430px;height:884px;font-family:-apple-system,'SF Pro Text',Inter,system-ui,sans-serif}
#ph{position:absolute;left:20px;top:20px;width:390px;height:844px;border-radius:54px;background:#000;box-shadow:0 0 0 10px #1B1C20,0 0 0 12px #3A3B40;overflow:hidden}
.a{position:absolute}.fr{font-family:Fredoka,system-ui;font-weight:700}
.seg{flex:1;height:10px;border-radius:5px;background:rgba(255,255,255,.14);position:relative;overflow:hidden}
.tk{flex:1;height:56px;border-radius:16px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;position:relative}
.tk .e{font-size:20px}.tk .n{font-size:10.5px;font-weight:600;color:#C9CDD6}
.ok{position:absolute;right:-4px;top:-5px;width:18px;height:18px;border-radius:9px;color:#1E1C33;font:800 11px system-ui;display:flex;align-items:center;justify-content:center}
.bub{background:#fff;border-radius:20px 20px 20px 6px;padding:12px 15px;box-sizing:border-box;font-size:16px;font-weight:600;line-height:1.35;color:#1E1C33;box-shadow:0 8px 20px rgba(0,0,0,.35)}
.pill{background:rgba(0,0,0,.45);color:#fff;font-size:14px;font-weight:600;padding:6px 12px;border-radius:14px}
</style></head><body><div id="ph">'''
JS = '''<script>
const $=id=>document.getElementById(id);
const cl=x=>Math.max(0,Math.min(1,x)),io=x=>{x=cl(x);return x*x*(3-2*x)},back=(x,s=1.7)=>{x=cl(x)-1;return x*x*((s+1)*x+s)+1},lerp=(a,b,t)=>a+(b-a)*t;
function rise(el,t,a,d=.3){const k=io((t-a)/d);el.style.opacity=k;el.style.transform=`translateY(${(1-k)*12}px)`;}
function pop(el,t,a,b=99){const u=t-a;el.style.opacity=u>0?cl(u/.12)*(1-cl((t-b)/.3)):0;el.style.transform=`scale(${u>0?Math.max(.01,back(u/.3,2.2)):.01})`;}
function segs(id,done,partial,col){const s=$(id);for(let i=0;i<10;i++){const d=document.createElement("div");d.className="seg";if(i<done)d.innerHTML=`<div class="a" style="inset:0;background:${col||"#7FD39B"}"></div>`;if(i==done)d.innerHTML=`<div id="${id}f" class="a" style="inset:0;background:#7FD39B;transform-origin:left;transform:scaleX(${partial||0})"></div>`;s.appendChild(d);}}
const pf=i=>String(i).padStart(4,"0");
async function imgs(...els){await Promise.all(els.map(e=>e.decode().catch(()=>{})));}
'''
def page(path, bg, body, script, sub="The Lads · Day 3", right=None):
    head = (f'<div class="a" style="inset:0;background:{bg}"></div><div style="position:relative;z-index:5">{STATUS}</div>'
            f'<div class="a" style="left:22px;right:22px;top:58px;display:flex;justify-content:space-between;align-items:center;z-index:5">'
            f'<p class="fr" style="margin:0;font-size:24px;color:#fff">Grumani</p>{right or f"<p style=margin:0;font-size:14px;font-weight:600;color:#C9CDD6>{sub}</p>"}</div>')
    tail = '<div class="a" style="bottom:8px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px;background:#fff;z-index:9"></div></div>'
    open(path, "w").write(HEAD + head + body + tail + JS + script + "</script></body></html>")
def tiles(done, ticking=None):
    """Today's 5 task tiles. done: set of indexes already ✓; ticking: index that gets ✓ during the video (id okT)."""
    T = [("🍔", "You"), ("🚿", "Mark"), ("🧠", "Mark"), ("💪", "John"), ("🧹", "You")]
    o = '<div style="display:flex;gap:8px">'
    for k, (e, n) in enumerate(T):
        ok = (f'<span class="ok" style="background:#7FD39B">✓</span>' if k in done else
              (f'<span class="ok" id="okT" style="background:#7FD39B;transform:scale(0)">✓</span>' if k == ticking else ""))
        o += f'<div class="tk" {"id=tkT" if k == ticking else ""}><span class="e">{e}</span><span class="n">{n}</span>{ok}</div>'
    return o + "</div>"
async def _rec(html, n, outdir):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox", "--allow-file-access-from-files"])
        pg = await b.new_page(viewport={"width": 430, "height": 884}, device_scale_factor=2)
        await pg.goto("file://" + html); await pg.wait_for_timeout(1500)
        for i in range(n):
            await pg.evaluate("([t,i])=>setFrame(t,i)", [i / FPS, i])
            await pg.screenshot(path=f"{outdir}/f{i:04d}.png")
        await b.close()
def record(html, n, outdir, mp4):
    asyncio.run(_rec(html, n, outdir))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", f"{outdir}/f%04d.png", "-c:v", "libx264", "-preset", "slow",
                    "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4], check=True)
def sheet(outdir, frames, out, cols=6, w=286):
    from PIL import Image
    ims = [Image.open(f"{outdir}/f{i:04d}.png").resize((w, int(w * 884 / 430))) for i in frames]
    rows = (len(ims) + cols - 1) // cols
    o = Image.new("RGB", (w * cols, int(w * 884 / 430) * rows))
    for k, im in enumerate(ims): o.paste(im, ((k % cols) * w, (k // cols) * int(w * 884 / 430)))
    o.save(out)
