# What the app counts (the PostHog events list)

**Status: built, not live. Waiting for the owner's yes (29 Dec 2026).** Nothing on this list is sent from anyone's phone until the app update that carries it goes out.

This is the whole list. The code's copy is `packages/adapters/src/analyticsEvents.ts`, and a test fails if the two differ. An event or a detail that is not on this list is thrown away on the phone before anything is sent, so nothing can be counted by accident.

## What is never sent
- **Never chat content:** no message text, no voice note, no GIF, no GIF search words.
- No names: not a person's nickname, not the group's name, not the name suggested for the Grumani.
- No invite code or link, no email, no id of a person or of a group, no price, no points balance.
- No advertising id, no screen recording, no automatic capture of taps. PostHog (EU cloud) gives each phone a random id of its own, so "the same phone came back" can be counted without knowing who it is.

A detail is only ever one of three things: a fixed word the app itself chose (a tab, a job, a shop item from the catalogue), a count, or yes/no. Text that a person typed cannot fit, and is dropped if it is ever passed by mistake.

## The list (39 events)

| Event | When it is sent | Details sent with it |
|---|---|---|
| `app_opened` | The app starts | none |
| `tab_opened` | A tab is opened (Home, Chat, Shop, Journey, Me) | `tab`: which tab |
| `group_created` | A new Grumani's group is made | `group_size`: how many people the creator said |
| `group_joined` | Someone joins a group with a code or link | none |
| `base_chosen` | "Who is he": boy, girl or neither is picked | `base`: which one |
| `part_picked` | A part is picked on a part card | `card`: which card (hair, eyes, top...) |
| `name_suggested` | A name is suggested for him | none (never the name) |
| `name_voted` | A vote for a suggested name | none |
| `build_finished_early` | "Finish early" is pressed | none |
| `reveal_seen` | The reveal has been watched | none |
| `promise_made` | The promise is held to the end | none |
| `invite_shared` | The phone's share sheet is opened with an invite | none (never the link) |
| `job_done` | A job is done and the server counted it | `job`: which job; `offline`: done with no connection and sent later |
| `caress_done` | The caress is counted | none |
| `nudge_sent` | Someone is nudged | none |
| `group_vote_cast` | A vote in "Who is most likely to..." | none (never who was voted for) |
| `chat_message_sent` | A chat message is sent | `kind`: text, gif or voice (never what it says) |
| `gif_searched` | A GIF search with words | none (never the words) |
| `chat_muted` | A chat is muted or unmuted | `muted`: yes or no |
| `message_reported` | A message is reported | none |
| `person_blocked` | Someone is blocked or unblocked | `blocked`: yes or no |
| `item_bought_with_points` | An item is bought with the person's own points | `item`: which catalogue item |
| `group_buy_asked` | "Ask the group" starts a spending vote | `item`: which catalogue item |
| `spend_vote_cast` | A yes or no on a spending vote | `yes`: yes or no |
| `outfit_changed` | His outfit is changed in the Wardrobe | none |
| `room_piece_placed` | A piece is placed in his room | `spot`: which spot |
| `premium_item_purchase` | The store's payment sheet for a Premium item closes | `result`: bought, cancelled, pending or failed |
| `plus_purchase` | The store's payment sheet for Grumani+ closes | `result`: bought, cancelled, pending or failed |
| `premium_item_added` | A paid Premium item is put in his wardrobe by the server | `item`: which catalogue item |
| `plus_item_taken` | One of the week's Grumani+ items is taken | `item`: which catalogue item |
| `purchases_restored` | "Restore purchases" finishes | `worked`: yes or no |
| `notifications_answered` | The phone's notification question is answered | `answer`: granted or denied |
| `push_opened` | A push is tapped | `kind`: which kind of push (chat, morning, rescue...) |
| `backup_added` | A backup sign-in is added | `provider`: apple or google |
| `group_left` | Someone leaves a group | none |
| `member_removed` | The creator removes someone | none |
| `group_deleted` | A group is deleted | none |
| `account_deleted` | An account is deleted | none |
| `m0_test_event` | Test builds only: the "Send test event" button on Me | `source` |

## What these answer
- **Downloads that turn into players:** `app_opened` → `group_created` or `group_joined` → `part_picked` → `reveal_seen` → `promise_made` → first `job_done`.
- **Does it spread:** `invite_shared` against `group_joined`.
- **Do they come back:** `app_opened` and `job_done` per phone per day; `push_opened` by kind.
- **Is the chat alive:** `chat_message_sent` by kind.
- **Does the shop work:** `tab_opened` (shop) → `item_bought_with_points`, `group_buy_asked`, the two purchase results.

## How it is wired
One place, `apps/mobile/src/shell/tracking.ts`: an event is sent only after the thing really happened (the server said yes, the store answered). No screen calls analytics. If PostHog is down or has no key, nothing breaks and nothing is sent.
