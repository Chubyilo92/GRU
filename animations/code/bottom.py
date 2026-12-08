import math, os, sys
sys.path.insert(0, "/home/claude/grumani/anim")
from kit import *
from done_gary import flies_smell
from multiprocessing import Pool
DUR, OUT = 9.5, "/home/claude/grumani/anim/bottom"
def frame(job):
    kind, i = job; t = i / FPS
    day = 1 if kind == "a" else 0
    RL, RR = rest(day)
    sl = ease_io((t - .5) / .9)
    pose = {"L": (RL[0] + 10 * sl, RL[1] + 6 * sl, False), "R": (RR[0] - 10 * sl, RR[1] + 6 * sl, False),
            "head": (0, 10 * sl + 1.5 * math.sin(2 * math.pi * t / 4.5), 8 * sl)}
    extra = ""
    if kind == "b":   # the flies swarm back in from off screen, the smell returns
        k = 1 + .9 * (1 - ease_io((t - 2.0) / 1.5))
        fo = clamp((t - 1.9) / .5)
        extra = f'<g opacity="{fo:.2f}" transform="translate(150 230) scale({k:.3f}) translate(-150 -230)"><g transform="translate(150 230) scale({1/k:.3f}) translate(-150 -230)">' + flies_smell(t, 10, 0, RL, RR, i) + '</g></g>'
        extra += f'<g opacity="{clamp((t - 2.6) / 1.0):.2f}">' + flies_smell(t, 0, 8, RL, RR, i) + '</g>'
    gary(f"{OUT}/{kind}{i:04d}", day, t, i, pose=pose, expr="Sad", extra=extra, flies=3 if kind == "a" else 0, smell=0,
         blink=0 <= t - 7.6 < .14, width=520)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    n = int(FPS * DUR)
    with Pool(os.cpu_count()) as p: p.map(frame, [("a", i) for i in range(int(FPS * 2.6))] + [("b", i) for i in range(int(FPS * 1.8), n)])
    segs = "".join('<div style="flex:1;height:10px;border-radius:5px;background:rgba(255,255,255,.14)"></div>' for _ in range(10))
    body = ('<div id="dim" class="a" style="inset:0;background:#05040A;z-index:1"></div>'
            '<div id="stage" class="a" style="left:70px;top:150px;width:250px;height:487px;z-index:2"><img id="ga" class="a" style="left:0;top:0;width:250px"><img id="gb" class="a" style="left:0;top:0;width:250px"></div>'
            '<div id="spot" class="a" style="left:20px;top:150px;width:350px;height:520px;background:radial-gradient(closest-side,rgba(255,240,200,.18),transparent);z-index:2"></div>'
            '<div id="pre" class="a" style="left:0;right:0;top:104px;text-align:center;z-index:7"><span class="pill">Nobody looked after Gary for 2 days</span></div>'
            '<div id="title" class="a" style="left:0;right:0;top:96px;text-align:center;z-index:7"><p class="fr" style="margin:0;font-size:32px;color:#fff">Back to rock bottom 😵</p>'
            '<p style="margin:3px 0 0;font-size:14px;font-weight:500;color:#C9CDD6">Day 1 → Day 0</p></div>'
            '<div id="bub" class="a bub" style="left:22px;top:560px;width:346px;z-index:7;font-size:15px;transform-origin:15% 0">“John, Mark, Sara… I&#39;m back where I started. Again.”</div>'
            '<div id="keep" class="a" style="left:22px;right:22px;top:632px;z-index:7;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:9px 13px">'
            '<p style="margin:0;font-size:13px;font-weight:700;color:#7FD39B">✓ Kept: all items, colours and points</p><p style="margin:3px 0 0;font-size:13px;font-weight:700;color:#FF8A8A">✕ Streak reset to 0</p></div>'
            f'<div id="bar" class="a" style="left:22px;right:22px;top:712px;z-index:7"><p style="margin:0 0 6px;font-size:12.5px;font-weight:600;color:#fff">Back to normal in 10 days if you all pitch in</p><div style="display:flex;gap:4px">{segs}</div></div>'
            '<div id="btn" class="a" style="left:22px;right:22px;top:762px;height:48px;border-radius:24px;background:#FF8A5B;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:800;color:#1E1C33;z-index:7">Rally the group 📣</div>')
    script = '''
async function setFrame(t,i){const ga=$("ga"),gb=$("gb");
 if(t<2.6)ga.src=`bottom/a${pf(i)}.png`; if(t>=1.8)gb.src=`bottom/b${pf(i)}.png`;
 const m=io((t-1.9)/.6); ga.style.opacity=t<2.6?1-m:0; gb.style.opacity=t>=1.8?m:0;
 // the lights go down to a single spotlight
 $("dim").style.opacity=.62*io((t-.3)/1.2); $("spot").style.opacity=io((t-.8)/.8);
 const sh=t>1.9&&t<2.6?5*Math.sin((t-1.9)*60)*(1-(t-1.9)/.7):0; $("stage").style.transform=`translate(${sh}px,${Math.abs(sh)/3}px)`;
 $("pre").style.opacity=cl((t-.2)/.3)*(1-cl((t-1.7)/.3)); pop($("title"),t,2.4);
 pop($("bub"),t,3.6); rise($("keep"),t,4.6); rise($("bar"),t,5.2); rise($("btn"),t,5.9);
 await imgs(ga,gb);}'''
    page("/home/claude/grumani/anim/bottom.html", "radial-gradient(120% 70% at 50% 25%,#3A2E4A 0%,#1D1828 55%,#0F0D15 100%)", body, script,
         right='<p style="margin:0;font-size:14px;font-weight:600;color:#9CA1AA">🔥 Streak 0</p>')
    record("/home/claude/grumani/anim/bottom.html", n, OUT, "/home/claude/grumani/Grumani-back-to-rock-bottom.mp4")
    sheet(OUT, [10, 40, 60, 72, 85, 100, 120, 150, 180, 260], "/tmp/bottomsheet.png", cols=5, w=240)
