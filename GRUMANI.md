# GRUMANI — the rules

**This file is the single source of truth for Grumani.** If anything in a board, a video, the code or a chat disagrees with this file, this file wins. Change a rule here first, then update the boards and the code.

Last updated: 12 December 2026 · Status: design stage (no app code yet)

---

## 0. Where everything lives

| What | Where |
|---|---|
| The rules (this file) | `GRUMANI.md` |
| Design canvas (all boards, live) | https://claude.ai/artifact/9TWZWKwnx66zfsxJkMn7UJ |
| Web and onboarding (every screen of the four flows) | `01-WEB-AND-ONBOARDING.md` |
| Screens and navigation (where every feature lives) | `02-SCREENS-AND-NAVIGATION.md` |
| Build map (modules, states, data, build order, costs) | `BLUEPRINT.md` |
| Plan to launch (day by day) | `PLAN.md` |
| Pictures of every board | `design/board-images/` |
| **App screens: the look to build from** (Home (with the after-9pm Rescue state), switcher and chats, leaderboard, invite and group, promise, onboarding, mini-games, reward, Journey, Me and Settings, notifications, and the Shop with its item pages and the Grumani+ sheet. Also drawn: the other Shop categories (`Grumani-shop-more.png`), every Today-card state (`Grumani-today-states.png`), Wardrobe (`Grumani-wardrobe.png`), Decorate (`Grumani-decorate.png`), chat extras (`Grumani-chat-more.png`), the "Who is most likely" vote (`Grumani-chat-vote.png`), the first-time chat privacy sheet (`Grumani-chat-privacy.png`), sheets and banners (`Grumani-sheets.png`), arrival and codes (`Grumani-arrival.png`), settings pages and edge states (`Grumani-states-more.png`) and "Need X more" (`Grumani-shop-need.png`); all follow the navigation rule in `02-SCREENS-AND-NAVIGATION.md` section 8b). Every item and screen shows the user's own Grumani wearing things, never other people | `design/screens/` |
| Boards changed but not yet on the canvas | `design/pending/` |
| Art direction references | `design/references/` |
| Owner's answer sheets | `docs/` |
| Board files (copy of the canvas) | `design/boards/` |
| Drawing code that makes every Sam (Python, SVG) | `design/renderer/` |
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
- The word **Grumani** is visible on every important screen, but never as a banner: it sits inside the scene where it cannot be cropped out (the Grumani scarf above his bed, the mark inside the picture on share cards, the logo on the starter tee). The brand, logo and icon are **gender-neutral**: nothing in them says boy or girl.
- **Logo and app icon (chosen 12 Dec):** the word **grumani.** in Archivo Black on black (#111111): "gr" and the full stop in lime (#B8E62E), "umani" in white. The same mark is the app icon (black square, name in the middle). Files: `design/brand/grumani-icon.svg`, picture `design/brand/grumani-logo-chosen.png`.
- **App colours (chosen 13 Dec, option A):** black **#111111** for buttons, your own chat messages, the active tab icon and the dark bars; white screens; lime **#B8E62E** only as a small accent (your row on the leaderboard, count badges, the "gr" and full stop of the logo) with a soft lime tint **#EEF7CF** behind highlights and vote bars. Greys are neutral (no purple or blue tint). Red **#FF4D5E** for warnings and "needs you". Sam and his room stay the loudest thing on screen. There is **no purple** anywhere in the app. All approved screens in `design/screens/` use these colours.
- **Group type (decided 13 Dec):** the creator is asked once, as a skippable card once they have finished choosing all their parts (however many their group size gives them): Close friends, Family, School or class, Sports team, Housemates, Club or hobby group, Work, or Other (type a name or skip). Used to set the tone of Sam's lines and which vote questions come up: each type has its own short list in `content/who-is-most-likely-by-type.json`, used first, then the main bank (Close friends, Other and no type use the main bank). Invited people are never asked. **The creator can set or change it any time** in the group sheet ("Group type", shows "Not set" if skipped) (decided 14 Dec).
- **Building Sam (the owner's rule, 13 Dec):** parts are picked piece by piece, in any order (shoes before hair is normal), never a reveal that fills in from the top down. **Nobody sees him while he is being built:** each person picks their part on a full, plain, normal-looking body (white tee, grey joggers, white trainers) and sees only their own choice ("Only you see this"). Every other picture before birth (invite page, the offer, the live board, the web) shows a dark silhouette with "Revealed at birth" and the 12 cards: a picked card shows a tick and who picked it, never what; your own cards are lime. The whole Sam is seen for the first time at the reveal. Never a half-built or grey figure.
- **People in lists (decided 13 Dec):** every member of a group (leaderboard, group sheet, anywhere a person is listed) is shown as a plain grey circle with the first letter of their nickname. No faces and no pictures of people. Sam's face is used only for Sam (the switcher, the chat list, the top-left pill and the chat header).
- **Start of the app (decided 13 Dec):** one tap on "I'm 13 or older" starts it; no date of birth. Nothing is asked except a nickname (clearly labelled as theirs, not Sam's name), the group name and the card choices. We never ask for email, phone number, real name, date of birth, location or school.
- **App text font and icons (chosen 13 Dec):** all app text is **Inter**; Archivo Black is used only for the logo and big titles. Icons are thin rounded line icons, black when active and grey when not, as in `design/screens/`.
- **Built equally for girls and boys.** Every screen, job, outfit list, mini-game, line Sam says, video and ad works for a girl group as well as a boy group. The default name is **Sam** for every base, and the docs use Sam. Marketing shows girl groups and boy groups equally.
- A group has one mascot, and a person can be in several groups, so a person can look after several mascots. Each mascot is a **Grumani** (called Sam until the group names it).
- Keep it simple: avoid extra layers (no age settings, no complicated options).

## 2. The journey (one path, 30 steps)

- **Day 0:** born at rock bottom.
- **Day 10:** back to normal.
- **Day 30:** the look the group built (the goal).
- Everything visual (fitness level, flies, smell, skin, acne, teeth, hair, room) comes from **Sam's day** (his step on the path).
- **"Day" always means Sam's day**, never the calendar day. After slipping back, the header shows his day (e.g. Day 4 even on the sixth calendar day). "Days to go" counts from Sam's day.
- After day 30 he stays at the goal. One day under 60% is only a warning ("One more and he slips"). A **second under-60% day in a row** slips him back one step (to day 29); from then the normal rules in section 3 apply until he is back at day 30. A day at 60% or more clears the warning.
- **Everyone away:** Sam freezes and falls asleep 💤. He never dies; the group picks up where it stopped.

### Rock bottom looks (day 0)
- Exaggerated heavy body (shown as "fitness level", never kilograms), 10 flies, animated smell lines, acne, yellow teeth with 2 missing, wild hair.
- **Male:** top goes bald while the side hair grows out and **up** (mad-scientist style), progressively, not suddenly.
- **Female:** bald top with **long straight white sides** hanging down.
- Clothes get dirty in item-specific ways.

### Recovery (day 0 → 10), one visible change per day
| Day | What changes overnight |
|---|---|
| 1 | Smell fading, 3 flies fewer |
| 2 | Fitter, standing straighter |
| 3 | Acne half gone |
| 4 | Hair growing back on top (as **stubble**) |
| 5 | Double chin gone |
| 6–10 | Teeth return (day 7), yellow fades (day 9), hair grows to the chosen style, back to normal at 10 |

- **Neglect marks only ever go down on the way back (decided 15 Dec):** smell lines 6, 5, 4, 3, 2, 1, then none from day 6; flies 10, 7, 5, 3, 2, 1, 0; acne, face stubble and stains keep shrinking through days 7 to 9 and are gone by day 10. Nothing comes back when Sam switches to the group's look on day 7. Girls never get face stubble. Smell lines are standard cartoon ones (three thin wavy lines).
- **Hair regrowth is stubble:** a faint shadow on day 4, a buzz cut that thickens on days 5–6, then the chosen style grows back. (Replaces the old "thin grey cap".)
- **Glow-up (day 10 → 30):** better skin, a whiter smile, a warm glow and a glossy hair shine. **Same build as day 10: no added muscle and no sparkle stars** (the shoulders and arms are one connected body on every day). The outfit he's wearing **stays on** and is never removed.

## 3. Progress rules

- Progress counts **only real jobs** (never caresses).
- **All jobs done:** +1 step (and one deeper change overnight).
- **60% or more:** stays where he is ("So close").
- **Under 60%:** −1 step ("Slipped back").
- **Nothing done at all:** −2 steps.
- **Catch-up bonus:** +2 per full day while he's below his best day.
- **Floor:** never below day 0.
- **Kept when slipping:** points, items, colours, badges. The **streak resets**.
- **Streaks:** your streak = days in a row you did your job or caress in that group; the group streak = days in a row every job got done. The Me tab shows your best.
- For a group of 5 this is: 5 done = +1, 3–4 = stays, 1–2 = −1, none at all = −2.
- **At the goal (day 30):** the first bad day in a row is a warning only; the second slips him back one step (section 2). The steps above apply while he is below day 30.

### Instant vs overnight
- Each job fixes its **surface problem immediately** for the day (e.g. wash clears flies, smell, stains and sweat; feed clears the sunken cheeks and rumbling; brain clears the droopy, crossed eyes; tidy clears the loose rubbish in the room).
- A job's problem shows on Sam **until that job is done**.
- With 3 meals: each meal clears a third of the hunger look. With 2 showers: each clears half the dirt. In small groups the single meal or shower clears it all.
- The **deeper change** (weight, skin, hair, teeth) only happens overnight after a full day.

## 4. Daily jobs

### How many jobs (they grow with the group)
| Members | Jobs per day |
|---|---|
| 1–5 | 5: meal, shower, brain, gym, tidy (small groups double up so all 5 get done) |
| 6 | + lunch (6 jobs) |
| 7 | + night shower (7 jobs) |
| 8 | 8: breakfast, lunch, dinner, morning shower, night shower, brain, gym, tidy |
| 9 | + a second gym (9 jobs) |
| 10 | + a second tidy (10 jobs) |
| 11 | + a second brain (11 jobs) |
| 12 | + a third shower (12 jobs: 3 feeds, 3 showers, 2 brains, 2 gyms, 2 tidies) |

### Who does what
- **One game for every member, every day (owner, 22 Dec):** the number of jobs matches the number of people on the rota (never fewer than 5), so everyone plays and gets a go at the records each day. The jobs rotate, so everyone cycles through every game.
- The trade-off, accepted: a full day needs every one of them done, so big groups will miss full days more often; rescue after 9pm is how the group covers for someone.
- The caress is an extra for everyone (below), never instead of a job.
- **The rota is fixed at 4am** for the whole day. Someone joining starts tomorrow; someone leaving mid-day leaves their undone job open for anyone to rescue at once. An away member comes back by looking after him (a caress, or a job rescued after 9pm): opening the app alone is not enough (owner, 28 Dec). They caress today and get a job from tomorrow.
- **Away is counted per group:** being away in one group says nothing about another.
- The rota is automatic and spreads job types around. Away members are skipped and their jobs go to the active ones.
- **People in several groups** have a real job in every group they are on the rota of (one game each, 22 Dec), so nobody is ever left only caressing.

### Timing
- **No time windows.** Every job (even "morning shower" or "lunch") can be done any time from **7am to 9pm**. The names are flavour only.
- **After 9pm anyone can rescue** an undone job, right up to **3:59am**. At **4:00am** the day closes and is scored once; nothing can be changed after that.
- The group's day follows the **creator's time zone** and resets at **4am**. Deadlines show in each member's local time.
- **One attempt** per job per day. Scores and the day are decided on the **server clock**.

### Caressing (an extra anyone can do, once a day)
- Stroke Sam's head on the screen (like petting in Finch): hearts float out, a **small vibration** on each stroke, Sam closes his eyes, blushes and leans into your finger. About **7 seconds** (owner, 19 Dec: 30% shorter); a love meter fills, with a light tick while you stroke and a stronger one at each quarter.
- Earns **5 points** and keeps your streak. **Does not move Sam.**
- Anyone can caress any time, but it counts once a day.
- Skipping a caress counts toward being marked away, but Sam **never names anyone just for skipping a caress**.

### The group vote: "Who is most likely to..." (not a job)
- **Every 3 days** (decided 13 Dec), each group with **4 or more active members** gets one question from the owner's bank, `content/who-is-most-likely.txt` (180 questions, used exactly as written), in a different order for each group; a question does not repeat in a group until the bank has run out.
- The question arrives as a **card inside the group chat**. Results are hidden until you vote. Tap a name: a celebration animation plays (points fly into your wallet) and the **live tally** appears at once ("Mark 4, Jon 4, Luke 2").
- Votes are **anonymous**: only the counts are ever shown. Away members cannot be voted for.
- Every vote closes after 8 hours at most (decided 14 Dec). The final result stays on the card; it is **not** posted separately and gets **no push of its own** ("Final votes are in" rides in the next morning push if that group has one).
- Voting earns **5 points** (inside the daily cap). It never moves the Grumani.
- Votes follow the chat: the card is wiped with everything else 24 hours after it was sent (a vote closes after 8 hours at most, so the result is always final before it goes). Decided 14 Dec.

### Every reward feels good
- **Anything that earns points plays a celebration**: coins or hearts fly into the wallet, the counter rolls up, a short sound and a small vibration (references: Finch, Coin Master). Small rewards get a short burst (under 1.5 s), big ones (creator bonus, perfect score, goal reached) a bigger one. Any tap skips it.
- **The reward moment (decided 13 Dec), three beats, about 2 seconds, any tap skips to the end:**
  1. **The stamp (0 to 0.6 s, perfect and big rewards only):** the room dims, a lime spotlight with soft rays pops in behind Sam, he cheers (arms up), "PERFECT!" drops in big Archivo Black and bounces, confetti in the app's colours (black, lime, white, gold). Sound: a bright 3-note chime. Vibration: one firm tap.
  2. **Coins to the wallet (0.6 to 1.8 s):** gold coins stamped with a "g" pop out of Sam and arc into the wallet at the top; each coin clinks, a little higher than the last; the wallet glows lime and counts up. Vibration: a light tick per coin.
  3. **The summary (from 1.8 s):** a card slides up: the title ("Perfect meal!"), one line from Sam, and tiles with a black header (Points, Caught, Bonus) in big type. A soft "ta-da" as it lands. Button "Nice".
  - Not perfect: no stamp and no spotlight, fewer coins, same clinks and summary, with a hint ("Catch them all for +50%").
  - The same three beats apply to every reward; only the size changes. Pictures: `design/screens/Grumani-reward.png`. Draft sounds: `design/sounds/` (to be replaced by properly produced sounds with a commercial licence).
- **Home is split in two (decided 13 Dec):** the room fills the top half and runs up behind the status bar and the top bar, which sit on his ceiling (the window sits below the top bar, clear of the camera). The bottom half holds your one-row job card and the day's job list, which scrolls. **Sam in his room never moves between screens:** his feet stand on the same spot of the floor at the same size; cards and sheets slide over him. Colours as in section 2: neutral greys only, lime tint on your own row, black buttons. Pictures: `design/screens/Grumani-home.png` and `Grumani-home-alldone.png` (built by `build_home.py`).

### Mini-games and scores
- **Any score completes a job.** A bad score earns fewer points; a **perfect score earns +50% points and a sparkle on Sam for the rest of the day**.
- Perfect means **no mistakes** in that job's mini-game:
  - **Feed (decided 13 Dec):** food falls from the top; drag Sam left and right and he catches it in his open mouth. 30 seconds (owner, 20 Dec; was one minute), getting a little faster every 10 seconds from the start (owner, 21 Dec): more food and quicker falls each step, a "Faster" tag at each. Perfect: nothing dropped.
  - **Wash (decided 13 Dec):** scrub every dirty spot with the sponge before the timer ends (12 seconds, each spot takes a good rub; owner, 20 Dec: harder); then the shower turns on by itself for about 2 seconds and rinses the suds and dirt off, and he comes out clean (flies and smell gone); then the reward moment. Perfect: every spot.
  - **Brain:** 3 questions, **one 30-second timer for all three** (decided 13 Dec; time left over from a quick answer carries to the next): 1 maths question made by the app, then 2 trivia questions from `content/brain-quiz.json` (615 questions), from two different categories picked at random. A person never sees the same trivia question twice until they have seen all of them. Perfect: 3/3.
  - **Gym (decided 13 Dec):** a marker slides back and forth along a bar with a green zone in the middle; tap the big "Lift" button when the marker is in the green and Sam does one rep. He holds the weights the whole time, hanging at his sides between reps, and curls them on every tap (owner, 25 and 26 Dec). The marker stops where the tap was judged: touching the green counts, outside does not. He stands on the floor, just above the bar's card, on every phone (owner, 26 Dec). 8 reps; each rep the marker is faster (owner, 20 Dec); the green zone stays the same size (owner, 22 Dec). Perfect: all 8 in the green.
  - **Tidy:** flick the rubbish into the bin. Perfect: no misses.
- **Bonus run and group records (decided 21 Dec, to build after the harder-games update):** every game has two parts.
  1. **The round:** as above. It completes the job and decides the points (10, perfect 15); nothing about points, the daily cap or the pot changes.
  2. **The bonus run:** when the round ends, the game **carries on, whatever the round's score**, until the player's **first fail**. It gets a little harder in fixed steps (never random); there is no time limit, so the best players compete for the records (owner, 21 Dec):
     - **Feed:** food keeps falling until one piece is not caught in his mouth. The run starts a little calmer than the round's end and every 15 seconds comes a little faster, up to the fastest pace a quick thumb can keep up with, where it stays; in the run his mouth catches a little wider (owner, 22 Dec). There is no time limit, so a great run can go on for as long as the player does.
     - **Shower:** fresh dirt in new places, one round at a time, 3 spots a round: 8 seconds for the first, 0.4 seconds less each round, down to 4.5 seconds where it stays (owner, 22 Dec: good players reach round 5 or 6, great ones go on). The run ends at the first round not cleaned in time.
     - **Brain:** one question at a time, 8 seconds each and a little shorter each time; mostly maths that gets harder (made by the app, so the bank never runs out and answers cannot be looked up), checked on the server. Ends at the first wrong or late answer.
     - **Gym:** more reps, each a little faster (the green zone stays the same size; owner, 22 Dec), until a rep misses the green.
     - **Tidy:** more pieces, until a miss. From the very first game (no waiting for later days), once the round's 7 are in, the bin slides side to side, slowly at first and a little faster after every basket (owner, 21 Dec). **Before it moves** a card says "Now the bin moves" and the bin stands still until the player taps "I'm ready"; it then gets up to speed gently (feedback, 24 Dec). A sliding bin has to be led, like a moving hoop.
  - **The score** is everything got in the round plus the run (pieces caught, spots cleaned, answers right, reps in the green, baskets). It never changes the points.
  - **Personal bests (owner, 21 Dec):** each person's best score in each game is kept for good, across all their groups, raised only when beaten. The reward shows "Your best 31" or "Personal best". It is the base for leaderboards later.
  - **Group records:** each group keeps one all-time record per game ("Feed record: Jon 47"). Before playing, the game shows "Beat 47". Breaking it plays a big "NEW RECORD!" moment, **Sam himself tells the group in the chat and speaks to the person who lost it** (owner, 25 Dec: "Hey John, Mark just broke your record. Just saying."; section 8), and the holder has a small crown next to that job in Today's jobs. The jobs list also shows today's best for each game. Jobs rotate, so everyone gets turns at every game.
  - **Fair play:** the server checks that every score could have been made in the time played (as it does for points), so a made-up record is refused.
- **How to play (owner, 24 Dec):** before the first go at each game on a phone, Sam waits in his room and one card shows the move being made, says it in one line and says a bonus run follows. Nothing starts and no clock runs until "Play". After that first time the game opens straight away.
- **Every game uses one frame:** Sam in his room, close button top left, the game's name in the middle, a timer or count top right, and the score card at the end. Pictures: `design/screens/Grumani-games.png`.
- **Quiz:** maths plus general questions suitable for any age. Different questions per member; a question can come back on a later day but **never twice on the same day in one group**.

## 5. Members and groups

- Groups of **1 to 12**. A solo player can still play (about 3 minutes a day).
- **13+ at launch.** A school class splits into groups of up to 12, each with its own Sam. (A teacher-run "class mode" is a later idea, not MVP.)
- A user can be in many groups, and **several Grumanis per person is a core design choice**: it multiplies groups (football, family, cousins, church, childhood friends), chats and engagement, and it is how the app grows (each person brings friends from another circle). The home screen swipes between their Grumanis and each has its own widget. [decided: at most 10 groups per person]
- **Away:** 2 days with no job and no caress → marked away 💤.
  - Missed jobs are named for the first 2 days, then the person is marked away.
  - Their jobs go to active members. They come back the moment they stroke Sam or rescue a job, and are on the rota from the next day. Until then they are not handed jobs, are never named and Home tells them so: "Welcome back! You were away, so your jobs went to the others. Stroke Sam to rejoin. Your next job comes tomorrow." (owner, 28 Dec).
  - Sam names them once when they go away, then stops.
  - One re-engagement push every 3–4 days with Sam's state.
  - Away members earn no points, their streak resets and their vote doesn't count. They are never blamed on the "So close" card.
  - The creator can remove any member at any time (one confirmation tap), and anyone can leave. After 14 days away the creator is also prompted **"Remove?"**. Nobody is removed automatically.
- **Adding people after creation (decided 13 Dec):** anyone in the group can invite, from "Invite" in the chat's top bar or "Invite to the group" on the Group screen (below the members). Up to 12 members; people joining after birth make the promise and join the rota the next day. Someone the creator removed **cannot rejoin with the old link**. The creator can **reset the invite link**: the old link stops working, members stay, the new link is shared.
- If the creator leaves, the longest-active member inherits the group. Members can leave; the creator can delete the group. Sam stays with the group.
- **Deleting an account:** the person fades out of the rota, the chat and the member list, with no memorial and no "former member" label. The parts they added and the items they bought stay, and the Grumani stays.

## 6. Building a Grumani together (onboarding)

**All of it lives in `01-WEB-AND-ONBOARDING.md` (Doc 1: Web and Onboarding).** The four flows, the 12 cards, the allowance rule, the 8 hours, naming, the reveal, the web status page, linking web to app and the taglines are written only there, so they cannot disagree with anything here.

One line stays here because it is the point of the product: **the group builds him together.** After the reveal, every member makes **the promise** once (hold the button): "[name] is a symbol of our friendship. I promise to take care of him to the best of my abilities." A creator-only build feels like a job to everyone else and ruins the marketing.

---

## 7. Points, shop, outfits and colours

- **The shop opens on day 7 (decided 12 Dec).** Before day 7 the Shop tab shows "Shop opens on day 7" instead of the items; points keep building up. Outfit changes and Premium (£1.99 items and Grumani+) also start on day 7. Once open, the shop stays open, even if Sam slips back below day 7.
- **Personal points** are yours: spend them on any Sam in any of your groups, no vote. Earned in one group, spendable in another.
- **Group points** belong to one Sam. **Only spending them is voted on:** majority of members active in the last 7 days, vote closes after 8h, a tie means no buy.
- **One open spending vote per group at a time.** When a vote starts, its price is put on hold in the pot (the pot shows "820 · 400 on hold"). While one is open, "Ask the group" on any other item reads "A group vote is running (gold puffer, 14h left)" and opens that card in the chat. A failed vote releases the hold.
- **The doer gets the full points and the group pot gets an extra 30% on top** (a job: 10 to the doer, 3 to the pot). The daily cap counts only the doer's own points. **Chatting fills the pot too (owner, 25 Dec; built in M6a):** 1 pot point for every 3 messages people send in the group's chat, at most 30 a day per group. Text, GIFs and voice notes count; Sam's own lines and cards do not.
- Items and colours bought for a Sam **belong to that Sam** and stay if the buyer leaves.
- **Bought by (decided 20 Dec, simplified the same day):** every item shows one of two labels, in the wardrobe and on its shop page: **"Bought by Sara"** (she paid with her own points) or **"Bought by the group"** (the group voted, whatever mix of pot and chip-ins paid). Who chipped in is never on the item; they are thanked in the chat instead (below). When anything is bought, Sam posts one line naming who paid ("Sara bought me a hoodie. Finally, warmth." / "The group got me a gaming setup. Sara and Jon chipped in."). This is separate from "Outfit by Sara", which names who dressed him.
- **Chipping in (decided 20 Dec):** while a group spending vote is open, any member can **chip in** their own points towards that item, any amount up to what is still needed. What members chip in comes off what the pot pays; the pot pays the rest. The person who asks the group can chip in when they ask, so a buy can start even if the pot alone is short (the pot and the chip-ins together must cover the price). Chipped-in points are held, like the pot's share. **Vote passes:** the item is bought ("Bought by the group") and Sam's chat line names everyone who chipped in. **Vote fails:** every chip-in goes back to its owner and the pot's hold is released. Chipping in is spending, so it never counts against the daily cap and never lowers anyone's lifetime points on the leaderboard. Nothing else changes: personal points still buy for any Sam with no vote, and only spending the pot is voted on.
- **Outfit change:** **as often as you like, no limit a day (owner, 24 Dec; there was a once-a-day limit, never bring it back)**, no vote. Whoever dressed him keeps him for **2 hours**: until then nobody else can change him, and changing him again does not make it longer. The last change stands and shows **"Outfit by Sara"**. Switching colour counts as an outfit change.
- **Buying never dresses him.** "Wear now" (in the shop or wardrobe) is what changes the outfit.
- **What hangs in the shop today (owner, 24 Dec; this is the latest):** **other items every day.** "When I look at the shop, I see some items. Tomorrow I'll see different items. Another user will see what I saw today." On every page (section or spot of the room) one half of the points items hangs today and the other half tomorrow; Premium items take turns too, so **nothing that hangs today hangs tomorrow**. Who sees what is dealt per person. It changes at 4:00am in the person's own time zone. When an item comes back it comes in its next colours: a points item in several (each its own tile), a Premium item in one. **At least 80% is for points, at most 20% Premium**, on every page, every day and as you scroll (one Premium tile after every four for points). Every Shop page says **"New items every 24h"** once, above the items; the Wardrobe does not. Nobody picks a colour from dots. A payment, a vote, a chip-in and everything already owned keep the item and colour they were started or bought in.
- **Colours:** each colour is bought separately. Extra colours of an owned item cost about 30% of full price. Special colours (gold, holographic, glow-in-the-dark) only come from goals or events. The shop has a **try-on preview** for any colour.
- **Numbers (set 12 December 2026):** a job earns **10 points**, a perfect score **15**, a caress **5**, the group vote **5**. Each person earns at most **100 points a day** (raised from 60 on 12 Dec so people in many groups are not punished) (4am to 4am in their own phone's time zone) in total across all their groups (this counts the points that go to their own wallet). The shop has three price tiers: **50, 150 and 400 points**.
- **Creator bonus:** when a group's first job is completed, its creator gets **200 extra points once** for that group, outside the daily cap, but only if the group has **at least 3 members** at that moment (so nobody farms it with tiny groups). [decided] The rest of the group sees one general line in the chat: "Whoever starts a Grumani gets 200 points. Got another group chat?" with a New Grumani button.
- **Leaderboard (decided 12 Dec): lifetime points.** Each group has a leaderboard ranking its members by **lifetime points**: every point they have ever earned, in any group. Spending never lowers it, so the shop never hurts anyone's rank, and the +200 for starting a Grumani counts in full. It is opened from the **trophy button at the top right of Home**, next to the points. When the #1 spot in a group changes, Sam posts one line in that group's chat ("Mark just took #1 on the leaderboard") and the trophy shows a dot until it is opened. No push, no levels.
- **The invitation loop is the clearest thing in the app.** Starting a Grumani pays **+200 points** (outside the daily cap, twice a full day of play). Every "New Grumani" button carries a clear "+200", and a short general line repeats the offer where it fits ("Start a Grumani with another group chat and get 200 points"). No per-person tracking, no progress bars: one reward, said clearly. Placement in Doc 2 section 16.
- **Premium items (decided 12 Dec):** some items in every category are **Premium**, paid with real money (**£1.99** each, through the App Store or Google Play; no points). In the shop grid they show a small "Premium" tag on the picture and the word **"Grumani+"** where the price would be, **no price**; the price appears only on the item's own page. Nothing else in the app advertises them.
- **Grumani+ (decided 12 Dec):** **£3.99 a month** gives **2 premium items a week, in 1 colour each** (changed 13 Dec from 1 a day: it keeps the catalogue lasting and still beats buying at £1.99 each). The 2 reset every Monday at 4:00am; unused ones do not carry over. Counted **across all of that person's Grumanis** (2 a week in total, not per Grumani), so no group comes to rely on one subscriber for everything. [decided 12 Dec] It appears **only** on a premium item's page, as the second option under "Buy £1.99": "Take it with Grumani+ · 2 premium items a week · £3.99 a month". No banners, no pop-ups, nothing salesy.
- **Ownership (decided 12 Dec):** a paid item belongs to the **one Grumani it was bought for** (it sits in that Grumani's wardrobe), like every other item.
- **Keeping items (decided 12 Dec):** an item **bought for £1.99 is kept forever**. Items taken with **Grumani+ grey out when the subscription ends** (shown with a lock and "Back with Grumani+") and come back if they subscribe again.
- **Whose subscription counts (decided 12 Dec):** each Grumani+ item is tied to **the member who took it**. When that person's subscription ends, the items they took grey out for the whole group (they belong to Sam, so everyone loses the use of them); items other members took with their own active Grumani+ stay unlocked. Another member's subscription never unlocks someone else's items by itself.
- **Bringing a locked item back:** it comes back if the person who took it subscribes again, or if any other member with an active Grumani+ re-takes it with one of their weekly Grumani+ items (it is then tied to them).
- **A locked item Sam is wearing:** it comes off at the next 4:00am day close and Sam goes back to what he wore in that slot before; if that is gone too, he gets the piece the group first chose for that slot (the starter outfit). Sam posts one line in the chat (e.g. "My gold puffer got repossessed").
- **Item list and prices (decided 13 Dec).** **Nothing is free except the outfit the group first chooses for Sam** (his starter outfit). Everything else is bought with points (3 tiers: 50, 150, 400) or is Premium. Each item has its own set of colours chosen to suit it.
  - **50 points:** White tee, Tank top, Open shirt, Graphic tee, Crop top, Baggy light jeans, Joggers, Shorts, Dark jeans, Mini skirt, White trainers, Black trainers, Slides and socks, Running shoes, Cap, Beanie, Headband, Backwards cap, Hijab, Turban, Kippah, Durag, Glasses, Watch, Hoops. (Hijab, turban, kippah and durag stay in the cheapest tier on purpose.)
  - **150 points:** Hoodie, Knit sweater, Baggy grey jeans, Bunny slippers, Headphones, Sunglasses.
  - **400 points:** Denim jacket, Boots.
  - **Premium (£1.99, or Grumani+), 32 items:** Zip hoodie, Puffer vest, Puffer jacket, Varsity jacket, Cargo pants, Pink sweatpants, High-tops, Monster slippers, Bucket hat, Gold chain, plus 22 new: Satin bomber jacket, Leather biker jacket, Retro tracksuit jacket, Football shirt, Shearling coat, Basketball jersey, Parachute pants, Leather trousers, Pleated tennis skirt, Platform boots, Chunky designer trainers, Cowboy boots, Cowboy hat, Fur trapper hat, Gold crown, Beret, Bandana, Heart sunglasses, Cuban gold chain, Diamond chain, Fluffy scarf, Backpack.
  - **Showing premium items (decided 13 Dec):** all premium items are always visible in their normal category, with no rotation and no timers. Items dropped recently carry a small "New" tag for about two weeks. A rotating or "featured this week" slot is a possible later addition once there are real sales numbers; it is not in the first version.
  - **Monthly drop:** about 4 to 8 new premium items a month are needed to keep Grumani+ worth having (the 32 last about 4 months at 2 a week).
- **Prices in other countries:** £3.99 and £1.99 are the UK prices; every other country gets the stores' matching local price tier.
- **How much is premium:** 32 of the 65 outfit items (about half), as in the item list above.
- Points can never be bought.

## 8. What Sam says (moods and lines)

- **8 moods:** Happy, Smug, Starving, Disgusted, Sleepy, Angry, Sad, Confused.
  - Happy: all jobs done. Smug: perfect score or 5-day streak. Starving: not fed. Disgusted: not washed or room not tidied. Sleepy: brain or gym not done. Angry: a job missed the 9pm deadline. Sad: slipped back. Confused: wrong quiz answer (a few seconds).
- **One mood at a time.** Priority: Angry, Sad, Starving, Disgusted, Sleepy, Confused, Smug, Happy. Doing a job switches the mood at once.
- **Thanks after a job (owner, 30 Dec):** the person who just did a job sees Sam happy, dancing his move for that job and saying a thank-you line about it, **for one minute**; then he goes back to the mood and line of what is still open. Only that person sees it: everyone else still sees the open job's line, so the nudge is not lost. Nothing of it goes to the chat or the pushes. A sleeping Sam says nothing.
- **A dance move after each job (owner, 29 Dec):** fed, the bounce and fist pump; washed, the hitchhiker thumbs; the gym, the low lean and point; the quiz, the finger-guns freeze; the tidy, one of the four. It starts the moment Home shows him again after the game and its reward, and lasts about 10 seconds (owner, 30 Dec). His legs stay straight; no sound.
- A mood only changes eyes, brows and mouth. Missing or yellow teeth show through every mood until they heal.
- **Naming:** the line names everyone who missed, with a different joke each, **up to 3 names**, then "4 of you ghosted me today". Away members are never named. Before 9pm lines nudge rather than blame.
- **Tone:** aimed at the skip, never at anyone's looks, body, intelligence or family. Body wording is **"fitness level"**, never real-world weight; the visuals stay as designed.
- Lines rotate from a big pool (about 20 per mood, written at build time); the same line never shows twice in a row in a group.
- **Pronouns follow the base:** Boy uses he, Girl uses she, Neither uses they. Sam's own lines are written in the first person ("You forgot me again") so most need no pronoun; any text about Sam (pushes, cards, the reveal) is written as a template with he/she/they filled in from the base.
- Lines show in the home-screen bubble, the widget (short version), notifications, and **Sam also posts his lines into the group chat**. Nudges stay private: a push to that one person, never said in the chat (owner, 28 Dec).

**Sam is a member of the group chat and starts conversations himself (owner, 25 Dec; built in M6a).** He writes without being asked, as a message with his face:

| What happened | He writes, for example |
|---|---|
| Someone broke another person's record | "Hey Jon, Mark just broke your Gym record. 47. Just saying." |
| Someone beat their own record | "Mark just broke their own Gym record. 47. Show-off." (owner, 29 Dec: it says plainly that they broke their own record) |
| The first record of a game | "First Gym record: Mark, 47. Beat that." |
| Someone new is #1 | "Mark just took #1 on the leaderboard" |
| Something was bought, a chip-in, a Grumani+ item came off | the lines in section 7 |

Several versions of each, so nobody reads the same one twice in a row; the owner approves them (section 16.17). The joke is on the score, never on the person. One message per event. Only the person who lost the record gets a push for it; everyone else sees it as unread in the chat. He never writes about someone who has blocked, left or is away. His messages vanish after 24 hours and earn no chat points.

---

## 9. Notifications and sound

- **Notifications:** one morning push with Sam's state; one personal reminder at **6pm** if your job isn't done; one **9pm "rescue Sam"** ping to everyone if jobs are left (counts as one of the **max 2 group pings a day**). Plus the birth push and the away re-engagement push (every 3–4 days).
- **Sound:** short effects (munching, splashing, heart pops, confetti burst), following the phone's silent switch.
- **People in several groups** get one combined push per slot (morning, 6pm, 9pm) that lists the Grumanis that need them, never one push per group. [decided]
- **Chat:** messages in a group chat disappear **24 hours after they are sent** (like Snapchat). Sam's lines disappear with them. **Voice notes (owner, 25 Dec):** people can send them; the sound is deleted after 24 hours like any message, muting, Report and Block work the same, and a reported one is turned into text for the hourly check. Nothing is kept except reported messages (section 12).

## 10. Animations

Videos in `animations/videos/` are the reference for the build. **They fix Sam's behaviour and timing only.** The screen around him in the videos (the old dark background, header and task strip) is the old style; every screen layout follows `design/screens/`. The app draws Sam live; the videos fix the behaviour, order and timing.

**Videos made (checked frame by frame):** opening the app; task done (wash, wash female, feed, brain with perfect score, gym, tidy); caress; day complete (with comparison against day 0 and every stat counting up); morning reveal; so close; slipped back; birth reveal; goal reached (day 30, with day 0 comparison); back to normal (day 10); back to rock bottom (when slipping lands him on day 0 again); going to bed (first open after 9pm); getting nudged (opened from a nudge: he knocks on the glass); web build (each friend's part flies on one at a time over a plain white vest and grey shorts: eyes, mouth, hair, top, trousers, shoes; then "This is the Sam you built", a dust cloud swallows him, he drops out at rock bottom, the goal card sits beside him, the 5 daily jobs, then App Store and Google Play buttons with the code).

**Written timelines only** (on the timing board, Design 15; no video needed, they reuse movements already proven): first day ever completed, 7-day streak, late-night rescue, losing a long streak, everyone away (falls asleep 💤), new outfit ("Outfit by Sara"), shop unboxing and colour try-on, vote passed and failed, new member joins, away member returns, furniture placed in the room.

**Timing rules:**
- **Reading time:** any text stays at least **1.5 s + 0.3 s per word**. Final timings get tuned on a real phone during the build.
- Any tap skips a sequence to its end state; nothing blocks the next action.
- One sequence at a time; others queue (task → day complete).
- Always running: breathing (4 s), blinking (every 3–5 s), weight shift, glances; flies circle him (never through his face; 10 at day 0, fewer each day, gone once washed); smell lines (8 at day 0, gone from day 1 as in the recovery table, and none once washed); sparkle all day after a perfect score.
- Hair gets wet in the shower (darker, flat) and springs back.
- Male hair grows back from bald as a buzz-cut shadow with stubble (between bald and short hair); shown on every Sam board.
- The widget doesn't animate: it shows the latest picture of Sam and his line.
- Before/after comparisons always show both Sams standing calmly (no hops or raised arms), so the difference reads at a glance.
- **No vibe-coded look:** never use the sparkle emoji, no gradients, no purple anywhere, no decorative emoji in buttons or labels. Navigation and UI use clean line icons; the brand day sets the final icon style.
- **Arms stay close to the body** when resting, never floating or sticking out. No Finch-style head-turn idle (tried and rejected); the idle is breathing, blinking, weight shift and glances.
- **Rewards are earned and predictable:** every reward animation shows points the person actually earned. No spins, wheels, mystery boxes or random jackpots (keeps it clear of gambling-style design for 13 to 17 year olds).
- **Art direction references** (Bitmoji-style 3D look, outfits, poses) are in `design/references/`; they are for style only and are never shipped or copied.

## 11. The character

- **How Sam is drawn (decided 12 Dec):**
  - **Days 0 to 6 use the old engine's shapes** (the rock bottom the owner approved: short, wide, no neck, round bald head, big white mad-scientist tufts, huge belly, droopy eyes, drool), **with B-style shading** added: light from the top left, shadow on the right, cheek colour, volume on the belly. Picture: `design/character/sam-day0-approved.png`.
  - **From day 7 Sam is drawn in the parts-engine look (B)**, the more 3D look of the outfit and hair boards, with the last traces of neglect fading out by day 10. The change between day 6 and day 7 is accepted.
  - **Sam is the same height every day** (day 6's height), so nothing jumps in size as he recovers.
  - **What the group's design shows when (decided 12 Dec):** at creation the group designs Sam's finished look (face, hair, colours, clothes). That is the target.
    - **Days 0 to 6:** the chosen face parts and skin colour are drawn on the old head, tired and messy. The chosen hair colour shows only as wild tufts, not the hairstyle. He wears the same fixed scruffy outfit (stained vest, old trousers) whatever the group picked.
    - **Day 7:** the group's design appears for the first time. Sam switches to the B look, gets the chosen hairstyle and puts on the chosen outfit, still a bit chubby. The shop opens the same day.
    - **Days 8 to 30:** he keeps improving until he looks exactly as designed.
  - Fixed 12 Dec: no gaps between the belly and the top; the double chin is one fold joined to the jaw; on B days the belly is never wider than the legs.
  - **Approved 12 Dec (test with 3 male and 3 female Sams):** the group's eye shape, eye colour, brows and nose are on the old head from day 0 (the rock-bottom mouth stays until it heals); girls get the same wild tufts and stubble as boys in their colour; day 7 keeps more weight and he slims over days 8 and 9; from day 10 the glow-up adds clear skin, a whiter smile, cheekbones and a healthy glow, with **no added muscle** (section 2; matches the renderer, fixed 14 Dec).
  - Pictures of the full path: `design/character/sam-path-male-day0-to-30.png` and `design/character/sam-path-female-day0-to-30.png` (sheet made by `design/renderer/pathtest.py`).
  - Code: `design/renderer/studio2.py` (days 0 to 6) and `design/renderer/outfit.py` (day 7 on).

- Look: Bitmoji 3D-style human (stylish, studio-lit; baggy jeans, puffer vests, long hair). Realistic body proportions and a human neck. Adult faces with a cool, confident smile.
- Bases: **male, female or neither (NA)**; one body type per base at launch.
- Parts: 8 skin tones; 6 eye shapes; 6 eye colours; 6 brows, noses, mouths; 6 ears; 6 facial hair (beard colour matches hair unless changed); 5 face details; 6 make-up; 6 lip colours.
- Hair: 22 male, 20 female (all available to neither); 13 hair colours incl. pink, lilac, blue, mint, cherry red; fun colours in the shop; other-gender styles buyable.
- Faith headwear in the hat slot: hijab (covers the neck, pinned under the chin, fabric behind the shoulders), turban, kippah.
- Outfits: 65 items (12 tops, 8 bottoms, 8 shoes, 9 hats, 6 accessories, plus 22 new premium pieces: 6 tops, 3 bottoms, 3 shoes, 5 hats, 5 accessories). Full list and prices in the "Item list" below. Wear limit: 1 top, 1 bottom, 1 shoes, 1 hat, up to 2 accessories.
- Clashes greyed out in the builder: no headphones with a cap, backwards cap, bucket hat, hijab or turban; no hoops with a hijab.
- **The room:** follows Sam's day (same path, same slip-backs); **12 spots** (back wall, left wall, right wall, window, ceiling, bed, desk, seat, rugs, flooring, corner, wall colour) plus the Grumani mark spot above the bed (below). Full list and rules in "Room items (approved 13 Dec)" below. Tidying clears the loose rubbish for that day.
- **The room changes in two ways (13 Dec):** from day 0 to day 10 it cleans itself as Sam recovers (mould, rubbish, the board on the window and the bare mattress go; the bed, rug and TV come back). After day 10 nothing new appears by itself: everything else is bought by the group with points in the shop. Slipping back makes it dirty again; recovering restores it. Nothing bought is lost.
- **The Grumani scarf (13 Dec):** a football-style scarf with GRUMANI knitted in ("GR" in the accent colour), hung in a soft symmetrical arc just above the bed, pinned at both ends, fringed ends hanging down. It is always there and **cannot be removed**, only recoloured: **20 colours, 12 for points and 8 Premium** (list in `design/renderer/room.py` SCARVES, picture `design/screens/Grumani-scarf-colours.png`). On bad days it is grimy, never crooked. It is the only Grumani mark in the room.
- **Ten softer Grumani marks (drawn 13 Dec, saved with the scarf colours):** bunting, pink neon script, fairy-light wire, letter board, embroidery hoop, wooden script letters, flower garland, macrame hanging, ribbon banner and polaroid string. They hang in the same spot above the bed as alternatives to the scarf, so the spot is never empty and the Grumani mark stays visible. Code `design/renderer/marks.py`, picture `design/screens/Grumani-marks.png`. Still to decide: which are for points and which Premium.

### Room items (approved 13 Dec)
- **Every spot has a free starter** (what he owns at day 10), then **4 pieces for points** (one at 50, two at 150, one at 400) and **as many Premium as we want, no fixed limit** (same Premium rule as outfits: £1.99 or Grumani+). The pieces are half points, half Premium, but **the shop shows at least 80% for points** (section 7, decided 23 Dec): every points piece comes in its 3 drawn colours and 3 or 4 more (City view keeps its 3), and there are 50 scarves for points. Premium pieces are the gold and flashy ones.
- **Premium pieces can come in colours too** (decided 14 Dec): the four Premium beds come in 3 colours each (race-car red, blue, yellow; round bed red, blue, black; gold four-poster red velvet, royal blue, emerald; silk sheets champagne, black, silver).
- **Wall colour:** 12 paints and 4 wallpapers (stripes, dots, leaves, checks, 3 colours each) for points; 4 Premium metallic paints (metallic gold, rose gold, midnight metallic, emerald metallic) with gold trim. The patterned Premium coverings were dropped.

| Spot | For points | Premium |
|---|---|---|
| Back wall | Football poster, Photo wall, Map print, Neon sign | Gold record, Street-art mural, Diamond-framed portrait, Gold neon "gr." |
| Left wall | Clock, Floating shelves, Mirror, Guitar on a stand | Big TV on the wall, Gold-framed mirror, Signed shirt in a gold frame, Shark-tank wall |
| Right wall | Cork board, Bookshelf, Fairy-light net, Trophy shelf | Aquarium wall, Graffiti wall, Gold trophy cabinet, Platinum-disc wall |
| Window | Blinds, Fairy-light curtains, Plants on the sill, City view | Beach sunset, Space view, Velvet gold curtains, Penthouse skyline |
| Ceiling | Paper lantern, Disco ball, Star stickers, Fan with lights | Galaxy projector, Crystal chandelier, Gold chandelier, Neon ring |
| Bed | Striped duvet, Gaming duvet, Fluffy throw, Double bed | Race-car bed, Round bed, Gold four-poster, Silk sheets |
| Desk | Lamp and books, Gaming setup, Record player, Big monitor | DJ decks, Golden desk, Triple-screen setup, Gold laptop |
| Seat | Bean bag, Gaming chair, Floor cushions, Egg chair | Throne, Massage chair, Gold gaming chair, Leather sofa |
| Rugs | Round rug, Fluffy rug, Football-pitch rug, Basketball-court rug | Gold rug, Zebra rug |
| Flooring (14 Dec) | Wooden planks (oak, walnut, grey), Tiles (black and white, terracotta, blue and white), Carpet (grey, sage, rose), Concrete (light, dark, warm) | Glowing LED floor, White marble, Black marble, Gold parquet |
| Corner | Floor speaker, Punch bag, Lava lamp, Arcade machine | Mini fridge, Claw machine, Gold statue, Golden palm tree, Gold speaker |

- **No purple in any piece** (colour rule in section 2). **All pieces are drawn (14 Dec)** in the room's perspective: code `design/renderer/pieces.py`, `pieces_b.py`, `pieces_c.py`, contact sheets from `piecessheet.py` and `paintssheet.py` (pictures in `design/pieces/`), where the spots sit from `spotsmap.py`. Premium pieces carry a gold glow and light sweep. Furniture sits flush against the walls (floor geometry fixed 14 Dec).

### The room from day 0 to day 10 (approved 13 Dec)
It cleans itself as Sam recovers; each stage is the day's room, and slipping back brings the earlier stage back.
| Day | What changes |
|---|---|
| 0 to 2 | Worst: black mould and peeling wallpaper, boarded and cracked window, stained mattress on the floor, bin bags, mouldy plates, flies, a mouse, bare bulb, torn poster, dead plant |
| 3 | Mould fading, poster still torn, mattress and cardboard-box table remain |
| 4 | Box table still there, poster gone (bare patch), the bed arrives |
| 5 | Window still cracked, old frame, bulb |
| 6 | Window mended and clean, bulb replaced, rug arrives, mess smaller |
| 7 to 9 | TV arrives, framed print on the right wall, rubbish and flies thin out day by day |
| 10 | Clean, plain, bright room: the starter pieces and nothing else |

## 12. Store basics

- **No sign-in to start.** The app creates an invisible account on first open. One line on the start screen: "By continuing you confirm you're 13 or older." No age settings. After a person's first completed task they are told "Without logging in, you can lose [name]: app deletion, phone loss" and offered an optional **Back up with Apple** on iPhone or **Back up with Google** on Android (also in Settings; the restore link on the start screen offers both, so moving between iPhone and Android works). Full text in `01-WEB-AND-ONBOARDING.md`.
- **Chat safety (as WhatsApp does it, plus the minimum the stores require):** nothing is filtered before it is sent and nobody reads the chat. Only **reported** messages are looked at:
  - **No automatic checks (decided 14 Dec):** no blocked-word list on chat or on names (group, Grumani, nickname). Names are reportable like messages, and a reported name is reviewed the same way as a reported message (a broken name is reset to a default and the person is asked for a new one). All checks go through **one moderation service** so a name check can be added later without touching the screens, if a store reviewer asks for it. After launch: closing accounts reported as under 13.
  1. Anyone can long-press a message and tap Report. It disappears **for the reporter at once**, and a copy goes to a private report list (the chat itself vanishes after 24 hours).
  2. **The owner looks at every report (owner, 30 Dec: "keep the report manual", an AI only "if it grows").** Once an hour the new reports are emailed to info@grumani.app, each with a private link to a page with three choices: fine, remove, or remove and block. An undecided report is emailed again after a day. Not a violation: nothing happens. A violation: the message is hidden for everyone and the sender sees "A message you sent broke the rules and was removed."
  3. **Three violations in 30 days:** that person cannot send chat messages for 7 days (they can still care for the Grumani).
  4. **Serious cases** (threats, sexual content, anything involving a child, self-harm): the owner picks "remove and block" and the account is blocked from chat at once.
  5. Report copies are deleted after 30 days. Anyone can block a person, which hides their messages for them.
- The creator can remove anyone, anyone can leave, and account deletion (in settings) fades the person out (section 5).
- **Age:** 13+ only. The App Store age rating is **13+** (Apple replaced the old 12+ rating in 2025); Google Play uses its own questionnaire.
- **Accounts:** Apple Developer, Google Play and Supabase exist. Still to create: an Expo account (free), the domain and the support email (**info@grumani.app**, decided 14 Dec).
- **Launch on iPhone and Android together.**

### Compliance (must be done before launch) [decided 12 Dec; owner gets a UK lawyer to check before launch]
Grumani is a **user-to-user service likely to be used by under-18s** (13+ with a group chat), so three sets of rules apply. Each item below is either something built into the app or a short document written once and kept up to date.

**UK Online Safety Act (Ofcom)**
- Written **illegal content risk assessment** and **children's access assessment**; because 13 to 17 year olds use it, also a **children's risk assessment**. Each follows Ofcom's four-step method, is reviewed yearly and whenever a feature changes, and is kept as a record.
- **Terms of service** that say plainly what is not allowed and what happens (the report and strike rules above).
- **Easy reporting** of any message or person, and a **complaints route** (an in-app "Contact us" plus the support email) that is answered.
- Safety by design for under-18s: no strangers (you only ever see people in your groups), no public profiles, no search for other users, no photos or links in chat at launch (text, emoji, GIFs and voice notes only; voice notes are recorded in the chat, never uploaded as a file, owner 25 Dec; GIFs are picked from a rated library, never uploaded or pasted, decided 14 Dec), block works instantly.

**UK GDPR and the ICO Children's Code**
- Privacy policy written for teenagers in plain words; collect only what is needed (nickname, the groups, the care data; no email, no phone number, no location, no contacts).
- **High privacy by default (changed 14 Dec):** no advertising SDKs, no cross-app tracking (so no tracking-permission prompt), no selling data. Product analytics with **PostHog** (EU cloud, no session recording, no advertising ID, never any chat content) and crash reports with **Sentry** (no personal data); both are named in the privacy policy and the store privacy answers.
- **Engagement features must not harm young users:** Sam names who missed with jokes aimed at the skip, never at the person; game pushes are capped (max 2 group pings a day, nothing between 9pm and 7am except the single 9pm rescue ping); chat messages push like WhatsApp, at any hour, and each person can mute a group (decided 14 Dec; on the UK lawyer's list); streak loss is never shamed; points cannot be bought at launch.
- Account deletion in settings removes the person's data within 30 days (the parts and items they gave the Grumani stay, without their name).

**App Store and Google Play rules for apps where users post content**
- A way to report, a way to block, action on reports (the owner's review, within a day), published contact details, and terms users agree to (the start screen line becomes: "By continuing you confirm you're 13 or older and agree to the Terms and Privacy Policy", both linked).
- Age rating 13+ on the App Store; Google Play's content questionnaire answered to match. Data-safety and privacy labels filled in to match the privacy policy exactly.
- Google Play additionally needs a **child safety standards** page (how child sexual abuse material is banned, reported and handled) and a named contact.
- Share cards carry the Grumani name.

## 13. Build notes

- Stack: Expo (React Native) + TypeScript, Supabase, EAS cloud builds (no Mac needed), react-native-skia, Reanimated, Expo push; a **light separate web page** for the onboarding flow (see `BLUEPRINT.md`): it shares the rules, the part list and the backend with the app, but shows Sam by stacking ready-made layer images (one per part), not by running the app's live drawing engine, so the first screen loads fast.
- One full-body drawing engine in the parts-engine look (B), including beards, make-up, ears, every neglect state, every mood and every pose.
- Deferred deep links so a download joins the right group automatically.
- Costs, scaling and moderation set-up: `BLUEPRINT.md` section 12 (D9 to D11).

## 13b. Decided not to do
- **Extra neglect penalties** (neglect costing points, repairing stained clothes, buying back teeth and hair, a "rescue mission" event). Dropped on 12 December 2026: they were meant to stop people enjoying watching him get uglier, but he is **born at rock bottom**, so there is no pretty version to ruin. The only way to change him is up.

## 14. After the MVP (not in the first version)

- Day 20 new outfits, day 30 rents a room, day 40 buys a car (points and votes), day 50 gets a job, then a holiday; paid with money, points and achievements.
- Room and outfits alone can carry long-term play (like Finch), with a monthly content drop.
- **Adventures** (go to work, a relationship, a pet and more) that unlock over time; planned after launch.

## 15. Still to design

1. The 19 approved animations (section 10); going to bed, birth reveal, nudge and web build still need re-rendering.
2. Brand: logo, app icon, colours, fonts (done 13 Dec). Still to do: the Grumani logo on the starter tee.
3. Every app screen as a real iPhone mockup: onboarding and web build (all four flows, Doc 1), builder, birth reveal (web and app), home, the 5 mini-games, chat, shop with try-on and voting, room, profile and settings, widget, notifications.
4. Drawn 14 Dec: GIF sheet, update required, blocked people, widget, legal sheets, Contact us, and every error and offline state (`Grumani-new-screens.png`, `Grumani-messages-1/2/3.png`). The shop screen with the numbers now set in section 7, plus the daily vote card, the leaderboard (trophy on Home) and the "New Grumani" button.

## 16. Decisions of 14 December 2026 (final audit)
These win over any older line that says otherwise.
1. **Bases stay three: Boy, Girl, Neither.** Neither uses they/them. **Neither starts bald** (no hair, no beard, no make-up) on a neutral body, and the person chooses every look from there: hairstyle, hair colour and clothes work exactly as for Boy and Girl (decided 14 Dec; M1a ports it).
2. **Parts with no card:** the Face card is skin tone plus ears; the Mouth card includes lip colour; beard (Boy) or make-up (Girl) is one row on the "Who is he?" screen; face details (freckles, beauty mark, dimples, rosy cheeks, nose stud) are not offered at launch.
3. **Creation clothes:** the Top, Bottoms, Shoes and Accessory or hat cards offer every points item (50, 150 and 400) free; **no Premium item is ever offered during creation.**
4. **Leaving a mini-game:** free only before the first scoring move ("Your go is not used up"). After that, leaving ends the game and keeps the score; the sheet then says "Leave the game? Your score so far counts."
5. **Daily progress:** all jobs done +1, plus +1 more while Sam is below his best day; 60% or more stays; under 60% −1; no job done at all −2.
6. **Creator bonus:** unchanged (pays when the group has 3 members and does its first job).
7. **Nudge** is an in-app push (Sam knocks on the glass), one per person per day, 7am to 9pm. Not the share sheet.
8. **Chat pushes** work like WhatsApp: any hour, with sound, mute per group. Game pushes keep the 9pm to 7am quiet.
9. **Morning push** at 8am in each member's own time.
10. **Away reminders** stop after 4; they start again if the person opens the app.
11. **Group type** chooses Sam's tone and the type's own vote list (above); editable any time by the creator.
12. **Spending vote:** the person asking counts as one yes.
13. **Item colours:** 3 per item, picked by Claude from the palette, approved by the owner on one sheet before M1b.
14. **"No purple" is for the app's look only.** Lilac stays as a clothing and hair colour.
15. **Prices:** extra colours 15 / 45 / 120 points (for 50 / 150 / 400 items); each colour of a Premium item is a separate £1.99 or Grumani+ item; hairstyle 150, hair colour 50; paint 50, wallpaper 150; scarf colours 50; the 10 Grumani marks: 5 at 150 points, 5 Premium.
16. **No special colours** (gold, holographic, glow) at launch.
17. **Sam's lines and push texts:** Claude writes them (M4a, M6a), the owner approves each doc.
18. **Launch everywhere**, including the US: M2 adds a small age-signal adapter (Apple Declared Age Range, Google Play Age Signals) for states that require it.
19. **Names and chat:** no automatic checks; report-only (section 12).
20. **Company:** CoupleIn Limited publishes Grumani as a second app under the existing store accounts and trading company; Terms, Privacy, ICO and store details reuse CoupleIn's. Old store drafts stay in the repo for now.
21. **Community rules:** Claude writes them (M2), the owner approves.
