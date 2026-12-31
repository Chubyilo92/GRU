# Doc 2: Screens and navigation (Grumani)

Where every feature, setting, notice and edge case lives in the app, so it can be designed and built without any chat history. The rules themselves are in `GRUMANI.md`; onboarding screens (everything up to the reveal) are in Doc 1. If this file disagrees with `GRUMANI.md` about a rule, the rulebook wins and this file is fixed in the same commit. If it disagrees about **where** something lives, this file wins.

Words used: **Grumani** = one mascot and its group (called Sam until named; "Sam" below means "this Grumani"). **Current Grumani** = the one selected in the switcher. **Sheet** = a panel that slides up over the screen and is dismissed by swiping down.

---

## 1. The decision: how the app is organised

### Three options considered

**A. One global app, Grumanis listed inside it** (like WhatsApp: a Chats tab listing every group, a Shop tab, a Profile tab). Familiar, but Sam becomes a row in a list. The emotional centre (the character you are rescuing) is one tap away instead of being the first thing you see, and every tab needs its own "which Grumani?" picker. Rejected.

**B. Each Grumani is its own mini-app** (open a Grumani, get its own tabs; a separate home lists all Grumanis). Clean per group, but moving between Grumanis means backing out to a list every time, and with 10 Grumanis that list becomes the real home screen. Rejected.

**C. One context, one switcher (chosen).** The app is always "about" one Grumani at a time. A switcher at the top of every Grumani screen changes which one; the tabs below act on it. Only the **Me** tab is about the person rather than a Grumani. This is how the most-used multi-account apps work (Instagram account switching, Slack workspaces, Finch's single companion home): one mental model, two taps to switch, nothing duplicated.

### Debate on the home screen
- *Home as a dashboard* (cards for jobs, chat preview, votes, progress) is the fast-to-build default, but it is the congested look you asked to avoid and it pushes Sam into a box.
- *Home as Sam's room* (Sam standing in his room, with one card at the bottom for today; the room is now the top half and the job list the bottom half, see section 3) keeps the character big, makes the room part of the daily loop instead of a forgotten tab, and scales: a room today, more rooms and a house later, "places" for adventures after that. **Chosen.**

### Debate on chat
Each Grumani is a different group chat, so someone in 10 groups has 10 chats.
- *Chat tied to the current Grumani* keeps the model pure, but reading 6 chats means switching Grumani 6 times. That fights the habit everyone already has from WhatsApp.
- *An inbox of all chats* matches that habit. **Chosen:** the Chat tab opens on a list of your Grumanis' chats; opening one also makes that Grumani the current one, so Home, Journey and Shop follow. With only one Grumani the list is skipped and the chat opens directly. This is the one deliberate exception to "every tab is about the current Grumani".

### The final structure

```
 ┌──────────────────────────────────────────┐
 │ [Sam ▾]  switcher          [coins 340]   │  ← on Home, Chat, Journey, Shop
 │                                          │
 │            screen for the current         │
 │                 Grumani                   │
 │                                          │
 ├──────────────────────────────────────────┤
 │ Home    Chat    Journey    Shop     Me   │  ← tab bar, always visible
 └──────────────────────────────────────────┘
```

| Tab | What it is | Per Grumani or per person |
|---|---|---|
| **Home** | Sam in his room, today's jobs, caress, rescue | Per Grumani |
| **Chat** | A list of all your Grumanis' group chats; each chat holds Sam's lines, vote cards and spending votes | List across all Grumanis; each chat per Grumani |
| **Journey** | Progress: day 0 to 30, streak, before and after, badges, history; later adventures and places | Per Grumani |
| **Shop** | Shop, wardrobe, room items, group pot | Per Grumani (personal points work everywhere) |
| **Me** | Profile, your lifetime points, all your Grumanis, settings | Per person |

Five tabs is the ceiling. Nothing new ever becomes a sixth tab; it goes inside one of these five.

**Rules that keep it uncongested**
1. Each screen has **one main action** and at most one secondary one.
2. Anything used less than daily is **one level down** (a sheet or a sub-screen), never on the first screen.
3. Group admin (members, invites, leaving) lives behind the **group name**, not on Home.
4. Celebrations play **over** the screen and never add permanent clutter.
5. Banners: **at most one** at a time on any screen, chosen by the priority in section 9.

---

## 2. The switcher (moving between Grumanis)

- **Where:** top-left of Home, Journey and Shop, and at the top of an open chat. Shows Sam's face and his name, no dot (owner, 24 Dec: dots sit on the tab they are about, below).
- **Dots on the tab bar (owner, 24 Dec):** a small red dot on **Home** while your own job in the Grumani shown is not done, and on **Shop** each day until you have opened the Shop of that Grumani (only once his shop is open).
- **Tap** opens the Grumani sheet. On Home only, **swiping left or right** on Sam also moves to the next Grumani (the order of the sheet).
- **The Grumani sheet** lists up to 10 rows (it scrolls past 5), then one button:

| Row shows | Meaning |
|---|---|
| Face, name, group name, "Day 12" | Normal |
| Red dot + "Your shower is waiting" | You have an undone job today |
| Number badge | Unread chat messages |
| "Building · 3h 20m left" | Before birth (opens the live board) |
| "Asleep 💤" | Everyone in that group is away |
| Green tick | Your part is done today |

  Order: Grumanis needing you first, then the rest by most recent activity. Long-press a row to reach that group's screen (section 4).
- **"New Grumani +200"** at the bottom: a solid dark button with a gold coin and "+200" (no gradients), the button that stands out most on the sheet opens Doc 1 Flow 2 at screen 2. At 10 Grumanis it is greyed with "You're in 10 groups, the most allowed. Leave one to start another."
- **The app always opens on** the Grumani the notification was about; otherwise the one the person was looking at last, also after the app was fully closed (the phone remembers it; nothing of another Grumani flashes by first).

---

## 3. Home: Sam in his room

### Layout (top to bottom)
Home is split in two (picture: `design/screens/Grumani-home.png`). The room fills the top half and runs up behind the status bar; the top bar and group line sit on his ceiling. The bottom half is a sheet with your job and the day's list.
1. **Top bar (on the ceiling):** switcher (left); on the right, the **trophy** (leaderboard, section 4b; a dot when the #1 spot changed) and the **wallet** (coin count). Tap the wallet → Wallet sheet (section 7).
2. **Group line** under the switcher: "The Lads · Day 12 of 30 · 🔥 5". Tap → Group screen (section 4).
3. **The room, top half,** with Sam standing on the floor in front of his bed. The window sits below the top bar. The room shows the day's state (rubbish if untidy, flies, smell lines). The **Grumani scarf** hangs above the bed (brand on every screen, cannot be cropped out of screenshots).
4. **Sam's speech bubble** to the right of his head, with the current mood line. Tap Sam: he reacts (small idle animation and a fresh line). Stroke Sam: caress (if available).
5. **Decorate** (a pencil button in the room's bottom-left corner) enters **Decorate mode** (section 3.4). At launch there is one room, so no room chips show. When more rooms or a house arrive, a row of chips appears here ("Bedroom · Kitchen"); nothing else moves.
6. **The bottom half:** the **Today card** (one short row) and under it **Today's jobs**, always open and scrolling (section 3.1).

### 3.1 The Today card
One short row that shows only the thing that matters to **you** right now, with its points ("by 9pm · +10, perfect +15"):

| Situation | Card says | Main button |
|---|---|---|
| 4:00am to 7:00am | "Sam's asleep. Jobs open at 7am." While he is asleep he stands still and says only "…", also when tapped (owner, 29 Dec: he must not ask for food under "Sam's asleep") | none |
| You have a job, not done | "Your job: Shower" + deadline "by 9pm" | Do it |
| You have two jobs | "2 jobs: Shower, Gym" | Do next |
| Your jobs done, others not | The next step (below); Nudge sits on their rows in the list | the step's button |
| No job today, or the whole group is done | The next step (below) | the step's button |
| After 9pm, jobs left | "Rescue Sam: 2 jobs left until 4am" | Rescue |
| You joined after birth | "You're on the rota from tomorrow. Caress today?" | Caress |
| You're marked away | "Welcome back!" / "You were away, so your jobs went to the others. Stroke [name] to rejoin. Your next job comes tomorrow." (owner, 28 Dec; after 9pm with jobs open the rescue card shows instead, and a rescue brings them back too) | Caress |
| Everyone away | "Sam fell asleep" / "Stroke him to wake him. Jobs come back tomorrow." (owner, 29 Dec: with everyone away there are no jobs, so "Do any job" led nowhere). After the caress: "Sam is waking up" / "Jobs come back tomorrow at 7am", with the next step's button. The empty "Today's jobs" heading is not shown. | Caress, then the next step's button |

**The next step (owner, 25 Dec: never "All done. See you tomorrow", never a goodbye).** When nothing is left for you to do, one step shows at a time, in this order; what you already did today is skipped:

| Step | When | Title | Line under it | Button |
|---|---|---|---|---|
| 1 | Not caressed today | Show Sam some love | Stroke his head to fill the love meter (owner, 30 Dec) | Caress |
| 2 | His shop is open (day 7) and you have not opened it today since the caress (owner, 29 Dec: after the caress the shop comes before the chat, also when you looked in earlier that day) | Get Sam something new | New items every 24h | Go to shop |
| 3 | Otherwise | See what the group's up to | 4 of 5 jobs done today (M6a: the unread count or the last message) | Open chat |
| 3, alone in the group | instead of the chat | Sam needs more friends | Invite someone to look after him | Invite |
| After the chat was opened today | Days 0 to 9, when something changes overnight (from day 10 the chat step stays) | Tomorrow: acne half gone | 5 of 5 jobs done today, or "If all 5 jobs get done" | Open chat |

It shows in three places: on the points after a game (with a quiet "Home" under it), at the end of Day complete, and on this card. First come your other jobs, then after 9pm a rescue; then "Nice" on the points leads Home. The words are plain because they are read every day; the jokes are Sam's (speech bubble, chat). Each Grumani has its own steps.

**Today's jobs** sits under the card, always open, never collapsed, and scrolls when the group is big. Heading "Today's jobs" (Archivo Black) with "2 of 5 done" on the right. One row per job, then one row per person caressing, each with:
- initials in a grey circle, the job and who has it ("Feed · Jon"); **your own row has the lime tint and a lime circle**;
- the points: grey while not done (+10, caress +5); green when done (+10), and lime tint for a perfect score ("+15 perfect");
- the state: "To do" (grey), "by 9pm" (red, your own job), "Done ✓" (green), "rescued by Mark". Once your own job is done, every undone row shows a **Nudge** button (an in-app push to that person, Sam knocks on the glass; one nudge per person per day, 7am to 9pm; GRUMANI 16.7, built with notifications in M6a). After 9pm every undone row shows "Rescue". There is no separate "Today" or "Rescue" sheet: both are this same bottom half (picture: `design/screens/Grumani-rescue.png`).

When everyone is done (picture: `design/screens/Grumani-home-alldone.png`): the Day complete sequence plays first (section 3.2), then Home shows Sam happy and clean with a thank-you line, the card with the next step, every row ticked, and no red dot on the Home tab. (The picture's "All done. See you tomorrow" is out, owner 25 Dec.)

### 3.2 Doing a job
- Tap Do it → the job's **mini-game, full screen** (feed, wash, brain quiz, gym, tidy). A close button asks "Leave the game? Your go is not used up." before the first scoring move; after it, "Leave the game? Your score so far counts." (14 Dec) (one attempt per job per day).
- End of game → **score card** with the celebration (points fly to the wallet), then back to Home where Sam's surface problem clears immediately (flies gone after wash, and so on).
- If that completes the day → **Day complete** sequence (before/after, stats counting up, tomorrow's preview) plays over Home. Drawn 13 Dec (`design/screens/Grumani-journey.png`): beat 1 "DAY 6 DONE!" with yesterday's Sam next to today's and one line saying what changed (chime, confetti, firm vibration); beat 2 a card with Jobs, Streak and Group pot counting up with coin clinks, then a greyed, locked peek at tomorrow's change ("His two missing teeth come back") and the next step (3.1) with "Home" under it.

### 3.3 Caress
- On Home, stroke Sam. Hearts, vibration, love meter. After about 7 seconds (owner, 19 Dec): celebration, +5. Counts once a day; later strokes still animate but say "Sam loves it (already counted today)".

### 3.4 Decorate mode
- Pencil icon → the room's spots light up (the 12 spots: back wall, left wall, right wall, window, ceiling, bed, desk, seat, rugs, flooring, corner, wall colour), plus the **Grumani mark** above the bed (never empty). Tap a slot → a tray of **owned** items for that slot; tap to place. "Get more" at the end of the tray opens Shop filtered to that slot. Done leaves the mode.
- Room items belong to that Grumani. Decorating is not an outfit change and has no lock.

### 3.5 Big moments on Home (play over it, once each)
Morning reveal (first open of the day), so close, slipped back, back to normal (day 10), goal reached (day 30), back to rock bottom, going to bed (first open after 9pm), opened from a nudge (Sam knocks on the glass), new outfit ("Outfit by Sara"), new member joined, away member returned, first day ever completed, 7-day streak, losing a long streak. Each has a "Share" button where it makes sense (birth, day complete, back to normal, goal reached).

### 3.5b The promise (first visit to each Grumani)
Before anyone sees a Grumani's Home for the first time, the one-time **promise** screen plays (Doc 1): "[name] is a symbol of our friendship. I promise to take care of him to the best of my abilities." Hold to promise. No points, no skip.

### 3.6 Before birth (Grumani still being built)
Home shows the **live board** from Doc 1 (countdown, parts filling in, Nudge the chat, Finish early for the creator) in place of the room. Chat, Journey and Shop tabs show a single line "Opens when [name] is born" with the countdown. The Chat tab also shows the privacy line under it: "The group chat that never leaks." / "Every message is wiped 24 hours after it's sent." (decided 14 Dec; the second line follows the owner's correction of 27 Dec). After birth the reveal plays, then Home becomes the room.

---

## 4. Group screen (one per Grumani)

Reached by tapping the group line on Home, or long-pressing a row in the switcher. It **slides up as a sheet over Home** (like the switcher and leaderboard), not a separate page. Picture: `design/screens/Grumani-invite.png`.

| Section | Contents | Who |
|---|---|---|
| Header | Group name (creator can edit), Sam's face, "Born 3 Dec", the day ends "4am London time" | All |
| Members | Each person: initial circle, name, "creator" mark, today's state (done, to do, caress, away 💤), streak | All |
| Invite | "Invite to the group" button **below the member list** (share sheet; after birth the link is "Join the group"); the header shows "{members} of {group size}" (for example "3 of 5"; once more people have joined than the size chosen, "6 of 6"), the group code shows in big letters under the button, and the button greys out at 12. **Anyone in the group can invite.** | All |
| Member actions | Tap ⋯ next to a member: "Remove from group" (creator only, one confirmation: "They won't be able to rejoin with the invite link"), "Block" (everyone) | as shown |
| Mute chat | A switch in the group sheet. On: this group's chat messages stop sending pushes (the badge still counts them). Jobs, nudges and spending-vote pushes still arrive. Each person mutes for themselves. | All |
| Reset invite link | "Reset invite link" (one confirmation): the old link stops working, everyone already in stays, and the share sheet opens with the new link. For a link posted somewhere public. | Creator |
| Group name | "Group name" row with a pencil: tap to rename (creator only, any time, 30 characters). Everyone sees the new name at once. If a reported name is reset by the review, the creator is asked for a new one (added 14 Dec) | Creator |
| Time zone | "Change the group's time zone" (creator, once ever) | Creator |
| Group type | "Group type" shows the type or "Not set"; tap opens the same type card as onboarding (added 14 Dec) | Creator |
| Leave | "Leave [group]" with confirmation; creator sees "Leaving passes the group to [longest-active member]" | All |
| Delete | "Delete group" with typed confirmation (the group name) | Creator |

Removed or deleted: the next time the person opens the app, a one-time sheet says "You're no longer in [group]" (no reason given); the Grumani disappears from their switcher; their personal points stay.

---

## 4b. Leaderboard (trophy on Home)

- Opened by the **trophy** at the top right of Home. A sheet: "Leaderboard · The Lads".
- Members ranked by **lifetime points** (every point ever earned, in any group; spending never lowers it). Each row: the member's initial in a grey circle, name, lifetime points ("2,340"). Crown on #1, your row outlined. A member who is marked away has "Away" under their name (owner, 29 and 30 Dec).
- Under the list, one line: "Start a Grumani with another group chat and get 200 points." and the "New Grumani +200" button.
- When #1 changes, Sam posts one line in the chat ("Mark just took #1 on the leaderboard") and the trophy shows a dot until opened. No push.

## 5. Chat

### The chat list (the Chat tab's first screen)
- One row per Grumani: Sam's face (his current look, so a neglected Sam is visible from the list), group name, the last message, its time, and an unread count.
- Rows that need you come first (an open vote you haven't answered, unread messages), then by latest message.
- A row for a Grumani still being built shows "Chat opens at birth · 3h left" and opens the live board.
- With only one Grumani, this list is skipped.
- Opening a chat makes that Grumani the current one.

### Inside a chat
- **Header:** back to the list; Sam's face, the group name and "Sam · Day 6 · 5 of 5" (members of the group size chosen); an **"Invite" button** on the right (opens the share sheet with the group's link). Tap the name → Group screen.
- **Messages** from people and from Sam (Sam's lines have his face; nudges are never shown in the chat, owner 28 Dec). Every message vanishes 24 hours after sending; a small line at the top of the chat says "Messages disappear after 24 hours". The first time a person opens the chat, a one-time sheet (× and "Got it") says "The group chat that never leaks." / "Every message is wiped 24 hours after it's sent. What you say here doesn't stay." (owner, 27 Dec: each message has its own 24 hours, it is not a wipe at midnight; the sheet in `Grumani-chat-privacy.png` still shows the older line); never shown again (decided 14 Dec).
- **Cards in the chat** (they stay until they close, then become one line):
  - **"Who is most likely to…?"** (every 3 days, groups of 4+): names as buttons, results hidden until you vote, then celebration and live tally; closes after 8 hours with the final tally.
  - **Group spending vote** ("Mark wants to buy the gold puffer with 400 group points"): Yes / No, live count, closes after 8 hours; a tie means no buy.
  - **Birth card** (when shared), **creator bonus card** ("[Creator] earned 200 for starting the group. Start your own" + New Grumani).
- **Input (changed 14 Dec):** text, emoji and **GIFs**. While something is typed, a send button takes the microphone's place (owner, 28 Dec). A GIF button beside the input opens a search sheet (information sheet, × top right) over Klipy, rated PG at most, with the "Powered by KLIPY" mark; picking one sends it. No uploads, no pasted links, no photos. A GIF is wiped after 24 hours like any message, and long-press Report and Block work on it the same way. (Picture: `design/screens/Grumani-chat-m6a.png`, approved 27 Dec; the search field reads "Search KLIPY".)
- **Voice notes (owner, 25 Dec):** hold the microphone beside the input to record, let go to send, slide away to cancel. In the chat: play or pause, a sound line and the length. The phone asks for the microphone only the first time someone holds it. At most 2 minutes each (default, DECISIONS 25 Dec). Wiped after 24 hours; Report and Block as for any message. (Picture: `design/screens/Grumani-chat-m6a.png`, approved 27 Dec.)
- **Long-press a message:** Report, Block [name]. Report removes it for you at once and shows "Reported. Thanks, we'll look at it."
- **Your message removed after review:** a line in the chat only you see: "A message you sent broke the rules and was removed."
- **Chat muted (3 strikes):** the input is replaced by "You can't send messages until 21 Dec. You can still look after Sam."
- **Solo group (1 member):** the chat shows only Sam's lines and has no input; a line says "Invite someone to chat."

---

## 6. Journey (progress, and room to grow)

The progress home. Today it covers day 0 to 30; it is where adventures, places and houses appear later without changing the rest of the app.

1. **The path:** a vertical path from Day 0 (rock bottom) to Day 30 (the goal look), Sam's current face on his step, the goal look pinned at the top. Day 7 "Shop opens" and Day 10 "Back to normal" marked (day 7 added by the owner, 30 Dec). Tap any passed step → that day's before/after.
2. **This week:** a strip of the last 7 days (full ✓, so close ~, slipped ↓) with tomorrow's step: "Tomorrow: acne half gone (if all jobs are done)".
3. **Before and after:** Day 0 next to today, side by side, both standing calmly. Share button (share card with the Grumani mark). Under them: days, jobs done, flies gone. Drawn 13 Dec: `design/screens/Grumani-journey.png` (the path and before and after).
4. **Streak and badges:** group streak, your streak, badges earned (first full day, 7-day streak, back to normal, goal reached, perfect scores).

At day 30 the path ends at the goal; the header switches to "Keep [name] at his best" and shows the warning state if one bad day has happened ("One more bad day and he slips").

---

## 7. Shop, wardrobe and the wallet

### Shop tab (segments along the top: **Shop · Wardrobe**)
- **New every day (owner, 24 Dec):** other items hang every day (GRUMANI 7). One line above the items on every page of the Shop, "New items every 24h", never in the Wardrobe, and a small red dot on the Shop tab until the person has opened the Shop that day (only once his shop is open).
- **Before day 7:** the tab shows Sam's day-7 look, "Shop opens on day 7" and the person's points. Once open it stays open, even if Sam slips back.
- **Shop:** sections Tops, Bottoms, Shoes, Hats, Accessories, Hair, Room. Each item shows price tier (50, 150, 400) and "✓ In wardrobe" if already owned in the colour shown today.
- **Item page (every item, points or Premium, opens a try-on first):** a big preview of the item on Sam (clothes on Sam; room pieces in his **whole** room, never cropped, so you see what it sits next to), **the colour of the tile you tapped** named under the title (no dots; GRUMANI 7 "What hangs in the shop today"); an extra colour costs about 30% of the price, then two buttons. **‹ Shop** top left (or swipe from the edge) goes back to the grid where you were; nothing is bought until a button is pressed.
  - **"Buy with my points"** (instant, celebration).
  - **"Ask the group"** (spend group points): creates the spending vote card in the chat and shows "Vote started in the chat". If the pot is short, the button reads "Ask the group · you chip in 120" and asking puts that much of your points towards it (GRUMANI 7 "Chipping in").
  - **The vote card in the chat** shows the item, the votes, what the pot pays and who has chipped in ("Sara 50 · Jon 20"), with **Chip in** next to the vote buttons: it opens a small decision sheet with a few amounts (10, 25, 50, the rest) up to what is still needed, **Chip in** and **Cancel**. A failed vote says "Your 50 came back to you" to each person who chipped in.
  - **"Bought by"** shows under the item's name on its page and in the wardrobe: "Bought by Sara" or "Bought by the group" (chip-ins are thanked in the chat, not on the item).
  - Not enough points: the button reads "Need 120 more" (no dead taps).
- **Premium items:** a gold outline and a small "Premium" tag on the picture and "Grumani+" under the name in the grid, **no price** there; the price shows only on the item page: "Buy · £1.99", and under it one quiet row "Take it with Grumani+ · 2 premium items a week · £3.99 a month".
  - **Not subscribed:** the row opens the **Grumani+ sheet** (see below).
  - **Subscribed:** the row reads "Take it with Grumani+ · 1 of 2 left this week". Tapping it asks once ("Take the Gold speaker? It uses 1 of your 2 Grumani+ items this week. You will have 1 left until Monday." **Take it** / **Not now**) so a mis-tap cannot use one up. When none are left it reads "Back Monday".
- **Grumani+ sheet** (information sheet with a × top right): "Grumani+", "£3.99 a month", two lines ("2 premium items every week, one colour each", "Take them on any Grumani you are in"), **Subscribe · £3.99 a month**, then the renewal and cancel wording ("Renews every month until you cancel. Cancel any time in your App Store subscriptions; deleting the app does not cancel it. Payment is taken from your Apple Account when you confirm."), and the links **Terms of Use · Privacy Policy · Restore purchases**. These are required by Apple (guideline 3.1.2) and Google Play: subscription name, length, price, what you get, working Terms and Privacy links in the app and in the store listing, a Restore purchases action, and clear renewal and cancel wording. Terms and Privacy open as an information sheet with × top right. The same links also live in Settings (below).
- **Every item is shown on the user's own Grumani**, never on other people.
- **Wardrobe:** everything this Grumani owns. Tap to dress Sam. No limit on changes a day and no line about one (owner, 24 Dec; the picture's old line is out). Only while someone else's 2 hours run it says "Locked by Sara's outfit for 1h 12m". Clashing items greyed with the reason ("No headphones with a cap").
- **Group pot** shown at the top of the Shop: "Group points: 820".

### Wallet sheet (tap the coins on any tab)
- Your points, the group pot of the current Grumani, today's progress to the daily max ("45 of 100 today"), and the last 20 movements (job, perfect, caress, vote, bonus, purchase).
- At the daily max, rewards still celebrate but show "Daily max reached" and add nothing.

---

## 8. Me (the person, not a Grumani)

1. **Profile header:** your name, your points to spend, your **lifetime points**, your best streak.
2. **Your Grumanis:** the same list as the switcher, plus "+ New Grumani · +200". Also here: **"Enter a code"**.
3. **Settings** (gear icon, top right) → one screen:
   - Back up your account (or "Backed up with Apple ✓" / "Backed up with Google ✓")
   - Notifications (on/off; if off at system level, a button to open the phone's settings)
   - Blocked people (unblock)
   - **Manage Grumani+** (shows "Not subscribed", or the plan; opens the store's subscription page)
   - **Restore purchases**
   - Contact us (opens an in-app form: a message box and an optional "Email, only if you want a reply" field; sends to info@grumani.app; the email is used only to reply and deleted after 30 days)
   - Terms · Privacy Policy · Community rules
   - Delete account (explains: "You'll fade out of every group. Your Grumanis stay with their groups.", then confirmation)
   - App version

---

## 8b. Navigation rule (every screen follows it)

- Every **full page** (Settings, an item page, an open chat, Wardrobe, edit-room) has **‹ back** top left, and swiping from the left edge also goes back.
- **Android's back button or gesture** does the same as the screen's own way back, everywhere (owner, 26 Dec). On a tab it goes to the tab the person came from, also when a link inside the app took them there; from the Wardrobe to the Shop beside it; on Day complete and the good-morning moments on to Home. It leaves the app only from Home with nowhere left to go back to.
- Every **information sheet** (Wallet, Leaderboard, Group, Switcher, Grumani+) has **×** top right; swiping down also closes it.
- Every **decision sheet** (take a premium item, delete account, leave the game) has **Cancel** or **Not now**.
- **Mini-games** have **×** top left. It asks "Leave the game?" ("Your go is not used up. You can play again today."; **Keep playing** / **Leave**). Leaving never uses up the go.
- The **promise** screen has **no skip**. Committing is not negotiable.
- **One-way moments** (the reveal, day-complete, the reward) only go forward; a tap skips ahead.
- Home banners have a small × that hides them for 7 days.
- **Home looks the same everywhere.** Tapping Home always shows the whole room in the top half (Sam small, standing on his floor spot) with the job panel under it. Sheets and banners that open over Home (Switcher, Leaderboard, Group, the notifications banner) sit on that same Home, never on a zoomed or full-screen Sam. Full-screen Sam is only for the mini-games, the reward moment and onboarding.
- Terms, Privacy Policy and Community rules open as an information sheet with × top right (approved 14 Dec, `Grumani-new-screens.png`).
- Wardrobe (`Grumani-wardrobe.png`) and Decorate (`Grumani-decorate.png`) are drawn and follow this rule: Decorate has **‹ Done** top left.

---

## 9. Banners, notices and their priority

Only one banner shows at a time, above the room on Home. Priority, highest first:
1. Chat muted (until date) — shown on Chat, not Home.
2. You were removed from a group (one-time sheet, not a banner).
3. Notifications are off: "Turn on notifications or you'll miss Sam's SOS" (until fixed; dismissible for 7 days).
4. Warning at the goal: "One more bad day and Sam slips back".
5. Back up your account (only after the first completed task, shown once as a card, then lives in Settings).
6. Creator only: "[Name] has been away 14 days. Remove?" (Remove / Keep).

Added 14 Dec, placed by urgency: our-side outage or maintenance first (above 1), then wrong phone clock and phone almost full (after 3). The "No connection" and "busy" bars are not banners and can show with one. Wording for all of them: `docs/ERROR-MESSAGES.md`.

---

## 10. Notifications: where each one opens

| Notification | Opens |
|---|---|
| Morning: Sam's state (combined across Grumanis if several) | Home of the first Grumani that needs you |
| 6pm: your job isn't done | Home of that Grumani (your row in Today's jobs) |
| 9pm: rescue Sam | Home, rescue state |
| Birth | The reveal, then Home |
| Vote final (rides in the morning push) | Chat, scrolled to the card |
| A nudge from a friend (see section 15) | Home (Sam knocks on the glass) |
| Away re-engagement (every 3–4 days) | Home |
| Removed from a group | The one-time sheet |

---

## 11. Widget (version 1.1, not in the first release; decided 14 Dec)

- One widget per Grumani; when adding it, the phone asks which Grumani. It shows Sam's latest picture, his short line and "Day 12". Tap → that Grumani's Home. It does not animate.

---

## 12. Where is everything? (index)

| Feature or setting | Where it lives |
|---|---|
| Switch Grumani | Switcher (top-left) or swipe on Home |
| Start another Grumani | Switcher sheet → + New Grumani; also Me |
| Today's jobs, rota | Home → Today's jobs (bottom half) |
| Do a job, mini-games | Home → Today card → Do it |
| Rescue | Home → Today card (after 9pm) |
| Caress | Stroke Sam on Home |
| Nudge someone | Home → Today's jobs → Nudge |
| Sam's mood and line | Home speech bubble; widget; chat |
| Room and decorating | Home → pencil (room chips once there are several rooms) |
| Buy room items | Shop → Room (or Decorate → Get more) |
| Day number, streak | Home group line; Journey |
| Progress path, before/after, badges | Journey |
| Future adventures, places, houses | Journey, when they are built (nothing is shown before: an app may not show "Coming soon"; owner, 30 Dec); room chips on Home |
| Shop, try-on, colours | Shop |
| Change outfit, lock timer | Shop → Wardrobe |
| Spend group points | Shop item → Ask the group → vote card in Chat |
| Chip in to a group buy | Vote card in Chat → Chip in |
| Points, daily max, history | Wallet sheet (coins) |
| Leaderboard (lifetime points) | Trophy, top right of Home |
| Start a Grumani (+200) | Switcher, chat list, Me, Home empty state, group leaderboard |
| Enter a code | First app screen ("I was invited"), Me, bottom of the switcher |
| Who is most likely vote | Chat card |
| Group chats (all of them) | Chat tab → list → open a chat |
| Report, block a message | Chat → long-press |
| Blocked people | Me → Settings |
| Members, invite, remove, leave, delete group, time zone | Group screen (tap group name) |
| Back up account | Card after first task; Me → Settings |
| Restore account on a new phone | App start screen link (Doc 1) |
| Notifications on/off | Me → Settings |
| Contact us, Terms, Privacy, Community rules | Me → Settings |
| Delete account | Me → Settings |
| Live build board, finish early | Home of a Grumani being built |
| Enter a web code | App start screen link (Doc 1) |

---

## 13. Edge cases and what the screen does

| Case | What the person sees |
|---|---|
| No Grumanis at all (left or removed from every group) | Home shows an empty room with "Start a Grumani" and "Have a link? Open it to join." |
| Already in 10 groups and opens an invite link | "You're in 10 groups, the most allowed. Leave one to join [group]." |
| Opens a link to a group they're already in | Live board before birth; otherwise Home of that Grumani |
| Reads a chat for a Grumani that isn't the current one | Opening it from the chat list makes it the current one |
| Two people rescue the same job at once | First to finish wins; the second sees "Mark just did it" and earns nothing for it |
| Finishes a job offline | Finished on this phone at once: its row says "Saved, not sent yet", it cannot be played again (also after closing the app), and the card goes on to the next step with "Saved. Sends when you are back online." (owner, 27 Dec). Points, records and Day complete come when it is sent. Sent by itself when back online; if it arrives after 4:00am: "Too late, that day closed at 4am" |
| Phone time zone differs from the group's | Deadlines shown in the person's local time; Group screen shows the group's own time |
| Joins after birth | Today card: on the rota from tomorrow, caress today |
| Group of 1 | No chat input, no vote, no creator bonus; jobs double up as the rules say |
| Groups of 2 or 3 | No "most likely" vote |
| Daily max reached | Celebrations still play; "Daily max reached"; nothing added |
| Outfit locked | Wardrobe shows the lock and who changed it |
| Not enough points | Button shows "Need X more" |
| Spending vote ties or not enough voters | Card closes "No buy (tie)" |
| Creator leaves | One-time card to the new creator: "You're now in charge of [group]" |
| Creator never installed the app | Role passes to the first member who installs (Doc 1) |
| Person marked away | Their row shows 💤; they are never named; they get the welcome-back card |
| Everyone away | Sam asleep 💤 on Home and widget; any job wakes him |
| Account deleted by a member | They disappear from rota, members and chat with no message |
| Reported message | Gone for the reporter at once; hidden for everyone only if the review finds a violation |
| Blocked person | Their chat messages hidden for you; they still appear on the rota (it's their Grumani too) |
| Notifications refused | Banner on Home; Settings button opens the phone's settings |
| App deleted without backup | Lost; reinstall starts fresh (warned in the backup card) |
| Reached day 30 | Journey shows the goal; Home bubble "I made it"; one bad day shows the warning banner |
| Question bank used up in a group | Questions repeat from the start of the bank |
| Day ends while a mini-game is open | The game finishes; if it ends after 4:00am it does not count and says so |
| Removed while using the app | Next screen change shows the one-time "You're no longer in [group]" sheet |

---

## 14. How this scales without new tabs

- **More rooms, a house:** more chips on Home ("Bedroom · Kitchen · Garden"); Shop gains a section per room.
- **Adventures (job, relationship, pet):** appear in Journey once built (never as "Coming soon" tiles; owner, 30 Dec); each becomes a place chip on Home when unlocked.
- **Paid point packs:** a "Get points" button in the Wallet sheet (not before launch; no random rewards ever).
- **Events and seasons:** a card at the top of Journey and a Shop section; never a new tab.

---

## 15. Decided (13 Dec)

1. **Push for chat messages: yes.** A new message in a group chat sends a push. It behaves like any chat app (WhatsApp): every message pushes, at any hour, with no quiet hours. Each person can mute a single group's chat from its group sheet (see the Group screen).
2. **Nudges:** one nudge per person per day, only to someone with an undone job, only between 7am and 9pm; the push opens Home with Sam knocking on the glass.
3. **At birth:** the group's chat is created at birth but does not open. The app opens Home with the jobs, so the group starts caring for Sam straight away; people reach the chat through the Chat tab as they explore. During the build, people use their own group chat (the share link).
4. **Spending vote: push yes.** Example: "Mark wants to spend 300 points on a hoodie. Do you approve?" Tapping it opens the vote card in the chat.
5. **Chat list order: like WhatsApp.** Latest activity first. A new chat counts as activity from the moment it is created, so a group created at 2pm sits below a chat that got a message at 3pm.

---

## 16. The invitation loop (the most visible thing in the app)

Goal: every person starts as many Grumanis as possible, each with a different group chat. One reward, said clearly, everywhere it fits. No tracking of who started what, no progress bars, no personal callouts.

**The reward:** starting a Grumani pays **+200 points** (outside the daily cap of 100). It pays when the group has 3 members and does its first job.

**Where it shows:**

| Place | What it shows |
|---|---|
| Switcher sheet | "New Grumani" button with a gold coin "+200" |
| Group leaderboard | Under the ranking: "Start a Grumani with another group chat and get 200 points" + the button |
| Chat list | Last row: "Got another group chat? New Grumani +200" |
| Me | "New Grumani +200" under your Grumanis |
| Home, empty state | "New Grumani +200" as the main button |
| When it pays | The normal reward celebration, bigger (coins pour in) |
| The group's chat, when it pays | One general line: "Whoever starts a Grumani gets 200 points. Got another group chat?" |

Style: the "+200" is a gold coin with the number, on a plain dark or white button. No gradients.

## 17. Added 14 Dec
- **GIF sheet:** information sheet over Chat, search field, grid of GIFs, "Powered by KLIPY" inside the sheet, × top right. Tap a GIF to send.
- **Update required:** full screen, "Update Grumani", one button to the store, no close.
- **Blocked people:** full page, back arrow top left, rows with an Unblock button.
- **Widget:** medium size only.
- **Terms, Privacy Policy, Community rules:** open as information sheets (× top right) showing the web pages.
- **Offline:** a thin grey "No connection" bar; failures show "Something went wrong. Try again."
- **Splash:** white with the GRUMANI logo.
- **Community rules text:** written by Claude, approved by the owner, same text on the web.
- **Own connection (14 Dec):** grey "No connection" bar. No online status for other people.
- **All error and "why not" messages:** `docs/ERROR-MESSAGES.md`.
- **No blank screens:** see ARCHITECTURE-RULES section 9. Pictures: `Grumani-messages-1.png`, `-2.png`, `-3.png`.
