# M4a: Care loop: rules and server

**Starting state:** M3 done.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md` (where we are), `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** GRUMANI.md sections 2 to 4 and 8; BLUEPRINT section 4 (time rules) and section 6.

## Build
- `domain/grumani`: needs, day 4:00am to 3:59am, rescue 9pm to 3:59am, neglect, recovery, the 30 day path, points caps, all as pure functions with tests that read like the rule text.
- Server jobs: day close at 4am (alert on failure), needs decay, offline-job rule (phone time counts if it arrives before 4am).
- `content/sam-lines.json` (about 20 lines per mood, pronouns follow the base) and the line picker.
- A seeded dev group and a clock-skip admin function (dev only).

## Owner steps in this chat
- None.

## Done when
Tests for every number in section 3; a mocked-clock test runs a whole 30-day path including a slip back; the seeded group can be moved a day at a time on his phone.

## Before the chat ends
- Run the full test suite and CI; nothing from earlier milestones may break (that is the separation rule).
- Update `docs/PROGRESS.md` (state, what he can test, anything open) and `docs/DECISIONS.md`.
- Commit with a plain-English message and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M4a: Care loop: rules and server. Read `CLAUDE.md`, then `docs/build/M4a.md`, then everything it lists. Do exactly that brief, no new features. Re-check the store rules marked "re-check" in `docs/TECH-COMPLIANCE.md` for this milestone with a web search first. When done, update `docs/PROGRESS.md`, commit and push, then give me the check steps for my phone.
