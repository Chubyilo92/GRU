"""Who-is-most-likely vote screens (GRUMANI.md 'The group vote'). Outputs chat-vote.html"""
from build_rest import *
Q = '<div class="muted" style="font-size:12px;font-weight:700;color:#4B4B4B">WHO IS MOST LIKELY TO…</div><b style="font-size:17px;display:block;margin:4px 0 2px">…cry at a wedding?</b>'
NAMES = ["Jon", "Mark", "Dan", "Tom", "You"]
def btn(n): return f'<div class="opt" style="justify-content:center;font-size:16px;padding:13px">{n}</div>'
def tally(counts, mine=None, win=None, total=5):
    out = ""
    for n, c in zip(NAMES, counts):
        w = int(100 * c / max(1, max(counts)) * (0.5 if max(counts) else 0)) if False else int(c * 100 / total)
        b = ' style="border-color:#111111"' if n == mine else ""
        lab = n + (" ✓ your vote" if n == mine else "") + (" · most likely" if n == win else "")
        out += f'<div class="opt"{b}><div class="bar" style="width:{w}%"></div><span>{lab}</span><span>{c}</span></div>'
    return out
INT = '<div class="who">Sam</div><div class="msg them">New question for the lads.</div>'
v1 = chat(INT + f'<div class="card">{Q}<div class="muted" style="font-size:12px">Anonymous · 0 of 5 voted · closes in 8h</div>' + "".join(btn(n) for n in NAMES) + '<div class="muted" style="text-align:center;margin-top:10px;font-size:12px">Results show after you vote. Vote earns +5.</div></div>', INP)
v2 = chat(INT + f'<div class="card">{Q}<div class="muted" style="font-size:12px">Anonymous · 3 of 5 voted · closes in 7h</div>' + "".join(btn(n).replace('class="opt"','class="opt" style="border-color:#111111;border-width:2px;justify-content:center;font-size:16px;padding:13px"').replace('style="justify-content:center;font-size:16px;padding:13px"','',1) if n=="Mark" else btn(n) for n in NAMES) + '<div style="text-align:center;margin-top:10px;font-weight:700;color:#C48A00">+5 <span class="c" style="display:inline-block;vertical-align:-3px"></span></div></div>', INP)
v3 = chat(INT + f'<div class="card">{Q}<div class="muted" style="font-size:12px">Anonymous · 4 of 5 voted · closes in 7h</div>' + tally([1, 2, 1, 0, 0], mine="Mark") + '<div style="text-align:center;margin-top:10px;font-weight:700;color:#C48A00">+5 <span class="c" style="display:inline-block;vertical-align:-3px"></span></div></div>', INP)
v4 = chat('<div class="who">Sam</div><div class="msg them">Another one.</div>' + f'<div class="card">{Q}<div class="muted" style="font-size:12px">Final · closed · 5 of 5 voted</div>' + tally([1, 3, 1, 0, 0], win="Mark") + '</div>', INP)
v5 = chat(INT + f'<div class="card">{Q}<div class="muted" style="font-size:12px">Anonymous · 3 of 5 voted · closes in 7h</div>' + tally([1, 2, 0, 0, 0]).replace('class="opt"', 'class="opt" ').replace("You</span>", "You</span>") + '<div class="muted" style="text-align:center;margin-top:10px;font-size:12px">Away members can\'t be voted for.</div></div>', INP)
pv = mkpage("Grumani chat vote", [
    cell("1 · The question arrives", "A card in the chat, every 3 days, groups of 4+. Names are buttons. Results are hidden until you vote.", v1),
    cell("2 · You tap a name", "The coins fly to your wallet as an animation, then the tally opens (picture 3).", v2),
    cell("3 · Live tally", "Anonymous: only counts, your own pick is marked.", v3),
    cell("4 · Closed", "After 8 hours the final result stays on the card.", v4)], 3)
open("chat-vote.html", "w").write(pv)

LOCK='<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>'
n1 = chat('<div class="who">Sam</div><div class="msg them">Morning. Jon, I can still smell yesterday. That\'s on you.</div>', INP,
    over=sheet('<div style="width:64px;height:64px;border-radius:20px;background:#EEF7CF;display:flex;align-items:center;justify-content:center">'+LOCK+'</div>'
      '<div class="t1" style="margin-top:16px;margin-right:40px">The group chat that never leaks.</div>'
      '<div class="p">Messages are wiped every 24 hours. What you say here doesn\'t stay.</div>' + BT("Got it")))
n2 = chat('<div class="who">Sam</div><div class="msg them">Morning. Jon, I can still smell yesterday. That\'s on you.</div><div class="msg me">done my gym, he\'s looking less tragic</div>', INP)
pn = mkpage("Grumani chat privacy note", [
    cell("5 · First time in the chat", "One-time sheet the first time a person opens the chat. × or Got it closes it. Never shown again.", n1),
    cell("6 · Every time after", "The small line at the top stays: \"Messages disappear after 24 hours\".", n2)], 3)
open("chat-privacy.html", "w").write(pn)
