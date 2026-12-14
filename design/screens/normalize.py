"""One rule for Sam in his room on every screen: the room fills the screen, Sam's feet stand on the same spot of the floor,
same size. Sheets and cards slide over him; he never moves. Run after any build script."""
import re, glob
ROOM = ".room{position:absolute;inset:0;background:url(home/room_d6.png) 30% center/cover}"   # the phone shows the left part of the room: the bed and the Grumani scarf
SAM = ".sam{position:absolute;left:50%;transform:translateX(-50%);bottom:226px;height:478px;z-index:3}"
# Home behind a sheet (Today, Rescue, Switcher, Leaderboard, Group, notifications banner) is the SAME Home as the Home screen:
# the whole room in the top half, Sam small on his floor spot, a job panel under it. Full-screen Sam is only for games, rewards and onboarding.
HOME_PAGES = ("jobs", "chats", "invite", "leaderboard", "notifications", "decorate", "chat-more", "sheets", "arrival", "states-more", "chat-vote", "shop-need", "chat-privacy")
HROOM = ".room{position:absolute;left:0;top:0;width:402px;height:452px;background:url(home/c_d6.png) 0 0/402px 452px}"
HSAM = ".sam{position:absolute;left:236px;top:183px;height:255px;transform:translateX(-50%);z-index:3}"
for f in glob.glob("*.html"):
    s = o = open(f).read()
    home = f.split(".")[0] in HOME_PAGES
    s = re.sub(r"\.room\{[^}]*\}", ROOM.replace("room_messy", "room_day0") if f.startswith(("onboarding", "promise")) else ROOM, s, count=1)   # Sam is at day 0 in onboarding and the promise: the rock-bottom room
    s = re.sub(r"\.sam\{[^}]*\}", HSAM if home else SAM, s, count=1)
    if home:
        s = re.sub(r"\.room\{[^}]*\}", HROOM, s, count=1)
    if home:
        s = s.replace('<div class="room" style="background-image:url(room_messy.png);filter:brightness(.72) saturate(.85)">', '<div class="room" style="background-image:url(home/c_d0.png);background-size:402px 452px">')
        s = s.replace('<div class="bub" style="top:180px">', '<div class="bub" style="top:234px;right:10px;max-width:128px">')
    s = re.sub(r'(<div class="room" style=")([^"]*)(")', lambda m: m.group(1) + re.sub(r"height:\d+px;?|background-position:[^;\"]*;?", "", m.group(2)) + m.group(3), s)
    s = s.replace('<div class="room" style="">', '<div class="room">')
    s = re.sub(r'<img class="sam" src="([^"]+)" style="[^"]*">', r'<img class="sam" src="\1">', s)
    # Sam's speech bubble sits to the right of his head, so the Grumani scarf on the left of the wall stays visible
    s = s.replace(".bub{position:absolute;top:150px;left:22px;max-width:205px;background:#fff;border-radius:18px 18px 18px 4px;",
                  ".bub{position:absolute;top:296px;right:12px;max-width:132px;background:#fff;border-radius:18px 18px 4px 18px;")
    s = s.replace('<div class="bub" style="top:120px">', '<div class="bub" style="top:180px">').replace('<div class="bub" style="top:120px;max-width:230px">', '<div class="bub" style="top:180px">')
    if home:
        s = s.replace(".bub{position:absolute;top:296px;right:12px;max-width:132px;", ".bub{position:absolute;top:234px;right:10px;max-width:128px;")
    s = s.replace("onb_d0.png", "sam_d0_t.png").replace("onb_goal.png", "sam_goal_t.png")
    if s != o:
        open(f, "w").write(s)
