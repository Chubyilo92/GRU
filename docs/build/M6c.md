# M6c: The Journey tab

**Why this brief exists:** the Journey tab is written out in `02-SCREENS-AND-NAVIGATION.md` section 6 and drawn in `design/screens/Grumani-journey.png` (phones 1 and 2), but no milestone ever listed it, so the tab still shows "Nothing here yet." Found 29 Dec; the owner chose to build it before M7.

**Starting state:** M6b done and live for testing (29 Dec).

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md` (where we are), `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** `02-SCREENS-AND-NAVIGATION.md` section 6 in full, and its lines on Journey in sections 1, 4 and 9 (the switcher sits top left, "Opens when [name] is born" before birth, day 30 shows the goal); `GRUMANI.md` sections 3 and 5 (the 30 day scale, back to normal by day 10, what is kept when slipping: badges are kept, the streak resets) and the line "Before/after comparisons always show both Sams standing calmly"; `design/screens/Grumani-journey.png` phones 1 and 2 (phones 3 and 4 are the day-complete moment, already built in M4b: do not touch it).

## Build
Everything below is section 6 of the screens doc. Nothing else. One scrolling tab, per Grumani, in a new sealed feature `apps/mobile/src/features/journey` (it reads its data from the server through one call and draws Sam through `shared`; it imports no other feature).
1. **The path** (drawn, phone 1): the header (group name, "Day 6 of 30", "4 days to back to normal · streak 4"), a path from Day 0 "Rock bottom" at the bottom to Day 30 with the goal look pinned at the top, Day 10 "Back to normal" marked, passed steps black, Sam's face of today on his step with "Today · Day 6". Tap a passed step: that day's before and after.
2. **This week** (written, not drawn): the last 7 days, each full, so close or slipped, and tomorrow's step ("Tomorrow: acne half gone (if all jobs are done)"), using the same words for tomorrow's change that the day-complete moment already uses.
3. **Before and after** (drawn, phone 2): Day 0 next to today, both standing calmly; under them days, jobs done, flies gone; a black Share button that shares a card with the Grumani mark inside the picture.
4. **Streak and badges** (written, not drawn): the group's streak, your streak, and the five badges of section 6: first full day, 7-day streak, back to normal, goal reached, perfect scores. Badges are kept when he slips.
5. **Coming next** (written, not drawn): after day 30, locked tiles marked "Coming soon": new outfits, his own place, a job, a pet. Nothing behind them.
6. **Day 30:** the path ends at the goal; the header becomes "Keep [name] at his best", with the warning "One more bad day and he slips" after one bad day.

**Server:** the days and both streaks are already kept (`public.days`, the streak columns). Add only what is missing, by additive migration: one read call for the Journey, and the badges a group and a person have earned (earned by rules in `packages/core` with tests on the mocked clock; never taken away). All numbers in `packages/config`.

**Look (the owner's standing rules):** parts 1 and 3 are built to the picture. Parts 2, 4, 5 and 6 have no picture: draw them in the same style as phones 1 and 2 and the approved screens (white cards, black, lime only as a small accent, Inter, thin line icons, no emoji as decoration, Sam and never other people), **show the owner two or three options as pictures and wait for his pick before building them.** The share card is shown to him too.

**Every "Never again" in `CLAUDE.md` applies,** in particular: Android's back button (a day's before and after opened from the path closes with it, added to the journey `m5-back-button`), the dot rules (no new dot on the Journey tab: none is written), no blank screen ever (loading, no connection, and the first day when there is nothing to compare yet).

**Analytics:** the tab being opened is already counted (`tab_opened`). If the Share button should be counted, add one event to `docs/ANALYTICS-EVENTS.md` and show the owner the line before it goes live. Nothing else.

## Owner steps in this chat
- Pick the look of the undrawn parts (2, 4, 5, 6) and the share card from the options shown.
- Say go before anything goes live.

## Done when
On the mocked clock a group goes from day 0 to day 30 with one slip and the Journey shows the right step, week, numbers, streaks and badges at each point (tests); the tab matches phones 1 and 2 of the picture on the Phone check; a new journey `m6c-journey.yaml` opens the tab, taps a passed step, shares, and passes on Android with every older journey; before birth the tab still says "Opens when [name] is born".

## Before the chat ends
- Run the full test suite and CI; nothing from earlier milestones may break (that is the separation rule).
- Update `docs/PROGRESS.md` (state, what he can test, anything open) and `docs/DECISIONS.md`.
- Commit with a plain-English message and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M6c: the Journey tab. Read `CLAUDE.md`, then `docs/build/M6c.md`, then everything it lists. Do exactly that brief, no new features. Re-check the store rules marked "re-check" in `docs/TECH-COMPLIANCE.md` for this milestone with a web search first. Show me pictures of the parts that have no design yet and wait for my pick before building them; show me screenshots before anything goes live. When done, update `docs/PROGRESS.md` and `docs/DECISIONS.md`, commit and push, then give me the check steps for my phone.
