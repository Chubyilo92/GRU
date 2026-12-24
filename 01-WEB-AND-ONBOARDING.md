# Doc 1: Web and Onboarding (Grumani)

Everything that happens from the first tap to the reveal, written so it can be built and tested without any chat history. `GRUMANI.md` is the product rulebook and `BLUEPRINT.md` is the build map; this is **Doc 1 of the rules set**. If they disagree with this file about the web page or onboarding, this file wins and the others are fixed in the same commit.

Words used: **[name]** the mascot's name (Sam until the group names them). **[group]** the group's name. **{time}** the live countdown. **{k}** parts picked so far. **{N}** the number of people the creator chose. **{a}** a person's allowance (section 2). Text in quotes is the exact screen text.

## 1. Principles

1. **Everyone builds before anything else.** No sign-in, no email, no password, before or during the build. (Decided.)
2. **No sign-in to start.** The app makes an invisible account the first time it opens. The only age notice is the line on the app's start screen: "By continuing you confirm you're 13 or older and agree to the Terms and Privacy Policy." (both linked) Account deletion stays in settings. After their first completed task, people are told they can lose [name] without logging in and are offered an optional backup with Apple (last screen of Flows 2 and 4). (Decided.)
3. **Four flows, one set of rules.** Creator or invited, web or app. Everyone can start from anywhere; the care of him happens only in the app. (Decided.)
4. **Only the app tells people when he is born.** There is no email box on the web. (Decided.)
5. **The group builds him together.** A creator-only build feels like a job to everyone else and ruins the marketing. (Decided.)
6. **Taglines.** Website: "Can your group chat build a human?" (the picture flips between the good-looking Sam and rock bottom). Creator's first screen: "Your Grumani is born at rock bottom. Can your group get them back on track?" Reveal end card: "Now can your group get [name] back on track?" (Decided.)

## 2. The rules every flow follows

- **Cards.** Exactly 12, one per part: Skin (skin colour), Eyes, Eye colour, Brows, Nose, Mouth, Hair, Hair colour, Top, Bottoms, Shoes, Accessory or hat. Each card's options come from the part catalogue (`GRUMANI.md` section 11).
- **Base.** The creator chooses Boy, Girl or Neither. It is separate from the 12 cards and does not use up any of the creator's parts. Beard or make-up is chosen by the creator with the base.
- **Group size.** The creator chooses the number of people {N}, from 1 to 12.
- **Allowance (how many cards each person may take).** Let B = 12 divided by N, rounded down, and R = what is left over. Everyone may take up to B cards, and the first R people to join may take B+1. Examples: 9 people: B=1, R=3, so the first 3 take up to 2 and the other 6 take 1. 5 people: the first 2 take up to 3 and the other 3 take up to 2. 12 people: everyone takes 1. 1 person: takes all 12. The creator is always first.
- **Taking fewer is allowed.** The allowance is a maximum. Anything nobody takes by the deadline is randomised (see below). A person must take at least one card to press Done.
- **Last come, last served.** The first person to tap a card gets it. If a late joiner finds every card taken, they skip to naming him.
- **Changing a pick.** Until he is born a person can tap their card again and change it. The last change wins. Nothing else.
- **Nickname.** Every guest types a nickname (no email). The creator types theirs on the group screen. It appears on the job rota.
- **Names.** Anyone can suggest one name and cast one vote. Most votes wins when he is born. A tie goes to the earliest suggestion. If nobody names them: Sam (for every base).
- **Group name.** Chosen by the creator, optional. Empty means "[creator's name]'s group".
- **The 8 hours.** The countdown starts when the creator finishes the group screen and presses Next. The build ends when all 12 cards are picked, or the creator presses Finish early (only offered once everyone who opened the link has picked), or 8 hours pass. At 8 hours any card nobody took is randomised with a joke line ("Nobody picked his shoes, so he got Crocs.").
- **Birth.** At the end of the build he is born at rock bottom (day 0). Jobs start the same day, whatever the time, with the normal rules: deadline 9pm, rescue until 3:59am, the day closes at 4:00am in the creator's time zone.
- **More people than {N} (13 Dec, never turn anyone away).** {N} only sets how the 12 cards are shared. Anyone else who opens the link before birth joins straight away, up to 12 members: they take any card still open (up to the smaller share), or if none are left they see "All parts are taken. You can still name him." They are on the first job rota at birth like everyone else.
- **Link opened after birth.** It says "[name] was born. Download Grumani to join [group]." They join the group and the job rota (from the next day), up to 12 members.
- **Link opened on a phone with the app.** It opens the app. Without the app it opens the web page.
- **The reveal.** Wherever a person is when he is born, they see the reveal there: first the Sam they built, then rock bottom. On the web the reveal ends on a status page; the app goes on to the Home screen.
- **Linking web to app.** Every web guest has a short personal code, shown on the offer screen and the live board with a Copy button. Android phones link automatically after install; on an iPhone they type the code in the app (the small link "Built on the web already? Enter your code" on the app's start screen).
- **No tracking on the web page.** It collects only the nickname and the code. A one-page privacy policy is needed for the store listing.
- **Pronouns.** Nothing is gendered before the creator chooses the base (owner, 17 Dec 2026): the screens before it say "your Grumani" or "the Grumani" and never he or she, and "Who is your Grumani?" has nothing preselected. The screen text below is written with "he" after that point. From the choice on, all text uses he/his (Boy), she/her (Girl) or they/their (Neither), with the verb agreeing ("they're born", "they arrive"); anything shown before a base exists uses they/their.
- **People who already have the app (several Grumanis).** A returning person starts another Grumani from Home with "New Grumani", which opens Flow 2 at screen 2 (Your group): no start screen, no 13+ line and no notification question. An invite link opened by someone already in the app opens Flow 4 at screen 1 and also skips the notification question. A link opened while already in another group still joins this one. [decided: at most 10 groups per person]
- **Link opened by someone already in that group.** Before birth it opens the live board. After birth it opens the reveal if they have not seen it, otherwise Home.
- **A web guest who never installs.** Their part stays in him; they can claim their seat later with their code.
- **A creator who never installs.** Their parts and the name stay, and the creator role passes to the first member who installs.
- **Why the web ends on a status page.** Push notifications are the engine of the neglect loop and cannot reliably reach web visitors, installs are the point, and building care twice would double the work.

## 3. The four flows

Every screen below is written out in full for its own flow. "Then" says what happens next.

## Flow 1: Creator, on the web

Who: the person starting the group. Where: a browser, from an ad, TikTok or the website. No download, no account, no sign-in.

How they arrive: a link or the Grumani website.

**1. Website start page**
- Says: Headline "Can your group chat build a human?" (the picture flips between the good-looking Sam and rock-bottom Sam). Under it: "Your Grumani is born at rock bottom. Can your group get them back on track?" Button: "I'm 13 or older · Start building" (one tap confirms their age; no date of birth is asked). Small print under it: "By continuing you agree to the Terms and Privacy Policy." (both linked). Footer shows the word Grumani.
- They choose: Nothing, they tap Start building.
- Then: Screen 2.

**2. Your group**
- Says: Title "Who's building the Grumani?" Field 1: "Your nickname" (placeholder "e.g. Sara") with a line under it: "This is you in the group, not your Grumani's name. You'll name your Grumani later.". Field 2: "Name your group" (placeholder "e.g. The Lads"). Field 3: "How many of you?" with a stepper from 1 to 12 (starts at 5). A live line under the stepper explains the split, using the sharing rule in section 2 (for example, with 9: "3 of you add 2 parts, 6 add 1"; with 12: "Each of you adds 1 part"; with 1: "You add all 12 parts"). Button: "Next".
- They choose: Their name (required), the group name (optional; if left empty the group is called "[their name]'s group"), and the number of people.
- Then: Screen 3.

**3. Who is your Grumani?**
- Says: Title "Who is your Grumani?" (line under it: "This sets your Grumani's body and hair list. It doesn't use up a part.") Three large pictures, none chosen until the creator taps one: "Boy", "Girl", "Neither". Button: "Next".
- They choose: One of the three. This is the base for his body and hair list. It does not use up one of their parts.
- Then: Screen 4.

**4. Pick your parts**
- Says: Title "Pick your parts". Under it: "You can add up to {a} parts (the creator is first to join, so they get the larger number when there is a remainder). 0 of that chosen." (the number updates as they choose). Below, a list of the 12 cards, one row each: Skin (skin colour), Eyes, Eye colour, Brows, Nose, Mouth, Hair, Hair colour, Top, Bottoms, Shoes, Accessory or hat. Each row shows a small picture and its name. A row is either open (tappable) or already taken (greyed, with the first name of whoever took it, for example "Hair, Sara"). Button: "Done" (greyed until at least one part is chosen).
- They choose: Any open cards, up to their allowance (they may take fewer). The first person to tap an open card gets it; whoever comes later finds it taken (last come, last served).
- Then: Tapping an open row opens the options screen (next). When they return, the row shows a tick and what they chose, and they can tap it again to change it until he is born. Tapping Done goes to the name screen.
- If not: If all 12 cards are already taken when they arrive, this screen is skipped and they see: "All parts are taken. You can still name him." with a button "Name him".

**5. Options for one card**
- Says: Title "Pick his [card name]" (for example "Pick his hair"). At the top, a full, plain body (white tee, grey joggers, white trainers) showing only this person's choice as they tap, marked "Only you see this"; other people's parts are never shown before the reveal. Below, a grid of the options for that card (the part catalogue in `GRUMANI.md` section 11 defines what is in each grid). Button: "Choose this". Link: "Back".
- They choose: One option, which shows on the live Sam straight away.
- Then: Back to the Pick your parts list with that card ticked.

**5b. What kind of group? (creator only, skippable, after their last part)**
- Says: Shown once, as a card over the "Pick your parts" list at the moment the creator has chosen all the parts their group size gives them (or taps Done with fewer), so they have had the fun of building first, however many parts they get. Title "What kind of group is this?" Eight choices: Close friends, Family, School or class, Sports team, Housemates, Club or hobby group, Work, Other. Choosing Other opens one small box: "What would you call it?" (optional). A "Skip" link is always visible.
- They choose: One type, or Skip. Skipping is fine and is never asked again; the type can be set later in the group sheet.
- Then: Back to the Pick your parts list. Invited people are never asked this; it belongs to the group.

**6. Name him**
- Says: Title "What should we call him?" A box: "Suggest a name". Under it, the list of names suggested so far, each with a vote count and a "Vote" button. Under that: "If nobody names him, he's Sam." (she's Sam for a Girl base, they're Sam for Neither.) Buttons: "Suggest" and "Skip".
- They choose: Either type a new name, or vote for one on the list, or skip. One suggestion and one vote each.
- Then: Most votes wins when he is born; a tie goes to the earliest suggestion. Next screen is described below.

After this: screen 7.

**7. Invite your group**
- Says: Title "Invite your group". Body: "[name or Sam] is being built. {time} left." Button: "Share the link" (opens the phone's share sheet with the message "Help us build a human. [group] has {time} left. [link]"). Second button: "Copy link". Button: "Continue".
- They choose: Share, copy, or just continue.
- Then: Next screen.

**8. The offer**
- Says: Title "Do you want to know when [name] is born?" Body: "Only the Grumani app can tell you the moment he arrives." Under it: "Your code: [code]" with a "Copy" button. Buttons: "Yes, get the app" and "Not now".
- They choose: Yes or Not now.
- Then: Yes opens the App Store on an iPhone or Google Play on an Android phone (on a computer it shows both store buttons). Not now goes to the live board. In both cases the code stays on the live board.

**9. Live board**
- Says: Title "[Name or Sam] is being built". A live countdown "{time} left". A dark silhouette of Sam with "Revealed at birth" (nobody sees him before the reveal), and the 12 cards: a picked card shows a tick and who picked it, never what they chose; the person's own cards are lime. A line "{k} of 12 parts picked · waiting for {people}". Short lines as things happen ("Sara added his hair"). Button: "Nudge the chat" (opens the share sheet with "Still waiting on your part, [group]. {time} left. [link]"). Creator only: a "Finish early" button appears once everyone who opened the link has picked; tapping it asks "Finish now? Unpicked parts are randomised." with "Finish" and "Keep waiting". A "Get the Grumani app" button is always visible. At the bottom, the person's code: "Your code: [code]" with a "Copy" button.
- They choose: Nothing is required. They can wait here or leave and come back through the link.
- Then: When all cards are picked, or the creator finishes early, or 8 hours pass, he is born (see Birth). At 8 hours any unpicked cards are randomised with a joke line such as "Nobody picked his shoes, so he got Crocs."

**10. Birth and reveal**
- Says: Three screens in a row. Screen 1: Sam, good-looking, with the words "This is [name]. This is what you built together." and the label "Your goal". Screen 2: the twist, rock-bottom Sam with the words "…but he's born at rock bottom." and the label "Day 0". Screen 3 of the reveal says: "Now can your group get [name] back on track?" Under it, the first jobs: "Sara: breakfast. Mark: shower." Button: "Continue".
- They choose: Nothing, they tap through.
- Then: Continue opens the status page (next).

**11. Status page (web only)**
- Says: Title "[name] is at rock bottom." "Day 0." A list: "Who's looking after him" with the names on the rota. A single button: "Download Grumani to start caring for [name]". Nothing else on the page can be tapped; all care is locked.
- They choose: Nothing.
- Then: They leave to the store; the app finds their group through their code (Android also does it automatically).


## Flow 2: Creator, in the app

Who: the person starting the group. Where: the Grumani app, already installed. No sign-in: the app creates an invisible account the first time it opens.

How they arrive: they open the app for the first time.

**1. App start screen**
- Says: Grumani logo. Headline "Build a human with your group chat." Under it: "Your Grumani is born at rock bottom. Can your group get them back on track?" Button: "I'm 13 or older · Start building" (one tap confirms their age; no date of birth is asked). Small print under it: "By continuing you agree to the Terms and Privacy Policy." (both linked). Two small links underneath: "Built on the web already? Enter your code." and "Already backed up? Sign in." (offers Apple and Google)
- They choose: Nothing, they tap Start building. (The first link is only for people who built on the web: it opens a one-box screen, "Your code", and a "Continue" button that attaches their web parts to this phone. The second link is only for people who backed up before: it opens Apple's or Google's own sign-in box and restores their account, their groups and their points on this phone.)
- Then: Screen 2.

**2. Your group**
- Says: Title "Who's building the Grumani?" Field 1: "Your nickname" (placeholder "e.g. Sara") with a line under it: "This is you in the group, not your Grumani's name. You'll name your Grumani later.". Field 2: "Name your group" (placeholder "e.g. The Lads"). Field 3: "How many of you?" with a stepper from 1 to 12 (starts at 5). A live line under the stepper explains the split, using the sharing rule in section 2 (for example, with 9: "3 of you add 2 parts, 6 add 1"; with 12: "Each of you adds 1 part"; with 1: "You add all 12 parts"). Button: "Next".
- They choose: Their name (required), the group name (optional; if left empty the group is called "[their name]'s group"), and the number of people.
- Then: Screen 3.

**3. Who is your Grumani?**
- Says: Title "Who is your Grumani?" (line under it: "This sets your Grumani's body and hair list. It doesn't use up a part.") Three large pictures, none chosen until the creator taps one: "Boy", "Girl", "Neither". Button: "Next".
- They choose: One of the three. This is the base for his body and hair list. It does not use up one of their parts.
- Then: Screen 4.

**4. Pick your parts**
- Says: Title "Pick your parts". Under it: "You can add up to {a} parts (the creator is first to join, so they get the larger number when there is a remainder). 0 of that chosen." (the number updates as they choose). Below, a list of the 12 cards, one row each: Skin (skin colour), Eyes, Eye colour, Brows, Nose, Mouth, Hair, Hair colour, Top, Bottoms, Shoes, Accessory or hat. Each row shows a small picture and its name. A row is either open (tappable) or already taken (greyed, with the first name of whoever took it, for example "Hair, Sara"). Button: "Done" (greyed until at least one part is chosen).
- They choose: Any open cards, up to their allowance (they may take fewer). The first person to tap an open card gets it; whoever comes later finds it taken (last come, last served).
- Then: Tapping an open row opens the options screen (next). When they return, the row shows a tick and what they chose, and they can tap it again to change it until he is born. Tapping Done goes to the name screen.
- If not: If all 12 cards are already taken when they arrive, this screen is skipped and they see: "All parts are taken. You can still name him." with a button "Name him".

**5. Options for one card**
- Says: Title "Pick his [card name]" (for example "Pick his hair"). At the top, a full, plain body (white tee, grey joggers, white trainers) showing only this person's choice as they tap, marked "Only you see this"; other people's parts are never shown before the reveal. Below, a grid of the options for that card (the part catalogue in `GRUMANI.md` section 11 defines what is in each grid). Button: "Choose this". Link: "Back".
- They choose: One option, which shows on the live Sam straight away.
- Then: Back to the Pick your parts list with that card ticked.

**5b. What kind of group? (creator only, skippable, after their last part)**
- Says: Shown once, as a card over the "Pick your parts" list at the moment the creator has chosen all the parts their group size gives them (or taps Done with fewer), so they have had the fun of building first, however many parts they get. Title "What kind of group is this?" Eight choices: Close friends, Family, School or class, Sports team, Housemates, Club or hobby group, Work, Other. Choosing Other opens one small box: "What would you call it?" (optional). A "Skip" link is always visible.
- They choose: One type, or Skip. Skipping is fine and is never asked again; the type can be set later in the group sheet.
- Then: Back to the Pick your parts list. Invited people are never asked this; it belongs to the group.

**6. Name him**
- Says: Title "What should we call him?" A box: "Suggest a name". Under it, the list of names suggested so far, each with a vote count and a "Vote" button. Under that: "If nobody names him, he's Sam." (she's Sam for a Girl base, they're Sam for Neither.) Buttons: "Suggest" and "Skip".
- They choose: Either type a new name, or vote for one on the list, or skip. One suggestion and one vote each.
- Then: Most votes wins when he is born; a tie goes to the earliest suggestion. Next screen is described below.

After this: screen 7.

**7. Invite your group**
- Says: Title "Invite your group". Body: "[name or Sam] is being built. {time} left." Button: "Share the link" (opens the phone's share sheet with the message "Help us build a human. [group] has {time} left. [link]"). Second button: "Copy link". Button: "Continue".
- They choose: Share, copy, or just continue.
- Then: Next screen.

**8. Live board**
- Says: Title "[Name or Sam] is being built". A live countdown "{time} left". A dark silhouette of Sam with "Revealed at birth" (nobody sees him before the reveal), and the 12 cards: a picked card shows a tick and who picked it, never what they chose; the person's own cards are lime. A line "{k} of 12 parts picked · waiting for {people}". Short lines as things happen ("Sara added his hair"). Button: "Nudge the chat" (opens the share sheet with "Still waiting on your part, [group]. {time} left. [link]"). Creator only: a "Finish early" button appears once everyone who opened the link has picked; tapping it asks "Finish now? Unpicked parts are randomised." with "Finish" and "Keep waiting".
- They choose: Nothing is required. They can wait here or leave and come back through the link.
- Then: When all cards are picked, or the creator finishes early, or 8 hours pass, he is born (see Birth). At 8 hours any unpicked cards are randomised with a joke line such as "Nobody picked his shoes, so he got Crocs."

On first arrival at this screen the phone asks for permission to send notifications. System prompt: the phone's own notification permission box appears here ("Grumani would like to send you notifications"). Our line above it: "Allow notifications so we can tell you the moment he arrives."

**9. Birth and reveal**
- Says: Three screens in a row. Screen 1: Sam, good-looking, with the words "This is [name]. This is what you built together." and the label "Your goal". Screen 2: the twist, rock-bottom Sam with the words "…but he's born at rock bottom." and the label "Day 0". Screen 3 of the reveal says: "Now can your group get [name] back on track?" Under it, the first jobs: "Sara: breakfast. Mark: shower." Buttons: "Meet [name]" and "Share his birth with the group".
- They choose: Nothing, they tap through.
- Then: Meet [name] opens **the promise** (next screen); after it, Home, where jobs are already running today. Share his birth sends a card to the chat.

**10. The promise**
- Says: Full screen, quiet, Sam in the middle (rock bottom), and the words: "[name] is a symbol of our friendship. I promise to take care of him to the best of my abilities." (her / them by base.) Under it a round button: "Hold to promise".
- They choose: Press and hold. A ring fills around the button over about 2 seconds with a light vibration that grows stronger; letting go early empties it again ("Keep holding").
- Then: When the ring closes, a soft burst of hearts and "Promised." Sam looks up and smiles for the first time. After 1 second it opens the Home screen. No points, no skip button, shown once per person per Grumani.

**11. After their first task: back up the account**
- Says: Shown once, right after the person completes their first job (never before). A card over the Home screen. Title "Don't lose [name]". Body: "You're not logged in. If you delete the app, lose your phone or get a new one, you can lose [name] and your points." Buttons: "Back up with Apple" on iPhone, "Back up with Google" on Android, and "Not now".
- They choose: Back up with Apple (iPhone) or Back up with Google (Android), same card and words, or Not now.
- Then: the back-up button opens Apple's or Google's own sign-in box; when it finishes the card says "Backed up. [name] is safe." with a "Done" button. Not now closes the card and it is never shown again. In both cases Settings keeps one row, "Back up your account" (it reads "Backed up with Apple" once done), so they can do it later.


## Flow 3: Invited person, on the web

Who: a friend who tapped the shared link. Where: a browser (they do not have the app, or opened the link on a computer). No download, no account, no sign-in.

How they arrive: the invite link from the group chat.

**1. Invite page**
- Says: Title "[Sara] invited you to build a Grumani". A dark silhouette of Sam with "Revealed at birth". "{k} of {N} parts picked · {time} left". Button: "I'm 13 or older · Let's build" with "By continuing you agree to the Terms and Privacy Policy." under it.
- They choose: Nothing, they tap the button.
- Then: Next screen.
- If not: If the group already has 12 members: headline "You're a bit late to this one.", line "[group] have all 12 spots taken. Bring your friends and build your own Grumani.", a lime picture panel with the good-looking Sam and a "12 of 12 · full house" tag with the button "Start a Grumani · +200". If he is already born: it says "[name] was born. Download Grumani to join [group]." with the store button; after installing they join the group through their code, and join the job rota the next day (maximum 12 members).

**2. Your name**
- Says: Title "What's your nickname?" One field: "Your nickname" (placeholder "e.g. Mark") with a line under it: "This is you in the group, not your Grumani's name. You'll name your Grumani later.". Button: "Continue".
- They choose: A nickname (required, no email, nothing else).
- Then: Next screen.

**3. Pick your parts**
- Says: Title "Pick your parts". Under it: "You can add up to {a} part(s) (the first people to join get one extra when 12 does not divide evenly by the group size; later joiners get the smaller number). 0 of that chosen." (the number updates as they choose). Below, a list of the 12 cards, one row each: Skin (skin colour), Eyes, Eye colour, Brows, Nose, Mouth, Hair, Hair colour, Top, Bottoms, Shoes, Accessory or hat. Each row shows a small picture and its name. A row is either open (tappable) or already taken (greyed, with the first name of whoever took it, for example "Hair, Sara"). Button: "Done" (greyed until at least one part is chosen).
- They choose: Any open cards, up to their allowance (they may take fewer). The first person to tap an open card gets it; whoever comes later finds it taken (last come, last served).
- Then: Tapping an open row opens the options screen (next). When they return, the row shows a tick and what they chose, and they can tap it again to change it until he is born. Tapping Done goes to the name screen.
- If not: If all 12 cards are already taken when they arrive, this screen is skipped and they see: "All parts are taken. You can still name him." with a button "Name him".

**4. Options for one card**
- Says: Title "Pick his [card name]" (for example "Pick his hair"). At the top, a full, plain body (white tee, grey joggers, white trainers) showing only this person's choice as they tap, marked "Only you see this"; other people's parts are never shown before the reveal. Below, a grid of the options for that card (the part catalogue in `GRUMANI.md` section 11 defines what is in each grid). Button: "Choose this". Link: "Back".
- They choose: One option, which shows on the live Sam straight away.
- Then: Back to the Pick your parts list with that card ticked.

**5. Name him**
- Says: Title "What should we call him?" A box: "Suggest a name". Under it, the list of names suggested so far, each with a vote count and a "Vote" button. Under that: "If nobody names him, he's Sam." (she's Sam for a Girl base, they're Sam for Neither.) Buttons: "Suggest" and "Skip".
- They choose: Either type a new name, or vote for one on the list, or skip. One suggestion and one vote each.
- Then: Most votes wins when he is born; a tie goes to the earliest suggestion. Next screen is described below.

After this: screen 6.

**6. The offer**
- Says: Title "Do you want to know when [name] is born?" Body: "Only the Grumani app can tell you the moment he arrives." Under it: "Your code: [code]" with a "Copy" button. Buttons: "Yes, get the app" and "Not now".
- They choose: Yes or Not now.
- Then: Yes opens the App Store on an iPhone or Google Play on an Android phone (on a computer it shows both store buttons). Not now goes to the live board. In both cases the code stays on the live board.

**7. Live board**
- Says: Title "[Name or Sam] is being built". A live countdown "{time} left". A dark silhouette of Sam with "Revealed at birth" (nobody sees him before the reveal), and the 12 cards: a picked card shows a tick and who picked it, never what they chose; the person's own cards are lime. A line "{k} of 12 parts picked · waiting for {people}". Short lines as things happen ("Sara added his hair"). Button: "Nudge the chat" (opens the share sheet with "Still waiting on your part, [group]. {time} left. [link]"). A "Get the Grumani app" button is always visible. At the bottom, the person's code: "Your code: [code]" with a "Copy" button.
- They choose: Nothing is required. They can wait here or leave and come back through the link.
- Then: When all cards are picked, or the creator finishes early, or 8 hours pass, he is born (see Birth). At 8 hours any unpicked cards are randomised with a joke line such as "Nobody picked his shoes, so he got Crocs."

**8. Birth and reveal**
- Says: Three screens in a row. Screen 1: Sam, good-looking, with the words "This is [name]. This is what you built together." and the label "Your goal". Screen 2: the twist, rock-bottom Sam with the words "…but he's born at rock bottom." and the label "Day 0". Screen 3 of the reveal says: "Now can your group get [name] back on track?" Under it, the first jobs: "Sara: breakfast. Mark: shower." Button: "Continue".
- They choose: Nothing, they tap through.
- Then: Continue opens the status page (next).

**9. Status page (web only)**
- Says: Title "[name] is at rock bottom." "Day 0." A list: "Who's looking after him" with the names on the rota. A single button: "Download Grumani to start caring for [name]". Nothing else on the page can be tapped; all care is locked.
- They choose: Nothing.
- Then: They leave to the store; the app finds their group through their code (Android also does it automatically).


## Flow 4: Invited person, in the app

Who: a friend who tapped the shared link on a phone that has the app. The link opens the app directly. No sign-in: the app creates an invisible account the first time it opens. If they do not have the app they are in Flow 3.

How they arrive: the invite link, opened on a phone with Grumani installed.

**1. Invite page**
- Says: Title "[Sara] invited you to build a Grumani". A dark silhouette of Sam with "Revealed at birth". "{k} of {N} parts picked · {time} left". Button: "I'm 13 or older · Let's build" with "By continuing you agree to the Terms and Privacy Policy." under it.
- They choose: Nothing, they tap the button.
- Then: Next screen.
- If not: If the group already has 12 members: headline "You're a bit late to this one.", line "[group] have all 12 spots taken. Bring your friends and build your own Grumani.", a lime picture panel with the good-looking Sam and a "12 of 12 · full house" tag with the button "Start a Grumani · +200". If he is already born: it says "[name] was born. Join [group] to help look after him." with a button "Join the group", which adds them to the group; they join the job rota the next day (maximum 12 members).

**2. Your name**
- Says: Title "What's your nickname?" One field: "Your nickname" (placeholder "e.g. Mark") with a line under it: "This is you in the group, not your Grumani's name. You'll name your Grumani later.". Button: "Continue".
- They choose: A nickname (required, no email, nothing else).
- Then: Next screen.

**3. Pick your parts**
- Says: Title "Pick your parts". Under it: "You can add up to {a} part(s) (the first people to join get one extra when 12 does not divide evenly by the group size; later joiners get the smaller number). 0 of that chosen." (the number updates as they choose). Below, a list of the 12 cards, one row each: Skin (skin colour), Eyes, Eye colour, Brows, Nose, Mouth, Hair, Hair colour, Top, Bottoms, Shoes, Accessory or hat. Each row shows a small picture and its name. A row is either open (tappable) or already taken (greyed, with the first name of whoever took it, for example "Hair, Sara"). Button: "Done" (greyed until at least one part is chosen).
- They choose: Any open cards, up to their allowance (they may take fewer). The first person to tap an open card gets it; whoever comes later finds it taken (last come, last served).
- Then: Tapping an open row opens the options screen (next). When they return, the row shows a tick and what they chose, and they can tap it again to change it until he is born. Tapping Done goes to the name screen.
- If not: If all 12 cards are already taken when they arrive, this screen is skipped and they see: "All parts are taken. You can still name him." with a button "Name him".

**4. Options for one card**
- Says: Title "Pick his [card name]" (for example "Pick his hair"). At the top, a full, plain body (white tee, grey joggers, white trainers) showing only this person's choice as they tap, marked "Only you see this"; other people's parts are never shown before the reveal. Below, a grid of the options for that card (the part catalogue in `GRUMANI.md` section 11 defines what is in each grid). Button: "Choose this". Link: "Back".
- They choose: One option, which shows on the live Sam straight away.
- Then: Back to the Pick your parts list with that card ticked.

**5. Name him**
- Says: Title "What should we call him?" A box: "Suggest a name". Under it, the list of names suggested so far, each with a vote count and a "Vote" button. Under that: "If nobody names him, he's Sam." (she's Sam for a Girl base, they're Sam for Neither.) Buttons: "Suggest" and "Skip".
- They choose: Either type a new name, or vote for one on the list, or skip. One suggestion and one vote each.
- Then: Most votes wins when he is born; a tie goes to the earliest suggestion. Next screen is described below.

After this: screen 6.

**6. Live board**
- Says: Title "[Name or Sam] is being built". A live countdown "{time} left". A dark silhouette of Sam with "Revealed at birth" (nobody sees him before the reveal), and the 12 cards: a picked card shows a tick and who picked it, never what they chose; the person's own cards are lime. A line "{k} of 12 parts picked · waiting for {people}". Short lines as things happen ("Sara added his hair"). Button: "Nudge the chat" (opens the share sheet with "Still waiting on your part, [group]. {time} left. [link]").
- They choose: Nothing is required. They can wait here or leave and come back through the link.
- Then: When all cards are picked, or the creator finishes early, or 8 hours pass, he is born (see Birth). At 8 hours any unpicked cards are randomised with a joke line such as "Nobody picked his shoes, so he got Crocs."

On first arrival at this screen the phone asks for permission to send notifications. System prompt: the phone's own notification permission box appears here ("Grumani would like to send you notifications"). Our line above it: "Allow notifications so we can tell you the moment he arrives."

**7. Birth and reveal**
- Says: Three screens in a row. Screen 1: Sam, good-looking, with the words "This is [name]. This is what you built together." and the label "Your goal". Screen 2: the twist, rock-bottom Sam with the words "…but he's born at rock bottom." and the label "Day 0". Screen 3 of the reveal says: "Now can your group get [name] back on track?" Under it, the first jobs: "Sara: breakfast. Mark: shower." Buttons: "Meet [name]" and "Share his birth with the group".
- They choose: Nothing, they tap through.
- Then: Meet [name] opens **the promise** (next screen); after it, Home, where jobs are already running today. Share his birth sends a card to the chat.

**8. The promise**
- Says: Full screen, quiet, Sam in the middle (rock bottom), and the words: "[name] is a symbol of our friendship. I promise to take care of him to the best of my abilities." (her / them by base.) Under it a round button: "Hold to promise".
- They choose: Press and hold. A ring fills around the button over about 2 seconds with a light vibration that grows stronger; letting go early empties it again ("Keep holding").
- Then: When the ring closes, a soft burst of hearts and "Promised." Sam looks up and smiles for the first time. After 1 second it opens the Home screen. No points, no skip button, shown once per person per Grumani.

**9. After their first task: back up the account**
- Says: Shown once, right after the person completes their first job (never before). A card over the Home screen. Title "Don't lose [name]". Body: "You're not logged in. If you delete the app, lose your phone or get a new one, you can lose [name] and your points." Buttons: "Back up with Apple" on iPhone, "Back up with Google" on Android, and "Not now".
- They choose: Back up with Apple (iPhone) or Back up with Google (Android), same card and words, or Not now.
- Then: the back-up button opens Apple's or Google's own sign-in box; when it finishes the card says "Backed up. [name] is safe." with a "Done" button. Not now closes the card and it is never shown again. In both cases Settings keeps one row, "Back up your account" (it reads "Backed up with Apple" once done), so they can do it later.

## 3b. Arrival edge cases (decided 12 December 2026)

1. **App's first screen** (Flow 2 screen 1, replaces its single button): two equal buttons, **"Start a new Grumani"** and **"I was invited"** (opens the code box). Small links underneath: "Already backed up? Sign in." (Apple and Google).
2. **"Already have the app? Open in Grumani"** on the web offer screen, live board and status page: opens the app with the person's code inside, so nothing is typed. Android also links automatically after install.
3. **"Enter a code"** also lives in the Me tab and at the bottom of the Grumani switcher, for people who already use the app and built something on the web (for example on a laptop). Entering it merges that web seat into their account. The box takes both kinds of code (a friend's group code of 8 characters, a web code of 5) and says so everywhere: "Type the code from your friend or from the web page." (owner, 24 Dec).
4. **Signing in to a backup after starting fresh:** the fresh account is merged into the backed-up one; groups are combined up to the 10-group cap (the newest are dropped past 10, with a message saying which).
5. **Web guest who lost their browser session** (in-app browsers forget): reopening the link shows "Is this you? Continue as Sara" for any seat that has not installed the app yet; choosing it takes that seat back.
6. **Same nickname twice in a group:** "There's already a Sara here. Add a letter?" (Sara B).
7. **More people than {N}:** they join straight away (see section 2, "More people than {N}"). Nobody is ever told to wait.
8. **Creator role and the +200:** if the creator never installs, the role passes to the first member who installs; if the original creator installs later they join as a normal member. The +200 goes to whoever is creator when the first job is done.
9. **Already in 10 groups:** their web part still counts; entering the code in the app says "You're in 10 groups. Leave one to join [group]."
10. **Opened on a computer:** under the store buttons, "Open this link on your phone to join."
11. **Names are not checked automatically** (decided 14 Dec). Any name can be reported; a reported name is reviewed by the hourly check.
12. **The promise for everyone.** Anyone who reaches the app another way (built on the web and installed later, or joined after birth) sees the reveal if they missed it, then the promise, before their first Home screen of that Grumani. It cannot be skipped and appears once per person per Grumani.

## 3c. Joining and creating: every other case (checked 13 Dec)

Every dead end ends on "Start your own Grumani", so a refusal still grows the app.

1. **Age line for invited people.** The invite page's button reads "I'm 13 or older · Let's build", with "By continuing you agree to the Terms and Privacy Policy." under it (web and app), the same as the creator's start screen.
2. **Group has 12 members** (before or after birth): headline "You're a bit late to this one.", line "[group] have all 12 spots taken. Bring your friends and build your own Grumani.", a lime picture panel with the good-looking Sam and a "12 of 12 · full house" tag Button "Start your own · +200".
3. **Old link after "Reset invite link":** "This invite link has been changed. Ask the group for the new one." Button "Start your own · +200".
4. **Group deleted:** "This group doesn't exist any more." Button "Start your own · +200".
5. **Someone the creator removed opens the link:** "You can't join this group." Button "Start your own · +200". No reason is given.
6. **Starting a new Grumani at 10 groups:** "You're in 10 groups. Leave one to start a new Grumani." with the list of groups and Leave next to each.
7. **Two people tap the same card at once:** the server gives it to the first; the other sees "Just taken by Sara" and picks another.
8. **The creator leaves during the build:** the build carries on; the creator role (Finish early, the +200) passes to the next person who joined.
9. **Someone joins after the 8 hours but before the reveal finishes:** they count as joining after birth (reveal, promise, jobs from the next day).
10. **Group size set too high (or played with):** the number can't be changed once the build starts. Any card nobody takes is filled automatically at the 8-hour limit, as the 8-hours rule says (decided 13 Dec).
11. **The 10-group limit stays** (decided 13 Dec).

## 3d. The website (grumani.app): one short page, built to load fast (14 Dec 2026)
- **What it is:** one short page, drawn in `design/screens/Grumani-website.png` and `.mp4` (desktop) and `Grumani-website-mobile.mp4` and `.png` (phone). Big Grumani logo (the "gr" lime with a black outline), the tagline, one line under it, one "I'm 13 or older · Start building" button, then a black box "Your group chat will have a new roommate." with iPhone and Android buttons (no start button there), then a small footer (Terms, Privacy Policy, Child safety). The start button appears in one place only; on the phone it stays fixed at the bottom of the screen.
- **The animation:** one picture of Sam. A glowing lime beam sweeps down and back up, turning rock-bottom Sam into Day 30 Sam and back, with a day counter from 0 to 30. Built with CSS only, no video file and no animation library.
- **Speed budget (phone first, most visits are on a phone):** the first screen shows in under 1.5 seconds on a mid-range phone on 4G. The whole first load is under 150 KB: two Sam pictures as WebP at 640 px wide (about 100 KB together; the PNG originals are 750 KB), the one Archivo font file (about 19 KB, `font-display: swap`), and the page itself (about 12 KB) with its styles inline in the page. No JavaScript is needed to show or animate it. Inter falls back to the phone's own font, so no second font is downloaded. The Day 0 picture is preloaded. Nothing is loaded from other sites. Never add a tracking script that delays the first screen.
- **The iPhone and Android buttons** open the App Store and Google Play pages once those exist.

## 4. Things this file deliberately does not do

No sign-in, no email, no extra features. If something is missing here, the simplest default applies and the owner is asked. Nothing is added by the builder.

## 5. Decided defaults (12 December 2026)

1. **Default name:** Sam, for every base (decided 12 December 2026; Gary and Gina are retired).
2. **Options per card:** show the full grid the catalogue defines.
3. **Starting number in the group stepper:** 5.

Any open item is listed in `BLUEPRINT.md` section 13.
