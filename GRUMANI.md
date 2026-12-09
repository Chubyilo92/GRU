# GRUMANI — the rules

**This file is the single source of truth for Grumani.** If anything in a board, a video, the code or a chat disagrees with this file, this file wins. Change a rule here first, then update the boards and the code.

Last updated: 8 December 2026 · Status: design stage (no app code yet)

---

## 0. Where everything lives

| What | Where |
|---|---|
| The rules (this file) | `GRUMANI.md` |
| Design canvas (all boards, live) | https://claude.ai/artifact/9TWZWKwnx66zfsxJkMn7UJ |
| Workflow whiteboard (6 Dec, **outdated**, kept as history) | https://claude.ai/artifact/6CQk4D8Qfyri6jio6KiBVS · `archive/workflow-map-2026-12-06.md` |
| Pictures of every board | `design/board-images/` |
| Board files (copy of the canvas) | `design/boards/` |
| Drawing code that makes every Gary (Python, SVG) | `design/renderer/` |
| Scripts that build each board | `design/build/` |
| Animation videos (reference for the build) | `animations/videos/` |
| Animation code (frame by frame) | `animations/code/` |
| Check images (comparisons) | `design/images/` |

---

## 1. The idea

- Grumani is a group mascot app: Bitmoji-style human avatar + Widgetable-style widget + group chat.
- A group builds a good-looking human mascot **together**, then looks after it every day: hunger, hygiene, brain (maths and general trivia) and fitness (in-app mini-games only, never real exercise), plus tidying its room.
- The group is told: **"This is your goal. Get him there."** He is then born at **rock bottom (day 0)**.
- Care makes him better; neglect sends him backwards. He never dies.
- Tone: funny and savage, never insulting. He names whoever let him down.
- The word **Grumani** is visible on every important screen.
- Keep it simple: avoid extra layers (no age settings, no complicated options).

## 2. The journey (one path, 30 steps)

- **Day 0:** born at rock bottom.
- **Day 10:** back to normal.
- **Day 30:** the look the group built (the goal).
- Everything visual (fitness level, flies, smell, skin, acne, teeth, hair, room) comes from **Gary's day** (his step on the path).
- **"Day" always means Gary's day**, never the calendar day. After slipping back, the header shows his day (e.g. Day 4 even on the sixth calendar day). "Days to go" counts from Gary's day.
- After day 30 he stays at the goal. He only slips back after **2 missed days in a row**.
- **Everyone away:** Gary freezes and falls asleep 💤. He never dies; the group picks up where it stopped.

### Rock bottom looks (day 0)
- Exaggerated heavy body (shown as "fitness level", never kilograms), 10 flies, animated smell lines, acne, yellow teeth with 2 missing, wild hair.
- **Male:** top goes bald while the side hair grows out and **up** (mad-scientist style), progressively, not suddenly.
- **Female:** bald top with **long straight white sides** hanging down.
- Clothes get dirty in item-specific ways.

### Recovery (day 0 → 10), one visible change per day
| Day | What changes overnight |
|---|---|
| 1 | Smell gone, 3 flies fewer |
| 2 | Fitter, standing straighter |
| 3 | Acne half gone |
| 4 | Hair growing back on top (as **stubble**) |
| 5 | Double chin gone |
| 6–10 | Teeth return (day 7), yellow fades (day 9), hair grows to the chosen style, back to normal at 10 |

- **Hair regrowth is stubble:** a faint shadow on day 4, a buzz cut that thickens on days 5–6, then the chosen style grows back. (Replaces the old "thin grey cap".)
- **Glow-up (day 10 → 30):** better skin, whiter smile, more muscle, sparkle; the outfit he's wearing **stays on** (the puffer vest opens over the tee as the muscles grow; it is never removed).

## 3. Progress rules

- Progress counts **only real jobs** (never caresses).
- **All jobs done:** +1 step (and one deeper change overnight).
- **60% or more:** stays where he is ("So close").
- **Under 60%:** −1 step ("Slipped back").
- **Nothing done at all:** −2 steps.
- **Catch-up bonus:** +2 per full day while he's below his best day.
- **Floor:** never below day 0.
- **Kept when slipping:** points, items, colours, badges. The **streak resets**.
- For a group of 5 this is: 5 done = +1, 3–4 = stays, 0–2 = −1.

### Instant vs overnight
- Each job fixes its **surface problem immediately** for the day (e.g. wash clears flies, smell, stains and sweat; feed clears the sunken cheeks and rumbling; brain clears the droopy, crossed eyes; tidy clears the loose rubbish in the room).
- A job's problem shows on Gary **until that job is done**.
- With 3 meals: each meal clears a third of the hunger look. With 2 showers: each clears half the dirt. In small groups the single meal or shower clears it all.
- The **deeper change** (weight, skin, hair, teeth) only happens overnight after a full day.

## 4. Daily jobs

### How many jobs (they grow with the group)
| Members | Jobs per day |
|---|---|
| 1–5 | 5: meal, shower, brain, gym, tidy (small groups double up so all 5 get done) |
| 6 | + lunch (6 jobs) |
| 7 | + night shower (7 jobs) |
| 8–12 | 8: breakfast, lunch, dinner, morning shower, night shower, brain, gym, tidy |

### Who does what
- 8 people get a real job each day; anyone left over (up to 4 in a group of 12) **caresses Gary** instead.
- **Caress today means a real job tomorrow:** nobody ever goes more than **2 days** without a real job.
- The rota is automatic and spreads job types around. Away members are skipped and their jobs go to the active ones.

### Timing
- **No time windows.** Every job (even "morning shower" or "lunch") can be done any time from **7am to 9pm**. The names are flavour only.
- **After 9pm anyone can rescue** an undone job, right up to **3:59am**. At **4:00am** the day closes and is scored once; nothing can be changed after that.
- The group's day follows the **creator's time zone** and resets at **4am**. Deadlines show in each member's local time.
- **One attempt** per job per day. Scores and the day are decided on the **server clock**.

### Caressing (members with no job that day)
- Stroke Gary's head on the screen (like petting in Finch): hearts float out, a **small vibration** on each stroke, Gary closes his eyes, blushes and leans into your finger. About **10 seconds**; a love meter fills.
- Earns **5 points** and keeps your streak. **Does not move Gary.**
- Anyone can caress any time, but it counts once a day.
- Skipping a caress counts toward being marked away, but Gary **never names anyone just for skipping a caress**.

### Mini-games and scores
- **Any score completes a job.** A bad score earns fewer points; a **perfect score earns +50% points and a sparkle on Gary for the rest of the day**.
- Perfect means **no mistakes** in that job's mini-game:
  - **Feed:** food falls, slide the plate to catch it. Perfect: nothing dropped.
  - **Wash:** scrub every dirty spot before the timer ends. Perfect: every spot.
  - **Brain:** 3 questions. Perfect: 3/3.
  - **Gym:** tap on the beat for each rep. Perfect: every rep on the beat.
  - **Tidy:** flick the rubbish into the bin. Perfect: no misses.
- **Quiz:** maths plus general questions suitable for any age. Different questions per member; a question can come back on a later day but **never twice on the same day in one group**.

## 5. Members and groups

- Groups of **1 to 12**. A solo player can still play (about 3 minutes a day).
- **13+ at launch.** A school class splits into groups of up to 12, each with its own Gary. (A teacher-run "class mode" is a later idea, not MVP.)
- A user can be in many groups: the home screen swipes between their Garys, and each Gary has its own widget.
- **Away:** 2 days with no job and no caress → marked away 💤.
  - Missed jobs are named for the first 2 days, then the person is marked away.
  - Their jobs go to active members; they return to the rotation instantly when they come back.
  - Gary names them once when they go away, then stops.
  - One re-engagement push every 3–4 days with Gary's state.
  - Away members earn no points, their streak resets and their vote doesn't count. They are never blamed on the "So close" card.
  - After 14 days away the creator gets a one-tap **"Remove?"** prompt. Nobody is removed automatically.
- If the creator leaves, the longest-active member inherits the group. Members can leave; the creator can delete the group. Gary stays with the group.

## 6. Building Gary together (four ways in, always finished in the app)

> **The full screen-by-screen text for all four flows lives in `01-WEB-AND-ONBOARDING.md` (Doc 1: Web and Onboarding). Where this section and that file differ, that file wins.** No sign-in anywhere; the creator chooses the group size; cards are shared out by that number (allowance rule in Doc 1).

**Non-negotiable: the group builds him together.** Creator-only building feels like a job to the others and ruins the marketing.

### The four flows
Everyone can start from anywhere (web or app). The middle is identical in all four. Completion (care, tasks, points, everything after the reveal) is **always in the app**.

| # | Who | Starts | What happens |
|---|---|---|---|
| 1 | Creator | Web (ad, TikTok, website) | No download, no account. Names the group, picks boy, girl or neither, picks the skin tone, picks their own part, suggests a name, gets the share link, is prompted to get the app. |
| 2 | Creator | App | Same steps inside the app, then the share link goes to the chat. |
| 3 | Invited | Web link, no app | Opens the link, claims a part, votes on the name, sees the birth countdown and a download prompt with their personal code. |
| 4 | Invited | App (link opens the app) | A universal link opens the app straight to the build (never the web when the app is installed). Claims a part and votes on the name there. |

### The shared middle (all four flows)
1. **Exactly 12 cards**, one per part (face, eyes, eye colour, brows, nose, mouth, hair, hair colour, top, bottoms, shoes, accessory or hat; beard or make-up is chosen by the creator with the base). Each person **claims an unclaimed card** and picks from 4 options. Everyone sees him change live. (Claiming instead of asking for a member count: no question up front, late joiners can join, empty cards create social pressure.)
2. After picking a part, each person **suggests a name or upvotes one** (no timer). The winning name is set **before the reveal**, so the reveal already uses it. **Gary / Gina only if nobody names him.**
3. Live progress: "7/10 parts · waiting for hair and shoes", with a "Nudge the chat" button.
4. **8 hours:** any unclaimed parts are randomised, with a joke ("Nobody picked his shoes, so he got Crocs"). If everyone who opened the link has picked, the creator can finish early.
5. **Everyone who adds a part on the web is told to download the app**, with a birth countdown and their personal code, and is notified in the app at the birth. **Only the app tells them when he is born; there is no email box on the web**, so an email can never replace downloading the app. Right after contributing, the web asks: **"Do you want to know when [name] is born?"**; **Yes** sends them to the store for their phone (App Store or Google Play); **Not now** keeps them on the live countdown with the download button visible. Each guest types a nickname (no email) when claiming a card. We do not rely only on the creator.

### Birth and reveal: wherever the person is first
- The reveal plays **on the web or in the app, wherever the person is when he is born**, and again for each person the first time they open the app after birth (late installers still get it).
- Sequence: the good-looking Gary they built ("Your goal"), then the twist, **born at rock bottom**, with the name on screen. End card: **"Now can your group get [name] back on track?"** Their names are already on tomorrow's rota ("Sara: breakfast. Mark: shower"). Shows who is already looking after him.
- **Web after the reveal is a status page only**: he is at rock bottom, who neglected him, the day count. All care (tasks, points, mini-games, chat, shop, caresses) is **locked behind "Download to start caring for [name]"**. Reasons: push notifications are the engine of the neglect loop and cannot reliably reach web visitors; installs are the point; building care twice would double the work for a solo builder.
- The creator's app offers a one-tap **"Share his birth with the group"** card for the chat; reopening the original link after the birth lands on the reveal.

### First day and joining later
- **Jobs start on the day he is born**, at whatever time, with the normal deadline (9pm) and rescue window (to 3:59am).
- After birth the same link becomes **"Join the group"** (needs the app): no part to build, joins the rota the next day, 12-person cap.
- The **creator names the group** on the first screen; the mascot's name is suggested and voted on by everyone.

### Joining the app afterwards
- After download you join the group automatically through a deep link (Android install referrer); on an iPhone they type the **personal code** in the app. No sign-in.
- A web joiner has no account: the code ties their web part to them once they install.
- **Joiner who never installs:** their part stays in him; they can claim their seat later with the code.
- **Creator who never installs:** their part and the name stay; the creator role passes to the first member who installs.
- **Link opened with the app installed** goes straight into the app (universal link), not the web. Opening it while already in another group still joins this one.
- **Email is optional, never mandatory**; collected later in the app if at all.

### Taglines
- Website headline: **"Can your group chat build a human?"** (flips between the good-looking Gary and rock bottom).
- Creator's first screen: **"He is born at rock bottom, can your group get him back on track?"** (no name yet).
- Reveal end card: **"Now can your group get [name] back on track?"**

## 7. Points, shop, outfits and colours

- **Personal points** are yours: spend them on any Gary in any of your groups, no vote. Earned in one group, spendable in another.
- **Group points** belong to one Gary. **Only spending them is voted on:** majority of members active in the last 7 days, vote closes after 24h, a tie means no buy.
- Job points split about **70% to the doer, 30% to the group pot**.
- Items and colours bought for a Gary **belong to that Gary** and stay if the buyer leaves.
- **Outfit change:** once a day per member, no vote; a **2-hour lock** after each change; the last change stands and shows **"Outfit by Sara"**. Switching colour counts as an outfit change.
- **Colours:** each colour is bought separately. Extra colours of an owned item cost about 30% of full price. Special colours (gold, holographic, glow-in-the-dark) only come from goals or events. The shop has a **try-on preview** for any colour.
- **Still to set (with the shop screen):** points per job, shop price tiers, a daily points cap.
- Money: free for now; point packs and premium items later.

## 8. What Gary says (moods and lines)

- **8 moods:** Happy, Smug, Starving, Disgusted, Sleepy, Angry, Sad, Confused.
  - Happy: all jobs done. Smug: perfect score or 5-day streak. Starving: not fed. Disgusted: not washed or room not tidied. Sleepy: brain or gym not done. Angry: a job missed the 9pm deadline. Sad: slipped back. Confused: wrong quiz answer (a few seconds).
- **One mood at a time.** Priority: Angry, Sad, Starving, Disgusted, Sleepy, Confused, Smug, Happy. Doing a job switches the mood at once.
- A mood only changes eyes, brows and mouth. Missing or yellow teeth show through every mood until they heal.
- **Naming:** the line names everyone who missed, with a different joke each, **up to 3 names**, then "4 of you ghosted me today". Away members are never named. Before 9pm lines nudge rather than blame.
- **Tone:** aimed at the skip, never at anyone's looks, body, intelligence or family. Body wording is **"fitness level"**, never real-world weight; the visuals stay as designed.
- Lines rotate from a big pool (about 20 per mood, written at build time); the same line never shows twice in a row in a group.
- Lines show in the home-screen bubble, the widget (short version), notifications, and **Gary also posts his lines and nudges into the group chat**.

## 9. Notifications and sound

- **Notifications:** one morning push with Gary's state; one personal reminder at **6pm** if your job isn't done; one **9pm "rescue Gary"** ping to everyone if jobs are left (counts as one of the **max 2 group pings a day**). Plus the birth push and the away re-engagement push (every 3–4 days).
- **Sound:** short effects (munching, splashing, heart pops, confetti burst), following the phone's silent switch.

## 10. Animations

Videos in `animations/videos/` are the reference for the build. The app draws Gary live; the videos fix the behaviour, order and timing.

**Videos made (checked frame by frame):** opening the app; task done (wash, wash female, feed, brain with perfect score, gym, tidy); caress; day complete (with comparison against day 0 and every stat counting up); morning reveal; so close; slipped back; birth reveal; goal reached (day 30, with day 0 comparison); back to normal (day 10); back to rock bottom (when slipping lands him on day 0 again); going to bed (first open after 9pm); getting nudged (opened from a nudge: he knocks on the glass); web build (each friend's part flies on one at a time over a plain white vest and grey shorts: eyes, mouth, hair, top, trousers, shoes; then "This is the Gary you built", a dust cloud swallows him, he drops out at rock bottom, the goal card sits beside him, the 5 daily jobs, then App Store and Google Play buttons with the code).

**Written timelines only** (on the timing board, Design 15; no video needed, they reuse movements already proven): first day ever completed, 7-day streak, late-night rescue, losing a long streak, everyone away (falls asleep 💤), new outfit ("Outfit by Sara"), shop unboxing and colour try-on, vote passed and failed, new member joins, away member returns, furniture placed in the room.

**Timing rules:**
- **Reading time:** any text stays at least **1.5 s + 0.3 s per word**. Final timings get tuned on a real phone during the build.
- Any tap skips a sequence to its end state; nothing blocks the next action.
- One sequence at a time; others queue (task → day complete).
- Always running: breathing (4 s), blinking (every 3–5 s), weight shift, glances; flies circle him (never through his face; 10 at day 0, fewer each day, gone once washed); smell lines (8 at day 0, one fewer a day, none once washed); sparkle all day after a perfect score.
- Hair gets wet in the shower (darker, flat) and springs back.
- Male hair grows back from bald as a buzz-cut shadow with stubble (between bald and short hair); shown on every Gary board.
- The widget doesn't animate: it shows the latest picture of Gary and his line.
- Before/after comparisons always show both Garys standing calmly (no hops or raised arms), so the difference reads at a glance.

## 11. The character

- Look: Bitmoji 3D-style human (stylish, studio-lit; baggy jeans, puffer vests, long hair). Realistic body proportions and a human neck. Adult faces with a cool, confident smile.
- Bases: **male, female or neither (NA)**; one body type per base at launch.
- Parts: 8 skin tones; 6 eye shapes; 6 eye colours; 6 brows, noses, mouths; 6 ears; 6 facial hair (beard colour matches hair unless changed); 5 face details; 6 make-up; 6 lip colours.
- Hair: 22 male, 20 female (all available to neither); 13 hair colours incl. pink, lilac, blue, mint, cherry red; fun colours in the shop; other-gender styles buyable.
- Faith headwear in the hat slot: hijab (covers the neck, pinned under the chin, fabric behind the shoulders), turban, kippah.
- Outfits: 12 tops, 8 bottoms, 8 shoes, 6 hats, 6 accessories; about half free, half in the shop. Wear limit: 1 top, 1 bottom, 1 shoes, 1 hat, up to 2 accessories.
- Clashes greyed out in the builder: no headphones with a cap, backwards cap, bucket hat, hijab or turban; no hoops with a hijab.
- **The room:** follows Gary's day (same path, same slip-backs); 9 slots (wall art, window, ceiling, bed, desk, seat, floor, corner, wall colour). Tidying clears the loose rubbish for that day.

## 12. Store basics

- **No sign-in to start.** The app creates an invisible account on first open. One line on the start screen: "By continuing you confirm you're 13 or older." No age settings. After a person's first completed task they are told "Without logging in, you can lose [name]: app deletion, phone loss" and offered an optional **Back up with Apple** (also in Settings). Full text in `01-WEB-AND-ONBOARDING.md`.
- Chat has report and block. Account deletion is in settings.
- Share cards carry the Grumani name.

## 13. Build notes

- Stack: Expo (React Native) + TypeScript, Supabase, EAS cloud builds (no Mac needed), react-native-skia, Reanimated, Expo push; a **light separate web page** for the onboarding flow (see `BLUEPRINT.md`): it shares the rules, the part list and the backend with the app, but shows Gary by stacking ready-made layer images (one per part), not by running the app's live drawing engine, so the first screen loads fast.
- Merge beards, make-up and ears (currently in the head-only drawing code) into the one full-body drawing engine.
- Deferred deep links so a download joins the right group automatically.

## 14. After the MVP (not in the first version)

- Day 20 new outfits, day 30 rents a room, day 40 buys a car (points and votes), day 50 gets a job, then a holiday; paid with money, points and achievements.
- Room and outfits alone can carry long-term play (like Finch), with a monthly content drop.

## 15. Still to design

1. The 17 approved animations (section 10).
2. Brand: logo, app icon, colours, fonts (Grumani logo on the starter tee).
3. Every app screen as a real iPhone mockup: onboarding and web build (all four flows, section 6), builder, birth reveal (web and app), home, the 5 mini-games, chat, shop with try-on and voting, room, profile and settings, widget, notifications.
4. Economy numbers (with the shop screen).
