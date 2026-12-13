"""While Sam is being built nobody sees him: a silhouette and the 12 cards (who picked, never what). Each person picks on a full plain body."""
def myst(h=170):
    return (f'<div style="height:{h}px;border-radius:24px;background:#EEF7CF;position:relative;overflow:hidden;margin:12px 0">'
            f'<img src="sam_silhouette.png" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-6px;height:{int(h*1.25)}px">'
            '<span style="position:absolute;right:12px;top:12px;background:#111;color:#B8E62E;font-weight:800;font-size:12px;border-radius:11px;padding:5px 10px">Revealed at birth</span></div>')
TICK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>'
def grid(picked, mine=()):
    names = ["Face", "Eyes", "Eye colour", "Brows", "Nose", "Mouth", "Hair", "Hair colour", "Top", "Bottoms", "Shoes", "Extra"]
    o = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:7px">'
    for n in names:
        if n in picked:
            who = picked[n]
            bg = "#B8E62E" if n in mine else "#fff"
            o += (f'<div style="border-radius:14px;background:{bg};box-shadow:0 1px 4px rgba(0,0,0,.06);height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;font-weight:700">'
                  f'<span style="display:flex;gap:4px;align-items:center">{TICK}{n}</span><span style="font-size:10px;color:#4b4b57;font-weight:600">{who}</span></div>')
        else:
            o += f'<div style="border-radius:14px;border:2px dashed #D6D6DC;height:58px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#9a9aa6;text-align:center">{n}</div>'
    return o + "</div>"
