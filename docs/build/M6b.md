# M6b: Room and group vote (the widget moved to version 1.1)

**Starting state:** M6a done.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md` (where we are), `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** GRUMANI.md sections 4 (group vote every 3 days for groups of 4+, closes after 8 hours), 9, 10; room and widget pictures.

## Build
- The room, built as a shared feature that shows "occupants" through the public card in ARCHITECTURE-RULES 8b (today the only occupant is the Grumani; no visiting is built), the group vote cards and closing, PostHog events list (it is `docs/ANALYTICS-EVENTS.md`). **No widget in version 1** (decided 14 Dec): it ships in 1.1. Do not build it; keep Sam's latest picture and line available from one function so 1.1 can reuse them.

## Owner steps in this chat
- None.

## Done when
Votes close at 8 hours with a mocked clock; 

## Before the chat ends
- Run the full test suite and CI; nothing from earlier milestones may break (that is the separation rule).
- Update `docs/PROGRESS.md` (state, what he can test, anything open) and `docs/DECISIONS.md`.
- Commit with a plain-English message and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M6b: Room and group vote (no widget: it moved to version 1.1). Read `CLAUDE.md`, then `docs/build/M6b.md`, then everything it lists. Do exactly that brief, no new features. Re-check the store rules marked "re-check" in `docs/TECH-COMPLIANCE.md` for this milestone with a web search first. When done, update `docs/PROGRESS.md`, commit and push, then give me the check steps for my phone.
