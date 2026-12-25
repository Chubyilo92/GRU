# M6a: Notifications, chat and GIFs

**Starting state:** M5 done.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md` (where we are), `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`.

**Then read:** GRUMANI.md sections 4, 9, 10; 02 chat section; chat pictures.

## Build
- Pushes: morning, 6pm, 9pm rescue, birth and away, max 2 group pings a day, one combined push per slot; Android FCM set up; permission asked in context.
- Chat with Sam's lines, text and emoji and **GIFs** through the Klipy Edge Function (rating pg, "Powered by Klipy (use the official mark from Klipy's brand kit)", store only the id), the 24 hour wipe job, report and block on every message type.
- **Sam starts conversations (owner, 25 Dec; GRUMANI 8):** he is a member of the chat. When a record is broken he tells the group and speaks to whoever lost it ("Hey Jon, Mark just broke your Gym record. 47. Just saying."). The server already knows the record and its holder before and after a run (M4b); write the message in the same step. Show the owner all his lines before building.
- **The next step's chat line (02 section 3.1):** in `apps/mobile/src/shared/nextStep.ts`, swap "4 of 5 jobs done today" for the unread count or the last message once there are messages. Keep the order and the words.
- **The Chat tab's dot:** red while there are unread messages or a vote waits for you (the dots of 24 Dec: on the tab, never by his name).
- **Chat points (owner, 25 Dec; GRUMANI 7):** 1 pot point for every 3 messages people send, at most 30 a day per group; counted on the server, numbers in `packages/config`, shown as its own line in the pot's history. Put it in the children's risk assessment for the UK lawyer (a reward for sending messages, 13 to 17 year olds).
- **Voice notes in the chat (owner, 25 Dec; 02 section 5):** record, send, play. Private storage, readable only by the group's members; the 24 hour wipe job deletes the sound file as well as the message. A reported one is turned into text for the hourly check.
  - Needs a **new Expo build** on both phones: the microphone is switched off in `apps/mobile/app.json` (`microphonePermission: false`, Android `RECORD_AUDIO` blocked). Batch it with the Firebase push setup, one build for both.
  - Update with it: `content/community-rules.md` (and `communityRules.ts`), the privacy policy, both stores' privacy answers (audio), and the safety risk assessments for the UK lawyer.
- Draw first if missing: the voice note in the chat and while recording; the GIF search sheet (information sheet, × top right). Ask the owner to approve the picture before building.

## Owner steps in this chat
- Firebase project and upload key to Expo; Klipy partner account and test key (production key application comes in M7).

## Done when
The notification log proves the cap; a message, a GIF and a voice note (with its sound file) disappear 24 hours after sending (mocked clock); GIF search fails open if Klipy is down.

## Before the chat ends
- Run the full test suite and CI; nothing from earlier milestones may break (that is the separation rule).
- Update `docs/PROGRESS.md` (state, what he can test, anything open) and `docs/DECISIONS.md`.
- Commit with a plain-English message and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M6a: Notifications, chat and GIFs. Read `CLAUDE.md`, then `docs/build/M6a.md`, then everything it lists. Do exactly that brief, no new features. Re-check the store rules marked "re-check" in `docs/TECH-COMPLIANCE.md` for this milestone with a web search first. When done, update `docs/PROGRESS.md`, commit and push, then give me the check steps for my phone.
