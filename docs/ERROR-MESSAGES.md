# Error and "why isn't this working" messages (approved 14 Dec)

Where Doc 1 or Doc 2 already wrote a message, their wording is used here.

Rules for every message here
1. Say **why** in plain words and **what to do**. One button at most (plus Cancel where it is a decision).
2. Say whose fault it is: if it is ours, say "That's on us." If it is the phone or the network, say what to check. Never blame the person.
3. Never show codes, stack traces or the word "error". Never block Home or Sam: show the message in the part of the screen that is affected.
4. Every message is a line in `packages/config/messages.ts`, so wording can change without touching code. The kind (phone, network, us, store, third party) is stored with it, and Sentry gets the kind with each failure.
5. If the same failure repeats, the message does not change; the retry just waits longer (30 s, then 1 min, then 5 min).

| # | Situation | Cause | Where shown | Message | Button |
|---|---|---|---|---|---|
| 1 | No internet | Phone | Thin bar under the clock | No connection | none |
| 2 | Job done offline | Phone | Today card | Saved. Sends when you are back online. | none |
| 3 | Message can't send offline | Phone | Chat box | You're offline. Messages send when you're back. | none |
| 4 | Our server is down or overloaded | Us | Card on Home, bar elsewhere | Grumani is taking a break. That's on us. Sam is fine and your jobs are saved. | Try again |
| 5 | Our server is very busy (slow, many requests) | Us | Bar | Lots of people are here right now. This may be slow. | none |
| 6 | Planned maintenance | Us | Full card on Home | Back soon. We're doing some work on Grumani. Sam is fine. | none |
| 7 | One screen failed | Us | That screen only | Something went wrong. That's on us. | Try again |
| 8 | Too many tries (rate limit: codes, messages, GIF search) | Phone/person | Where it happened | Slow down a little. Try again in a minute. | none |
| 9 | Notifications off in phone settings | Phone | Me, Settings, Notifications row and one Home banner (closes, hides 7 days) | Turn on notifications or you'll miss Sam's SOS (Doc 2 section 9) | Open settings |
| 10 | Notification permission refused at first ask | Phone | Same banner | You said no to notifications. You can change that any time. | Open settings |
| 11 | Battery saver or background limits stop pushes (Android) | Phone | Settings row, only if pushes were missed | Your phone may be holding back notifications. Check battery settings. | Open settings |
| 12 | Phone clock is wrong (differs from our time by more than a few minutes) | Phone | Banner | Your phone's clock looks wrong. Set it to automatic so your jobs count on the right day. | Open settings |
| 13 | Job arrives after 4am | Rules | Today card | Too late, that day closed at 4am. | none |
| 14 | App too old | Us | Full screen | Update Grumani. This version is too old to keep going. | Update |
| 15 | Invite link reset | Link | Arrival screen | This invite link has been changed. Ask the group for the new one. (Doc 1 3c) | Start your own · +200 |
| 16 | Group full (12 of 12) | Rules | Arrival screen | You're a bit late to this one. [group] have all 12 spots taken. Bring your friends and build your own Grumani. (Doc 1 3c) | Start your own · +200 |
| 17 | You are in 10 groups | Rules | Sheet (already drawn) | You're in 10 groups. That's the most allowed. Leave one to join The Lads. | OK |
| 18 | Removed or group deleted | Rules | Sheet (already drawn) | You're no longer in The Lads. Your points are still yours. | OK |
| 19 | Code not found (typed) | Person | Under the box | We can't find that code. Check it and try again. | none |
| 20 | Account can't be found on this phone | Phone/Us | Start screen | We can't find your Grumani account on this phone. | Restore my account |
| 21 | Restore failed (Apple or Google sign-in cancelled or failed) | Third party | Card | That didn't work. Nothing has changed. Try again. | Try again |
| 22 | Back up failed | Third party | Card | We couldn't back up your account. Try again. | Try again |
| 23 | Purchase cancelled | Person | Nothing shown | (no message; close quietly) | none |
| 24 | Purchase pending (parental approval or slow payment) | Store | Sheet | Your purchase is waiting for approval. It will appear when it goes through. | OK |
| 25 | Purchase failed or store not available | Store | Sheet | The store couldn't complete that. You haven't been charged. Try again later. | Try again |
| 26 | Restore purchases found nothing | Store | Sheet | We couldn't find any purchases on this account. | OK |
| 27 | Paid but item not showing yet (our webhook is late) | Us | Shop | Your purchase went through. It can take a minute to show. If it doesn't, Contact us. | Contact us |
| 28 | GIF search can't load (Klipy down or limit) | Third party | In the GIF sheet | GIFs aren't loading right now. Text and emoji still work. | Try again |
| 29 | GIF itself fails to load in chat | Third party | In the message | GIF unavailable | none |
| 30 | Message removed after review | Rules | Chat (already specified) | A message you sent broke the rules and was removed. | none |
| 31 | Chat muted (3 strikes) | Rules | Chat (already specified) | You can't send messages until 21 Dec. You can still look after Sam. | none |
| 32 | Contact us failed to send | Phone/Us | Form | We couldn't send that. Your message is still here. | Try again |
| 33 | Delete account failed | Us | Sheet | We couldn't delete your account. Nothing was changed. Try again. | Try again |
| 34 | Picture of Sam can't draw | Us | Shows the bundled flat picture silently | (no message) | none |
| 35 | Phone storage almost full (saving data fails) | Phone | Banner | Your phone is almost full, so Grumani can't save. Free some space. | none |
| 36 | Crash | Us | Nothing on screen | App reopens on Home with saved data; crash sent to Sentry. | none |
| 37 | Web page: code not found / group full / page fails | Link/Us | Web | Same words as 15, 16 and 4 | Same |

## Two that could silently cause trouble (our problem to watch, not to message)
- **Day close at 4am fails.** Nobody sees a message; the owner gets an email alert and the day is closed late, never skipped.
- **Hourly review fails.** The owner gets an email alert; reports wait for the next hour.

## What the build chats do with this file
M0 builds the message system and kinds; each later milestone uses the lines for its own screens and adds a draw-up of any state without a picture, which the owner approves first. Anything not listed here uses row 7.
