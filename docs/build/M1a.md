# M1a: Avatar engine: bases and the 30 days

**Starting state:** M0 done.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md` (where we are), `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** GRUMANI.md section 11; `design/renderer/` (Python source: studio2, outfit, femalepath); `design/golden/manifest.json`; BLUEPRINT D-notes on avatar.

## Build
- `packages/avatar`: port the Python drawing code to TypeScript. **Port, never redraw.** Male and female bases, days 0 to 30, neglect (`bad`) and glow-up (`glow`) values.
- Skia renderer for the app and an SVG string output for the server and web.
- The golden comparison script: renders each manifest entry with resvg and compares pixels with a small tolerance; fails the build when different.
- A test screen with a day slider (0 to 30), male/female switch and a neglect slider.

## Owner steps in this chat
- None.

## Done when
All **base and day** entries in `design/golden/manifest.json` pass the pixel comparison in CI; the test screen shows Sam at every day on his phone and matches `design/character/` pictures.

## Before the chat ends
- Run the full test suite and CI; nothing from earlier milestones may break (that is the separation rule).
- Update `docs/PROGRESS.md` (state, what he can test, anything open) and `docs/DECISIONS.md`.
- Commit with a plain-English message and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M1a: Avatar engine: bases and the 30 days. Read `CLAUDE.md`, then `docs/build/M1a.md`, then everything it lists. Do exactly that brief, no new features. Re-check the store rules marked "re-check" in `docs/TECH-COMPLIANCE.md` for this milestone with a web search first. When done, update `docs/PROGRESS.md`, commit and push, then give me the check steps for my phone.
