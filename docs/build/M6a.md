# M6a: Notifications, chat and GIFs

**Starting state:** M5 done.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md` (where we are), `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** GRUMANI.md sections 4, 9, 10; 02 chat section; chat pictures.

## Build
- Pushes: morning, 6pm, 9pm rescue, birth and away, max 2 group pings a day, one combined push per slot; Android FCM set up; permission asked in context.
- Chat with Sam's lines, text and emoji and **GIFs** through the Klipy Edge Function (rating pg, "Powered by Klipy (use the official mark from Klipy's brand kit)", store only the id), the 24 hour wipe job, report and block on every message type.
- Draw first if missing: the GIF search sheet (information sheet, × top right). Ask the owner to approve the picture before building.

## Owner steps in this chat
- Firebase project and upload key to Expo; Klipy partner account and test key (production key application comes in M7).

## Done when
The notification log proves the cap; a message and a GIF disappear 24 hours after sending (mocked clock); GIF search fails open if Klipy is down.

## Before the chat ends
- Run the full test suite and CI; nothing from earlier milestones may break (that is the separation rule).
- Update `docs/PROGRESS.md` (state, what he can test, anything open) and `docs/DECISIONS.md`.
- Commit with a plain-English message and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M6a: Notifications, chat and GIFs. Read `CLAUDE.md`, then `docs/build/M6a.md`, then everything it lists. Do exactly that brief, no new features. Re-check the store rules marked "re-check" in `docs/TECH-COMPLIANCE.md` for this milestone with a web search first. When done, update `docs/PROGRESS.md`, commit and push, then give me the check steps for my phone.
