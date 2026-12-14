# M1b: Avatar engine: clothes, items and web layers

**Starting state:** M1a done, golden days passing.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md` (where we are), `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** `design/renderer/outfit.py`, `premium.py`, golden manifest items; 01-WEB-AND-ONBOARDING (the web page stacks ready-made layer images).

## Build
- Port every top, bottom, shoe, hat and accessory including the shoulder and neck rules, premium items and the female variants.
- A single `renderSam(state)` API that both phone and web use; no screen draws Sam any other way.
- Export the ready-made layer images (WebP, 640 px) the web page stacks; size budget in 01 section on speed.
- Bundled flat fallback pictures of Sam (both bases, days 0 to 30) for the no-blank-screens rule.
- Item preview screen in the test app (all items on both bases).

## Owner steps in this chat
- None.

## Done when
**All 216** golden files pass; the layer images build from one script; the item preview shows every item with no clipping.

## Before the chat ends
- Run the full test suite and CI; nothing from earlier milestones may break (that is the separation rule).
- Update `docs/PROGRESS.md` (state, what he can test, anything open) and `docs/DECISIONS.md`.
- Commit with a plain-English message and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M1b: Avatar engine: clothes, items and web layers. Read `CLAUDE.md`, then `docs/build/M1b.md`, then everything it lists. Do exactly that brief, no new features. Re-check the store rules marked "re-check" in `docs/TECH-COMPLIANCE.md` for this milestone with a web search first. When done, update `docs/PROGRESS.md`, commit and push, then give me the check steps for my phone.
