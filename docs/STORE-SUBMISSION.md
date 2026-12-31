# Store submission pack (M7)

**Approved by the owner on 31 Dec 2026** ("I'll go with the suggestion"). Nothing here has been entered in a store. The builds and the submission wait until M8a, M8b and M9a are done (owner, 31 Dec). Words marked **draft** are new and need the owner's yes.

## Listing (both stores)
- **Name:** Grumani
- **Category:** Games (owner, 30 Dec). **Version:** 1.0.
- **Subtitle (Apple, 30 characters) / short description (Google, 80), draft:** "Can your group build a human?" (the website's approved line, shortened to fit Apple's 30).
- **Full description, draft:**

  Your Grumani is born at rock bottom. Can your group get them back on track?

  Start a group, build your Grumani together and give them a name. Then look after them for 30 days. Every day each of you gets one small job: feed, shower, brain, gym or tidy. Each is a quick game.

  Do your jobs and your Grumani gets better every day. Skip them and they slip back. Everyone can see who did theirs.

  - One Grumani for the whole group, cared for together
  - A short game a day, different for each of you
  - A group chat with your Grumani in it: text, GIFs and voice notes, wiped after 24 hours
  - Earn points and dress them and their room from the shop
  - Follow the 30 days on the Journey tab

  No ads. Free to play. Optional purchases: Premium items (£1.99) and Grumani+ (£3.99 a month, 2 Premium items a week).

  Terms: https://grumani.app/terms · Privacy: https://grumani.app/privacy

- **Keywords (Apple, 100 characters), draft:** group,friends,virtual pet,group chat,glow up,mascot,avatar,daily,streak,challenge
- **Support URL:** https://grumani.app/support · **Privacy URL:** https://grumani.app/privacy · **Deletion URL (Google):** https://grumani.app/delete-account · **Child safety URL (Google):** https://grumani.app/child-safety
- **Screenshots:** the M7 brief says store assets are ready in `design/store`, but that folder is not in the repo; they are made from the Phone check pictures after M8b, a clean Sam first (owner, 30 Dec). The grey "taps" badge must not be on them.
- **Age:** 13 and over. Apple's new age-rating questions must be answered in App Store Connect by 12 January 2027 (owner step). Answers: user-generated content yes (chat), messaging yes, in-app purchases yes; no gambling, no violence, no ads.

## Notes for the reviewers (draft)
> Grumani is played by a group of friends, so a new account has nothing to look at until friends join. To see everything at once: open the app, tap "I have a code", and enter the review code **[code set on the server just before submitting]** with any nickname. You get your own ready-made group on day 10 with four pretend members, the shop open, and messages in the chat.
> Where things are: report or block a person, or report a name: Group sheet (tap the group's name on Home), the three dots next to a member. Report a message: hold the message in Chat. Contact us and Delete account: Me, Settings. Purchases: Shop, any Premium item (Buy, or Grumani+). Restore purchases: Me, Settings.
> No sign-in is needed. Accounts are created silently on the device; "Back up my account" in Settings is optional.

## Privacy answers to enter
As in `docs/TECH-COMPLIANCE.md` ("Store privacy answers"), with these additions from M7:
- **Google Play, Data safety:** add *Personal info: Email address*, optional, only if the person types one in Contact us, deleted after 30 days. Klipy now gets a scrambled id, not the account id. Network addresses are kept 2 days against code guessing (covered by *Device or other IDs*; purpose: fraud prevention and security).
- **Apple, App Privacy:** add *Contact Info: Email Address* (optional, customer support, linked to the user), and *User Content: Customer Support*.
- A kept copy of a reported message or name: up to 30 days (both forms ask about retention only in free text; the privacy policy says it).

## Klipy production key (owner applies in Klipy's Partner Panel; text to paste, draft)
> Grumani is a mobile game (iOS and Android) where a group of friends looks after one shared character and talks in a group chat. GIF search is one of the things members can send in that chat. All calls go through our own server; the content filter is set to PG; "Powered by KLIPY" and "Search KLIPY" are shown in the GIF picker; in-feed ads are off. Expected at launch: under 1,000 monthly users, growing by invite. Screenshots of the picker with the attribution are attached.

## Owner steps, in order (when the builds are due)
1. Approve the drafts above.
2. Lawyer reads /terms, /privacy and /child-safety.
3. Mail keys (SES), then ask AWS to leave the SES sandbox (click path given when the keys are in).
4. Klipy production key.
5. Apple's age-rating answers (by 12 January 2027) and both stores' privacy forms.
6. Say go for the store builds.
