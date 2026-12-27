"""M6a chat drafts for the owner's approval: GIF button and search sheet, a GIF and a voice note in the chat,
recording a voice note, Sam's record line. Same parts as build_rest.py's chat. Writes chat-m6a.html;
then: python3 shot.py chat-m6a.html ../pending/Grumani-chat-m6a.png 1490"""
from p1lib import *

EXTRA = """
@font-face{font-family:Archivo;src:url(../brand/archivo-black-latin-400-normal.woff2)}
.t1{font-family:Archivo;font-size:25px;letter-spacing:-.4px;line-height:1.1}
.xx{position:absolute;right:16px;top:14px;width:32px;height:32px;border-radius:50%;background:#EDEDED;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700}
.sysl{text-align:center;font-size:12.5px;color:#777;margin:12px 30px}
.fld{border:1.5px solid #E6E6E6;border-radius:14px;padding:13px 16px;font-size:16px;background:#fff;margin-top:14px;color:#9A9A9A;display:flex;gap:10px;align-items:center}
.row{position:absolute;left:12px;right:12px;bottom:92px;display:flex;gap:8px;align-items:center}
.row .box{flex:1;background:#fff;border:1.5px solid #E6E6E6;border-radius:22px;padding:11px 16px;font-size:16px;color:#9A9A9A;display:flex;justify-content:space-between;align-items:center}
.rb{width:44px;height:44px;border-radius:50%;background:#fff;border:1.5px solid #E6E6E6;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12.5px;letter-spacing:.3px;flex:none}
.li{width:22px;height:22px;fill:none;stroke:#111;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.gifs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.gifs div{border-radius:12px;background:#E4E4E4;position:relative}
.gifs div:after{content:"GIF";position:absolute;left:8px;bottom:8px;font-size:10px;font-weight:800;color:#fff;background:rgba(0,0,0,.45);border-radius:6px;padding:2px 5px}
.gm{width:200px;height:150px;border-radius:18px;background:#DCDCDC;margin:6px 16px;position:relative}
.gm.me{margin-left:auto}
.gm:after{content:"GIF";position:absolute;left:10px;bottom:10px;font-size:10px;font-weight:800;color:#fff;background:rgba(0,0,0,.45);border-radius:6px;padding:2px 5px}
.vn{display:flex;align-items:center;gap:10px;min-width:210px}
.vn .pl{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none}
.them .pl{background:#111}.me .pl{background:#fff}
.vn .bars{display:flex;align-items:center;gap:2.5px;flex:1;height:26px}
.vn .bars i{display:block;width:3px;border-radius:2px}
.them .bars i{background:#B5B5B5}.me .bars i{background:#8A8A8A}
.them .bars i.on{background:#111}.me .bars i.on{background:#fff}
.vn .len{font-size:12.5px;font-weight:600;opacity:.75}
"""
GREY = "#F5F5F5"
MIC = '<svg class="li" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>'
SEARCH = '<svg class="li" style="stroke:#9A9A9A;width:18px;height:18px" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>'
PLAY = lambda c: f'<svg width="14" height="14" viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="{c}"/></svg>'
PAUSE = lambda c: f'<svg width="14" height="14" viewBox="0 0 24 24"><path d="M7 5v14M17 5v14" stroke="{c}" stroke-width="4" stroke-linecap="round"/></svg>'
H = [8, 14, 20, 12, 24, 16, 10, 22, 26, 14, 8, 18, 24, 12, 20, 9, 15, 22, 11, 17, 25, 13, 8, 19, 12, 7]
def bars(played): return '<div class="bars">' + "".join(f'<i class="{"on" if i < played else ""}" style="height:{h}px"></i>' for i, h in enumerate(H)) + "</div>"
def voice(side, length, played=0, playing=False):
    c = "#fff" if side == "them" else "#111"
    return f'<div class="msg {side}"><div class="vn"><div class="pl">{(PAUSE if playing else PLAY)(c)}</div>{bars(played)}<span class="len">{length}</span></div></div>'

def mkpage(title, cells, cols=3):
    css = (CSS + EXTRA).replace("repeat(4,430px)", f"repeat({cols},430px)").replace("width:1920px", f"width:{cols*480+50}px")
    return f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>{title}</title><style>{css}</style></head><body>' + "".join(cells) + "</body></html>"
def chat(msgs, bottom, over=""):
    inv = '<span style="margin-left:auto;background:#111;color:#fff;font-weight:700;font-size:13px;border-radius:14px;padding:7px 12px">Invite</span>'
    h = ('<div style="display:flex;align-items:center;gap:10px;padding:4px 16px 10px;border-bottom:1px solid #ECECEC"><span style="font-size:24px">&lsaquo;</span>'
         f'<div class="av" style="background-image:url(sam_d6_face.png)"></div><div><b>The Lads</b><div class="muted" style="font-size:12px">Sam · Day 6 · 5 members</div></div>{inv}</div>')
    return phone(h + '<div class="sysl" style="margin:8px 0 0">Messages disappear after 24 hours</div>' + msgs + bottom + over + tabs("Chat"), bg=GREY)

INP = f'<div class="row"><div class="rb">GIF</div><div class="box"><span>Message</span><span style="font-size:21px">&#128522;</span></div><div class="rb">{MIC}</div></div>'
REC = ('<div class="row"><div class="box" style="color:#111"><span style="display:flex;align-items:center;gap:9px"><span style="width:10px;height:10px;border-radius:50%;background:#E5484D;display:inline-block"></span><b>0:07</b></span>'
       '<span style="color:#777;font-size:14px">&lsaquo; Slide to cancel</span></div>'
       f'<div class="rb" style="width:58px;height:58px;background:#111;border-color:#111;margin:-7px -4px -7px 0">{MIC.replace("stroke:#111", "").replace("class=\"li\"", "class=\"li\" style=\"stroke:#fff;width:26px;height:26px\"")}</div></div>')

SAM = '<div class="who">Sam</div><div class="msg them">Morning. Jon, I can still smell yesterday. That\'s on you.</div>'
c1 = chat(SAM + '<div class="who">Big Tony</div><div class="msg them">Day 0 and nobody fed me.</div><div class="msg me">done my gym, he\'s looking less tragic</div>', INP)
gifs = "".join(f'<div style="height:{h}px"></div>' for h in (118, 118, 96, 96, 118, 118))
c2 = chat(SAM, INP, over='<div class="sheetbg"></div><div class="sheet" style="z-index:50;padding-bottom:26px;height:560px"><div class="grab"></div><div class="xx">&times;</div>'
          '<div class="t1" style="margin-right:40px">GIFs</div>'
          f'<div class="fld">{SEARCH}Search KLIPY</div><div class="gifs">{gifs}</div>'
          '<div style="text-align:center;margin-top:14px;font-size:11px;font-weight:800;letter-spacing:.6px;color:#777">POWERED BY KLIPY</div></div>')
c3 = chat(SAM + '<div class="who">Big Tony</div><div class="gm"></div>' + '<div class="who">Mark</div>' + voice("them", "0:12") + voice("me", "0:31", played=11, playing=True), INP)
c4 = chat(SAM + '<div class="who">Mark</div>' + voice("them", "0:12"), REC)
c5 = chat('<div class="who">Sam</div><div class="msg them">Hey Jon, Mark just broke your Gym record. 47. Just saying.</div><div class="who">Jon</div><div class="msg them">not for long</div>' + voice("me", "0:04"), INP)
c6 = chat(SAM, INP, over='<div class="sheetbg"></div><div class="sheet" style="z-index:50;padding-bottom:26px;height:560px"><div class="grab"></div><div class="xx">&times;</div>'
          '<div class="t1" style="margin-right:40px">GIFs</div>'
          f'<div class="fld" style="color:#111">{SEARCH}well done</div>'
          '<div style="text-align:center;margin-top:120px"><b style="font-size:17px">GIFs aren\'t loading right now.</b><div class="muted" style="font-size:14px;margin-top:6px">Text and emoji still work.</div><div class="btn" style="margin:18px 90px 0;padding:12px;font-size:15px">Try again</div></div>'
          '<div style="position:absolute;left:0;right:0;bottom:26px;text-align:center;font-size:11px;font-weight:800;letter-spacing:.6px;color:#777">POWERED BY KLIPY</div></div>')

open("chat-m6a.html", "w").write(mkpage("Grumani chat: GIFs and voice notes (draft for approval)", [
    cell("1 · The message row", "GIF button on the left, the microphone on the right. Text and emoji as before.", c1),
    cell("2 · GIF search", "Information sheet, × top right. Tap a GIF to send it. Klipy's mark sits inside the sheet only.", c2),
    cell("3 · A GIF and voice notes in the chat", "Play or pause, a sound line and the length. Long-press works on both: Report, Block.", c3),
    cell("4 · Recording", "Hold the microphone to record, let go to send, slide away to cancel. Stops by itself at 2:00.", c4),
    cell("5 · Sam starts the conversation", "A record was broken: he tells the group and speaks to whoever lost it.", c5),
    cell("6 · GIFs not working", "Klipy is down: the sheet says so and the chat carries on.", c6)], 3))
