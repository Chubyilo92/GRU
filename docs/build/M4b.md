# M4b: Care loop: jobs, mini-games and Home

**Starting state:** M4a done.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md` (where we are), `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** GRUMANI.md sections 3, 8, 9; Home and mini-game pictures; 02 section 8b.

## Build
- Home screen, the care jobs, the mini-games (close top left asks "Leave the game?"), brain quiz from `content/brain-quiz.json` with server-side answer check, who-is-most-likely, day-complete and reward screens (forward only).
- Home banners with the 7 day hide.

## Owner steps in this chat
- None.

## Done when
Every job and game playable on his phone against the seeded group; each screen passes its navigation-rule test; the quiz answers are checked on the server.

## Before the chat ends
- Run the full test suite and CI; nothing from earlier milestones may break (that is the separation rule).
- Update `docs/PROGRESS.md` (state, what he can test, anything open) and `docs/DECISIONS.md`.
- Commit with a plain-English message and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M4b: Care loop: jobs, mini-games and Home. Read `CLAUDE.md`, then `docs/build/M4b.md`, then everything it lists. Do exactly that brief, no new features. Re-check the store rules marked "re-check" in `docs/TECH-COMPLIANCE.md` for this milestone with a web search first. When done, update `docs/PROGRESS.md`, commit and push, then give me the check steps for my phone.
