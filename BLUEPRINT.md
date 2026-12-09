# Grumani build blueprint (DRAFT, nothing here is built yet)

Purpose: map the whole product before any code, so every piece has one owner, one place to live and one way to be tested. This file must be understandable without any chat history.

How the files fit together:
- `GRUMANI.md` says **what** the product does (every rule, number and screen behaviour). `01-WEB-AND-ONBOARDING.md` (Doc 1) holds the exact screen text for the web page and onboarding.
- `BLUEPRINT.md` (this file) says **how it is organised** to build it.
- If the two disagree, `GRUMANI.md` wins and this file is fixed in the same commit.

Words used here: **Grumani** = the app. **Gary / Gina** = the default name of the mascot (Gary male, Gina female); the group renames him. **Group** = up to 12 people caring for one mascot. **Creator** = the person who started the group. **Guest** = someone who has built a part on the web and has not installed the app yet. **Birth** = the moment the group's build ends and he appears at rock bottom (day 0). **Day** = one care day (see section 4, time rules).

Status key: **[decided]** the owner has confirmed it. **[proposed]** a suggestion that still needs a yes or no. **[open]** a gap with a suggested answer, listed in section 13.

---

## 1. Principles (building hygiene)

1. **The server owns the truth.** Gary's day, needs, points and votes are computed on the server. Phones only show and ask. A phone never decides what day it is or how many points a job earned. [proposed]
2. **Rules live in one pure package.** Every rule in `GRUMANI.md` (neglect, recovery, point split, rota, away) is code in `packages/core` with no screens, no network, no database. It is tested first and used by both the server and the apps. [proposed]
3. **One art source, two renderers.** All art comes from one part catalogue. The app draws Gary live (animation, widget, share cards). The web page stacks ready-made layer images exported from that same catalogue. The part list and its numbers exist once; nobody redraws art for the web by hand. [decided]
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
  mobile/        Expo app (iOS first, Android same codebase)
  web/           light page: onboarding, reveal, status. Shows Gary from ready-made layer images [decided]
packages/
  core/          pure rules and state machines, no UI, no network
  avatar/        part catalogue (art is data) + the app's live drawing engine + a script that exports the layer images the web page uses
  api/           typed client for the backend, shared by web and mobile
  ui/            shared components, colours, fonts, the Grumani logo
  config/        every number and switch (points, caps, deadlines, feature flags)
backend/
  migrations/    database changes, in order, never edited after release
  functions/     server code (join, claim part, finish build, score day, send push)
  seed/          test groups and a dev Gary
docs/            GRUMANI.md, this file, decision log
design/          boards, renderer, animation reference (already exists)
```

## 4. Time rules (the day) [decided unless marked]

- **The group's clock is the creator's time zone**, taken when the group is created and shown to everyone ("your day ends at 4am your time"). Deadlines are displayed in each member's own local time. [decided]
- **The day runs 4:00am to 3:59am** the next morning. [decided]
- **7:00am to 9:00pm:** members do their own jobs. [decided]
- **9:00pm to 3:59am:** anyone in the group can rescue any job that is still undone. [decided]
- **4:00am:** the day closes. The server scores it **once**: it counts the jobs, applies the progress rules (`GRUMANI.md` section 3), changes Gary, awards points and starts the new day. Nothing can be done for the old day after this moment, including offline jobs that sync late. [decided]
- Scoring is **idempotent**: running it twice changes nothing. A day lasts 23, 24 or 25 hours when clocks change; the rule is always "4:00am local to 4:00am local". [proposed]
- If the creator changes country, the group time zone stays as it is until the creator changes it (allowed once). [proposed]
- Every time in the product is stored in UTC and converted for display. No screen computes its own "today". [proposed]

## 5. Modules and who owns what

| Module | Owns | Never touches |
|---|---|---|
| **Identity** | invisible app accounts and anonymous web guests, the personal code, linking a web guest to an installed account, and the optional Apple backup offered after the first task (no sign-in needed to start) | groups logic |
| **Groups** | group, members, roles, creator transfer, away, remove, leave, join by link or code | points |
| **Build** | part cards, claiming, name votes, 8h deadline, random fill, finish early | daily care |
| **Birth and reveal** | birth event, reveal content, "who is looking after him" | care tasks |
| **Care loop** | rota, jobs, mini-game results, caresses, rescue, deadlines | pricing |
| **Gary state** | needs, day count (0 to 30 and goal), neglect and recovery, "undo 2 days per full-care day" | UI |
| **Economy** | personal wallet, group pot, 70/30 split, shop, items, colours, locks, votes on group spending | the care rules |
| **Content** | quiz bank, speech lines, mood rules | everything else |
| **Notifications** | morning push, 6pm, 9pm rescue, birth, away, max 2 group pings a day | deciding who is blamed (Care loop decides, Notifications sends) |
| **Chat** | group messages, report, block | |
| **Room** | room state, mess level | |
| **Share and growth** | share cards, deep links, deferred links, store redirects | |
| **Admin and safety** | content takedown, report queue, account deletion | |

## 6. State machines [proposed, drawn from GRUMANI.md]

**Group:** `building` -> `born` -> `active` -> `archived` (creator deletes). From `building`, the 8h timer or "finish early" moves to `born`. Never goes backwards.

**Member:** `guest` (web only, a part claimed) -> `installed` (has the app, linked by code or link) -> `active` <-> `away` -> `left`. `removed` is a creator action on `away` or any member.

**Part card (during build):** `open` -> `claimed` (by one guest) -> `picked`. Unclaimed at 8h -> `randomised`.

**Day (per group):** `open` (4:00am) -> `rescue only` (9:00pm) -> `closing` (4:00am next morning) -> `closed`. At close the server scores the day once: full care, partial or neglect. Idempotent: running it twice changes nothing. See section 4.

**Job (per member per day):** `assigned` -> `done` | `missed` | `rescued` (done by someone else) | `caressed` (no-job member's replacement task; never counts toward progress).

**Gary:** one number, `progress`, plus four need levels. Everything visible (face, weight, flies, hair) is a pure function of those values. Locked at day 30.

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
- `items`, `owned_items` (belongs to a Gary, stays if buyer leaves), `outfits`
- `votes` (group spend proposals, 24h, majority of members active in the last 7 days)
- `messages`, `reports`, `blocks`
- `push_tokens`, `notification_log` (so the 2-a-day cap is enforceable)

Rules enforced in the database itself: row-level access (you only see your groups), `ledger` can only be appended, one claim per part card, group size capped at 12.

## 8. The four flows mapped to the modules

| Flow | Identity | Build | Birth and reveal | After |
|---|---|---|---|---|
| 1 Creator, web | guest created, code issued | creator claims first card | reveal on web, status page | install, link guest to account by code |
| 2 Creator, app | invisible account | same as 1 | reveal in app | care loop |
| 3 Invited, web | guest | claims a card, votes name | reveal on web, status page | install, join by code or link |
| 4 Invited, app | invisible account | claims a card, votes name | reveal in app | care loop |

Care, points, chat, shop and room exist **only in the app** [decided].

## 9. Screens to design (one list, grouped by flow)

**Web:** landing (headline flip), start (group name, boy, girl or neither, skin tone), build board with part cards, pick part, name and vote, share link, countdown and download, reveal (pretty then rock bottom, name, end card), status page (locked care), store redirect, link-expired.

**App, entry:** welcome (with the 13+ line), enter your code, group size and name, pick parts,  join by link, build board, pick part, name and vote, countdown, birth reveal.

**App, daily:** home (swipe between Garys), job screen, five mini-games, congrats and before/after card, caress, rescue, chat, room, shop with try-on and voting, wardrobe, profile, group settings (members, remove, leave, delete), settings (account deletion, notifications), widget, notification set, share cards.

Each gets a real iPhone mockup (preference: must look like a real iOS screen).

## 10. Build order (every step ends on a real phone) [proposed]

- **M0 Foundations:** repo, environments, migrations, CI, one empty screen on a real phone, `packages/core` with its first tests.
- **M1 Avatar:** the part catalogue, the app's live drawing engine and the layer-image export for the web, rendering every look in `GRUMANI.md` section 2 on screen.
- **M2 Identity and groups:** invisible accounts, guests, codes, create and join, links.
- **M3 Build and reveal:** part cards, claiming, name votes, 8h, random fill, reveal on web and app.
- **M4 Care loop:** rota, jobs, scoring the day, Gary state, one mini-game, then the other four.
- **M5 Economy:** wallet, pot, shop, outfits, colours, votes.
- **M6 Notifications, chat, room, widget.**
- **M7 Safety and store:** reports, blocks, deletion, store assets, review.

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
- **D8 Android timing.** *Suggest:* build in the Expo codebase for both from M0 but release iOS first, then Android after M7 with its own install-referrer join.

## 13. Open questions in onboarding, sharing and creation (each with a suggested answer)

These are the gaps found when checking the four flows against `GRUMANI.md` section 6. Items marked decided are final; the rest still need a yes or no. A "card" is one slot of the mascot (for example hair, eyes or shoes) that one person claims and fills in.

- **G1 More people than part cards. [decided]** Exactly **12 cards**: face, eyes, eye colour, brows, nose, mouth, hair, hair colour, top, bottoms, shoes, and one accessory or hat. Beard or make-up is chosen by the creator together with the base. Fewer people than cards means the rest are randomised at 8 hours.
- **G2 When the 8 hours start.** *Suggest:* from the moment the creator creates the group, shown as a countdown on every screen. Solo creator: can finish immediately. Creator can finish early once everyone who opened the link has picked.
- **G3 "Neither" base. [decided]** The first screen offers **Boy, Girl or Neither**.
- **G4 Display names for guests. [decided]** One required field when claiming a card, "Your name", nickname only, no email. It is pre-filled when they install.
- **G5 Changing a pick. [simplest default]** Until birth a person can change their own card; the last change wins. Nothing else.
- **G6 Name voting. [simplest default]** Suggest or upvote; most votes wins; a tie goes to the earliest suggestion; Gary or Gina if nobody names him.
- **G7 Group name. [decided]** The creator names the group on the first screen (the videos show "The Lads got Gary here in 30 days"). Then the mascot's own name is suggested and voted on by everyone, as in G6. Default group name if left empty: "[Creator's name]'s group".
- **G8 Knowing when he is born. [decided]** Only the app tells people; there is **no email box**, because an email must never replace downloading the app. Right after someone contributes (picks a part and votes on the name) the web page makes them an offer: **"Do you want to know when [name] is born?"** **Yes** sends them to the store for their phone (App Store on iPhone, Google Play on Android) with their personal code ready. **Not now** leaves them on the live countdown page, where the download button stays visible. On a computer it simply shows the same page with the store buttons. In-app push at birth for everyone who installed. The creator's "Share his birth with the group" card stays in the app.
- **G9 First day after birth. [decided]** Jobs start **on the day he is born**, whatever the time. That first day uses the normal rules (deadline 9pm, rescue until 3:59am). Being born late costs nothing, because he cannot go below day 0 and a missed day only resets the streak, which has not started yet. [the late-birth consequence is my reading, to be confirmed]
- **G10 Joining after birth. [decided]** The same link after birth becomes "Join the group" (needs the app). The person builds nothing, joins the rota the next day, and the 12-person cap applies.
- **G11 Two codes or one. [proposed]** A group invite code and a personal code could confuse people. *Suggest:* **one** personal code per guest (it also names their group); no separate group code.
- **G13 Web privacy. [simplest default]** The web page collects only the nickname and nothing else, so no cookie banner is needed. A one-page privacy policy is still required for the store listing.
- **G14 Under-13s. [simplest default]** The "13 or older" checkbox at app sign-up is the only gate. Nothing else is added.

## 14. What is deliberately not here

Class mode, the life roadmap (room rental, car, job, holiday), real-money point packs, age settings. All in `GRUMANI.md` section 14.
