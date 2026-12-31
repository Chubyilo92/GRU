# M8b: The missing small pieces

**Why this brief exists:** the rest of what is written in the docs but was never built and is in no brief (list of 29 Dec in `docs/PROGRESS.md`, M6c; checked again in the code 31 Dec). The owner placed them here on 31 Dec. **No new features.**

**Starting state:** M8a done.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md`, `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** 02 sections 3.6, 4, 5, 9 and 12; `docs/ERROR-MESSAGES.md`; `GRUMANI.md` sections 4 and 11.

**First step:** check each line below in the code again. Strike out what an earlier chat has built since, and say so.

## Build
**Home**
1. Swipe sideways on Home to switch Grumani (02 section 12). It must never fight with stroking his head: a stroke that starts on Sam is a caress, never a switch.
2. Banner at the goal: "One more bad day and Sam slips back" (02 section 9, number 4). The Journey tab has it; Home does not.
3. Banner for the creator only: "[Name] has been away 14 days. Remove?" with Remove and Keep. The rule exists in `packages/core`; nothing shows it.

**"Why isn't this working" messages** (`docs/ERROR-MESSAGES.md`, words already approved)
4. Row 12, the phone's clock is wrong. Row 35, the phone is almost full. Row 11, Android may be holding back notifications.
5. Row 5, "Lots of people are here right now. This may be slow." Row 6, planned maintenance, switched on from the server with no new build. **M9b needs both.**
6. One banner at a time, in the order of 02 section 9.

**Group sheet** (02 section 4)
7. Each member's streak in the list.
8. The "Group type" row (creator only; the same card as onboarding).

**Chat and before birth**
9. Sam's chat line when someone buys an item, naming who paid. The event is already stored; nothing is said.
10. The countdown under "Opens when [name] is born" on Chat, Journey and Shop.
11. Klipy's official mark in place of the plain words, if M7 has not already done it for the production key.

**Sam's drawing**
12. **"Neither" has no body of its own.** It is offered, but is drawn on the Boy body with the Boy hair list. The rule (GRUMANI 11): a neutral body, starting bald, every look free to choose.
13. **Beard and make-up** are in the rules but have no drawing, so their row is not shown.

12 and 13 are drawing work and the biggest part of this brief: `design/renderer` first, then golden files, then the port and the web layers. If they would hold up the rest, finish 1 to 11, hand those over, then do these. Do not drop them silently.

## Not in this brief
- The home-screen widget (version 1.1).
- Anything in `docs/build/M7.md`.

## Owner steps in this chat
- Approve pictures of 2, 3, 7 and 8, and the drawings of 12 and 13, sent in as few messages as possible.
- Approve the wording of Sam's purchase line.
- Say go before anything goes live.

## Done when
Every line above is either proven by a test and seen in a Phone check picture, or struck out with the reason; a new journey `m8b-small-pieces.yaml` passes on Android with every older journey; a fresh pass over docs 01 and 02 finds nothing else written but unbuilt (put the result in `docs/PROGRESS.md`).

## Before the chat ends
- Full test suite and CI; nothing from earlier milestones may break.
- Update `docs/PROGRESS.md` and `docs/DECISIONS.md`. Commit in plain English and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M8b: the missing small pieces. Read `CLAUDE.md`, then `docs/build/M8b.md`, then everything it lists. Check each line in the code first and strike out what is already built. Do exactly that brief, no new features. Show me pictures before building anything that has no design, and nothing goes live before I say go. When done, update `docs/PROGRESS.md` and `docs/DECISIONS.md`, commit and push, then give me the check steps for my phone.
