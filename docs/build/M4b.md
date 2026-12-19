# M4b: Care loop: jobs, mini-games and Home

**Starting state:** M4a done.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md` (where we are), `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** GRUMANI.md sections 3, 8, 9; Home and mini-game pictures; 02 section 8b.

## Build
- Home screen, the care jobs, the mini-games (close top left asks "Leave the game?"), brain quiz from `content/brain-quiz.json` with server-side answer check, who-is-most-likely, day-complete and reward screens (forward only).
- Home banners with the 7 day hide.

**It is a game, not a form (owner, 19 Dec, after seeing the M4a Care test screen).** Care test is only a test tool; nothing in M4b may look like it. Everything below is already designed; port it, do not invent it:
- **Sam is alive on Home at all times** (GRUMANI 10 "Always running"): breathing, blinking, weight shift and glances (`animations/code/idle.py`, `loops.py`, `kit.py`), flies circling and smell lines for his day, the sparkle after a perfect score. Arms close to the body; no head-turn idle.
- **Sam's 8 mood faces** (GRUMANI 8) and **his poses** are drawn in `design/renderer/extras.py` (`expression`, `expr_mouth`) and `design/renderer/poses.py` (idle, wave, eat, shower, quiz, gym, tidy, reveal, celebrate, slump). M1b left them for "the milestone that shows them": that is this one. Port them with golden checks like M1.
- **Every job happens in his room, with Sam doing it**: feed, wash (boy and girl), brain, gym and tidy, matching `animations/videos/Grumani-task-done-*.mp4` and `animations/code/{feed,wash_gary,wash_gina,brain,gym,tidy}` for movement and timing, inside the game frame of `design/screens/Grumani-games.png`.
- **The caress is stroking Sam's head on the screen**, never a button: hearts float out, a small vibration per stroke, he closes his eyes, blushes and leans into the finger, a love meter fills in about 7 seconds (owner, 19 Dec; was 10) (GRUMANI 4; `animations/videos/Grumani-caress.mp4`, `animations/code/caress.py`).
- **Day complete, the reward moment, morning reveal, so close and slipped back** play as in their videos (`animations/videos/`), with the sounds in `design/sounds/` and the vibrations in GRUMANI 4 "Every reward feels good".
- **Home as drawn** (`design/screens/Grumani-home.png`, `Grumani-home-alldone.png`, `Grumani-today-states.png`, `Grumani-rescue.png`): the room in the top half with Sam in it, the Today card and the job list under it. Home refreshes by itself, so a job done on one phone shows on the others in seconds.
- **The feel: Finch, in Grumani's look (owner, 19 Dec).** Finch is the reference for how it feels, not how it looks (our look stays: white, black, lime accent, no gradients, no purple; the colour lives in Sam and his room, never in the UI around them). What to take from Finch, all of it already in the rules:
  - Sam is the centre of Home and always on screen; the jobs sit under him and never cover him.
  - He answers everything at once: tap him and he reacts with a fresh line (02 section 3); stroke him and it is the caress; finish a job and the change shows on him there and then (flies gone, clean, fed), before any card appears.
  - Every finished job is a small celebration in the same place: Sam's pose, the coins flying to the wallet, the counter rolling up, a sound and a buzz (GRUMANI 4 "Every reward feels good"). Small for a normal job, big for perfect.
  - The day's progress is something you watch fill: the Today card's bar fills with a little bounce per job, and the last job sets off Day complete.
  - Everything moves softly: buttons squash slightly when pressed and spring back, sheets and cards slide with a spring, numbers count up, never jump. Light buzz on presses that do something. Any tap skips a sequence (GRUMANI 10).
  - Calm screens: one thing to do at a time, nothing cluttered (Finch's common complaint is that it feels messy).
  - Where Grumani differs from Finch on purpose: neglect is visible and Sam is savage about it; that is the joke, and it stays.
- Before handing over, compare screenshots and short screen recordings from the Phone check with the pictures and the videos, and fix what does not match.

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
