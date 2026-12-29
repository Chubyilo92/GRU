# Grumani: instructions for the coding session

You are building Grumani for a solo owner who is **not a developer**. He designs and decides; you write all the code. He works on a **Windows PC with no Mac**. Everything must be buildable and testable from there (Expo Go for most work, an EAS cloud build when a feature needs one, never Xcode).

## What to read, in this order
1. `GRUMANI.md`: the rules. **Single source of truth** for every number and behaviour.
2. `01-WEB-AND-ONBOARDING.md`: every web and onboarding screen, written out.
3. `02-SCREENS-AND-NAVIGATION.md`: where every feature, setting and edge case lives, plus the navigation rule (section 8b).
4. `BLUEPRINT.md`: how to organise the code (modules, state machines, tables, build order).
5. `docs/BUILD-GUIDE.md` and your milestone brief in `docs/build/`; also `docs/ARCHITECTURE-RULES.md` (layers, sealed features, adapters, the Youmani seam), `docs/TECH-COMPLIANCE.md` (store technical rules) and `docs/PROGRESS.md` (read first, update last). One chat per milestone.
6. `design/screens/*.png`: the look of every screen. Build to these pictures. `design/tokens.json`: the only colours and fonts.

If two files disagree, the order above wins, and you fix the weaker file in the same commit and tell the owner.

## Non-negotiables
- **Do not invent.** If the docs and pictures do not answer something, take the simplest default, write it in `docs/DECISIONS.md` (one line: what, why, date) and mention it in your summary. **Never add a feature.** The owner has said many times: no new features, keep it manageable, no limits he did not ask for.
- **Copy text exactly** as written in the docs and shown in the pictures.
- **The server owns the truth** (day, needs, points, votes). Phones only show and ask. Rules live in `packages/core` as pure code with tests; no number is hard-coded (everything in `packages/config`).
- **Look:** black #111111 buttons, white screens, lime only as a small accent, neutral greys, Inter for text, Archivo Black for the logo and big titles only. No purple, no gradients in the UI, no sparkle emoji, no decorative emoji in buttons or labels, thin line icons.
- **Navigation rule** (02 section 8b) applies to every screen: full pages have a back arrow top left; information sheets have a close top right; decision sheets have Cancel or "Not now"; mini-games have a close top left that asks "Leave the game?"; the promise has no skip; reveal, day-complete and reward are forward only; Home banners have a close that hides them for 7 days.
- **Home layout:** the room fills only the top half of the screen (up to the ceiling), with the Today card and the jobs list with names underneath (`design/screens/Grumani-home.png`). Never draw the room full screen. Banners, bars and sheets are laid over this same Home.
- **Mockups and screenshots show Sam**, never other people. People in lists are a grey circle with the first letter of the nickname.
- Chat is text, emoji, GIFs (Klipy, rated PG at most, "Powered by KLIPY" shown) and voice notes recorded in the app (owner, 25 Dec); never photos, uploads or links. Messages and vote cards are wiped 24 hours after sending. Votes close after 8 hours at most.
- No ads, no random rewards, no spins or mystery boxes. Every reward shows points the person actually earned.

## How to work with the owner
- **Do everything you can yourself; ask him only for what you truly cannot do** (the owner's standing rule, 14 Dec). Before asking him to check anything, check it yourself: run the tests, run the app in an Android emulator or the web build, take screenshots, compare them to `design/screens/*.png`, use the mocked clock to play a day, a neglect and a recovery, read the logs, and fix what fails. A milestone is handed to him only when you have already passed its "Done when" yourself and can show the proof (test output, screenshots).
- **Phone check (Android emulator and iPhone simulator, on GitHub, free):** the workflow `Phone check` (`.github/workflows/emulator-check.yml`) builds the app on GitHub's machines (no Expo build used), runs every Maestro journey in `apps/mobile/e2e/` on an Android emulator and an iPhone simulator, and saves a screenshot of each step to the branches `phone-check-screens` and `phone-check-screens-ios` (read them with `git fetch origin phone-check-screens`). It runs on every pull request that touches the app. The compiled app is kept between runs while nothing native changes (only this run's JavaScript is put into it), so a run takes minutes; before handing a milestone over, run it by hand with **full_build** so the sign-off is on a fresh build. While fixing one journey, run it by hand with **journey** set to that file's name so only that one plays (minutes, not half an hour); run all of them once at the end, and the fresh build once, last. Hand over on the tests and Android; the iPhone run may finish behind (owner, 19 Dec). Every milestone adds a journey for what it built (e.g. M3: claim parts, vote a name, reveal), keeps the older journeys passing, and looks at the screenshots before handing over. Use `testID`s for every button and field so journeys can find them.
- **Expo builds are scarce (30 a month, iOS counts double; the owner's rule, 17 Dec):** never build to test. Test on the Phone check first; JavaScript-only changes reach the phones by an over-the-air update (`EAS update` workflow) after the owner has seen screenshots and said go. Start a new Expo build only when native code changed, with all pending native changes batched into it.
- **What only he can do (the full list):** type passwords, 2FA codes and payment details; accept store agreements; anything that needs a real iPhone (Sign in with Apple, iPhone push, the sandbox purchase, a shared link opening the app); and approving designs, wording and anything that spends money. Anything else is yours. Never ask him to "have a look" at something you can look at.
- **When you do need him, batch it:** one message with every step and the exact click path, not one request at a time, so he can do it all in one short sitting.
- He only does account steps (Expo, Apple, Google, Supabase, AWS, domain, support email) and pastes keys where you tell him. Give him the exact click-by-click steps and the exact file or setting to paste into. Never ask him to read or edit code.
- Ask **at most one short question at a time**, and always with your suggested answer. If it is not blocking, decide, log it in `docs/DECISIONS.md` and keep going.
- Work in small steps. Every milestone ends with something he can open on his phone (QR code in Expo Go). Tell him how to open it and what to tap to check it.
- Time is testable: the server clock must be mockable so a day, a neglect and a recovery can be tested in seconds.
- Commit small, with a plain-English message. Never commit secrets (`.env`). Never delete or rewrite anything in `design/`.

## Never again (the owner corrected these; each has a test, keep it passing in every version)
- **The app opens on the Grumani the person was looking at last**, also after it was fully closed. Never on the first of the list, and no other one may flash by. (24 Dec; `m4b.test.tsx`.)
- **No limit on outfit changes a day**, and no line that says so. (24 Dec; `economy.server.test.ts`, `m5.test.tsx`.)
- **The shop shows other items every day, different per person, and says "New items every 24h" on the Shop's pages, never in the Wardrobe.** (24 Dec; `economy.test.ts`, `m5.test.tsx`.)
- **Dots sit on the tab they are about**: Home while your job is not done, Shop until today's items were looked at. Never next to Sam's name at the top. (24 Dec; `m4b.test.tsx`.)
- **No goodbye after a game or a finished day** ("All done. See you tomorrow" is banned). There is always one next step: caress, then shop if it is open, then chat (alone: invite). Same plain words every day. (25 Dec; 02 section 3.1; `today.test.tsx`, `m4b.test.tsx`.)
- **Every game explains itself before the first go**, and nothing moves or counts before the player taps. (24 Dec; `m4b.test.tsx`, `throws.test.tsx`.)
- **In the gym he always holds the weights**, hanging at his sides between lifts, never appearing only when he lifts. (25 Dec; `packages/avatar/golden/fit.test.ts`.)
- **In the gym, what you see is what counts, and every tap is a curl.** The tap and the marker run together on the drawing thread; the marker stops where the tap was judged and waits for its mark: touching the green is good, outside is a miss. Never judge a tap from the app's own clock. (26 Dec; `throws.test.tsx`.)
- **He stands on the floor in every game**, on every day and phone size; his feet never show against the wall, also on the how-to-play card and the reward. (26 Dec; `scene.ts` `standing`, `throws.test.tsx`.)
- **Test games with everything moving.** The Phone check stands still, so it cannot see timing or movement faults: any change to the gym is also played and filmed by pushing a branch `gym-play-*` (`gym-play.yml`; film on branch `gym-play-film`), and the film is looked at. (26 Dec.)
- **Android's back button goes to the previous screen or tab; it leaves the app only from Home with nothing left to go back to.** Every new page, tab and full-screen moment uses `usePhoneBack` (`apps/mobile/src/shared/phoneBack.ts`) and is added to the journey. (26 Dec; `phoneBack.test.tsx`, `m4b.test.tsx`, `e2e/m5-back-button.yaml`.)
- **A game played with no connection is finished on the phone at once** and can never be played again and again; it is saved before it is sent and kept until the server has it, also when the app is closed or the server is in trouble. Whatever the person does offline goes through `apps/mobile/src/shared/waiting.ts`. (27 Dec; `waiting.test.tsx`, `m4b.test.tsx`, `e2e/m5-offline.yaml`.)
- **A sleeping Sam says nothing.** While the card says "Sam's asleep" (4am to 7am) or he fell asleep with everyone away, he stands still and his bubble says only "…", also when tapped; never one of his mood lines. (29 Dec; `apps/mobile/src/shared/samNow.test.tsx`, `e2e/m6b-asleep-morning.yaml`.)
- **Clothes fit in every combination and arms bend like arms.** (24 Dec; `packages/avatar/golden/fit.test.ts`.)

## The one hard part: drawing Sam
The art is drawn by Python code in `design/renderer/` (SVG). The app and the web page need the same drawings in TypeScript. **Port it, do not redraw it.** `design/golden/` holds 216 reference SVGs (both bases, days 0 to 30, every top, bottom, shoe, hat and accessory) with `manifest.json`. The port is correct when each of its drawings renders to the same pixels as the matching golden file (a script in `packages/avatar` compares them and fails the build if not). See M1 in `docs/BUILD-GUIDE.md`.
