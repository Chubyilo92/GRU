# Progress log (every chat reads this first and updates it last)

| Chat | Milestone | Status | Date done | What he can test on his phone | Open items |
|---|---|---|---|---|---|
| 1 | M0 Foundations | code done; dev builds for Android and iPhone succeeded (15 Dec); not signed off: Sentry and PostHog keys and the six spikes still open | 15 Dec 2026 | Dev build installs on both phones (it opens Expo's launcher; a preview build with the code inside comes once Sentry and PostHog keys exist) | Sentry and PostHog keys; six spikes; Supabase project before M2; grumani.app DNS before M3 |
| 2 | M1a Avatar engine: bases and the 30 days | not started | | | |
| 3 | M1b Avatar engine: clothes, items and web layers | not started | | | |
| 4 | M2 Identity and groups | not started | | | |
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
- Still open from M0 (none block M1): Sentry and PostHog projects and keys, the six spikes, Supabase project (needed before M2), grumani.app DNS (before M3).

### How a coding chat puts a build on the owner's phones (no owner needed)
The sandbox cannot reach expo.dev, but it can start the GitHub workflow "EAS phone build" and read its result:
`gh api -X POST repos/Chubyilo92/gru/actions/workflows/eas-dev-build.yml/dispatches -f ref=main -f inputs[platform]=all -f inputs[profile]=preview`
then poll `gh api repos/Chubyilo92/gru/actions/runs?per_page=1`. The run waits for Expo and fails if the build fails; its summary lists the install links. Use `preview` for owner checks (code inside, no computer needed). A new native package (e.g. Skia in M1a) needs a new build before it shows on the phones. Expo's free plan has a monthly build limit, so build only when a milestone is ready to check.
