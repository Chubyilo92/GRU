# M9b: Ready for a million, then only pay more

**When:** after launch is fine, but **before any big marketing push**. M9a comes first.

**The owner's question (31 Dec):** can the app hold 100,000 people a day? If not, what has to happen? And 1 million?

**Short answer from reading the code on 31 Dec (nothing measured yet):** not as built, for either. Fixing the list below should make 100,000 comfortable. The same fixes, built so they can be turned up, are meant to carry 1 million by paying for more.

**Starting state:** M9a live.

**Always read first:** `CLAUDE.md`, `docs/PROGRESS.md`, `docs/ARCHITECTURE-RULES.md`, `docs/TECH-COMPLIANCE.md`, `docs/DECISIONS.md`. **Then:** BLUEPRINT D9; `packages/config` (`polling`); `scripts/load-test.ts`; `backend/supabase/functions/api/` (`care.ts`, `chat.ts`, `pushes.ts`, `sam.ts`, `handler.ts`, `index.ts`).

## Today, as built (estimates; replace with measured numbers)
Assumed: the app is open 10 minutes per person per day; the busiest moment is 5 times the average; 8 people per group and one group each; monthly users are 3 times daily users. An open chat asks the server 10 times a minute when idle and 25 when busy (counted in M6a, not measured).

| | 100,000 a day | 1 million a day |
|---|---|---|
| Apps open at the busiest moment | about 3,500 | about 35,000 |
| Requests a second then | about 600 to 1,450 | about 6,000 to 14,500 |
| Requests a month | 300 to 750 million | 3 to 7.5 billion |
| Bill for those requests alone ($2 a million) | about $600 to $1,500 | about $6,000 to $15,000 |
| Monthly-user fee (100,000 included, then $0.00325 each) | about $650 | about $9,400 |
| Groups to close at 4am | about 12,500 | about 125,000 |

Supabase prices and limits read 31 Dec 2026: https://supabase.com/pricing , https://supabase.com/docs/guides/functions/limits , https://supabase.com/docs/guides/realtime/limits . Database size, storage and traffic come on top. Re-check before paying.

## Bottlenecks found in the code, worst first
1. **Scheduled pushes can be lost for everyone.** `runPushes` writes each push to the log as sent, one person after another, and only sends them all at the very end. If the run is stopped part way (limits: 400 seconds and 2 seconds of computing per worker), the log says they went, so the next run skips those people. Nobody gets the 8am push and nothing reports it. The log must say "waiting" until it is really sent. **Fixed in M9a.**
2. **The 4am close handles 500 groups per run, four runs an hour:** at most 2,000 groups an hour, one after another. By the 8am push that is about 8,000 groups in one time zone. 100,000 people (about 12,500 groups) would finish after 10am; 1 million would never catch up. A group somebody opens is closed on the spot, so people see the right day, but pushes and alerts are wrong. **Fixed in M9a.**
3. **One run does everything:** close, spending votes, chat wipe, reports, then pushes. A slow close delays or stops the pushes behind it. **Fixed in M9a.**
4. **Phones ask again and again** instead of being told. Every open app asks for Home every 4 to 15 seconds and for the chat list every 10 to 30, plus the open chat. This drives most of the table above.
5. **Each Home answer costs about 17 database questions,** one of them a write (`ensureUser` updates "last seen" every time). The chat list asks several more per group.
6. **Tables that only grow.** `events` gets a row for every message, job and caress and is never emptied, and Sam's record and new-leader lines count through it with no index. `recordsOf` reads every scored job a group has ever done, on every Home refresh.
7. **Missing indexes:** `blocks.blocked` (read on every chat message), `events` by name and group, `notification_log.pings`.
8. **Outside limits:** Expo sends at most 600 pushes a second per project (about 3 minutes for 100,000 people, 28 for 1 million); Klipy's test key allows 100 calls an hour (production key: M7); Realtime on Pro stops at 10,000 open connections unless Supabase raises it.

## The goal (owner, 31 Dec)
"The only thing left to do would be to upgrade Supabase and pay more if we saw it was going in that direction, but otherwise not." So everything that needs **building** for 1 million is built here, switched low, and costs next to nothing extra until it is needed. Afterwards growing means changing a plan, a size or a setting, never writing code.

**What cannot be promised before it is measured:** that one Supabase database, at its largest size, carries 1 million. The sums say it should once phones stop asking all the time (below). If the test says no, write what is missing and what it takes. Do not call it done.

| After the fixes (estimates) | 100,000 a day | 1 million a day |
|---|---|---|
| Target: at most 40 requests per person per day | about 50 a second on average, 230 at the peak | about 460 and 2,300 |
| Live connections at the peak | about 3,500 | about 35,000 (Pro stops at 10,000 until Supabase raises it) |
| Everything Supabase, per month | very roughly $2,000 to $2,500 | very roughly $20,000 to $25,000 |

About $9,400 of the last figure is the monthly-user fee alone, so ask Supabase for a contract price well before then.

## Build
**Stage 1, measure.** A separate test project, never the live one, filled with pretend people (1,000, 10,000 and 100,000). Extend the load test: Home, chat, sending, jobs, everyone opening the app at 8am, the 4am close and the push run. The present script runs from one machine with a few shared accounts, so it cannot show 3,500 apps: spread it. Record requests a second, the slowest 5%, failures, database load and cost. **Also the phone:** start-up time, memory and smoothness on Home, chat and the games on an old Android.

**Stage 2, build it once, for 1 million.** Numbers 1 to 3 of the list are done in M9a.
- **The server tells the phone** when something changed (Supabase Realtime, private channels, one per group, only members may join). The message says only "something changed", never chat text. Asking on a timer stays as a slow safety net, and its pace is a server setting that can be changed without an app update.
- **Home in one or two database questions;** "last seen" written at most every few minutes; the chat list in one question for all groups.
- **Tables that stay small:** old `events` rows cleared, each game's best score kept in its own row, Sam's turn-taking counted without reading history. Add the missing indexes. Old closed days and jobs must not slow down today's.
- **Nothing that only one worker can do.** Every job runs with any number of workers.
- **A crowd is slowed, never broken:** the server answers "busy" quickly, the phone waits a little longer each time, keeps showing the last Home and shows the M8b line.
- **Seams only, nothing built:** reading from a copy of the database, and sending pushes without Expo, sit behind the existing ports so either can be plugged in if a test proves it is needed.

**Stage 3, prove it.** Repeat the tests at 100,000 a day. Then a one-off test shaped like 1 million (about 2,300 requests a second, 125,000 groups to close, 1 million pushes to a pretend sender, as many live connections as Supabase allows for the test), on the largest database for a few hours. Price first, owner's yes, then delete it.

**Stage 4, the upgrade ladder.** `docs/CAPACITY.md`, one page he can follow with no coding: for each step up to 1 million, **when** (the number that triggers it), **what to click or whom to email**, and **the new monthly cost**. The app emails him when a trigger is near, with room to spare, so he never has to watch for it. Include the steps that need notice: Supabase raising live connections above 10,000, a contract price, Klipy's and Expo's limits (at 600 a second, 1 million pushes take 28 minutes: fine, or ask Expo to raise it).

## Rules
- Nobody should see any difference except speed. No new features, and no limit on people joining, inviting or chatting (the owner's growth rule).
- The Edge Function keeps the rules in `packages/core`; only how work is fetched and scheduled changes.
- Database changes are additive (ARCHITECTURE-RULES 5).
- **Anything that costs money is asked first, with the price:** the test project, a bigger database, the load runs. Nothing is run against the live server without the owner's yes.

## Owner steps in this chat
- Yes or no to the cost of the test project and load runs.
- Yes before each change goes live.

## Done when
A one-page answer in plain words, `docs/CAPACITY.md`: how many people a day the app holds **as measured**, the upgrade ladder, and the monthly cost at 1,000, 10,000, 100,000 and 1 million a day. The load test holds the 100,000 row for 15 minutes with under 1% failures and the slowest 5% under 1 second; the 4am close of 12,500 groups in one time zone is finished within 30 minutes; the test shaped like 1 million has been run (or the owner said no to its price, and the page says plainly that 1 million is an estimate); **every step of the ladder has been tried on the test project with no code changed**; every older test and journey passes.

If a target cannot be met, say so with the measured number. Do not lower the target quietly.

## Before the chat ends
- Full test suite and CI; nothing from earlier milestones may break.
- Delete the test project so it stops costing money.
- Update `docs/PROGRESS.md`, `docs/DECISIONS.md` and BLUEPRINT D9. Commit in plain English and push. Never commit secrets.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M9b: ready for a million, then only pay more. Read `CLAUDE.md`, then `docs/build/M9b.md`, then everything it lists. Confirm each bottleneck yourself before fixing it. Start with stage 1 and tell me what the test project and load runs will cost before you create anything. Never load the live server without my yes. No new features. Finish with `docs/CAPACITY.md`: a plain answer to "can it hold 100,000 a day, and what about 1 million?" with measured numbers, and the upgrade ladder I can follow without code.
