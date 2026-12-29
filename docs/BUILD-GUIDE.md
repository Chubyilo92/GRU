# Build guide: from the design to a working app

> **Updated 14 Dec:** the build is split into 11 chats, one per brief in `docs/build/` (M0, M1a, M1b, M2, M3, M4a, M4b, M5, M6a, M6b, M6c, M7; M6c, the Journey tab, was added 29 Dec because no brief had listed it). Follow `docs/DAILY-PLAN.md`. The briefs replace the milestone sections below where they differ. Also read `docs/ARCHITECTURE-RULES.md` and `docs/TECH-COMPLIANCE.md`.


For the coding session. Read `CLAUDE.md` first. This guide does not add rules: it says **what to build in what order, which files to read, and how to know each step is done.** Rules are in `GRUMANI.md`; code layout, tables and state machines are in `BLUEPRINT.md`.

## Before you start (the owner does these once; give him click-by-click steps)
| Step | Who | Notes |
|---|---|---|
| Expo account, then `eas login` | owner | free plan is enough to start |
| Supabase project (Pro plan) | owner | paste the project URL and anon key into `.env` when asked; the service key never goes in the app |
| AWS account with billing alerts at $50, $150, $400 | owner | S3 and CloudFront only, for the web page (M3) |
| Apple Developer and Google Play accounts | exist already | needed at M7 |
| Domain grumani.app and the support email | owner, in his own time | needed for the web page and store listing |
| Node, Git, VS Code on the Windows PC | you walk him through it | then `npx create-expo-app` |

Testing: **Expo Go on his phone (QR code)** for almost everything. The home-screen widget, push on Android, and deferred install links need an **EAS development build** (built in the cloud, installed from a link), so leave those to the end of their milestones.

## Picture map (build to these)
- Onboarding, all four flows: `design/screens/Grumani-onboarding-*.png`, `Grumani-promise.png`, `Grumani-invite.png`, `Grumani-arrival.png`, `Grumani-website*.png` (web).
- Home and care: `Grumani-home.png`, `Grumani-home-alldone.png`, `Grumani-rescue.png`, `Grumani-today-states.png`, `Grumani-games.png`, `Grumani-reward.png`, `Grumani-journey.png`.
- Chat: `Grumani-chats.png`, `Grumani-chat-more.png`, `Grumani-chat-vote.png`, `Grumani-chat-privacy.png`.
- Shop and wardrobe: `Grumani-shop.png`, `Grumani-shop-more.png`, `Grumani-shop-need.png`, `Grumani-wardrobe.png`, `Grumani-decorate.png`, `Grumani-scarf-colours.png`, `Grumani-marks.png`.
- Added 14 Dec: `Grumani-new-screens.png` (GIF sheet, update required, blocked people, widget, legal sheet, Contact us) and `Grumani-messages-1.png`, `-2.png`, `-3.png` (every error, offline and loading state).
- **Prices and item names:** if a picture shows a different price or name than `GRUMANI.md` section 7, the section 7 list wins (some shop pictures predate it).
- People and settings: `Grumani-leaderboard.png`, `Grumani-me.png`, `Grumani-notifications.png`, `Grumani-sheets.png`, `Grumani-states-more.png`.
- Behaviour and timing of Sam: `animations/videos/*.mp4` (Sam's movement only; the screen layout around him follows `design/screens/`). Sounds: `design/sounds/`.
- Items and rooms: `design/items/`, `design/pieces/`. Quiz and vote content: `content/brain-quiz.json`, `content/who-is-most-likely.txt` (use exactly as written).

## Milestones
Each ends on his real phone. For each: build it, write the tests described, then say in plain English how he opens it and what to tap.

### M0 Foundations
- Read: BLUEPRINT sections 1, 3, 11.
- Build: monorepo as in BLUEPRINT section 3 (`apps/mobile`, `apps/web`, `packages/core|avatar|api|ui|config`, `backend/migrations|functions|seed`), TypeScript, lint, tests, CI, `packages/ui` filled from `design/tokens.json` (colours, Inter, Archivo Black, the Grumani logo from `design/brand/`), Supabase connected, one empty screen on his phone.
- Done when: the test command runs green, CI is green, he sees the black-and-white starter screen in Expo Go.

### M1 Avatar (the drawing engine)
- Read: GRUMANI.md section 11 (the character) and section 13; `design/renderer/` (Python, the source); `design/golden/manifest.json`.
- Build: port the Python engine to `packages/avatar` in TypeScript, producing the same SVG strings. Draw them in the app with react-native-skia (or react-native-svg if Skia cannot draw a given filter; keep one drawing path). The part catalogue (hair styles, tones, eye and face options, tops, bottoms, shoes, hats, accessories) is **data**, one file. A script exports the web layer images (one per part option and colour) from the same catalogue (BLUEPRINT D1).
- Done when: `npm run golden -w @grumani/avatar` (also part of `npm test`) renders every file listed in `design/golden/manifest.json` and compares pixels to the golden SVG (rendered with resvg) within a small tolerance, and a test screen on his phone shows Sam for any base, day 0 to 30, any outfit, at 60 frames a second while changing days. Port in this order: day 30 body, faces and hair, outfits, then neglect days 7 to 9, then days 0 to 6 (the older shapes).

### M2 Identity and groups
- Read: GRUMANI.md section 5; BLUEPRINT sections 5, 6, 7; Doc 2 (groups, invite, away, leave).
- Build: invisible accounts, guests, personal code, create and join by link or code, group size 12, at most 10 groups per person, roles, away, remove, leave, creator transfer, row-level security.
- Done when: tests cover the member and group state machines; two phones can create and join one group.

### M3 Build and reveal (app and web)
- Read: GRUMANI.md section 6; Doc 1 in full; the onboarding pictures.
- Build: part cards, claiming, name votes, the 8 hour deadline, random fill, finish early, nobody sees Sam while he is built, birth and reveal. The web page (`apps/web`) stacks layer images, loads fast, and links to the app by code. Deploy it to S3 and CloudFront.
- Done when: all four flows in BLUEPRINT section 8 work end to end, and the 8 hour timer is tested with the mocked clock.

### M4 Care loop
- Read: GRUMANI.md sections 2 to 4, 8; BLUEPRINT section 4 (time rules) and 6.
- Build: the rota, jobs, scoring the day once at 4:00am (idempotent), Sam's progress and need levels, neglect and recovery, rescue 9pm to 3:59am, caress, away, "everyone away", then the one mini-game and the other four (`design/screens/Grumani-games.png`, `content/brain-quiz.json`), Home as drawn, reward screens and sounds.
- Done when: `packages/core` has tests written like the rule text (every number in section 3), a mocked-clock test runs a whole 30-day path including a slip back, and a seeded dev group can be played through in minutes.

### M5 Economy
- Read: GRUMANI.md section 7; the shop pictures.
- Build: wallet and group pot, doer 10 plus pot 3, daily cap 100, creator bonus (3 or more members), the leaderboard, the shop (opens on day 7), items and colours, premium items and Grumani+ through the stores (RevenueCat is suggested, see BLUEPRINT), wardrobe, decorate, group spending votes (8 hours, majority of members active in the last 7 days), the append-only ledger.
- Done when: tests prove the ledger cannot be edited and the caps and splits match the rules; items bought stay with Sam if the buyer leaves.

### M6 Notifications, chat, room, group vote (widget is version 1.1)
- Read: GRUMANI.md sections 4 (group vote), 9, 10; chat pictures.
- Build: the morning push, 6pm, 9pm rescue, birth and away pushes (max 2 group pings a day, one combined push per slot), chat with Sam's lines (text, emoji, GIFs and voice notes), the 24 hour wipe job, the first-open privacy sheet, the "Who is most likely to" vote every 3 days for groups of 4 or more (anonymous, closes after 8 hours), the room and its mess, the widget (shows the latest picture and Sam's line, no animation). Animations follow `animations/videos/` and the timing rules in GRUMANI.md section 10.
- Done when: the notification log proves the cap, a message disappears 24 hours after sending (mocked clock), (the widget is not in version 1).

### M7 Safety and store
- Read: GRUMANI.md section 12 and BLUEPRINT D10 to D12.
- Build: report and block, the hourly AI review of reported messages, strikes (3 in 30 days means 7 days without chat), "Contact us", terms and privacy links, account deletion within 30 days, store listing and screenshots, privacy labels, the compliance pages written beforehand and checked by the owner's UK lawyer.
- Done when: a report is hidden by the hourly job in a test, deletion removes the person's data, and both store builds pass the stores' automatic checks. Both stores go live the same day.

## Rules for every milestone
- Add a Maestro journey in `apps/mobile/e2e/` for what the milestone built; the Phone check (Android emulator and iPhone simulator) must pass with screenshots before the owner is asked to test (CLAUDE.md, How to work with the owner).
1. Write the tests first for anything in `packages/core`. Read like the rule text.
2. No number outside `packages/config`.
3. Any rule change updates `GRUMANI.md` in the same commit.
4. When a screen is built, compare it with its picture side by side and fix every difference in spacing, text, colour and navigation before moving on.
5. Keep `docs/DECISIONS.md` current (one line per default you chose).
