# M9a: Notifications nobody misses, and a 4am close that keeps up

**When:** after M8b and **before the store builds and submission** (the last step of M7). The owner asked on 31 Dec that growing should later mean only paying for a bigger Supabase plan. This is the part that must be right on launch day; the rest is M9b.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md`, `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`. **Then:** `docs/build/M9b.md` (the bottleneck list; this brief fixes numbers 1, 2 and 3), `backend/supabase/functions/api/pushes.ts`, `care.ts` (`closeDueDays`), `handler.ts` (`closeDays`), and the scheduler in `backend/supabase/migrations/20261218000002_care.sql`.

## Build
1. **A push is "waiting" until it is really sent.** Today it is logged as sent first and sent at the very end, so a run that is cut off loses everyone's. Send in batches of at most 100, mark each batch sent only when Expo accepts it, try again after a failure, never send one twice, and drop a push that is too late to make sense (a morning push is not sent in the afternoon).
2. **Check Expo's receipts** and remove phone addresses that no longer exist.
3. **The day close works through a queue,** a small batch per worker, several workers at once, until none is left. No limit of 500 per run.
4. **Close, spending votes, chat wipe, reports and pushes are separate jobs.** One being slow or failing never holds up another.
5. **The number of workers and the batch sizes are server settings** (`app_config`), changed without a release. This is what makes "pay more, turn it up" possible.
6. **Alerts by email** when the close is late or pushes have been waiting more than 10 minutes.

Check Supabase Queues first (https://supabase.com/docs/guides/queues): it runs inside the database already paid for. Keep it behind a port (ARCHITECTURE-RULES 3).

## Rules
- Nobody sees any difference. No new features. The words, times and caps of every push stay as they are.
- Database changes are additive. The rules stay in `packages/core`.
- Tested on the Phone check's test server and the mocked clock, never by loading the live server.

## Owner steps in this chat
- Say go before it goes live, then check that one push arrives on his phone.

## Done when (all tests)
- A push run stopped half way loses nobody and sends nobody two.
- 2,000 groups in one time zone close correctly with several workers at once, and running the close twice changes nothing.
- A failing close does not stop the pushes, and the other way round.
- Every older test and journey passes.

## Before the chat ends
- Full test suite and CI. Update `docs/PROGRESS.md` and `docs/DECISIONS.md`. Commit in plain English and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M9a: notifications nobody misses, and a 4am close that keeps up. Read `CLAUDE.md`, then `docs/build/M9a.md`, then everything it lists. Confirm each fault yourself before fixing it. Do exactly that brief, no new features, and never load the live server. Nothing goes live before I say go. When done, update `docs/PROGRESS.md` and `docs/DECISIONS.md`, commit and push, then tell me what to check on my phone.
