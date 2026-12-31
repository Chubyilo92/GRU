# Daily plan: one chat per milestone, same repo

**How to use it:** each morning open the row for today, open the chat named, paste its kickoff prompt (it is at the bottom of the brief in `docs/build/`), and do the owner steps listed. At the end of each chat check that `docs/PROGRESS.md` shows the milestone as done. Days are working days of roughly 2 to 3 hours of your time; the chat does the building. If a day overruns, the next day continues the **same chat** (say "continue, read PROGRESS.md"). Never start the next milestone until the current one's "Done when" is true.

| Day | Chat | What you do | Result you check |
|---|---|---|---|
| 1 | Chat 1: M0 Foundations | Expo account, EAS login, Sentry and PostHog projects, confirm Play account type | Starter screen on your phone, test crash and event arrive |
| 2 | Chat 1 continued | Apple and Google access for EAS, first development build installed | Development build opens on both phones |
| 3 | Chat 2: M1a Avatar bases and days | Nothing (check on the phone) | Day slider shows Sam day 0 to 30 |
| 4 | Chat 3: M1b Clothes, items, web layers | Nothing | Item preview shows every item; all 216 golden files pass |
| 5 | Chat 4: M2 Identity and groups (start) | Apple and Google sign-in keys | Create a group on phone 1 |
| 6 | Chat 4 continued | Join from phone 2, test deletion | Two phones in one group |
| 7 | Chat 5: M3 Build, reveal, share, web (start) | AWS and DNS steps for grumani.app | Web page loads under 1.5 s |
| 8 | Chat 5 continued | Open a shared link on a phone | All four flows work |
| 9 | Chat 6: M4a Care rules and server | Nothing | Seeded group moves a day at a time |
| 10 | Chat 7: M4b Jobs, games, Home (start) | Play every job | Home works |
| 11 | Chat 7 continued | Play every game | Quiz, games, rewards pass |
| 12 | Chat 8: M5 Economy and purchases (start) | RevenueCat project, products in both stores | Shop and ledger work |
| 13 | Chat 8 continued | Add sandbox testers, test buy and restore | Purchase works on both phones |
| 14 | Chat 9: M6a Notifications, chat, GIFs (start) | Firebase project, Klipy test key, approve the GIF sheet picture | Pushes arrive |
| 15 | Chat 9 continued | Send chat and GIF messages | Messages wipe after 24 h (mocked) |
| 16 | Chat 10: M6b Room, vote | Nothing | Room works, vote closes |
| 17 | Chat 10 continued | Test the vote on both phones | Vote closes after 8 hours (mocked) |
| 18 | Chat 11: M7 Safety and legal (start) | Send legal pages to your UK lawyer | Report is hidden by the hourly job |
| 19 | Chat 11 continued | SES out of sandbox, Klipy production key application | Contact us email arrives |
| 20 | Chat 11 continued | Store listings and screenshots from `design/store` | Both builds pass the stores' automatic checks |
| 21+ | Chat 11 continued | Submit to both stores | Submitted; wait for review |
| next | Chat 12: M8a Big moments | Approve films and pictures | Every moment plays once |
| next | Chat 13: M8b Small pieces | Approve pictures and drawings | Nothing written is left unbuilt |
| next | Chat 14: M9a Notifications and the 4am close | Say go, check one push arrives | A run cut off half way loses nobody |
| next | Chat 11 again: the last step of M7 | Store pages, final submit | Submitted to both stores |
| before big marketing | Chat 15: M9b Ready for a million | Say yes or no to the test costs | `docs/CAPACITY.md`: growing only means paying more |

**Honest timing:** the 21 rows are the order of work, one row per sitting, not a promise of 21 calendar days. The earlier estimate in `PLAN.md` was 13 to 14 weeks of building; a milestone that fails its "Done when" simply takes more sittings. Store review can add 1 to 2 weeks.

**Waiting time:** none is fixed. Your Play account is an organization account, so no 14 day closed test. Store review itself can take days.

**Rules that keep it safe**
1. One chat, one milestone. If a chat wants to start something from another milestone, it writes it in PROGRESS.md instead.
2. Every chat starts by reading CLAUDE.md and PROGRESS.md and ends by updating PROGRESS.md and pushing.
3. A green CI is the proof that earlier work was not broken. If CI is red the chat fixes it before anything else.
4. Anything not decided goes to DECISIONS.md with a suggested answer; it never becomes a feature.
5. Youmani: nothing is built. The seams from ARCHITECTURE-RULES section 8 are created in M0 and kept by the boundary check.
