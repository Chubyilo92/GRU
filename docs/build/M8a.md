# M8a: The big moments on Home

**Why this brief exists:** `02-SCREENS-AND-NAVIGATION.md` section 3.5 lists the big moments that play over Home. M4b built day complete, morning reveal, so close and slipped back, and M6a the "Welcome back!" card. The rest were never built and no milestone listed them (found 29 Dec, `docs/PROGRESS.md`, M6c; checked again in the code 31 Dec). The owner placed them here on 31 Dec. **Nothing in this brief is a new feature: all of it is already written in the docs.**

**Starting state:** M6d live for testing; M7's code merged.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md`, `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** 02 sections 3.5, 3.1 and 16; `GRUMANI.md` sections 3, 5, 8 and 10 (timing rules, sound, any tap skips, one sequence at a time); the code of the moments that exist (`apps/mobile/src/features/home/Moments.tsx`); the videos named below. The videos fix Sam's behaviour and timing only, never the screen around him.

## Build
**With a video in `animations/videos/`**
1. **Back to normal** (day 10): `Grumani-back-to-normal.mp4`. Has a Share button.
2. **Goal reached** (day 30, next to day 0): `Grumani-goal-reached.mp4`. Has a Share button. His bubble "I made it" (that line is missing from `content/sam-lines.json`).
3. **Back to rock bottom** (slipping lands him on day 0 again): `Grumani-back-to-rock-bottom.mp4`.
4. **Going to bed** (first open after 9pm): `Grumani-going-to-bed.mp4`. If jobs are still open the rescue comes first; he never goes to bed over an unfinished rescue.
5. **Opened from a nudge** (he knocks on the glass): `Grumani-getting-nudged.mp4`. The push already says it; the app does not show it yet.

**With a written timeline only** (GRUMANI 10)
6. First day ever completed.
7. 7-day streak.
8. Losing a long streak.
9. New outfit ("Outfit by Sara").
10. New member joined.

**Share buttons:** day complete, back to normal, goal reached. (Birth is on 3.5's list too: check it and add it if it is missing.) Use what the Journey tab already uses (`device.shareView` and the approved black card with the Grumani mark). No new share design.

## Rules
- Each plays **once per person per event**, and never again after the app is closed, reopened or restored.
- Several due at once: one plays, the biggest first (goal, back to normal, rock bottom, then the rest). The smaller ones are dropped, not queued into a long chain.
- Forward only, any tap skips, then the normal next step. No goodbye line (CLAUDE.md, "Never again").
- "Long streak" has no number in the docs. Suggested: 7 days, the same as the streak moment. Ask the owner with the pictures.
- Rules in `packages/core` with tests on the mocked clock; numbers in `packages/config`; words in `messages.ts`.
- No new package, permission or Expo build should be needed. If one is, stop and say so.

## Owner steps in this chat
- Look at pictures (6 to 10) and short films (1 to 5) and pick or approve. Sent in one message.
- Approve any words that are not already in the docs.
- Say go before anything goes live.

## Done when
On the mocked clock a group goes from day 0 to 30 with one slip to rock bottom, and every moment plays exactly once, for the right person, at the right time (tests); a new journey `m8a-moments.yaml` passes on Android with every older journey; the films have been looked at.

## Before the chat ends
- Full test suite and CI; nothing from earlier milestones may break.
- Update `docs/PROGRESS.md` and `docs/DECISIONS.md`. Commit in plain English and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M8a: the big moments on Home. Read `CLAUDE.md`, then `docs/build/M8a.md`, then everything it lists. Do exactly that brief, no new features. Show me pictures and short films of the moments in one message and wait for my pick before building them into the app; nothing goes live before I say go. When done, update `docs/PROGRESS.md` and `docs/DECISIONS.md`, commit and push, then give me the check steps for my phone.
