# Progress log (every chat reads this first and updates it last)

| Chat | Milestone | Status | Date done | What he can test on his phone | Open items |
|---|---|---|---|---|---|
| 1 | M0 Foundations | code done; dev builds for Android and iPhone succeeded (15 Dec); not signed off: Sentry and PostHog keys and the six spikes still open | 15 Dec 2026 | Dev build installs on both phones (it opens Expo's launcher; a preview build with the code inside comes once Sentry and PostHog keys exist) | Sentry and PostHog keys; six spikes; Supabase project before M2; grumani.app DNS before M3 |
| 2 | M1a Avatar engine: bases and the 30 days | done; all 62 base and day golden drawings pass in CI | 15 Dec 2026 | In Expo Go: Me > Sam test shows Sam for Boy and Girl at every day 0 to 30, with a neglect slider for days 7 to 30 | Owner's phone check; the Grumani dev build gets Skia at its next cloud build (use Expo Go until then); the "neither" base has no golden drawing yet (M1a covers boy and girl) |
| 3 | M1b Avatar engine: clothes, items and web layers | done; all 216 golden drawings pass in CI (62 days and 154 items) | 15 Dec 2026 | Preview build: Me > Item test shows all 65 items (32 marked Premium) on Boy and Girl, day 30 or day 7; Me > Sam test as before (now with the standard smell lines) | Owner's phone check; the "neither" base still has no golden drawing and no web layers; the layer pictures are made at the M3 web deploy |
| 4 | M2 Identity and groups | code done, tests pass (server: two phones create and join one group; deletion removes a test person's data; member and group state machines; RLS) | 15 Dec 2026 | Preview build: create a group on one phone, join it with the code on the other | Supabase deploy secrets in GitHub; Google sign-in screen published after M3 privacy page; Turnstile keys at M3 |
| 5 | M3 Build, reveal and share (app and web) | not started | | | |
| 6 | M4a Care loop: rules and server | not started | | | |
| 7 | M4b Care loop: jobs, mini-games and Home | not started | | | |
| 8 | M5 Economy and purchases | not started | | | |
| 9 | M6a Notifications, chat and GIFs | not started | | | |
| 10 | M6b Room and group vote | not started | | | |
| 11 | M7 Safety, legal and store launch | not started | | | |

## Store dates to watch
- Apple: minimum Xcode/SDK rises each April. Checked 14 Dec 2026: Xcode 26 / iOS 26 SDK since 28 Apr 2026; minimum target iOS 13 since 9 Sep 2026. An iOS 27 SDK rule for April 2027 is only reported by a news site, not Apple: re-check at M7.
- Google: target API rises each 31 August. API 36 is required now (since 31 Aug 2026); the app already targets 36. Closed test rule does not apply (organization account).
- Expo: upgrade within 8 weeks of each new SDK. App is on SDK 58 (React Native 0.88); SDK 59 is on the `next` tag, not stable.

## Notes from chats

### M0 Foundations (14 Dec 2026)
**Done and proven here:** monorepo and layers; boundary check (fails on all 10 planted bad imports); config, mocked clock, adapter fakes, journey seam; Supabase migration, row-level-security tests, /v1 health route and shared schema; Sentry and PostHog adapters (fail open); no-blank-screens base with chaos test (every tab, 5 failure modes); CI workflow and weekly dependency bot. Full run: lint, typecheck, boundary, 47 node tests, 75 app tests, all green. Android and iOS bundles build; Android prebuild shows target API 36.
**Not done, because it cannot be done from the coding sandbox:** EAS project and first dev build (the sandbox blocks api.expo.dev), the real GitHub Actions run, Sentry and PostHog receiving the test crash and event, Supabase deploy, and all six spikes (Apple and Google sign-in, push, RevenueCat sandbox, Skia golden picture, shared link, Klipy). M0 is not "done" until these pass or have a logged fallback.
**Owner steps (one sitting):** see the final message of the M0 chat; they are Expo and EAS login, Apple and Google access to EAS, Sentry and PostHog (EU) keys into EAS secrets, Supabase project secrets in GitHub, grumani.app DNS and mailbox.
**Phone check once the dev build is installed:** open the app, go to Me, tap "Send test crash" (shows in Sentry), "Send test event" (shows in PostHog), "Break this screen" (shows "Something went wrong." with the tab bar still working and a Try again button).

### M0 update (15 Dec 2026)
- Expo project `@chubyilo92/grumani` linked. Android dev build: succeeded after compile SDK raised to 37 (Expo 58 needs it; target stays 36). iPhone dev build: succeeded; Apple signing certificate and ad hoc profile are stored on Expo (two iPhones registered), so iPhone builds can now be started from GitHub Actions without the owner.
- Owner ran the one-time iPhone setup on Windows without Git (`EAS_NO_VCS=1`, `EAS_PROJECT_ROOT` set to the repo root, `npx.cmd eas-cli build`). Expo login is through the browser (GitHub sign-in, no password).
- `.easignore` keeps the build upload small (8 MB). The dev-build workflow defaults to Android; choose "all" now that iPhone credentials exist.
- Still open from M0 (none block M1): Sentry and PostHog projects and keys, the six spikes, grumani.app DNS (before M3). Supabase project made 15 Dec (grumani, London, ref erjpscoucymdpqzhqiwk).
- M2 notes: backend deploys with the "Deploy backend (Supabase)" workflow (needs GitHub secrets SUPABASE_ACCESS_TOKEN, APPLE_PRIVATE_KEY, GOOGLE_CLIENT_SECRET; iPhone builds also ASC_PRIVATE_KEY). Public IDs are in `backend/project.json`. The Apple Sign in with Apple and Declared Age Range capabilities were switched on for app.grumani, so EAS makes new provisioning profiles through the App Store Connect key. Supabase log explorer showed nothing on 15 Dec; re-check logs work before M3.

### M1a Avatar engine: bases and the 30 days (15 Dec 2026)
**Done and proven here:** `packages/avatar` is a line-by-line TypeScript port of `design/renderer/` (gen, studio, studio2, base tones, facekit, hairkit with all 42 hair styles, recovery, and outfit's body, head, glow-up, neglect, item grime, tops, bottoms and shoes), including Python's own rounding, number formatting and random generator. `renderSamSvg(base, day, look)` gives the SVG for the server and web; `@grumani/avatar/skia` gives `SamCanvas` for the phone (react-native-skia 2.14.0).
**Proof:** all 62 base and day entries of `design/golden/manifest.json` pass the resvg pixel comparison (and are identical as text); the Skia-prepared version passes at full and half size; Skia's own SVG module (`golden/skia_check.py`, skia-python 144) matches the golden within 0.24% of pixels; day 6 and day 7 are the same height. Full run: lint, typecheck, boundary (and self-test), 251 node tests (204 of them for the avatar) + 154 to-do item drawings, 80 app tests, all green; Android and iPhone bundles build. Screenshots of the test screen were taken from a web build of the same screen.
**Found and fixed on the way:** Skia's SVG module draws gradient or blurred ellipses black (a Skia bug, also in react-native-skia's own Skia source), and draws an SVG at its written size whatever the canvas (Sam came out cropped). Both handled in `packages/avatar/src/skiaSvg.ts`; see DECISIONS.
**For M1b:** the 154 item drawings show as "to do" in `packages/avatar/golden/golden.test.ts`; `dress()` throws "drawn from M1b on" for hats, accessories, premium items, colours, poses and mood faces. Tops, bottoms and shoes from `outfit.py` are already ported (premium ones are not).
**Phone check (Expo Go):** see the end of the M1a chat. Use Expo Go, not the Grumani dev build: the installed dev build was made before Skia was added.

### How a coding chat puts a build on the owner's phones (no owner needed)
The sandbox cannot reach expo.dev, but it can start the GitHub workflow "EAS phone build" and read its result:
`gh api -X POST repos/Chubyilo92/gru/actions/workflows/eas-dev-build.yml/dispatches -f ref=main -f inputs[platform]=all -f inputs[profile]=preview`
then poll `gh api repos/Chubyilo92/gru/actions/runs?per_page=1`. The run waits for Expo and fails if the build fails; its summary lists the install links. Use `preview` for owner checks (code inside, no computer needed). A new native package (e.g. Skia in M1a) needs a new build before it shows on the phones. Expo's free plan has a monthly build limit, so build only when a milestone is ready to check.
- 15 Dec 15:54: first preview build for both phones started from a coding chat with no owner help, and both succeeded. The pipeline is proven end to end. (Fixes on the way: eas-cli pinned because of a broken Babel release; Sentry upload off until its keys exist.)

### M1a follow-up (15 Dec 2026)
Owner asked for standard smell lines and a recovery that only ever gets better. Done in `design/renderer` first (golden files and path pictures remade), then the port: smell 6 to 0 by day 6, flies 10 to 0, no flies, smell or stains on days 7 to 9, acne and face stubble keep counting down to day 10, tummy lines visible from day 0. All 62 day goldens pass; a new test checks no mark goes back up. Seen on the next phone build (after M1b).

### M1b Avatar engine: clothes, items and web layers (15 Dec 2026)
**Done and proven here:** every top, bottom, shoe, hat (faith headwear included) and accessory, the 22 new premium pieces (32 Premium items in all), the clash rule, the chubby-day shoulder and neck widths, item colours, all ported line by line (`packages/avatar/src/engine/premium.ts`, `extras.ts`, `colours.ts`, `outfit.ts`). One drawing API, `renderSam(state)`, used by the phone, the web export and the fallbacks. Layer marks cut the same drawing into web layers (`src/webLayers.ts` is the catalogue); `npm run pictures -w @grumani/avatar` makes the layers, the website's two pictures and the 62 bundled fallback pictures, and fails on the speed budget.
**Proof:** all 216 entries of `design/golden/manifest.json` pass the pixel comparison and are identical to the Python as text; the Skia-prepared version of every item passes too. Layer tests: each layer depends only on its listed choices; stacks equal the whole drawing (0.000% pixels differ). Clipping test: all 65 items on both bases, day 30 and day 7, clear of the frame. Fallback test: a Skia failure or an unknown item shows the flat picture. Full export: 4,964 layer pictures, 22.9 MB, 291 s; a whole Sam stack 40 to 105 KB; website pair 99 KB. Full run: lint, typecheck, boundary (and self-test), 875 node tests, 87 app tests, all green; Android and iPhone bundles build.
**Open:** the "neither" base (no golden drawing yet, so no layers); poses and mood faces (not in this brief); days 0 to 2: the wild hair tips touch the frame sides, as in the golden art.
**Must be seen on the next phone build (owner asked, 15 Dec):** the Item test screen marks all 32 Premium items (the 15 Dec builds mark only 22; fixed in code after they were made). The next chat that makes a phone build must tell the owner to check this.
**Phone check (preview build):** see the end of the M1b chat. Preview builds of 15 Dec: Android https://expo.dev/accounts/chubyilo92/projects/grumani/builds/5188b90b-9d9f-4e95-aa0d-a840f61acba2 and iPhone https://expo.dev/accounts/chubyilo92/projects/grumani/builds/c8b375e0-144f-41bb-94a8-84152c6267fa .
**Found on the way:** the first iPhone build failed installing packages because of sharp (a native WebP encoder for the export script); replaced by a WebAssembly encoder and rebuilt (iPhone only, to save a build). New free workflow "EAS build details" reads a build's error from GitHub, since coding chats cannot open expo.dev: `gh api -X POST repos/Chubyilo92/gru/actions/workflows/eas-build-info.yml/dispatches -f ref=main -f inputs[build_id]=<id>`.
