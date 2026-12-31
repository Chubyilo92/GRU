# Security pass (M7)

Done 31 Dec 2026. Every check below is a test that stays (`backend/tests/security.server.test.ts`, `store-build.server.test.ts`, `rls.test.ts`) unless it says "looked at". Re-run it after M8a, M8b and M9a, before the store builds (owner, 31 Dec).

## What was tried, and what gave
| Check | Result |
|---|---|
| Every route about a group (all of them, taken from the API's own list, so a new route is tried automatically), called with no sign-in | Refused, nothing changed |
| The same routes as a signed-in stranger, with requests that are otherwise valid | Refused; no chat text or invite code in any answer; the database is unchanged |
| The same routes as someone who left, and as someone the creator removed | Refused (chat, voice link, shop, vote, everything) |
| A member of one group using another group's id, message id or people | Finds nothing, changes nothing |
| A member doing creator-only things (remove, rename, reset the invite, time zone, delete) | Refused |
| Doing another member's job before 9pm; naming someone else as the doer in the request | Refused; extra fields are ignored; nobody else is paid or charged |
| Guessing invite codes in bulk, per person and per network address | Stopped after the allowed tries; then even the right code is refused for the hour |
| Chat, reports and nudges in a loop | Slowed down with words ("Slow down a little…"), never a blank error |
| **Deleting an account: is the person's id left anywhere?** (every column of every table is searched) | **It was, in three places.** The rate-limit log, the server's event log, and the kept copy of a message of theirs that was reported. Fixed: the first is deleted, the second has the id blanked, the third stays for its review (up to 30 days) with no sender |
| **Rate-limit and wrong-guess log** (one row per try, some with a network address) | **Was kept for ever.** Now deleted after 2 days; the privacy policy says so |
| **Server log** | An alert's body was printed to the log and could, with an AI reviewer, quote a reported message. Now only the subject is printed; a test reads every log line in the server code |
| Messages, voice files and vote cards 24 hours after sending | Really deleted, not hidden (tests from M6a: `chat.server.test.ts`, `games.server.test.ts`) |
| Test tools | Store builds are made without them and the dev routes answer "not found" when the server switch is off (`store-build.server.test.ts`). **The switch is still on on the live server: it goes off at launch** |
| Forced-update number | Read from the server; a wrong number can be undone without a build (test) |
| Secrets in the repo, in all 286 commits of its history | None. Inside the app: only the publishable Supabase key and the two public RevenueCat keys, as allowed (looked at) |
| Sentry and PostHog | Only listed events and the screen name; never chat text, names or codes (tests from M0 and M6b) |

## Supabase's own security advisor (read 31 Dec)
- "A function can be called without signing in" (`is_group_member`): it only ever answered about the caller, but it is now closed to anyone not signed in (migration `20261231000001_security_pass.sql`, test in `rls.test.ts`).
- "Row security on, no policy" on 40 tables: on purpose. Phones cannot read those tables at all; only the server can.
- "Anonymous access": on purpose. These are the invisible accounts.
- "Leaked password protection off": nobody has a password.
- "`pg_net` is in the public schema": left as it is. It is the timer's knock every 15 minutes; moving it risks the 4am close for no real gain.

## Backups and how to restore
Supabase takes a backup of the whole database every day at about 6am UK time and keeps the last 7 (seen 31 Dec: one for every day). To restore: supabase.com, project Grumani, **Database, Backups**, pick the day, **Restore**. The whole database goes back to that morning, so everything since is lost, and the app is down for some minutes while it runs. Voice-note files are not in the backup (they live 24 hours anyway). Point-in-time recovery (go back to any minute) is off; it costs extra every month and is the owner's call.

## Still open
- **The code repository is public** on GitHub: anyone can read the app's code, the rules and the owner's answer sheets. No secret is in it, and GitHub scans public repositories for secrets by itself. Making it private is the owner's click (Settings, General, Danger zone), but GitHub's free build minutes then run out (the Phone check uses about 90 minutes a run on Android, and iPhone minutes count ten times). Owner decides.
- Two-step login on every account: owner step, click paths sent 31 Dec.
- `dev_tools` off on the live server at launch.
