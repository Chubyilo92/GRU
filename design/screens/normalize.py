"""One rule for Sam in his room on every screen: the room fills the screen, Sam's feet stand on the same spot of the floor,
same size. Sheets and cards slide over him; he never moves. Run after any build script."""
import re, glob
ROOM = ".room{position:absolute;inset:0;background:url(room_messy.png) center/cover}"
SAM = ".sam{position:absolute;left:50%;transform:translateX(-50%);bottom:226px;height:478px;z-index:3}"
for f in glob.glob("*.html"):
    s = o = open(f).read()
    s = re.sub(r"\.room\{[^}]*\}", ROOM, s, count=1)
    s = re.sub(r"\.sam\{[^}]*\}", SAM, s, count=1)
    s = re.sub(r'(<div class="room" style=")([^"]*)(")', lambda m: m.group(1) + re.sub(r"height:\d+px;?|background-position:[^;\"]*;?", "", m.group(2)) + m.group(3), s)
    s = s.replace('<div class="room" style="">', '<div class="room">')
    s = re.sub(r'<img class="sam" src="([^"]+)" style="[^"]*">', r'<img class="sam" src="\1">', s)
    s = s.replace("onb_d0.png", "sam_d0_t.png").replace("onb_goal.png", "sam_goal_t.png")
    if s != o:
        open(f, "w").write(s)
