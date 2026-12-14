from PIL import Image
W=402; RT=0; RH=452; PAD=30             # room sits under the top bar, half the screen
X0,Y0,X1=40,0,560; Y1=Y0+(X1-X0)*(RH-PAD)/W
FEET=(345,528); SAMH=330
css=open('chats.html').read(); head=css[:css.find('<body')]
head=head.replace("</style>",""".hdr{position:absolute;left:0;right:0;top:0;height:120px;background:#F6F6F7;z-index:1}
.panel{position:absolute;left:0;right:0;top:432px;bottom:84px;background:#F6F6F7;border-radius:24px 24px 0 0;z-index:7;padding:12px 14px 0;display:flex;flex-direction:column;box-shadow:0 -6px 20px rgba(0,0,0,.08)}
.my{background:#fff;border-radius:18px;padding:10px 10px 10px 14px;display:flex;align-items:center;gap:10px;box-shadow:0 3px 12px rgba(0,0,0,.06)}
.my b{font-size:16px}.my .muted{font-size:12px;margin-top:2px}
.pbtn{margin-left:auto;background:#111;color:#fff;font-weight:700;font-size:14px;border-radius:12px;padding:10px 16px;flex:none}
.lh{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#7a7a86;margin:12px 4px 4px;text-transform:uppercase;letter-spacing:.4px}
.list{flex:1;overflow-y:scroll;padding:0 4px 10px}
.list::-webkit-scrollbar{width:4px}.list::-webkit-scrollbar-thumb{background:#C9C9D2;border-radius:2px}
.jr{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #ECECEE;font-size:14px}
.jr:first-child{border-top:0}
.ini{width:30px;height:30px;border-radius:50%;background:#E4E4EA;color:#55555F;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none}
.pts{margin-left:auto;font-size:12px;font-weight:700;color:#55555F;background:#ECECF0;border-radius:8px;padding:3px 7px}
.pts.g{color:#1F8A4C;background:#E3F2E8}
.st{width:64px;text-align:right;font-size:13px;font-weight:600}
.sbtn{border:1.5px solid #111;border-radius:10px;padding:4px 9px;font-size:12px;font-weight:700}
.tick{color:#1F8A4C}
</style>""")
tabs=css[css.find('<div class="tabs">'):css.find('</div></div></div>',css.find('<div class="tabs">'))]

def _home_tabs(t):   # chats.html's bar has Chat active: Home pictures must show Home active
    parts = t.split('<div class="tab')
    out = [parts[0]]
    for p in parts[1:]:
        p = p.replace(' on"', '"', 1) if p.startswith(' on"') else p
        p = p.replace('stroke="#111111"', 'stroke="#A3A3A3"')
        if '>Home<' in p or p.rstrip().endswith('Home</div>') or 'Home</div>' in p[:900]:
            p = p.replace('"', ' on"', 1) if p.startswith('"') else p
            p = p.replace('stroke="#A3A3A3"', 'stroke="#111111"')
        out.append(p)
    return '<div class="tab'.join(out)
tabs=_home_tabs(tabs).replace('>9<','>7<')
def rota(done):
    R=[("Feed","JN","Jon",10,"todo"),("Shower","You","You",10,"me"),("Brain","MK","Mark",15,"perfect"),("Gym","DN","Dan",10,"done"),("Tidy","TM","Tom",10,"todo"),
       ("Caress","KA","Kai",5,"done"),("Caress","LE","Leo",5,"todo"),("Caress","BE","Ben",5,"todo")]
    h=""
    for job,ini,who,p,st in R:
        if st=="me": st="done" if done else "me"
        if done=='rescue':
            st={'Feed':'done','Shower':'done','Brain':'resc','Gym':'done','Tidy':'resc'}.get(job,'done')
        if done=="all": st="done" if st!="perfect" else st
        dn=st in("done","perfect")
        if st=='resc': ini2=ini
        pts=f'<span class="pts{" g" if dn else ""}">+{p}{" perfect" if st=="perfect" else ""}</span>'
        right={'done':'<span class="tick">Done ✓</span>','perfect':'<span class="tick">Done ✓</span>',
               'todo':'<span class="sbtn">Nudge</span>' if done else '<span style="color:#9a9aa6">To do</span>',
               'me':'<span style="color:#FF4D5E">by 9pm</span>','resc':'<span class="sbtn" style="border-color:#FF4D5E;color:#FF4D5E">Rescue</span>'}[st]
        h+=f'<div class="jr"><div class="ini">{ini}</div><div><b>{job}</b> · {who}</div>{pts}<span class="st">{right}</span></div>'
    return h
def my(done):
    if done=='rescue': return '<div><b>Rescue Sam</b><div class="muted">2 jobs left · until 4am</div></div><div class="pbtn">Rescue</div>'
    if done=='all': return '<div><b>All done. See you tomorrow</b><div class="muted">+10 earned · 5 of 5 jobs, 3 caresses</div></div>'
    if done: return '<div><b>You\'re done <span class="tick">✓</span></b><div class="muted">+10 earned · 3 of 5 jobs done</div></div><div class="pbtn">Nudge</div>'
    return '<div><b>Your job: Shower</b><div class="muted">by 9pm · +10, perfect +15</div></div><div class="pbtn">Do it</div>'
PH0=[("6","d6","sam_d6_t.png","sam_d6_face.png",False,False,"Day 6 · your job to do","The room is the top half. Every job with its points underneath.","Mark, my armpits are writing a letter of complaint.",620),
    ("6","d6","sam_g_clean.png","sam_d6_face.png",True,False,"Day 6 · after your job","Sam is clean. Your card turns to Nudge.","Ahh. I smell like a person again.",630),
    ("6","d6","sam_g_clean.png","sam_d6_face.png","all",False,"Everyone done","Every row ticked. No buttons left.","You lot actually love me. Same time tomorrow?",630),
    ("6","d6","sam_g_clean.png","sam_d6_face.png",True,True,"Day 6 · list scrolled down","The list scrolls. Everyone is listed, never collapsed.","Ahh. I smell like a person again.",630),
    ("0","d0","sam_d0_t.png","sam_d0_face.png",False,False,"Rock bottom · day 0","The room he is born in.","I found a crisp in my bed. I ate it.",200),
    ("10","d10","sam_d10_t.png","sam_d6_face.png",False,False,"Back to normal · day 10","A clean, plain room.","Normal again. Don't get used to it.",620),
    ("30","d30","sam_goal_t.png","sam_goal_face.png",False,False,"Perfect room · day 30","An example after weeks of buying.","Rent's on me. Kidding. I have no money.",1480)]
PH=[("6","d6","sam_angry_t.png","sam_d6_face.png","rescue",False,"After 9pm: Rescue","Same Home. The card becomes Rescue Sam and every undone row shows Rescue until 4am.","Mark, my brain is still soup. Tom, I'm sleeping in rubbish. Thanks guys.",620)]
body=""
for k,(dd,rk,sam,face,done,scrolled,cap,sub,line,coins) in enumerate(PH):
    s=W/(X1-X0)
    from PIL import ImageFilter
    c=Image.open(f'home/room_{rk}.png').convert('RGB').crop((X0*2,Y0*2,X1*2,int(Y1*2))).resize((W,RH-PAD),Image.LANCZOS)
    full=Image.new('RGB',(W,RH)); full.paste(c,(0,PAD))
    ext=c.crop((0,0,W,3)).resize((W,PAD+16)).filter(ImageFilter.GaussianBlur(8)); full.paste(ext.crop((0,0,W,PAD)),(0,0))
    full.save(f'home/c_{rk}.png')
    sh=round(SAMH*s); sx=round((FEET[0]-X0)*s); fy=PAD+round((FEET[1]-Y0)*s)
    bt=max(130,fy-round(sh*.8))
    body+=f'''<div><p class="cap">{cap}</p><p class="sub">{sub}</p><div class="ph"><div class="sc">
 <div style="position:absolute;left:0;top:{RT}px;width:{W}px;height:{RH}px;background:url(c_{rk}.png) 0 0/{W}px {RH}px;z-index:2"></div>
 <div class="isl"></div><div class="sb"><span>9:41</span><i>●●● ◉ ▮</i></div>
 <div class="top"><div class="pill"><div class="av" style="background-image:url(../{face})"></div>Sam <span style="font-size:11px;color:#888">▾</span>{'' if done=='all' else '<div class="dot"></div>'}</div><div style="display:flex;gap:8px"><div class="coin" style="padding:7px 10px"><svg class="ei" viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M10 17h4"/></svg></div><div class="coin"><div class="c"></div>{coins}</div></div></div>
 <div class="gl">The Lads · Day {dd} of 30 · <svg class="ei" viewBox="0 0 24 24"><path d="M12 3s5 4 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z"/></svg> 4 &nbsp;›</div>
 <div class="pen" style="top:378px;left:14px;right:auto"><svg class="ei" viewBox="0 0 24 24"><path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/></svg></div>
 <div class="bub" style="top:{bt}px;right:10px;max-width:128px">{line}</div>
 <img src="../{sam}" style="position:absolute;left:{sx}px;top:{fy-sh}px;height:{sh}px;transform:translateX(-50%);z-index:3">
 <div class="panel"><div class="my">{my(done)}</div>
  <div class="lh"><span>Today's jobs</span><span>{"5" if done=="all" else "3" if done is True else "3" if done=="rescue" else "2"} of 5 done</span></div>
  <div class="list" id="l{k}" data-s="{1 if scrolled else 0}">{rota(done)}</div></div>
 {tabs}</div>
</div></div></div>'''
html=head+"<body>"+body+"</body></html>"
GREY={"#A3A3AE":"#A3A3A3","#a3a3ae":"#A3A3A3","#9a9aa6":"#9A9A9A","#4b4b57":"#4B4B4B","#F6F6F7":"#F5F5F5","#7a7a86":"#7A7A7A","#ECECEE":"#EDEDED","#E6E6EA":"#E8E8E8",
 "#55555F":"#555555","#a0a0ab":"#A0A0A0","#F0F0F1":"#F0F0F0","#ECECF0":"#EEEEEE","#E9E9EF":"#EBEBEB","#E4E4EA":"#E6E6E6","#D9D9E1":"#DADADA","#D8D8E0":"#DADADA",
 "#C9C9D2":"#C9C9C9","#8a8a96":"#8A8A8A","#6b6b78":"#6B6B6B"}
for a,b in GREY.items(): html=html.replace(a,b)
html=html.replace("</style>",'''.badge{background:#B8E62E!important;color:#111111!important}
.jr.me{color:#111111;background:#EEF7CF;border-radius:12px;padding:8px 8px;margin:0 -8px;border-top-color:transparent}
.jr.me .ini{background:#B8E62E;color:#111111}
.pts.p{color:#111111;background:#EEF7CF}
@font-face{font-family:AB;src:url(../../brand/archivo-black-latin-400-normal.woff2)}
.lh{font-family:AB,Inter,sans-serif;font-weight:400;color:#111111;letter-spacing:.2px}
</style>''')
html=html.replace('<div class="jr"><div class="ini">You</div>','<div class="jr me"><div class="ini">You</div>')
html=html.replace('<span class="pts g">+15 perfect</span>','<span class="pts p">+15 perfect</span>')
open('home/home-rescue.html','w').write(html)
