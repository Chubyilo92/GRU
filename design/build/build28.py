import json
from poses import pose
from studio2 import svg
F = "font-family:Fredoka,system-ui,sans-serif"
PX = 66                     # pixels per second on every timeline
COL = {"gary": "#7FD39B", "fx": "#78B8F0", "ui": "#F2C14E", "text": "#FF7AD9", "bad": "#FF6B6B"}
SEQ = [
 ("Opening the app", "wave", -1, "Every open · 6.6 s · matches Grumani-opening-the-app.mp4", [
   ("gary", 0, .32, "Drops in"), ("gary", .32, .4, "Lands with a squash"), ("gary", .6, .4, "Arm swings up"),
   ("gary", 1.0, 1.2, "Waves 3 times"), ("gary", 2.2, .45, "Arm comes down"), ("text", 2.0, .3, "Bubble pops"),
   ("text", 2.3, 3.65, "Mood line holds"), ("fx", 0, 6.6, "Flies circle, smell rises (all the time)")]),
 ("Task done: wash", "shower", -1, "7.5 s · matches Grumani-task-done-wash.mp4", [
   ("ui", .2, 2.9, "“Mark is washing Gary”"), ("fx", .3, .3, "Shower head drops in"), ("gary", .55, .3, "Hands up to his head"),
   ("gary", .85, 2.15, "Scrubs, eyes shut"), ("fx", .9, 1.4, "Foam builds"), ("fx", 2.5, .7, "Rinses off"),
   ("fx", 2.6, .7, "Grime fades, smell stops"), ("fx", 3.0, 1.6, "Flies leave the screen"), ("gary", 3.3, .5, "Shakes off, happy"),
   ("ui", 3.5, 1.0, "+12 floats up"), ("ui", 3.6, .3, "Task ticks ✓, 2/5"), ("ui", 3.9, .45, "Bar part-fills"), ("text", 4.2, 2.9, "“Mark washed me”")]),
 ("Day complete", "celebrate", -1, "9 s · matches Grumani-day-complete.mp4", [
   ("ui", .35, .35, "Title pops"), ("fx", .35, 3.4, "Confetti"), ("gary", .3, .3, "Arms up in a V"), ("gary", .55, .9, "Two hops, squash on landing"),
   ("gary", 1.5, .35, "Arms down"), ("ui", 1.95, .55, "Shrinks into “Today” card"), ("ui", 2.1, .5, "Day 0 slides in beside him"),
   ("ui", 2.85, 2.2, "6 stats count up, 0.38 s apart"), ("ui", 5.05, .75, "Bar fills its segment"), ("ui", 6.05, .3, "Tomorrow's teaser"), ("ui", 6.5, .3, "Share button")]),
 ("Slipped back", "slump", -.6, "7.5 s · matches Grumani-slipped-back.mp4", [
   ("gary", .6, .9, "Slumps"), ("text", 1.1, 1.2, "Sigh puff"), ("bad", 1.85, .6, "Red flash"), ("bad", 1.9, .8, "Shake"),
   ("bad", 2.0, .35, "Steps back a day"), ("bad", 2.4, .3, "“Day 5 → Day 4” tag"), ("bad", 2.9, .5, "Bar segment drains red"),
   ("text", 3.3, 4.2, "Names who missed"), ("gary", 3.6, .8, "Lifts his head a little"), ("ui", 4.0, .8, "Task tiles ✓/✕ with names"), ("ui", 5.4, .3, "Nudge button")]),
 ("Task done: feed", "eat", -1, "7.5 s · Grumani-task-done-feed.mp4", [
   ("gary", .5, .4, "Lifts the burger"), ("gary", 1.1, 1.8, "3 bites, chewing, crumbs fall"), ("fx", 2.75, .5, "Sunken cheeks and rumbling clear"),
   ("gary", 2.95, 1.6, "Pats his belly, happy"), ("ui", 3.4, 1.0, "+12, tile ticks ✓"), ("text", 4.3, 2.9, "“Finally. I can think about something other than food.”")]),
 ("Task done: brain", "quiz", -1, "7.8 s · Grumani-task-done-brain.mp4 · perfect score shown", [
   ("gary", .45, .35, "Hand under his chin"), ("ui", .4, 2.45, "3 questions, ✓ each, dots fill"), ("gary", .8, .4, "Confused on the first"),
   ("fx", 2.75, .5, "Droopy eyes clear"), ("ui", 2.95, 1.05, "“Perfect! 3/3 ⭐”"), ("fx", 3.0, 4.8, "Sparkles stay all day"),
   ("ui", 3.3, 1.3, "+18 (+50% perfect bonus)"), ("text", 4.3, 3.2, "“Perfect score. I'm basically a genius now.”")]),
 ("Task done: gym", "gym", -1, "7.5 s · Grumani-task-done-gym.mp4", [
   ("gary", .35, .35, "Grabs the dumbbells"), ("gary", .75, 2.2, "6 curls, rep counter, squash"), ("fx", 1.3, 2.1, "Sweat flicks off"),
   ("gary", 2.95, .6, "Drops the weights, bounce"), ("gary", 3.15, 1.95, "Double-biceps flex, smug"), ("ui", 3.4, 1.0, "+12, tile ticks ✓"), ("text", 4.3, 2.9, "“I felt a muscle. It was scared.”")]),
 ("Task done: tidy", "tidy", -1, "7.5 s · Grumani-task-done-tidy.mp4", [
   ("gary", .35, .35, "Holds a bin bag"), ("ui", .8, 1.97, "5 bits of rubbish fly in, one by one"), ("gary", .8, 2.4, "Bag swells, catches each"),
   ("fx", 2.7, .6, "Room cleans up"), ("ui", 3.0, 1.2, "“Room tidied for today”"), ("ui", 3.4, 1.0, "+12, tile ticks ✓"), ("text", 4.3, 2.9, "“I found a sandwich from 2019.”")]),
 ("Morning reveal", "reveal", -1, "7.5 s · first open of the day · Grumani-morning-reveal.mp4", [
   ("ui", .1, .3, "“Good morning ☀️”"), ("fx", .7, 1.4, "Light sweeps across: overnight change"), ("ui", 2.2, 1.7, "“✨ Overnight: hair growing back”"),
   ("gary", 2.3, 1.3, "Looks up, happy"), ("ui", 2.4, .5, "Bar fills the next segment"), ("ui", 3.3, .3, "Today's 5 tasks appear"), ("text", 4.2, 3.3, "“Just feed me, John.”")]),
 ("So close (3 or 4 tasks done)", "slump", -.6, "7.5 s · Grumani-so-close.mp4", [
   ("ui", .5, .7, "Bar tries to fill to 80%"), ("bad", 1.25, .35, "Stalls and shakes"), ("bad", 1.6, .4, "Drains back"),
   ("bad", 1.7, .6, "Missed need's problem returns"), ("gary", 1.6, .7, "Slumps"), ("ui", 2.1, .3, "“Still day 3 · no step forward”"),
   ("text", 2.8, 4.7, "Names who skipped"), ("ui", 3.6, .9, "✓/✕ tiles"), ("ui", 4.6, .3, "Nudge button")]),
 ("Birth reveal (once per Gary)", "reveal", -1, "9 s · Grumani-birth-reveal.mp4", [
   ("ui", .3, .8, "Gold goal card flips in"), ("ui", 1.0, 1.3, "“This is the Gary you built”"), ("ui", 2.4, .6, "Card shrinks to the corner"),
   ("gary", 3.0, .45, "Drops in from above"), ("bad", 3.45, .5, "Thud: squash, dust, screen shake"), ("fx", 3.45, .7, "Flies burst out, smell starts"),
   ("ui", 4.0, .3, "“Meet Gary. Day 0.”"), ("text", 4.7, 4.3, "“Get me back to that 👆”"), ("ui", 5.8, .3, "Day 10 / day 30 path"), ("ui", 6.5, .3, "“Start day 1”")]),
 ("Goal reached (day 30)", "celebrate", 1, "Grumani-goal-reached.mp4 · once per Gary", [
   ("fx", .2, .8, "Gold flash"), ("gary", .4, .6, "Built look drops in"), ("ui", .8, .35, "“Goal reached 🏆” pops"), ("fx", .8, 3.0, "Confetti"),
   ("ui", 1.8, .6, "Day 0 slides in beside him"), ("ui", 2.5, 2.3, "All stats count up, day 0 → day 30"), ("text", 5.0, 3.0, "Thanks every member by name"), ("ui", 6.0, .3, "Share button")]),
 ("Back to normal (day 10)", "celebrate", 0, "Grumani-back-to-normal.mp4", [
   ("fx", .3, .8, "Light sweep"), ("gary", .6, .6, "Problems clear one by one"), ("ui", 1.3, .35, "“Back to normal” pops"),
   ("gary", 1.6, .8, "Hop, arms up"), ("ui", 2.5, .6, "Path moves to the day-10 marker"), ("text", 3.3, 3.0, "“I can see my feet again.”")]),
 ("Back to rock bottom", "slump", -1, "Grumani-back-to-rock-bottom.mp4 · when slipping lands him on day 0 again", [
   ("bad", .3, .5, "Screen dims"), ("gary", .5, .9, "Slumps all the way down"), ("bad", 1.0, .8, "Day counter rolls back to 0"),
   ("fx", 1.4, 1.0, "Flies fade back in"), ("text", 2.5, 3.5, "Names who missed"), ("ui", 4.0, .3, "“Start again” button")]),
 ("Going to bed (9pm)", "slump", 0, "Grumani-going-to-bed.mp4 · plays once, the first open after 9pm", [
   ("gary", .4, 1.6, "Yawns and stretches"), ("gary", 2.1, .7, "Hops into bed"), ("fx", 2.75, .6, "Duvet pulls up, breathes"),
   ("fx", 3.4, .7, "Lights go down, moon"), ("fx", 3.9, 4.0, "Zzz float up"), ("ui", 4.2, .35, "“Goodnight, Gary”"), ("ui", 5.0, .4, "“He wakes at 7am” card")]),
 ("Getting nudged", "wave", -1, "Grumani-getting-nudged.mp4 · opened from a nudge notification", [
   ("ui", .3, 1.6, "Notification: “Mark nudged you”"), ("gary", 1.6, .5, "Walks right up to the glass"), ("gary", 2.1, 1.8, "Knocks 3 times"),
   ("fx", 2.5, 1.6, "Ripple + haptic on each knock"), ("text", 3.9, 3.0, "“Mark says you owe me a shower”"), ("ui", 4.6, .4, "Your job card + “Do it now”")]),
 ("Web build together", "reveal", 1, "Grumani-web-build.mp4 · in the browser, no app", [
   ("ui", 0, .5, "Silhouette, 0/5 parts"), ("fx", 1.0, 4.8, "Each part appears band by band as a friend picks it"),
   ("ui", 1.0, 4.8, "Name tag + card ✓ per part"), ("gary", 7.6, .6, "Complete: hop, arms up"), ("fx", 7.6, 1.4, "Confetti"), ("ui", 8.2, .4, "“Download Grumani”")]),
 ("First day ever completed", "celebrate", -1, "Written timeline · plays instead of the normal day complete, once per group", [
   ("ui", .3, .4, "“Day 1 done!” pops"), ("fx", .3, 3.0, "Confetti, bigger than usual"), ("gary", .5, .9, "Two hops"),
   ("ui", 1.6, 1.4, "Every member's avatar pops in a row"), ("text", 3.2, 3.0, "“First time anyone's looked after me.”"), ("ui", 4.5, .3, "Share button")]),
 ("7-day streak", "celebrate", -1, "Written timeline · days 7, 14, 21", [
   ("ui", .3, .4, "🔥 counter flips 6 → 7"), ("fx", .5, 1.2, "Flame burst"), ("gary", .6, .8, "Fist pump"),
   ("ui", 1.5, .4, "“+50 bonus points”"), ("text", 2.2, 3.0, "“A whole week. Who are you people?”")]),
 ("Late-night rescue", "celebrate", -1, "Written timeline · last missing job done after the 9pm rescue ping", [
   ("ui", .2, .4, "Clock shows the time, ticking"), ("gary", .4, .6, "Wipes his brow"), ("fx", .5, .8, "Last tile ticks ✓ with a thud"),
   ("ui", 1.4, .4, "“Saved by Amy 🦸”"), ("text", 2.0, 3.0, "“Cutting it fine, Amy.”"), ("ui", 3.2, .4, "Goes into day complete")]),
 ("Losing a long streak", "slump", -.6, "Written timeline · streak of 7+ ends", [
   ("bad", .3, .6, "🔥 flame shrinks and goes out"), ("bad", .9, .5, "Counter drops to 0"), ("gary", .6, 1.0, "Slumps"),
   ("text", 1.8, 3.2, "“12 days. Gone. Thanks.”"), ("ui", 3.5, .3, "Shows best streak kept")]),
 ("Everyone away", "slump", 0, "Written timeline · all members marked away", [
   ("ui", .2, .4, "“Everyone's away”"), ("gary", .5, 1.2, "Looks around, yawns"), ("gary", 1.8, 1.0, "Sits and nods off"),
   ("fx", 2.8, 3.0, "Zzz, day doesn't count"), ("text", 3.0, 3.0, "“Wake me when you're back.”")]),
 ("New outfit", "reveal", -1, "Written timeline · an outfit bought in the shop is put on", [
   ("fx", .2, .5, "Changing curtain slides across"), ("fx", .7, .5, "Curtain pulls back"), ("gary", 1.2, .8, "Turns, poses"),
   ("ui", 1.5, .4, "“Outfit by Sara”"), ("text", 2.4, 3.0, "Mood line about the outfit")]),
 ("Shop unboxing / colour try-on", "reveal", -1, "Written timeline · after buying", [
   ("ui", .2, .5, "Box drops in, shakes"), ("fx", .7, .4, "Lid pops, sparkles"), ("ui", 1.1, .5, "Item floats up"),
   ("gary", 1.4, .5, "Wears it"), ("ui", 2.0, 2.0, "Colour dots: tap to try, swaps live"), ("ui", 4.0, .3, "“Keep” button")]),
 ("Vote passed / failed", "wave", -1, "Written timeline · group vote closes", [
   ("ui", .2, .4, "Vote card flips"), ("ui", .6, 1.0, "Yes/No bars fill"), ("fx", 1.6, .6, "Passed: green tick + confetti"),
   ("bad", 1.6, .6, "Failed: grey cross, card fades"), ("text", 2.3, 3.0, "Gary reacts")]),
 ("New member joins", "wave", -1, "Written timeline · someone joins with the link", [
   ("ui", .2, .5, "New avatar slides into the member row"), ("gary", .5, 1.2, "Waves at them"), ("ui", .8, .4, "“Zoe joined”"),
   ("text", 1.6, 3.0, "“Fresh blood. You're on showers.”"), ("ui", 2.5, .4, "Jobs re-split tick-in")]),
 ("Away member returns", "wave", -1, "Written timeline · first open after being away", [
   ("ui", .2, .4, "“Welcome back, Kai”"), ("gary", .4, 1.0, "Hop + wave"), ("ui", 1.0, 1.0, "What changed while away (days, look)"),
   ("text", 2.2, 3.0, "“Look what they did to me while you were gone.”")]),
 ("Furniture placed", "tidy", -1, "Written timeline · item from the shop placed in his room", [
   ("ui", .2, .5, "Item drops into the room"), ("fx", .7, .3, "Dust puff on landing"), ("gary", .9, 1.0, "Walks over, tries it"),
   ("ui", 1.5, .4, "“Lamp by Leo”"), ("text", 2.2, 3.0, "Gary reacts to it")]),
]
def track(kind, start, dur, label):
    w = max(dur * PX, 6)
    return (f'<div style="position:absolute;left:{start*PX:.0f}px;top:3px;width:{w:.0f}px;height:16px;border-radius:5px;background:{COL[kind]}"></div>'
            f'<div style="position:absolute;left:{start*PX + w + 8:.0f}px;top:2px;font:600 12px Inter,system-ui;color:#E6E8EC;white-space:nowrap">{label} <span style="color:#8A8F99;font-weight:500">{dur:g} s</span></div>')
def lanes(items):
    return "".join('<div style="position:relative;height:22px">' + track(*t) + '</div>' for t in sorted(items, key=lambda t: t[1]))
ticks = "".join(f'<div style="position:absolute;left:{s*PX}px;top:0;font:500 11px Inter;color:#8A8F99">{s}s</div>' for s in range(0, 10))
def seq(i, title, pname, lvl, note, items):
    inner, defs = pose("m", lvl, f"an{i}", pname)
    return (f'<div style="display:flex;gap:18px;align-items:flex-start;background:rgba(255,255,255,.04);border-radius:18px;padding:12px 16px">'
            f'<div style="flex:none">{svg(inner, defs, title, 64)}</div>'
            f'<div style="flex:1"><p style="margin:0;{F};font-weight:600;font-size:19px;color:#F4F5F7">{title}</p>'
            f'<p style="margin:2px 0 8px;font-size:13px;color:#B9BEC8">{note}</p>'
            f'<div style="position:relative;height:14px">{ticks}</div>{lanes(items)}</div></div>')
body = "".join(seq(i, *s) for i, s in enumerate(SEQ))
H = -272 + sum(112 + 22 * len(s[4]) for s in SEQ)
loop = [("Breathe", "4 s cycle, always"), ("Blink", "0.15 s, every 3–5 s"), ("Shift weight", "every 8–12 s"), ("Glance around", "every 6–10 s"),
        ("Mood face change", "0.25 s crossfade"), ("Confused", "2 s, then back"), ("Flies", "circle him, never cross his face; 10 at day 0, fewer each day, gone once washed"),
        ("Smell", "8 lines at day 0, one fewer a day; none once washed"), ("Scratch (rock bottom)", "every 10–15 s"), ("Sparkle (perfect score)", "twinkles every 2 s, all day")]
lp = "".join(f'<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.07)"><span style="font:600 13px Inter;color:#F4F5F7">{a}</span><span style="font:500 13px Inter;color:#B9BEC8;text-align:right">{b}</span></div>' for a, b in loop)
rules = ["Reading time: any text stays at least 1.5 s + 0.3 s per word before anything replaces it. (Final timings get tuned on a real phone during the build.)",
         "Any tap skips a sequence to its end state; nothing blocks the next action.",
         "Pops ease out with a small overshoot; loops are smooth and steady.",
         "Only one sequence plays at a time; others queue (task → day complete).",
         "The widget doesn't animate: it shows the latest picture of Gary and his line."]
rl = "".join(f'<p style="margin:0 0 8px;font-size:13px;line-height:1.4;color:#D5D8DF">{r}</p>' for r in rules)
leg = "".join(f'<span style="display:inline-flex;align-items:center;gap:6px;font:500 12px Inter;color:#C9CDD6"><span style="width:14px;height:10px;border-radius:3px;background:{c}"></span>{n}</span>' for n, c in (("Gary", COL["gary"]), ("Effects", COL["fx"]), ("Screen", COL["ui"]), ("Speech", COL["text"]), ("Going backwards", COL["bad"])))
html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Design 15 · Animation timing</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&amp;family=Inter:wght@400;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div style="width:1240px;height:{H}px;box-sizing:border-box;padding:32px 40px;background:#2B2E35;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;gap:16px">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:24px">
<h1 style="margin:0;{F};font-weight:600;font-size:40px;line-height:1.05;color:#F4F5F7">Design 15 · Animation timing</h1>
<p style="margin:0;{F};font-weight:700;font-size:24px;color:#F4F5F7">Grumani</p></div>
<div style="display:flex;gap:18px;flex-wrap:wrap">{leg}</div>
<div style="display:flex;gap:24px;align-items:flex-start">
<div style="flex:1;display:flex;flex-direction:column;gap:10px;min-width:0">{body}</div>
<div style="width:300px;flex:none;display:flex;flex-direction:column;gap:18px">
<div style="background:rgba(255,255,255,.04);border-radius:18px;padding:14px 16px"><p style="margin:0 0 6px;{F};font-weight:600;font-size:19px;color:#F4F5F7">Always running</p>{lp}</div>
<div style="background:rgba(255,255,255,.04);border-radius:18px;padding:14px 16px"><p style="margin:0 0 8px;{F};font-weight:600;font-size:19px;color:#F4F5F7">Rules</p>{rl}</div>
</div></div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1240,"height":{H}}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
open("project/Timing.dc.html", "w").write(html)
c = json.load(open("project/canvas.json"))
c["boards"]["Timing.dc.html"] = {"x": 3960, "y": 9600, "w": 1240, "h": H, "title": "Design 15 · Animation timing"}
if "Timing.dc.html" not in c["order"]: c["order"].append("Timing.dc.html")
c["launch"] = {"view": "focused", "file": "Timing.dc.html"}
json.dump(c, open("project/canvas.json", "w"), indent=1)
