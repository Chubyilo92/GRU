# Decisions log

One line each: what was decided, why, date. The coding session adds a line whenever it takes a simple default because the docs did not say. The owner can overrule any line.

| Date | Decision | Why |
|---|---|---|

| Android back-up uses Google sign-in; iPhone uses Apple | Android has no Apple sign-in; both same card and words | 14 Dec 2026 |
| Contact us has a message box and an optional email used only to reply, deleted after 30 days | We collect no email, so replies were impossible | 14 Dec 2026 |
| Community rules: Claude writes one short plain-English page, owner approves, same text on web | No text existed | 14 Dec 2026 |
| No name or message word filter (same as WhatsApp); GIFs limited to rating pg; reports and hourly review stay | Owner decision | 14 Dec 2026 |
| Google Play account is an organization account: the 12-tester closed test does not apply | Owner confirmed | 14 Dec 2026 |
| New screens drawn: GIF sheet, force-update, blocked people, widget (medium only), Terms and Privacy as sheets | Owner yes | 14 Dec 2026 |
| Powered by GIPHY shows only inside the GIF search sheet (where GIPHY results appear) | Attribution is required where the API is used | 14 Dec 2026 |
| No online status for other people; own "No connection" bar only | Cost, battery, children's privacy, off-concept; can be added later | 14 Dec 2026 |
| No blank screens ever, crashes planned (ARCHITECTURE-RULES 9) | Owner decision | 14 Dec 2026 |
| Final audit decisions 1 to 19 | See GRUMANI.md section 16 | 14 Dec 2026 |
| Widget moves to version 1.1 (saves about 1 to 1.5 weeks); designs stay, nothing is built in v1 | Owner decision | 14 Dec 2026 |
| Neither base starts bald, neutral body, same choices as Boy and Girl | Owner answer | 14 Dec 2026 |
| Publisher is CoupleIn Limited (second app under existing accounts); old store drafts kept; Community rules written by Claude for approval | Owner answer | 14 Dec 2026 |
| GIF provider is Klipy, not GIPHY; `gifs_enabled` switch so the app can launch without GIFs; company is CoupleIn Limited | Owner answer | 14 Dec 2026 |
| **M0 (coding session):** iOS bundle id and Android package are both `app.grumani` (the reverse of grumani.app) | No id was written down; it can still be changed until the app is first registered in App Store Connect and Play Console, then it is permanent | 14 Dec 2026 |
| **M0:** iPhone only in the first version (`supportsTablet: false`) | Docs only draw iPhone screens; iPad would need its own screenshots and layouts | 14 Dec 2026 |
| **M0:** `ITSAppUsesNonExemptEncryption` is false | The app only uses standard HTTPS, so Apple's export-compliance question is answered once, in the build | 14 Dec 2026 |
| **M0:** npm workspaces for the monorepo (no pnpm or yarn) | Simplest, and works the same on Windows and in cloud builds | 14 Dec 2026 |
| **M0:** layers as ARCHITECTURE-RULES 1, read strictly: `packages/core` and `packages/adapters` are siblings and each imports only `packages/config`; `avatar`, `ui`, `api` import only config (and each other); real vendor SDKs are handed to adapters by `apps/mobile/src/shell/vendors`, never imported by an adapter, a feature or a screen | The doc's layer list does not say whether core may call adapters; keeping the rules pure and adapters swappable needs them apart | 14 Dec 2026 |
| **M0:** backend lives in `backend/supabase/` (BLUEPRINT section 3 updated); one Edge Function named `api` serves all `/v1/...` routes, so the app calls `<supabase url>/functions/v1/api/v1/...`; the shared schema and config are copied into `functions/_shared` by `scripts/sync-edge-shared.mjs` and CI fails if the copy is stale | The Supabase CLI only finds `supabase/migrations` and `supabase/functions`, and it bundles only files inside that folder | 14 Dec 2026 |
| **M0:** phones can only read the database; every write goes through an Edge Function with the service role. M0 creates only `app_config`, `users`, `groups`, `members` and `events` (a subset of BLUEPRINT section 7), each with row-level security; the group-size and groups-per-person caps arrive with M2 | "The server owns the truth"; M0 only needs enough tables to prove the pattern and the RLS test harness | 14 Dec 2026 |
| **M0:** two test runners: vitest for pure TypeScript (rules, adapters, API, database), jest-expo for React Native screens | React Native components need the jest-expo preset; the rest runs faster and simpler under vitest | 14 Dec 2026 |
| **M0:** no navigation library yet; the five tabs (Home, Chat, Journey, Shop, Me, per 02 section 1) are a plain tab bar in `packages/ui` and each tab is one entry in `apps/mobile/src/shell/screens.tsx` | No real screen exists to navigate to; the library is chosen when the first stack screen is needed (M2) | 14 Dec 2026 |
| **M0:** the starter screen is white with the logo and the build number only, and every tab uses it; the Me tab shows three test buttons (send test crash, send test event, break this screen) in development builds only | The docs give no starter-screen wording and nothing should be invented; the buttons are how the owner proves Sentry, PostHog and the error state | 14 Dec 2026 |
| **M0:** saved screen data and the crash history use the `expo-sqlite` key-value store; fonts are Inter (four weights) and Archivo Black from `@expo-google-fonts`, one import per weight | Available in Expo Go and every build; importing the whole Inter package would add about 6 MB | 14 Dec 2026 |
| **M0:** app icon is the black square with the white wordmark from `design/brand/grumani-icon.svg`; the native splash is white with the wordmark in black with lime "gr" and full stop | Matches ARCHITECTURE-RULES 9.5 (white splash, GRUMANI logo) and the brand board | 14 Dec 2026 |
| **M0:** the shared-link spike uses the throwaway path `https://grumani.app/spike` | No real link format is written yet (it is decided in M3) | 14 Dec 2026 |
| **M0:** the weekly dependency bot ignores Expo, React Native and React major or minor jumps | TECH-COMPLIANCE 4.2: the SDK is upgraded by hand, one SDK at a time | 14 Dec 2026 |
| **M0:** development builds are started from GitHub Actions (`.github/workflows/eas-dev-build.yml`, needs the `EXPO_TOKEN` secret) | The coding sandbox cannot reach `api.expo.dev`, which the EAS command needs | 14 Dec 2026 |
| **M0:** Android compiles against SDK 37 and targets API 36 (was 36/36) | Expo SDK 58's own libraries (e.g. expo-asset) refuse to compile against 36; Play still only requires target 36 | 15 Dec 2026 |
| **M0:** the Expo build tool (eas-cli 28.3.1) is pinned in the repo and @babel/core held at 7.29.19 | 15 Dec 2026: Babel published @babel/core 7.29.20 pointing at a @babel/helpers version that does not exist, which broke every fresh install of the tool; pinning keeps builds working. Lift the hold when Babel fixes it | 15 Dec 2026 |
| **M0:** Sentry's build-time upload of crash-report files is switched off (`SENTRY_DISABLE_AUTO_UPLOAD` in eas.json) until a Sentry project and auth token exist | Without a token the upload stopped every release build; turn it back on when the Sentry keys are added | 15 Dec 2026 |
