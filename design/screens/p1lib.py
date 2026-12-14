"""Shared helpers for the extra screens (copied from build_p1.py, no side effects)."""
import re
base = open("ui-base.html").read()
CSS = base[base.index("<style>") + 7: base.index("</style>")]
CSS = CSS.replace("grid-template-columns:repeat(3,430px)", "grid-template-columns:repeat(4,430px)").replace("width:1490px", "width:1920px")
CSS += """
.hd{display:flex;justify-content:space-between;align-items:center;padding:6px 20px}
.hd b{font-size:18px;display:flex;gap:7px;align-items:center}
.pbar{margin:6px 20px 0;height:10px;border-radius:5px;background:#E6E6EA}.pbar i{display:block;height:10px;border-radius:5px;background:#111111}
.ctr{text-align:center}
.rw{display:flex;align-items:center;justify-content:space-between;padding:15px 4px;border-bottom:1px solid #F0F0F1;font-size:16px;font-weight:600}
.rw .m{font-weight:500;color:#7a7a86;font-size:14px}
.sw{width:50px;height:30px;border-radius:15px;background:#111111;position:relative}.sw:after{content:"";position:absolute;right:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff}
.chev{width:9px;height:9px;border-right:2px solid #A3A3AE;border-top:2px solid #A3A3AE;transform:rotate(45deg)}
.bigini{width:76px;height:76px;border-radius:50%;background:#EDEDEF;font-weight:800;font-size:32px;display:flex;align-items:center;justify-content:center}
.stat{flex:1;background:#fff;border-radius:18px;padding:12px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.05)}.stat b{display:block;font-size:22px}.stat span{font-size:12px;color:#7a7a86}
.nt{margin:8px 12px;background:rgba(255,255,255,.72);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);border-radius:24px;padding:12px 14px;display:flex;gap:11px;color:#111;box-shadow:0 2px 10px rgba(0,0,0,.12)}
.nt img{width:38px;height:38px;border-radius:9px;flex:none}.nt .t{display:flex;justify-content:space-between;font-size:15px;font-weight:700}.nt .t span{font-weight:500;font-size:13px;color:#555}.nt p{font-size:15px;line-height:1.28;margin-top:1px}
.wall{position:absolute;inset:0;background:url(room_normal.png) center 70%/cover;filter:blur(18px) brightness(.8);transform:scale(1.2)}
.slot{position:absolute;z-index:12;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10px;font-weight:700;color:#111}
.slot i{width:34px;height:34px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px rgba(184,230,46,.9),0 4px 10px rgba(0,0,0,.2);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:22px;line-height:1}
.slot span{background:rgba(255,255,255,.92);border-radius:8px;padding:2px 6px}
.tile{background:#fff;border-radius:16px;padding:8px;text-align:center;font-size:12px;font-weight:600;box-shadow:0 1px 4px rgba(0,0,0,.06)}
.tile .im{height:92px;border-radius:12px;background:#EDEDEF;display:flex;align-items:center;justify-content:center;margin-bottom:6px;overflow:hidden}
.tile.on{outline:2px solid #111111}
"""
TAB = {"Home": '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
       "Chat": '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
       "Journey": '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>',
       "Shop": '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
       "Me": '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-4 4.2-5.8 7.5-5.8s6.3 1.8 7.5 5.8"/>'}
def tabs(on):
    o = '<div class="tabs">'
    for k, v in TAB.items():
        c = "#111111" if k == on else "#A3A3AE"
        o += f'<div class="tab{" on" if k == on else ""}"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{v}</svg>{k}</div>'
    return o + "</div>"
def ic(p): return f'<svg class="ei" viewBox="0 0 24 24">{p}</svg>'
ICON = {"meal": '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10"/>',
        "brain": '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
        "gym": '<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/>', "tidy": '<path d="M14 3l-3 8M8 11h8l2 10H6z"/>',
        "gear": '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
        "pencil": '<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>', "plus": '<path d="M12 5v14M5 12h14"/>', "bag": '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
        "trophy": '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M10 17h4"/>'}
def phone(inner, t="9:41", bg="#F6F6F7", sbcolor=None, island=True):
    c = f' style="color:{sbcolor}"' if sbcolor else ""
    return f'<div class="ph"><div class="sc" style="background:{bg}"><div class="isl"></div><div class="sb"{c}><span>{t}</span><i>●●● ◉ ▮</i></div>{inner}</div></div>'
def cell(cap, sub, ph): return f'<div><p class="cap">{cap}</p><p class="sub">{sub}</p>{ph}</div>'
def page(title, cells):
    return f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>{title}</title><style>{CSS}</style></head><body>' + "".join(cells) + "</body></html>"
COIN = '<span class="c" style="width:16px;height:16px;display:inline-block"></span>'
PILL = '<div class="top"><div class="pill"><div class="av" style="background-image:url(sam_d6_face.png)"></div>Sam ▾</div><div class="coin"><div class="c"></div>620</div></div>'
def head(icon, name, right): return f'<div class="hd"><span style="font-size:22px">✕</span><b>{name} {ic(ICON[icon])}</b><span class="muted" style="font-weight:700">{right}</span></div>'

