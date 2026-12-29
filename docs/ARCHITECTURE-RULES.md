# Architecture rules: change one thing without breaking another

These are rules the build must **enforce with tools**, not just follow. A rule that is only written down will be broken by the third chat. Every rule below has a check that fails the build (CI).

## 1. The layers (things only call downward)
```
apps/mobile, apps/web           shells: navigation and wiring only, no rules
apps/mobile/src/features/       one folder per feature (screens + feature logic)
packages/core/                  the rules, per journey (pure TypeScript, no network, no UI)
packages/adapters/              one wrapper per outside service (Supabase, RevenueCat, PostHog, Sentry, GIFs, Expo push, SES)
packages/avatar, ui, config, api   shared, no feature knowledge
(Names below such as `domain/` mean `packages/core/`, `shared/` means these shared packages.)
```
- A layer may import only from layers **below** it. A screen never calls a vendor SDK directly; it calls a feature, which calls an adapter.
- **Check:** `dependency-cruiser` (or ESLint boundaries) in CI fails the build on any upward or sideways import.

## 2. Features are sealed
- Each feature folder (`chat`, `shop`, `care`, `groups`, `build`, `room`, `notifications`, `economy`, `moderation`) exposes **one file**, `index.ts`. Nothing outside may import anything deeper.
- Two features never import each other. They talk only through (a) the shared types in `shared/api`, (b) the database, or (c) a named **domain event** (for example `DayClosed`, `JobDone`, `PointsAwarded`) written to an `events` table and handled by the feature that cares.
- **Check:** the same boundary rule, plus one test per feature that boots it alone with fake adapters.

## 3. Every outside service sits behind an adapter
- RevenueCat, PostHog, Sentry, Klipy, Expo push, SES, Supabase auth: each has one adapter with a small interface (`purchases.buy()`, `analytics.track()`, `crash.report()`, `gifs.search()`).
- **Fail open:** analytics, crash reporting and GIF search can fail or be removed and **gameplay still works**. Purchases failing never touches points or Sam.
- Swapping a vendor means editing one adapter. Tests use a fake adapter, so no test needs the internet.

## 4. The rules are pure
- `domain/` holds every number and rule from `GRUMANI.md` as plain functions with tests that read like the rule text. No numbers live anywhere else (they come from `shared/config`).
- The server runs the same `domain` code. Phones only display results and send intentions ("I did the job"), never outcomes.

## 5. The database is changed safely
- Migrations are **additive**: add a column or table, deploy code that uses it, only later remove the old one (never in the same release). No migration is edited after it ships. The one exception is widening a check (more allowed values): its constraint is dropped and added back under the same name in the same migration (decided 22 Dec, for the new job kinds). Likewise widening a uniqueness key: a unique constraint is replaced, in the same migration, by one over more columns (decided 22 Dec, one brain quiz per brain job).
- Row-level security on every table; tests prove a person cannot read another group's rows.
- Every table has an owner module. A module writes only its own tables; reads from others go through a view or function the owner publishes.

## 6. The API is versioned
- Edge Functions live under `/v1/...`. Shared request and response types come from one schema file and are checked at the edge (zod). A breaking change creates `/v2` and keeps `/v1` working until the minimum app version (see "forced update" in the blueprint) passes it.

## 7. Tests that stop regressions
- Unit tests for `domain`. **Golden drawing tests** for Sam (`design/golden/`). **Contract tests**: each Edge Function against its schema. **Screen tests**: each screen renders with fake data and matches its navigation rule (back, close, cancel). A **mocked clock** for every time rule.
- CI runs all of it on every change. A green CI is the only definition of "didn't break anything".

## 8. Youmani: room for a second, separate journey (nothing of it is built)
Youmani is a possible future solo journey. The build must make it addable **without editing any Grumani code**. The seams, all cheap now:
1. **Journeys are named.** A `journey_type` column (default `'grumani'`) sits on the tables that describe a companion and its care (`companions`, `journeys`, `days`, `jobs`). Nothing is hard-coded to "a group of up to 12".
2. **Rules per journey.** Everything specific to Grumani (rota, part cards, group roles, group votes, the 30-day path numbers) lives in `domain/grumani/`. The shared clock, needs and progress engine is in `domain/engine/` and takes its numbers from a journey's ruleset. A Youmani would add `domain/youmani/` and its own ruleset.
3. **Features per journey.** Grumani screens live in `features/grumani-*`. A future `features/youmani-*` would be new folders, never edits. The app shell has a tiny journey router that today has exactly one entry and shows no extra UI.
4. **Shared on purpose:** `shared/avatar` (the same Sam engine), the shop catalogue and items, notifications, purchases and entitlements, the wallet (decided when Youmani is designed). These know nothing about groups.
5. **Check:** the boundary rule forbids `grumani-*` importing `youmani-*` and the reverse, and forbids `shared` importing either. If Youmani becomes its own app, `apps/youmani` reuses `domain/engine` and `shared` unchanged.
This adds no feature and no screen. It only decides where things go.

### 8b. Visiting: a Youmani and a Grumani in the same room (future, nothing of it is built)
The room must therefore never belong to one journey. Rules to keep that possible:
1. **The room is shared, not Grumani's.** It lives in `features/room` and `shared`, not in `features/grumani-*`. It shows **occupants**, and an occupant is any companion, whatever its `journey_type`.
2. **Occupants are read through one small public card:** companion id, name, journey type and the Sam drawing state (from `shared/avatar`). The room never reads needs, points, groups or care data of any journey.
3. **A visit is its own record** (visitor companion, host room, start and end), owned by the room feature. A visitor can never change anything in the host's care state. Care actions stay inside their own journey.
4. **Who may visit whom** is a rule in one place (`domain/engine/visits`), empty today (nobody visits). When Youmani is designed, the owner decides it; the seam only guarantees it is one function to change.
5. **Check:** the boundary rule forbids `features/room` importing any `grumani-*` or `youmani-*` folder, and forbids those importing the room's internals.
Cost now: the M6b room is built against the occupant card instead of directly against a Grumani. No new screen, no new feature.

**Built in M6b (29 Dec 2026):** the room is `apps/mobile/src/features/room`; the card is `OccupantCard` in `apps/mobile/src/shared/occupant.ts`; a Grumani is turned into a card in one place, `samNow` in `apps/mobile/src/shared/samNow.ts`; the rule is `mayVisit` in `packages/core/src/domain/engine/visits.ts` (always no). Checks: `room-knows-no-journey` and `room-reads-no-care-data` in `.dependency-cruiser.cjs` (both in the boundary self-test), and `features/room/room.test.tsx` boots the room alone. The visit record is not made yet: nothing visits.

## 9. No blank screens, ever (decided 14 Dec), including crashes
Every screen must always show something useful. A white or empty screen is a bug that fails the build.
1. **Show the last known state first.** Home, group, chat list, Journey and Shop keep a saved copy of their last data on the phone. The app paints that at once and refreshes behind it. First ever open has nothing saved, so it shows the screen's skeleton (grey shapes in the layout, never a lone spinner).
2. **Every screen has four states, all drawn or specified:** loading (skeleton), empty (a line saying what to do), error ("Something went wrong. Try again." with the tab bar still working) and offline (thin grey "No connection" bar; saved data stays visible). A screen is not done until all four exist.
3. **Every screen sits in its own error boundary.** If one screen's code fails, only that screen shows the error state; the other tabs keep working. A top-level boundary catches anything else.
4. **Sam can always be drawn.** If the drawing engine fails, a bundled flat picture of Sam for that day and base is shown instead. These pictures ship inside the app (they are small; made by the golden-drawing script in M1b).
5. **Startup never hangs white.** The native splash (white, GRUMANI logo) stays until the first screen is ready. If the server has not answered after 8 seconds, show the last known Home with the "Grumani is taking a break" card and retry every 30 seconds by itself.
6. **After a crash** the app reopens on Home with saved data and says nothing. Crash loop guard: three crashes within five minutes clears the saved screen data (never the sign-in or the account) and reopens on a fresh load. Every crash goes to Sentry with its screen name; no personal data.
7. **The server being down is not an error for the player.** Jobs are saved on the phone and sent later (already the rule in 02 section 13). Chat shows "You're offline" in its box.
8. **Bad releases can be pulled back.** Updates to the JavaScript part go out with EAS Update to a small share first and can be rolled back. Re-check this against Expo's current docs at M7.
9. **Tests that enforce it:** each screen test renders all four states; a "chaos" test makes every request fail, time out or return nothing and asserts that no screen renders empty; a test throws inside each screen and checks the error state appears with the tab bar intact. CI fails if any of these fail.

## 10. Connection status (decided 14 Dec)
- There is **no online or offline status for other people** (no green dots, no "3 online", no last-seen). Decided against: it needs a live connection per open app (cost and battery), adds a children's-privacy question, and pushes the live pressure the daily game avoids. It can be added later behind an adapter without touching anything else.
- **Your own connection** is shown: thin grey "No connection" bar under the clock; Home keeps showing the saved room; jobs say "Saved. Sends when you are back online."; the chat box says "You're offline. Messages send when you're back."
- Every other "why is this not working" message is listed in `docs/ERROR-MESSAGES.md`.
