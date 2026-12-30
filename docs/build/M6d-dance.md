# M6d: Sam dances after each completed job (owner's ask, 29 Dec; built 30 Dec, not live)

**The owner's words (29 Dec):** "Can you make him dance once all jobs are done? I DON'T MEAN ROBOTIC DANCING, I mean copy a good hip hop dancer and make him dance in code. Hit these moves from this video" (TikTok: https://vm.tiktok.com/ZN8bj1xyX/).

**Owner, 29 Dec (later):** "I want real movements, not just text. I want him to replicate one of the moves for each completed job." So: one move plays each time a job is completed (not one long dance at the end of the day).

**Nothing is decided yet beyond that.** Where he dances (Home after Day complete, or inside it), for how long and with which sound are for the owner, from films: show two or three short films and wait for his pick before anything goes into the app (his standing rule for looks).

## The moves in the video (watched 29 Dec; a cartoon dance edit, about 125 to 130 beats a minute, bouncy)
Only the moves are copied, never the characters.
1. **Bounce and fist pump:** feet shoulder-width, a deep springy knee bend on every beat, body leaning a little forward and swaying left and right; fists at chest height pumping up and down in turn, hands opening wide on the accents. About 8 beats.
2. **Low walk and point:** bent forward at the waist, slow heavy steps, weight rocking side to side, hands low by the thighs; ends with one arm thrown out, pointing at the camera. About 8 beats.
3. **Hitchhiker:** upright, small side steps; both thumbs out, pointing over one shoulder then the other, then both thumbs tap the chest. About 8 beats.
4. **Finish:** feet planted, knees lock, both hands snap up into finger guns across the eyes and hold.

## What the engine has today
Sam's movement swaps whole pictures of a few named poses and moves them (`apps/mobile/src/shared/samLive.tsx`; poses in `packages/avatar/src/engine/poses.ts`: idle, wave, eat, shower, quiz, gym, tidy, reveal, celebrate, slump). A dance needs new poses (knees bent, arms at new angles, thumbs, pointing) drawn by the same engine, played to the beat. The "Never again" rules apply: arms bend like arms, clothes fit in every combination, he stands on the floor, and anything that moves is filmed and the film looked at (the Phone check stands still).

## Done when
The owner has picked a film; the dance plays where he chose; the fit tests and every older journey pass; a film of the real app is shown to him before it goes live.

## Trial, 29 Dec (nothing kept in the app)
A first try at filming the moves with the engine as it is failed: from day 7 on, the arms can only be drawn in the five ready-made positions (celebrate, gym, rinse, tidy, wave); other arm angles are ignored, because each position has its own sleeve fitting (`FITTED_POSES` in `packages/avatar/src/engine/outfit.ts`). Days 0 to 6 take free hand positions (`Pose` in `studio2.ts`). The legs do not bend on either engine. So the work is: (1) new arm positions with their sleeve fitting on the day-7 engine and the matching hand positions on the day-0-to-6 engine, kept by the fit tests; (2) the bounce, sway and lean done by moving the whole picture, as the breathing is; (3) a decision with the owner on knees: without bending legs the "deep bounce" is a body dip, and the "low walk" becomes a lean and a point.

## Decided by the owner, 29 Dec (late)
- **Legs stay straight for now.** The bounce is a dip of the whole body; arms, head and lean do the moves. Films first; bending knees is only looked at if the films are not good enough.
- **Which move after which job:** feed: bounce and fist pump. Shower: hitchhiker thumbs. Gym: low lean and point at the camera. Quiz: finger-guns freeze. Tidy: one of the four at random.
- **Built in its own chat.**

## Built, 30 Dec (see `docs/PROGRESS.md` and `docs/DECISIONS.md`)
The owner picked from the films and asked that Sam be happy and thank the person for a minute after their job. Where: Home, after the reward. Length: about 10 seconds each, starting at once (owner, 30 Dec). Sound: none. Films of the real app: branch `dance-play-film`.

## Kickoff prompt
Open a new Claude Code chat on the repo Chubyilo92/gru and paste:

> You are building Grumani milestone M6d: Sam does a dance move after each completed job. Read `CLAUDE.md`, then `docs/build/M6d-dance.md`, then everything it needs from `packages/avatar` and `apps/mobile/src/shared/samLive.tsx`. Do exactly that brief, no new features. First make short films of the four moves on Sam (day 3 and day 12, boy and girl) with the real drawing engine and show them to me; wait for my pick before anything goes into the app. Put the decisions I need to make first in every message, with the issues, and keep the rest short. Show me a film of the real app before anything goes live. When done, update `docs/PROGRESS.md` and `docs/DECISIONS.md`, commit and push.
