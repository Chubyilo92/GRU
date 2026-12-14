# M6b: Room, widget and group vote

**Starting state:** M6a done.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md` (where we are), `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** GRUMANI.md sections 4 (group vote every 3 days for groups of 4+, closes after 8 hours), 9, 10; room and widget pictures.

## Build
- The room, built as a shared feature that shows "occupants" through the public card in ARCHITECTURE-RULES 8b (today the only occupant is the Grumani; no visiting is built), the group vote cards and closing, the home screen widget with `expo-widgets` (development build), PostHog events list.
- Start the Google Play closed test (12 testers, 14 days) right after this milestone if the account is personal.

## Owner steps in this chat
- Gather 12 testers' Gmail addresses for the Play closed test.

## Done when
Votes close at 8 hours with a mocked clock; the widget works in a development build on iPhone and Android; closed test is live if needed.

## Before the chat ends
- Run the full test suite and CI; nothing from earlier milestones may break (that is the separation rule).
- Update `docs/PROGRESS.md` (state, what he can test, anything open) and `docs/DECISIONS.md`.
- Commit with a plain-English message and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M6b: Room, widget and group vote. Read `CLAUDE.md`, then `docs/build/M6b.md`, then everything it lists. Do exactly that brief, no new features. Re-check the store rules marked "re-check" in `docs/TECH-COMPLIANCE.md` for this milestone with a web search first. When done, update `docs/PROGRESS.md`, commit and push, then give me the check steps for my phone.
