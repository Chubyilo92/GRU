# Technical compliance: the stack and the store rules

Purpose: the app must never be rejected, delisted or blocked because of old technology, a missing technical requirement, a sign-in rule or hosting. This file fixes the tech choices and lists the store requirements that are technical. It does not cover moral or grey areas.

**Checked 14 December 2026** against the live Expo, Apple, Google, Klipy, Sentry and RevenueCat pages. Store rules change every year, so **each build chat re-checks its own rows (marked "re-check") with a web search before it builds**, and fixes this file if something moved.

## 1. The stack (fixed choices)
| Part | Choice | Why and rules |
|---|---|---|
| App | Expo (React Native) with TypeScript, **the newest stable Expo SDK when M0 starts** (never older than SDK 55). **M0 used SDK 58** (released 15 Oct 2026, React Native 0.88, React 19.3) | Run `npx create-expo-app@latest`. SDK 54 was the last with the Old Architecture; from React Native 0.82 the **New Architecture** cannot be turned off. Reanimated 4 and FlashList 4 support only the New Architecture. |
| Libraries | Add a library only if it supports the New Architecture, is a current version, and was updated in the last 12 months | Never use deprecated packages (for example `sentry-expo`; the old `expo-file-system` API now lives at `expo-file-system/legacy`). |
| Native config | Only through Expo config plugins and `app.json`. **Never hand-edit the `ios/` or `android/` folders.** | Keeps upgrades safe: the native projects are regenerated each build. |
| Test builds | Expo Go at first, an **EAS development build** from the end of M0 | Purchases, widgets and push need a development build; Expo Go cannot run them. EAS builds in the cloud, no Mac needed. |
| Drawing Sam | react-native-skia, ported from `design/renderer/` (see `design/golden/`) | One drawing path. **M1a:** `@shopify/react-native-skia` 2.14.0 (the SDK 58 version, released 1 Oct 2026, New Architecture, included in Expo Go). Skia's SVG module mis-draws `<ellipse>`; `packages/avatar/src/skiaSvg.ts` writes ellipses as paths. When Skia is upgraded, run `packages/avatar/golden/skia_check.py`. |
| Backend | Supabase Pro: Postgres with row-level security, Edge Functions (TypeScript), scheduled jobs, Realtime | Server owns the truth. Migrations are additive (see ARCHITECTURE-RULES). |
| Purchases | **RevenueCat** (`react-native-purchases`) plus a webhook into our database | Handles receipt checks, restore, renewals, refunds for both stores. A Premium item is one **consumable** product (`grumani_premium_item`) that our server turns into an item kept forever; Grumani+ (`grumani_plus_monthly`) is an auto-renewing subscription (docs/DECISIONS.md, 22 Dec). Needs a real build for real purchases (Expo Go cannot). *(M5, 22 Dec 2026: 11.1.1 is installed, with Google Play Billing 9.)* |
| Push | `expo-notifications` through Expo's push service | Android needs Firebase Cloud Messaging credentials (the owner makes a free Firebase project in M6a, step by step). |
| Analytics | **PostHog**, EU cloud, through our adapter | Autocapture off, session recording off, no advertising ID, no tracking prompt, never chat content. Events listed in `docs/build/M6b.md`. |
| Crash reports | **Sentry** (`@sentry/react-native` with its Expo plugin) through our adapter | `sendDefaultPii` stays false (its default), replay off, no names or chat text in any report, source maps uploaded by EAS. Add Sentry's privacy manifest entries. Also catches the server's failed jobs. |
| GIFs | **Klipy** API through our own Edge Function (the key never ships in the app) | Google shut the Tenor API on 30 June 2026, so Tenor is not an option. Klipy needs "Powered by KLIPY" shown where used, one key per section per platform, and an upgrade from the rate-limited beta key to a production key before launch. Search is forced to rating **pg** (a config value). A message stores only the GIF id and a small picture address. |
| Email | AWS SES from info@grumani.app (domain verified with SPF and DKIM; leave the SES sandbox before launch) | Sends "Contact us" mail, serious-case alerts and job-failure alerts. |
| Widgets | `expo-widgets` (stable for iOS since SDK 56; Android supported in newer SDKs) | No hand-written Swift or Kotlin. Needs a development build. Re-check at M6b. |
| Web | Static pages on S3 plus CloudFront (grumani.app) | Must be public, HTTPS, no login: start page, privacy policy, terms, child safety, support, **account and data deletion request page**, store verification files (`apple-app-site-association`, `assetlinks.json`). |
| Sign-in | **None to start** (invisible account). Optional backup with **Sign in with Apple** and **Google** | No passwords anywhere. See section 3. |

## 2. Apple App Store (technical rules)
- **Xcode 26 and the iOS 26 SDK** are required for every upload since 28 April 2026. Expo SDK 54 or 55 and newer build with Xcode 26 by default on EAS. Re-check the EAS image in `eas.json` at M0 and M7. *(Re-checked at M0, 14 Dec 2026: still Xcode 26 and the iOS 26 SDK per Apple's "Upcoming requirements" page. `eas.json` uses `"image": "latest"`. A news site also claimed an iOS 27 SDK rule from April 2027, but Apple's own page lists no 2027 date, so treat that as unconfirmed and look again at M7.)* *(Re-checked at M4a, 18 Dec 2026: Apple has now confirmed it on its own submissions page: from April 2027 uploads must be built with the iOS 27 SDK (Xcode 27) and target iOS 15 or later. The app already targets iOS 15.1; the Xcode 27 build image is an Expo SDK upgrade to plan before April, checked again at M7.)*
- **Minimum iOS target:** since 9 September 2026 apps uploaded to App Store Connect must target **iOS 13 or later** (Apple "Upcoming requirements", checked 14 Dec 2026). React Native 0.88 itself needs iOS 15.1 or newer, so the app already meets it.
- **Privacy manifests and "required reason" APIs:** every SDK that touches those APIs needs a privacy manifest and approved reasons, or the upload is rejected. Expo, Sentry (its docs say to add the manifest), RevenueCat and PostHog supply them; the build chat checks the build output for warnings.
- **Age rating:** Apple's updated age-rating questions must be answered in App Store Connect. Answer them truthfully for chat, user-generated content and GIFs (the app is 13+).
- **Account deletion** inside the app is required, and when the account used Sign in with Apple the Apple token must be revoked at deletion. *(Re-checked at M2, 15 Dec 2026: still Apple 5.1.1(v); revoke through Apple's REST `/auth/revoke`; deletion must go ahead even with no token. Since January 2026 a Services ID also needs a server-to-server notification address: `/v1/apple/notifications` handles account-delete and consent-revoked. Google Play: in-app deletion plus a web page where deletion can be requested without reinstalling: grumani.app/delete-account.)* Re-check at M7.
- **Sign-in rules:** because Google sign-in is offered, Sign in with Apple must be offered too (it is). Nothing forces a sign-in before use. Re-check at M7.
- **User-generated content:** a report path, a block path, a way to filter or remove objectionable content and published contact details (info@grumani.app). Covered by report, block, the Klipy rating filter, the hourly review and the support email. **Open question for the owner: see the end of this file.**
- **In-app purchases:** a visible Restore purchases button (drawn), the price and renewal wording on the Grumani+ sheet with links to the Terms and Privacy Policy. *(Re-checked at M5, 22 Dec 2026, Apple guideline 3.1.2: the sheet must name the subscription, its length and what you get, show the full renewal price as the most prominent price, and have Restore plus working Terms and Privacy links; the same two links must also be in the App Store listing, which is M7's.)*
- **No tracking:** no advertising SDKs and no cross-app tracking, so no tracking-permission prompt. Privacy labels must list exactly what Sentry, PostHog, RevenueCat and Klipy collect.
- **Metadata:** privacy policy URL, support URL, review notes with a way in (a seeded demo group), screenshots at current sizes. Re-check at M7.

## 3. Google Play (technical rules)
- **Target Android 16 (API level 36) or higher:** required for new apps and updates since 31 August 2026. Set `compileSdkVersion` and `targetSdkVersion` to 36 through `expo-build-properties` if the SDK default is lower. Android edge-to-edge is on by default, so layouts must respect system bars. *(Re-checked at M0, 14 Dec 2026 on Google's Play Console help page: API 36 for new apps and updates since 31 Aug 2026; the extension to 1 Nov 2026 has passed. `apps/mobile/app.json` sets `compileSdkVersion` and `targetSdkVersion` to 36 through `expo-build-properties`; a local prebuild confirmed both in `gradle.properties`.)* *(Re-checked at M4a, 18 Dec 2026: still API 36 today. Google has announced the next step: new apps and updates must target Android 17 (API 37) by August 2027, and foldable screenshots become a listing requirement from April 2027. Both are for M7 and the yearly calendar.)*
- **Closed testing before launch:** a personal developer account created after 13 November 2023 must run a closed test with at least 12 testers opted in continuously for 14 days before it can apply for production. Organization accounts are exempt. **The owner confirmed (14 Dec) that the account is an organization account, so this rule does not apply** and no closed test is needed. Re-check Play's current rules at M7 in case that changed.
- **Data safety form** including the data-deletion questions, a **web link where a person can request account and data deletion** (our deletion page on grumani.app) **and** an in-app deletion path. Both are required for apps that let people create accounts, and invisible accounts count.
- **Content rating** questionnaire completed (unrated apps are not allowed).
- **Billing:** through RevenueCat, which keeps the Play Billing Library current. *(Re-checked at M5, 22 Dec 2026: new apps and updates need Play Billing Library 8 or newer since 31 Aug 2026; version 8 is accepted until 31 Aug 2027 and version 9 until 31 Aug 2028. Ours is 9.)*
- **Push permission** (Android 13 and up) asked in context, FCM credentials uploaded to Expo.
- Complete any **developer verification** step Play Console asks for.

## 4. Never ship obsolete tech
1. Dependabot or Renovate opens a weekly update pull request; CI (tests, golden drawings, the boundary check) must be green before it is merged.
2. Upgrade the Expo SDK within 8 weeks of each new release, one SDK at a time (never an SDK upgrade and a library overhaul together).
3. Yearly store dates go on the calendar in `docs/PROGRESS.md`: Apple's SDK minimum (April), Google's target API (31 August), Google's closed-test and policy updates.
4. Every adapter in `packages/adapters` has a "version and last checked" comment, updated whenever a store or vendor rule is re-checked.
5. Secrets live only in EAS secrets, Supabase secrets and the owner's password manager, never in git.

## 4b. US app store age laws (launch is worldwide)
Texas enforces its law since 4 June 2026; California (AB 1043, the OS age signal) and Alabama start 1 January 2027; Utah moved to 6 May 2027; Louisiana re-enacted for 1 July 2027. *(Re-checked at M2, 15 Dec 2026, by web search.)* The adapter reads Apple Declared Age Range (`expo-age-range` 58, entitlement `com.apple.developer.declared-age-range`) and Google Play Age Signals; under 13 shows the too-young line and no buttons. Apps must read the store's age category and ask for a parent's consent before a significant change where the law requires it. Built in M2 as one adapter. Re-check at M7.

## 5. Filtering decision (14 Dec)
The owner decided: no name or message word filter, as WhatsApp does. GIFs are limited to rating pg, and report, block and the hourly review stay. **Risk, stated plainly:** Apple's rule for user-generated content mentions a filtering method, so a reviewer could ask for one. Names are also report-only. If a reviewer asks, the answer is a small block-word check on the three names, added then through the moderation service. Not built now.

## M4a (18 Dec 2026)
No row in this file is marked for M4a (it is server rules only: no new library, no native change, no store-facing screen). The yearly Apple and Google rows were re-checked anyway and updated above.

## M4b (19 Dec 2026)
No row in this file is marked for M4b. M4b adds no native package: sounds use `expo-audio` and vibration `expo-haptics`, both already in the app since M0 (SDK 58 versions, New Architecture, included in Expo Go), so its screens reach the phones by an over-the-air update. Checked by web search on 19 Dec:
- **Sounds follow the silent switch** (GRUMANI section 9): `expo-audio`'s `playsInSilentMode` is left at its default (off), so on iPhone the ring/silent switch mutes them. Nothing to change.
- **Vibration on Android:** `expo-haptics` adds the `VIBRATE` permission itself (already in the built apps); no new permission prompt.
- **Apple, new and due before M7:** App Store Connect has new **age rating content descriptors** (from 16 Nov 2026); every app must have them answered by **12 January 2027**, or updates cannot be submitted. Owner step in App Store Connect (answer truthfully for chat, user content and GIFs, as in section 2). Apple's April 2027 iOS 27 SDK rule is unchanged (see section 2).

## Sources checked 14 Dec 2026
Expo New Architecture guide and SDK 55 to 58 changelogs (SDK 58 re-checked at M0); Apple's "Upcoming requirements" page (re-checked at M0); Google Play target-API and 12-tester help pages; Google Play account-deletion policy page; Apple "Upcoming requirements" and the Expo App Store Connect SDK 26 post; Tenor shutdown reports and the Klipy developer docs; Sentry's Expo guide; RevenueCat's Expo guide; Expo Widgets docs.

## GIF provider and fallback (decided 14 Dec)
GIFs come from **Klipy** (free API, rating filter pg, attribution shown in the GIF sheet only, in-feed ads off). Klipy replaces GIPHY (paid production key). Tenor is shut. **Backup plan:** a `gifs_enabled` switch in `app_config` (server side) hides the GIF button everywhere. If Klipy refuses a production key, or is down for good, the app launches with text and emoji only, with no update needed. Chat must never depend on GIFs. Klipy rules are re-checked in M6a and M7.
