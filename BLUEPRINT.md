# Grumani build blueprint (DRAFT, nothing here is built yet)

Purpose: map the whole product before any code, so every piece has one owner, one place to live and one way to be tested. This file must be understandable without any chat history.

How the files fit together:
- `GRUMANI.md` says **what** the product does (every rule and number). `01-WEB-AND-ONBOARDING.md` (Doc 1) is the **only** place that describes the web page and onboarding, screen by screen.
- `BLUEPRINT.md` (this file) says **how it is organised** to build it.
- If this file disagrees with `GRUMANI.md` (rules) or Doc 1 (onboarding), they win and this file is fixed in the same commit.

Words used here: **Grumani** = the app. **Sam** = the default name of the mascot for every base; the group renames them. **Group** = up to 12 people caring for one mascot. **Creator** = the person who started the group. **Guest** = someone who has built a part on the web and has not installed the app yet. **Birth** = the moment the group's build ends and he appears at rock bottom (day 0). **Day** = one care day (see section 4, time rules).

Status key: **[decided]** the owner has confirmed it. **[proposed]** a suggestion that still needs a yes or no. **[open]** a gap with a suggested answer, listed in section 13.

---

## 1. Principles (building hygiene)

1. **The server owns the truth.** Sam's day, needs, points and votes are computed on the server. Phones only show and ask. A phone never decides what day it is or how many points a job earned. [proposed]
2. **Rules live in one pure package.** Every rule in `GRUMANI.md` (neglect, recovery, point split, rota, away) is code in `packages/core` with no screens, no network, no database. It is tested first and used by both the server and the apps. [proposed]
3. **One art source, two renderers.** All art comes from one part catalogue. The app draws Sam live (animation, widget, share cards). The web page stacks ready-made layer images exported from that same catalogue. The part list and its numbers exist once; nobody redraws art for the web by hand. [decided]
4. **Layers only point down.** Screens call features; features call core and the API client; nothing calls upward. No screen talks to the database directly. [proposed]
5. **Every state has a name.** No loose true/false flags. Group, member, day and job are explicit state machines (section 6). [proposed]
6. **Everything is a migration, a test or a config.** No manual database edits, no untested rule, no hard-coded number (points, deadlines and caps live in one config file). [proposed]
7. **No new features.** A gap is closed with the simplest default, or left out. This file never adds a feature; only `GRUMANI.md` can, and only when the owner asks. [decided]
8. **Small, shippable slices.** Each milestone (section 10) ends with something that runs on a real phone. [proposed]

## 2. System map

```
 Web (onboarding, reveal, status)      iOS / Android app
  ready-made layer images              live drawing engine
        \                                   /
         \--- packages: core, avatar, api, ui ---/
                          |
                   Supabase (the only backend)
        Postgres + row rules | Realtime | Edge functions | Scheduled jobs | Storage
                          |
        Push (Expo) | Store links
```

## 3. Repository layout [proposed]

```
apps/
  mobile/        Expo app (iPhone and Android from the same codebase, launched together)
  web/           light page: onboarding, reveal, status. Shows Sam from ready-made layer images [decided]
packages/
  core/          pure rules and state machines, no UI, no network
  avatar/        part catalogue (art is data) + the app's live drawing engine + a script that exports the layer images the web page uses
  api/           typed client for the backend, shared by web and mobile
  ui/            shared components, colours, fonts, the Grumani logo
  config/        every number and switch (points, caps, deadlines, feature flags)
backend/
  supabase/      the Supabase CLI project (run it with `supabase --workdir backend`); the CLI only recognises this layout
    migrations/  database changes, in order, never edited after release
    functions/   server code (one `api` function with /v1 routes: join, claim part, finish build, score day, send push;
                 `_shared/` is generated from packages/api and packages/config by scripts/sync-edge-shared.mjs)
  tests/         row-level-security harness and contract tests (run by vitest)
  (seed data for test groups and a dev Sam comes with M2)
docs/            GRUMANI.md, this file, decision log
design/          boards, renderer, animation reference (already exists)
```

## 4. Time rules (the day) [decided unless marked]

- **The group's clock is the creator's time zone**, taken when the group is created and shown to everyone ("your day ends at 4am your time"). Deadlines are displayed in each member's own local time. [decided]
- **The day runs 4:00am to 3:59am** the next morning. [decided]
- **7:00am to 9:00pm:** members do their own jobs. [decided]
- **9:00pm to 3:59am:** anyone in the group can rescue any job that is still undone. [decided]
- **4:00am:** the day closes. The server scores it **once**: it counts the jobs, applies the progress rules (`GRUMANI.md` section 3), changes Sam, awards points and starts the new day. Nothing can be done for the old day after this moment, including offline jobs that sync late. [decided]
- Scoring is **idempotent**: running it twice changes nothing. A day lasts 23, 24 or 25 hours when clocks change; the rule is always "4:00am local to 4:00am local". [proposed]
- If the creator changes country, the group time zone stays as it is until the creator changes it (allowed once). [proposed]
- Every time in the product is stored in UTC and converted for display. No screen computes its own "today". [proposed]

## 5. Modules and who owns what

| Module | Owns | Never touches |
|---|---|---|
| **Identity** | invisible app accounts and anonymous web guests, the personal code, linking a web guest to an installed account, and the optional Apple or Google backup offered after the first task (no sign-in needed to start) | groups logic |
| **Groups** | group, members, roles, creator transfer, away, remove, leave, join by link or code | points |
| **Build** | part cards, claiming, name votes, 8h deadline, random fill, finish early | daily care |
| **Birth and reveal** | birth event, reveal content, "who is looking after him" | care tasks |
| **Care loop** | rota, jobs, mini-game results, caresses, rescue, deadlines, and the rule that a person in several groups gets at least one real job a day | pricing |
| **Sam state** | needs, day count (0 to 30 and goal), neglect and recovery, "undo 2 days per full-care day" | UI |
| **Economy** | personal wallet, group pot, doer 10 + pot 3, daily cap of 100, creator bonus, leaderboard, shop, items, colours, locks, votes on group spending | the care rules |
| **Content** | quiz bank, speech lines, mood rules | everything else |
| **Notifications** | morning push, 6pm, 9pm rescue, birth, away, max 2 group pings a day | deciding who is blamed (Care loop decides, Notifications sends) |
| **Chat** | group messages (deleted 24 hours after sending), Sam's lines, report, block | |
| **Group vote** | the "who is most likely" question every 3 days, anonymous ballots, the counts | the care rules |
| **Room** | room state, mess level | |
| **Share and growth** | share cards, deep links, deferred links, store redirects | |
| **Purchases** | RevenueCat adapter, entitlements, receipts webhook, Grumani+ weekly allowance | points |
| **Outside services** | adapters for GIFs, analytics, crash reports, push, email (see `docs/ARCHITECTURE-RULES.md`) | rules |
| **Admin and safety** | the owner's review of reported messages and names (emailed hourly, decided on grumani.app/review), strikes (3 in 30 days = 7 days without chat), serious cases blocked from chat, report copies (kept 30 days), account deletion (the person fades out) | |

## 6. State machines [proposed, drawn from GRUMANI.md]

**Group:** `building` -> `born` -> `active` -> `archived` (creator deletes). From `building`, the 8h timer or "finish early" moves to `born`. Never goes backwards.

**Member:** `guest` (web only, a part claimed) -> `installed` (has the app, linked by code or link) -> `active` <-> `away` -> `left`. A member becomes `active` the first time they are on a rota; a `guest` on the rota who never gets the app also goes `away` after 2 days (M4a). `removed` is a creator action on `away` or any member.

**Part card (during build):** `open` -> `claimed` (by one guest) -> `picked`. Unclaimed at 8h -> `randomised`.

**Day (per group):** `open` (4:00am) -> `rescue only` (9:00pm) -> `closing` (4:00am next morning) -> `closed`. At close the server scores the day once: full care, partial or neglect. Idempotent: running it twice changes nothing. See section 4.

**Job (per member per day):** `assigned` -> `done` | `missed` | `rescued` (done by someone else) | `caressed` (no-job member's replacement task; never counts toward progress).

**Sam:** one number, `progress`, plus four need levels. Everything visible (face, weight, flies, hair) is a pure function of those values. Stays at day 30 once reached, with the warning-then-slip rule in `GRUMANI.md` section 2.

## 7. Data model (tables) [proposed]

- `users` (id, created at; invisible account made on first open)
- `guests` (id, device token, personal code, linked user or null)
- `groups` (id, state, creator, timezone, born at, name, base: male/female/neither, config version)
- `members` (group, user or guest, role, state, last active)
- `parts` (group, slot, option, claimed by, state)
- `name_votes` (group, name, voters)
- `days` (group, date, state, outcome, progress after)
- `jobs` (day, member, kind, state, score, completed at)
- `wallets` (user, points) and `pots` (group, points), plus `ledger` (every point movement, append only)
- `items`, `owned_items` (belongs to a Sam, stays if buyer leaves), `outfits`
- `votes` (group spend proposals, 8h, majority of members active in the last 7 days)
- `messages` (a scheduled job deletes each one 24 hours after it was sent; vote cards are deleted the same way), `reports` (with a copy of the reported message, deleted after 30 days), `strikes` (violations per person, for the 3-in-30-days rule), `blocks`
- `vote_questions` (the bank), `vote_rounds` (the current question per group, every 3 days) and `vote_ballots` (who voted for whom is stored but never sent to any phone, only the counts)
- `push_tokens`, `notification_log` (so the 2-a-day cap is enforceable)
- `purchases`, `entitlements` (from RevenueCat), `grumani_plus_takes` (who took which item, for the lock rule), `contact_messages` (optional email deleted after 30 days), `app_config` (minimum app version, feature flags)

Rules enforced in the database itself: row-level access (you only see your groups), `ledger` can only be appended, one claim per part card, group size capped at 12, at most 10 groups per person.

## 8. The four flows mapped to the modules

| Flow | Identity | Build | Birth and reveal | After |
|---|---|---|---|---|
| 1 Creator, web | guest created, code issued | creator claims first card | reveal on web, status page | install, link guest to account by code |
| 2 Creator, app | invisible account | same as 1 | reveal in app | care loop |
| 3 Invited, web | guest | claims a card, votes name | reveal on web, status page | install, join by code or link |
| 4 Invited, app | invisible account | claims a card, votes name | reveal in app | care loop |

Care, points, chat, shop and room exist **only in the app** [decided].

## 9. Screens to design (one list, grouped by flow)

**Onboarding (web and app):** every screen is listed in `01-WEB-AND-ONBOARDING.md`; this file does not repeat them.

**App, daily:** home (swipe between Grumanis, with a "New Grumani" button), job screen, five mini-games, congrats and before/after card, caress, rescue, the vote card in chat, chat, room, shop with try-on and voting, wardrobe, profile, leaderboard (trophy on Home), group settings (members, remove, leave, delete), settings (back up your account, notifications, account deletion), widget, notification set, share cards.

Each gets a real iPhone mockup (preference: must look like a real iOS screen).

## 10. Build order (every step ends on a real phone) [proposed]

- **M0 Foundations:** repo, environments, migrations, CI, one empty screen on a real phone, `packages/core` with its first tests.
- **M1 Avatar:** the drawing engine as decided on 12 Dec (`GRUMANI.md` section 11): days 0 to 6 in the old shapes with B shading, day 7 on in the parts-engine look, same height every day; the part catalogue; the app's live drawing; the layer-image export for the web. Proven first in the phone drawing test (`design/tests/drawing-test/`).
- **M2 Identity and groups:** invisible accounts, guests, codes, create and join, links.
- **M3 Build and reveal:** part cards, claiming, name votes, 8h, random fill, reveal on web and app.
- **M4 Care loop:** rota, jobs, scoring the day, Sam state, one mini-game, then the other four.
- **M5 Economy:** wallet, pot, shop, outfits, colours, votes.
- **M6 Notifications, chat (messages vanish after 24 hours), room, the group vote.** The widget ships in version 1.1.
- **M7 Safety and store:** reports with the owner's review, blocks, deletion, store assets, review. Both stores go live together.

## 11. Quality gates (what "done" means for any piece)

1. Its rules are in `packages/core` with tests that read like the rule text.
2. It has a state machine entry or a table entry here before code exists.
3. It works with the server clock mocked (neglect and recovery need to be testable in seconds, not days).
4. No number is hard-coded; it comes from `packages/config`.
5. It runs on a real device before the next milestone starts.
6. Any change to a rule updates `GRUMANI.md` in the same commit.

## 12. Technical decisions (settled or simplest default)

- **D1 Web rendering. [decided]** The web page does not use the app's live drawing engine (it would download a large program before showing anything, and first-tap speed decides whether friends pick a part). It stacks ready-made layer images, one per part option (and per colour), exported by a script from the same part catalogue. Each visitor loads only the layers they choose.
- **D2 Day boundary. [decided]** The day resets at 4:00am in the creator's time zone; rescues are allowed until 3:59am. See section 4.
- **D3 iOS deferred links.** iOS gives no reliable install referrer, so "download joins the right group automatically" can fail. *Suggest:* the personal code is the primary join on iOS (copied to the clipboard on the web screen, pasted in the app), and decide on a link service later only if drop-off proves it matters.
- **D4 Web guest identity.** *Suggest:* anonymous guest id stored in the browser plus the personal code; the code is the only thing that ties the web part to the installed account. Clearing the browser before installing is recoverable with the code.
- **D6 Quiz bank.** Maths plus general questions for any age, reused across days and members. *Suggest:* 600 questions at launch, written once and stored as data (content module), tagged by difficulty only.
- **D8 Both stores together. [decided]** iPhone and Android launch on the same day from the one Expo codebase (EAS builds the iOS app in the cloud, so no Mac is needed). Android links a download to the right group automatically; iPhone uses the personal code.
- **D9 Cost and scaling. [proposed; prices checked 12 December 2026, re-check before paying]**
  - **Backend:** Supabase Pro, $25 a month with one project. The free plan is not enough: free projects pause after a week unused and have no backups. Pro includes 100,000 monthly active users (anonymous accounts count; $0.00325 each beyond that), 250 GB of egress, 8 GB of database, 500 realtime connections at once, 5 million realtime messages, 2 million function calls and daily backups.
  - **Where AWS fits:** only two jobs, both outside the core. (1) S3 with CloudFront serves the web page and the ready-made layer images: CloudFront's always-free tier is 1 TB out and 10 million requests a month, and the viral web build page will use that first. (2) AWS Budgets alerts. Nothing else runs on AWS: no servers, no containers, so a solo builder has one backend to understand.
  - **Guard rails:** billing alerts at $50, $150 and $400 a month on both Supabase and AWS. Leave Supabase's spend cap on while testing and turn it off at public launch: with it on, going over a quota restricts the service, which would hit exactly when a post goes viral; with it off you pay by usage, which is small per unit (1,000 extra monthly users cost $3.25).
  - **Design choices that keep the bill flat:** realtime only for chat and the live build board; everything else is fetched when the app opens or arrives by push (Expo push is free); a scheduled job deletes chat after 24 hours so the database stays small; the day close runs in batches and is safe to run twice; layer images carry a one-year cache header; moderation looks only at reported messages, once an hour.
  - **Written triggers, so decisions are not made in a panic:** database CPU above 70% for a day means the next compute size (Small is $15 a month); realtime peak above 400 connections means buying another 1,000 ($10); egress above 200 GB means first checking that images are cached, then paying $0.09 a GB. At 500,000 monthly users the user fee alone is about $1,300 a month, so the first real revenue must arrive before that.
  - **Builds:** Expo's free plan allows about 15 iOS and 15 Android cloud builds a month (enough to start); the Starter plan is $19 a month if you run out.
- **D10 Moderation. [decided]** A report copies the message to a private list. **Changed by the owner, 30 Dec:** no AI for now. Once an hour a job emails the new reports to info@grumani.app, each with a private link to grumani.app/review, where the owner chooses fine, remove, or remove and block; the server then hides it for everyone and records the result. The AI port stays in the code and takes over only if `REVIEW_API_KEY` is ever set. Apple's rules for apps with user-generated content (as I understand them: a way to report, a way to block, filtering and published contact details) are met by report, block, this review and the support email.
- **D11 Accounts. [decided]** Apple Developer, Google Play, Supabase and AWS exist. The owner handles the Expo account and the domain in his own time; the support email is **info@grumani.app**. Accounts for RevenueCat, Sentry, PostHog and Klipy are made by the owner in the milestone chat that first needs each (step-by-step given there).
- **D12 Compliance work. [decided]** Written before launch (Day 4 of the design plan drafts them; a UK lawyer checks them): illegal content risk assessment, children's access assessment, children's risk assessment, terms of service, privacy policy, child safety standards page, App Store privacy label, Google Play data-safety form. Built in M7: report and block, the hourly review, strikes, "Contact us", terms and privacy links on the start screen, account deletion that removes data within 30 days. Chat is text, emoji and GIFs at launch (GIFs from Klipy, rated PG at most).

## 13. Open questions

All questions raised so far were answered on 12 December 2026 and are written into `GRUMANI.md` and Doc 1: at most 10 groups per person; the group vote every 3 days for groups of 4 or more; the creator bonus only with 3 or more members; the leaderboard of people you share a group with; one combined push per slot; the report rules; Sam as the default name; grumani.app; both stores on the same day.


## 14. What is deliberately not here

Class mode, the life roadmap (room rental, car, job, holiday), real-money point packs, age settings. All in `GRUMANI.md` section 14.
