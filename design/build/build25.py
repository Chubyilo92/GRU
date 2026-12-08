import json
F = "font-family:Fredoka,system-ui,sans-serif"
cards = [
 ("Progress", "#7FD39B", [
  "One path of 30 steps. Born at rock bottom (day 0), back to normal by day 10, the group's built look by day 30.",
  "All jobs done: +1 step. 60% or more: stays put. Under 60%: −1. Nothing done: −2. Caresses don't count. Catch-up +2 per full day while below his best. Never below day 0.",
  "After day 30 he stays at the goal. He only slips back after 2 missed days in a row.",
  "Everyone away: Gary freezes and sleeps 💤. He never dies, and the group picks up where it stopped."]),
 ("Daily tasks", "#78B8F0", [
  "1–5 members: 5 jobs a day (meal, shower, brain, gym, tidy). 6: adds lunch. 7: adds a night shower. 8–12: 8 jobs (breakfast, lunch, dinner, morning and night shower, brain, gym, tidy).",
  "Members without a job caress Gary (about 10 s of stroking: hearts, a small vibration). It keeps their streak and earns 5 points but doesn't move him.",
  "Caress today means a real job tomorrow: nobody goes more than 2 days without one. Jobs rotate automatically.",
  "No time windows: every job (even the morning shower or lunch) can be done any time from 7am to 9pm. A job's problem shows on Gary until it's done. After 9pm anyone can rescue an undone job. Max 2 group pings a day.",
  "Any score completes a task. A bad score earns less, a perfect score earns +50% and a sparkle on Gary for the day.",
  "One attempt per task per day. Scores and the day are decided on the server clock.",
  "The group's day follows the creator's time zone and resets at 4am. Deadlines show in each member's local time."]),
 ("Points and shop", "#F2C14E", [
  "Personal points: yours, spend on any Gary in any of your groups, no vote.",
  "Group points: belong to one Gary. Only spending them is voted on: majority of members active in the last 7 days, 24h, a tie means no buy.",
  "Task points: about 70% to the doer, 30% to the group pot. Items and colours stay with that Gary.",
  "Outfit change once a day per member, 2-hour lock after each change, shows “Outfit by Sara”.",
  "Point values, shop price tiers and a daily cap are set with the shop screen."]),
 ("Members", "#FF8A5B", [
  "Groups of 1 to 12. A solo player can still play (about 3 minutes a day). 13+ at launch; a class splits into groups of up to 12.",
  "2 days with no job and no caress: marked away 💤. Missed jobs are named for the first 2 days (never just a missed caress). Their tasks go to active members and they return to the rotation instantly.",
  "Away members earn nothing, their streak resets and their vote doesn't count. After 14 days the creator gets a one-tap “Remove?”. Nobody is removed automatically.",
  "If the creator leaves, the longest-active member inherits the group. Members can leave, and the creator can delete the group.",
  "A user can be in many groups: the home screen swipes between their Garys, and each Gary has its own widget."]),
 ("What Gary says", "#FF7AD9", [
  "The line names everyone who missed, with a different joke for each. Up to 3 names, then “4 of you ghosted me today”.",
  "Away members are never named. The tone is funny and savage, never insulting.",
  "Body wording is “fitness level”, never a real-world weight. The visuals stay as designed."]),
 ("Store basics", "#B9BEC8", [
  "Sign in with Apple, plus one “I'm 13 or older” checkbox at sign-up. No age settings.",
  "Chat has report and block. Account deletion is in settings.",
  "Share cards carry the Grumani name. Merge beards, make-up and ears into one drawing engine at build time."]),
]
def card(t, c, items):
    li = "".join(f'<li style="margin:0 0 9px">{i}</li>' for i in items)
    return (f'<div style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-radius:20px;padding:20px 22px;border-top:5px solid {c}">'
            f'<p style="margin:0 0 12px;{F};font-weight:600;font-size:22px;color:#F4F5F7">{t}</p>'
            f'<ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.4;color:#D5D8DF">{li}</ul></div>')
body = "".join(card(*c) for c in cards)
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 12 · The rules</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:1300px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:24px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Design 12 · The rules</h1>
<p style="margin:0;{F};font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p></div>
<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;align-items:start">{body}</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":1300}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Rules.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Rules.dc.html"] = {"x": 7920, "y": 5460, "w": 1240, "h": 1300, "title": "Design 12 · The rules"}
if "Rules.dc.html" not in c["order"]: c["order"].append("Rules.dc.html")

json.dump(c, open("project/canvas.json", "w"), indent=1)
print("ok")
