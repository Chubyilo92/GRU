"""Cell 4 of notifications.html must show the real Home (room top half, Sam small, job panel), plus the banner. Runs after build_p1.py."""
import re
n = open("notifications.html").read(); h = open("home/home.html").read()
# 1. real Home inner markup (first cell), without its tab bar
a = h.index('<div class="sc">') + len('<div class="sc">'); b = h.index('<div class="panel">', a)
b2 = h.index('{', 0) if False else h.index('<div class="tabs">', b)
home_inner = h[a:b2].replace('src="../', 'src="').replace("url(c_d6.png)", "url(home/c_d6.png)")
home_inner = re.sub(r'<div style="position:absolute;left:0;top:0px;width:402px;height:452px;background:url\(c_d6.png\)', '<div style="position:absolute;left:0;top:0px;width:402px;height:452px;background:url(home/c_d6.png)', home_inner)
home_inner = home_inner.replace("url(c_d6.png)", "url(home/c_d6.png)")
home_inner = home_inner.replace("url(../", "url(").replace("340", "620")
home_inner = re.sub(r'<div class="isl"></div><div class="sb">.*?</div>', "", home_inner, count=1, flags=re.S)
# 2. banner under the top bar
banner = ('<div style="position:absolute;left:12px;right:12px;top:98px;z-index:9;background:#fff;border-radius:16px;padding:10px 12px;font-size:13px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,.14);display:flex;justify-content:space-between;gap:10px;align-items:center">'
          '<span>Turn on notifications or you\'ll miss Sam\'s SOS</span><span style="display:flex;gap:10px;align-items:center;flex:none"><span class="st nudge" style="width:auto">Turn on</span>'
          '<span style="width:26px;height:26px;border-radius:50%;background:#EDEDED;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700;line-height:1">&times;</span></span></div>')
i = n.index('<div class="room" style="height:872px"></div>'); j = n.index('<div class="tabs">', i)
n = n[:i] + home_inner + banner + n[j:]
# 3. Home's own CSS
css = h[h.index(".hdr{position:absolute"):h.index("</style>", h.index(".hdr{position:absolute"))]
css = css.replace("../../brand", "../brand") + ".jr .st{white-space:nowrap;width:auto;min-width:64px}"
if ".hdr{position:absolute" not in n:
    n = n.replace("</style>", css + "</style>", 1)
open("notifications.html", "w").write(n)
