/**
 * Every line of text the M2 screens show, copied exactly from 01-WEB-AND-ONBOARDING.md, 02-SCREENS-AND-NAVIGATION.md,
 * docs/ERROR-MESSAGES.md and the pictures in design/screens/ (named beside each). Wording changes here, never in a
 * screen. `{group}`, `{name}`, `{nickname}` and `{n}` are filled in by the screen. Lines with no source text are
 * marked "M2 default" and logged in docs/DECISIONS.md.
 */
export const messages = {
  start: {
    // Grumani-arrival.png screen 1 and 01 section 3b.1 (two equal buttons); 01 section 1.2 (the age line).
    headline: 'Build a human with your group chat.',
    // Owner (17 Dec): no he or she before the creator chooses Boy, Girl or Neither.
    line: 'Your Grumani is born at rock bottom. Can your group get them back on track?',
    startNew: 'Start a new Grumani',
    invited: 'I was invited',
    ageLine: "By continuing you confirm you're 13 or older and agree to the Terms and Privacy Policy.",
    backedUpPrefix: 'Already backed up?',
    backedUpLink: 'Sign in',
    webPrefix: 'Built on the web already?',
    webLink: 'Enter your code',
    // M2 default: the store's age signal says the person is under 13 (TECH-COMPLIANCE 4b).
    tooYoung: 'Grumani is for people aged 13 or older.',
  },
  yourGroup: {
    // Grumani-onboarding-1.png screen 2 and 01 Flow 2 screen 2.
    title: "Who's building the Grumani?",
    subtitle: 'Takes a minute. No email, no sign-up.',
    nicknameLabel: 'Your nickname',
    nicknamePlaceholder: 'e.g. Sara',
    nicknameHint: "This is you in the group, not your Grumani's name. You'll name your Grumani later.",
    groupLabel: 'Name your group',
    groupPlaceholder: 'e.g. The Lads, Boss Ladies',
    sizeLabel: 'How many of you?',
    splitOne: 'You add all 12 parts',
    splitEven: 'Each of you adds {b} part{s}',
    splitUneven: '{r} of you add {b1} parts, {rest} of you add {b}.',
    next: 'Next',
  },
  code: {
    // Grumani-arrival.png screens 2 and 4.
    pageTitle: 'Your code',
    pageLine: 'Type the code from your friend or from the web page.',
    // Group codes have 8 characters and web codes 5, so no sample code is shown (owner, 24 Dec).
    placeholder: 'Your code',
    sheetTitle: 'Enter a code',
    sheetLine: 'Type the code from your friend or from the web page.',
    continue: 'Continue',
    // ERROR-MESSAGES rows 19 and 8.
    notFound: "We can't find that code. Check it and try again.",
    slowDown: 'Slow down a little. Try again in a minute.',
  },
  nickname: {
    // 01 Flow 4 screen 2.
    title: "What's your nickname?",
    label: 'Your nickname',
    placeholder: 'e.g. Mark',
    hint: "This is you in the group, not your Grumani's name. You'll name your Grumani later.",
    continue: 'Continue',
    // 01 section 3b.6.
    taken: "There's already a {nickname} here. Add a letter?",
  },
  refused: {
    // 01 section 3c and ERROR-MESSAGES rows 15 and 16.
    fullTitle: "You're a bit late to this one.",
    fullLine: '{group} have all 12 spots taken. Bring your friends and build your own Grumani.',
    fullTag: '12 of 12 · full house',
    linkChanged: 'This invite link has been changed. Ask the group for the new one.',
    deleted: "This group doesn't exist any more.",
    removed: "You can't join this group.",
    startOwn: 'Start your own · +200',
    // ERROR-MESSAGES row 17 and Grumani-sheets.png screen 2.
    tooManyTitle: "You're in 10 groups",
    tooManyLine: "That's the most allowed. Leave one to join {group}.",
    tooManyStartTitle: "You're in 10 groups. Leave one to start a new Grumani.",
    ok: 'OK',
  },
  group: {
    // Grumani-invite.png and 02 section 4.
    members: 'MEMBERS',
    settings: 'SETTINGS',
    you: 'You',
    creator: 'Creator',
    away: 'Away',
    building: 'Building',
    /** Back into a Grumani left half-built (owner, 18 Dec). */
    continueBuilding: 'Continue building',
    ofMax: '{n} of {size}',
    codeLabel: 'Group code',
    codeHint: 'Friends type this in the app: tap "I was invited".',
    invite: 'Invite to the group',
    // 01 Flow 2 screen 7 share message, without the countdown until the 8-hour build exists (M3). M2 default.
    shareMessage: 'Help us build a human. Get Grumani, tap "I was invited" and type the code {code}. {link}',
    // M7 (02 section 4, member actions; Community rules: "hold a name and tap Report").
    removeFromGroup: 'Remove from group',
    reportName: 'Report name',
    reportNameTitle: 'Report this name?',
    removeTitle: 'Remove {nickname}?',
    removeBody: "{nickname} leaves the group, the chat and the rota. They won't be able to rejoin with the invite link.",
    removeButton: 'Remove {nickname}',
    resetRow: 'Reset invite link',
    creatorOnly: 'Creator only',
    resetTitle: 'Reset the invite link?',
    resetBody: 'The old link stops working. Everyone already in the group stays. Share the new link with anyone you still want in.',
    resetButton: 'Reset and share new link',
    timezoneRow: 'Time zone',
    timezoneTitle: "Change the group's time zone?",
    timezoneBody: 'You can only do this once, ever. The day then ends at 4am in the new time zone.',
    timezoneButton: 'Change it',
    nameRow: 'Group name',
    renameSave: 'Save',
    leave: 'Leave group',
    leaveTitle: 'Leave {group}?',
    leaveCreatorBody: 'Leaving passes the group to {nickname}, the longest-active member.',
    leaveButton: 'Leave',
    deleteRow: 'Delete group',
    deleteTitle: 'Delete {group}?',
    deleteBody: 'Everyone loses Sam. Type the group name to confirm.',
    deleteButton: 'Delete group',
    cancel: 'Cancel',
    notNow: 'Not now',
  },
  notices: {
    // Grumani-sheets.png screens 3, 4 and Grumani-arrival.png screen 6.
    noLongerIn: "You're no longer in {group}",
    noLongerInLine: 'Your points are still yours.',
    nowInCharge: "You're now in charge of {group}",
    nowInChargeLine: 'You can now edit the group, remove people and reset the invite link.',
    // M7: the review reset a name that broke the rules; its owner gives a new one (GRUMANI 12; 02 section 4).
    nicknameResetTitle: 'Pick a new nickname',
    nicknameResetLine: 'Your nickname in {group} broke the rules and was removed.',
    groupNameResetTitle: 'Pick a new group name',
    groupNameResetLine: "Your group's name broke the rules and was removed.",
    save: 'Save',
    nicknameTaken: 'Someone in this group already uses that nickname.',
    leftOutTitle: 'Some groups were left out',
    leftOutLine: "You're in more than 10 groups. We kept the 10 you used most recently and left out {names}.",
    ok: 'OK',
  },
  build: {
    // 01 Flow 2 screen 3 and Grumani-onboarding-1.png screen 3. {he}/{his}/{him} follow the base (01 section 2).
    // Owner (17 Dec): this is where the base is chosen, so it stays neutral; he, she or they follow from here.
    whoTitle: 'Who is your Grumani?',
    whoLine: "This sets your Grumani's body and hair list. It doesn't use up a part.",
    boy: 'Boy',
    girl: 'Girl',
    neither: 'Neither',
    next: 'Next',
    // 01 screen 4 and Grumani-onboarding-1.png screen 4 (the picture's short line).
    partsTitle: 'Pick your parts',
    partsLine: 'You can add up to {a} part{s}. {n} chosen.',
    done: 'Done',
    // 01 screen 4 "If not" and Grumani-onboarding-invited.png.
    allTakenTitle: 'All parts are taken',
    allTakenLine: '{group} were quick. You will see {him} at the reveal. You can still help name {him}.',
    nameHim: 'Name {him}',
    // 01 section 3c.7.
    justTaken: 'Just taken by {nickname}',
    /** Server answers when the build has moved on under someone (gender-neutral: the base may not be chosen). */
    alreadyBorn: 'Your Grumani has already been born.',
    notBornYet: 'Your Grumani is not born yet.',
    // M3 default: tapping a card when you have already used your allowance.
    allowanceFull: 'You have added all {a} of your parts. Tap one of yours to change it.',
    // 01 screen 5 and Grumani-onboarding-cards.png.
    optionsTitle: 'Pick {his} {card}',
    onlyYou: 'Only you see this',
    chooseThis: 'Choose this',
    back: 'Back',
    // 01 screen 5b and Grumani-onboarding-1.png screen 5b.
    typeTitle: 'What kind of group is this?',
    typeLine: 'Optional. It helps {name} pick {his} jokes.',
    typeOtherLabel: 'What would you call it?',
    skip: 'Skip',
    // 01 screen 6 and Grumani-onboarding-2.png screen 6.
    nameTitle: 'What should we call {him}?',
    nameLine: 'Most votes wins when {heIs} born.',
    namePlaceholder: 'Suggest a name',
    suggestedSoFar: 'Suggested so far',
    votes: '{n} votes',
    vote1: '1 vote',
    voteButton: 'Vote',
    voted: 'Voted',
    nobodyNames: "If nobody names {him}, {heIs} Sam.",
    suggest: 'Suggest',
    nameTaken: 'Someone already suggested that name. Vote for it instead.',
    nameTooLong: 'That name is too long.',
    // 01 screen 7 and Grumani-onboarding-2.png screen 7.
    inviteTitle: 'Invite your group',
    inviteLine: '{name} is being built. {time} left.',
    shareLink: 'Share the link',
    copyLink: 'Copy link',
    copied: 'Copied',
    continue: 'Continue',
    shareMessage: 'Help us build a human. {group} has {time} left. {link}',
    // 01 screen 8 (live board) and Grumani-onboarding-2.png screen 8.
    boardTitle: '{name} is being built',
    timeLeft: '{time} left',
    revealedAtBirth: 'Revealed at birth',
    pickedLine: '{k} of 12 parts picked',
    waitingLine: '{k} of 12 parts picked · waiting for {people}',
    and: 'and',
    you: 'You',
    added: '{nickname} added {his} {card}',
    nudge: 'Nudge the chat',
    nudgeMessage: 'Still waiting on your part, {group}. {time} left. {link}',
    finishEarly: 'Finish early',
    finishTitle: 'Finish now? Unpicked parts are randomised.',
    finish: 'Finish',
    keepWaiting: 'Keep waiting',
    notifyLine: 'Allow notifications so we can tell you the moment {he} {arrives}.',
    // 01 section 2 "The 8 hours".
    filledLine: 'Nobody picked {his} {card}, so {he} got {option}.',
    // 01 screen 9 (reveal) and Grumani-onboarding-3.png.
    yourGoal: 'Your goal',
    revealOne: 'This is {name}. This is what you built together.',
    day0: 'Day 0',
    revealTwo: '…but {heIs} born at rock bottom.',
    revealThree: 'Now can your group get {name} back on track?',
    // M3 default: the rota arrives in M4, so the third screen lists who is looking after him (01 screen 11).
    lookingAfter: "Who's looking after {him}",
    meet: 'Meet {name}',
    shareBirth: 'Share {his} birth with the group',
    shareBirthMessage: '{name} was born at rock bottom. Can {group} get {him} back on track? {link}',
    tapToContinue: 'Tap to continue',
    // 01 screen 10 and Grumani-promise.png.
    promiseTitle: '{name} is a symbol of our friendship.',
    promiseLine: 'I promise to take care of {him} to the best of my abilities.',
    hold: 'Hold to promise',
    keepHolding: 'Keep holding',
    promised: 'Promised.',
    // 01 Flow 4 screen 1 and Grumani-onboarding-invited.png.
    invitedTitle: '{nickname} invited you to build a Grumani',
    invitedLine: '{k} of {n} parts picked · {time} left',
    invitedSmall: 'Takes a minute. No email, no sign-up.',
    letsBuild: "I'm 13 or older · Let's build",
    agree: 'By continuing you agree to the Terms and Privacy Policy.',
    bornTitle: '{name} was born.',
    bornLine: 'Join {group} to help look after {him}. Your first job starts tomorrow.',
    joinGroup: 'Join the group',
    // The web page (01 Flows 1 and 3; Grumani-onboarding-web.png).
    thatsAll: "That's all we need.",
    offerTitle: 'Do you want to know when {name} is born?',
    offerLine: 'Only the Grumani app can tell you the moment {he} {arrives}.',
    offerYes: 'Yes, get the app',
    notNow: 'Not now',
    codeBringsBack: 'If you get the app later, this code brings you back to your group.',
    openOnPhone: 'Open this link on your phone to join.',
    getTheApp: 'Get the app',
    getApp: 'Get the Grumani app',
    statusTitle: '{name} is at rock bottom.',
    download: 'Download Grumani to start caring for {name}',
    bornWebLine: 'Download Grumani to join {group}.',
    downloadGrumani: 'Download Grumani',
  },
  // The 12 card names (01 section 2). The live board's twelfth tile says "Extra" (Grumani-onboarding-2.png).
  cards: {
    face: 'Skin', // Owner, 17 Dec: "Skin", since this card picks the skin colour (no face shapes are drawn).
    eyes: 'Eyes',
    eyeColour: 'Eye colour',
    brows: 'Brows',
    nose: 'Nose',
    mouth: 'Mouth',
    hair: 'Hair',
    hairColour: 'Hair colour',
    top: 'Top',
    bottoms: 'Bottoms',
    shoes: 'Shoes',
    extra: 'Accessory or hat',
  },
  cardTiles: { extra: 'Extra' },
  groupTypes: {
    close_friends: 'Close friends',
    family: 'Family',
    school: 'School or class',
    sports: 'Sports team',
    housemates: 'Housemates',
    club: 'Club or hobby group',
    work: 'Work',
    other: 'Other',
  },
  me: {
    // Grumani-me.png.
    nicknameLabel: 'Your nickname',
    yourGrumanis: 'YOUR GRUMANIS',
    newGrumani: 'New Grumani',
    bonus: '+200',
    enterCode: 'Enter a code',
    defaultName: 'Sam',
  },
  home: {
    openGroup: 'Open the group',
    // Grumani-sheets.png screen 1 and 02 section 13.
    noGrumani: 'No Grumani yet',
    start: 'Start a Grumani',
    haveLink: 'Have a link? Open it to join.',
  },
  settings: {
    // Grumani-me.png screens 2 and 4; 02 section 8.
    title: 'Settings',
    backup: 'Back up your account',
    notYet: 'Not yet',
    backedUpApple: 'Backed up with Apple',
    backedUpGoogle: 'Backed up with Google',
    communityRules: 'Community rules',
    terms: 'Terms',
    deleteAccount: 'Delete account',
    deleteTitle: 'Delete your account?',
    deleteBody: "You'll fade out of every group. Your Grumanis stay with their groups.",
    // Owner, 30 Dec (store list): deleting does not stop a subscription, so it says so; and it asks twice (M7 brief).
    deleteBilling: 'Grumani+ keeps billing until you cancel it in {store}.',
    deleteButton: 'Delete my account',
    deleteSureTitle: 'Are you sure?',
    deleteSureBody: "This can't be undone.",
    deleteSureButton: 'Yes, delete my account',
    cancel: 'Cancel',
    version: 'Grumani {version}',
    // ERROR-MESSAGES rows 21, 22 and 33.
    restoreFailed: "That didn't work. Nothing has changed. Try again.",
    backupFailed: "We couldn't back up your account. Try again.",
    deleteFailed: "We couldn't delete your account. Nothing was changed. Try again.",
  },
  update: {
    // Grumani-new-screens.png screen 2: shown when the app is too old. One button, no way to dismiss.
    title: 'Update Grumani',
    line: 'This version is too old to keep going. Update and {name} will be right where you left {him}.',
    button: 'Update',
  },
  contact: {
    // Grumani-new-screens.png screen 6; 02 section 8; error message 32.
    title: 'Contact us',
    messageLabel: 'Your message',
    messagePlaceholder: 'How can we help?',
    emailLabel: 'Email, only if you want a reply',
    emailPlaceholder: 'name@email.com',
    emailHint: 'We use it only to reply, then delete it after 30 days.',
    send: 'Send',
    failed: "We couldn't send that. Your message is still here.",
    badEmail: "That email doesn't look right.",
    slow: 'Slow down a little. Try again later.',
    // After a send (default, DECISIONS 30 Dec).
    sent: 'Sent. Thanks for telling us.',
    done: 'Done',
  },
  restore: {
    // Grumani-arrival.png screen 5.
    title: 'Sign in to your backup',
    line: 'Your groups, points and clothes come back as they were.',
    apple: 'Continue with Apple',
    google: 'Continue with Google',
  },
  backup: {
    // 01 Flow 2 screen 11.
    done: 'Backed up. {name} is safe.',
    appleButton: 'Back up with Apple',
    googleButton: 'Back up with Google',
  },
  /**
   * M4b: Home, the Today card and Today's jobs (02 section 3.1; Grumani-home.png, -home-alldone.png,
   * -today-states.png, -rescue.png). {name} is the Grumani's name.
   */
  // What to do next once your job is done (owner, 25 Dec). Read every day, so plain words; the jokes are Sam's.
  next: {
    caress: 'Show {name} some love',
    // Owner, 30 Dec: says what to do and what it does (was "Caress {him} and see what happens").
    caressSub: 'Stroke {his} head to fill the love meter',
    shop: 'Get {name} something new',
    shopGo: 'Go to shop',
    chat: "See what the group's up to",
    chatSub: '{done} of {total} jobs done today',
    chatGo: 'Open chat',
    invite: '{name} needs more friends',
    inviteSub: 'Invite someone to look after {him}',
    inviteGo: 'Invite',
    tomorrow: 'Tomorrow: {change}',
    tomorrowIf: 'If all {total} jobs get done',
    home: 'Home',
  },
  // The Journey tab (02 section 6; Grumani-journey.png phones 1 and 2). M6c.
  journey: {
    dayOf: 'Day {day} of 30',
    toNormal: '{left} days to back to normal · streak {streak}',
    toNormalOne: '1 day to back to normal · streak {streak}',
    streakOnly: 'streak {streak}',
    theGoal: 'The goal',
    todayTag: 'Today · Day {day}',
    rockBottom: 'Rock bottom',
    backToNormal: 'Day 10 · Back to normal',
    // Owner, 30 Dec: the path also marks the day his shop opens.
    shopOpens: 'Day {day} · Shop opens',
    beforeAfter: 'Before and after',
    daysOf: '{days} days of {group} looking after {him}.',
    dayOfOne: 'One day of {group} looking after {him}.',
    firstDay: 'Day 0. This is where {name} starts.', // M6c default (first day: nothing to compare yet)
    dayTag: 'Day {day}',
    days: 'days',
    day: 'day',
    jobsDone: 'jobs done',
    flies: 'flies',
    share: 'Share',
    keepAtBest: 'Keep {name} at {his} best',
    oneMoreBadDay: 'One more bad day and {he} slips',
    // The parts drawn on 29 Dec (owner picked option A for each).
    thisWeek: 'This week',
    full: 'full',
    soClose: 'so close',
    slipped: 'slipped',
    weekdays: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
    tomorrowIf: 'Tomorrow, if all {total} get done',
    streakAndBadges: 'Streak and badges',
    groupStreak: 'Group streak',
    yourStreak: 'Your streak',
    badges: { first_full_day: 'First full day', seven_day_streak: '7-day streak', back_to_normal: 'Back to normal', goal_reached: 'Goal reached', perfect_scores: 'Perfect scores' },
    oneMoreBadDayThey: 'One more bad day and they slip',
    shareNumbers: '{days} days · {jobs} jobs · {flies} flies',
    shareNumbersOne: '1 day · {jobs} jobs · {flies} flies',
    numbers: ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'],
  },
  today: {
    asleepTitle: "{name}'s asleep",
    asleepSub: 'Jobs open at 7am',
    yourJob: 'Your job: {job}',
    twoJobs: '{count} jobs: {jobs}',
    byNine: 'by 9pm · +10, perfect +15',
    byNineEach: 'by 9pm · +10 each, perfect +15',
    doIt: 'Do it',
    doNext: 'Do next',
    caress: 'Caress',
    rescueTitle: 'Rescue {name}',
    rescueSub: '{count} jobs left · until 4am',
    rescueSubOne: '1 job left · until 4am',
    rescue: 'Rescue',
    lateJoiner: "You're on the rota from tomorrow",
    lateJoinerSub: 'Caress today? +5',
    welcomeBack: 'Welcome back!',
    // Owner, 28 Dec: only a caress or a rescue brings an away person back, and the card must say why and what next.
    welcomeBackSub: 'You were away, so your jobs went to the others. Stroke {name} to rejoin. Your next job comes tomorrow.',
    fellAsleep: '{name} fell asleep',
    // Owner, 29 Dec: with everyone away there are no jobs, so "Do any job" led nowhere. A caress wakes him.
    fellAsleepSub: 'Stroke {him} to wake {him}. Jobs come back tomorrow.',
    wakingUp: '{name} is waking up',
    wakingUpSub: 'Jobs come back tomorrow at 7am',
    listTitle: "Today's jobs",
    listDone: '{done} of {total} done',
    you: 'You',
    caressRow: 'Caress',
    toDo: 'To do',
    opensSeven: 'Opens 7am',
    byNineRow: 'by 9pm',
    done: 'Done ✓',
    rescuedBy: 'rescued by {who}',
    away: 'Away',
    today: 'Today',
    perfect: '+{points} perfect',
    dayLine: '{group} · Day {day} of 30',
    // The caress (GRUMANI 4, Grumani-caress.mp4).
    strokeHint: 'Stroke {his} head',
    // Owner, 19 Dec: clearer caress instructions (wording for the owner's approval, docs/DECISIONS.md).
    strokeHintSub: 'Rub back and forth until the love meter is full',
    lovedToday: 'Loved for today',
    // What he says when the love meter fills (owner, 19 Dec: "something cute"; for the owner's approval).
    caressLines: ['Hehe. That tickles.', 'Again tomorrow? Same time?', "I'd purr if I knew how.", 'Best. Head rub. Ever.', "Okay, I'm a bit emotional now.", "My hair just went soft. Don't look."],
    loveMeter: 'Love meter',
    alreadyCounted: '{name} loves it (already counted today)',
    // Offline (ARCHITECTURE-RULES 10).
    savedOffline: 'Saved. Sends when you are back online.',
    // The same, on the job's row: played, not with the server yet (owner, 27 Dec).
    savedRow: 'Saved, not sent yet',
  },
  /** M4b: the mini-games (GRUMANI 4 "Mini-games and scores"; Grumani-games.png, Grumani-reward.png). */
  games: {
    names: { feed: 'Meal', wash: 'Shower', brain: 'Brain', gym: 'Gym', tidy: 'Tidy' },
    caught: 'Caught {n}',
    missed: 'Missed {n}',
    // How to play, before the first go at each game (owner, 24 Dec): what to do, how, and what comes after the round.
    howTo: {
      feed: { title: 'Catch the food', how: 'Slide him left and right so it lands in his mouth.' },
      wash: { title: 'Scrub him clean', how: 'Rub every dirty spot before the time runs out.' },
      brain: { title: 'Answer {n} questions', how: 'You have {s} seconds for all of them.' },
      gym: { title: 'Lift on green', how: 'Tap Lift when the marker is in the green.' },
      tidy: { title: 'Bin the rubbish', how: 'Swipe up to throw each piece in the bin.' },
    },
    howToThen: 'Then a bonus run: keep going until you miss.',
    play: 'Play',
    // Owner, 19 Dec: the games play like real mobile games (wording for the owner's approval, docs/DECISIONS.md).
    tidyHint: 'Swipe up to throw it in the bin',
    tidySwish: 'Swish!',
    tidyRimIn: 'Off the rim!',
    tidyShort: 'Too short',
    tidyLong: 'Too far',
    tidyWide: 'Too wide',
    inARow: '{n} in a row!',
    feedHint: 'Slide him so the food drops in his mouth',
    feedYum: 'Yum!',
    correct: 'Correct!',
    notQuite: 'Not quite',
    faster: 'Faster',
    maths: 'Maths',
    trivia: 'Trivia',
    questionOf: 'Question {n} of {total}',
    repOf: 'Rep {n} / {total}',
    liftHint: 'Tap Lift when the marker is in the green',
    lift: 'Lift',
    perfectLift: 'Perfect lift',
    spots: 'Spots {n} / {total}',
    rinsing: 'Rinsing',
    sudsWashOff: 'The suds wash off',
    washDone: 'Done',
    fresh: 'Fresh',
    fliesGone: 'Flies gone',
    smellGone: 'Smell gone',
    // The cross top left (02 section 8b, 3.2).
    leaveTitle: 'Leave the game?',
    leaveNotUsed: 'Your go is not used up. You can play again today.',
    leaveCounts: 'Your score so far counts.',
    keepPlaying: 'Keep playing',
    leave: 'Leave',
    // The reward moment (GRUMANI 4 "Every reward feels good").
    perfectStamp: 'PERFECT!',
    perfectTitle: 'Perfect {thing}!',
    goodTitle: 'Good {thing}',
    things: { feed: 'meal', wash: 'shower', brain: 'brain', gym: 'workout', tidy: 'tidy-up' },
    scoreLine: { feed: '{got} of {of} caught', wash: '{got} of {of} spots', brain: '{got} of {of} right', gym: '{got} of {of} in the green', tidy: '{got} of {of} in first time' },
    perfectBonus: 'Perfect · +50% bonus',
    hints: { feed: 'Catch them all for +50%', wash: 'Scrub every spot for +50%', brain: 'Get all 3 right for +50%', gym: 'Lift all 8 in the green for +50%', tidy: 'No misses for +50%' },
    jobsToday: '{done} of {total} jobs done today',
    dailyMax: 'Daily max reached',
    nice: 'Nice',
    caressTitle: 'Caress',
    // 02 section 13: two people rescue the same job at once.
    justDid: '{who} just did it',
    // The bonus run and group records (GRUMANI 4, decided 21 Dec).
    beat: 'Beat {n}',
    firstRecord: 'Set the first record',
    bonusRun: 'BONUS RUN',
    bonusRunSub: 'Keep going until you miss',
    // Tidy: a card before the bin starts to slide (feedback, 24 Dec: it moved without warning).
    binMoves: 'Now the bin moves',
    binMovesSub: 'Throw where it is going. The first miss ends the run.',
    binReady: "I'm ready",
    run: 'Run {n}',
    runOver: 'Run over',
    newRecord: 'NEW RECORD!',
    firstRecordSet: 'First record',
    personalBest: 'Personal best',
    yourBest: 'Your best {n}',
    runLine: 'Run {n}',
    recordLine: 'Group record {n}',
    washRound: '{s} seconds',
    recordBy: '{who} {n}',
    bestToday: 'Today {n}',
  },
  /** M4b: the big moments over Home (02 section 3.5; Grumani-journey.png panels 3 and 4; the moment videos). */
  moments: {
    dayDone: 'DAY {day} DONE!',
    allJobs: 'All {total} jobs · {group}',
    yesterday: 'Yesterday',
    todayTag: 'Today',
    dayDoneTitle: 'Day {day} done',
    samSays: '{name}: "{line}"',
    jobs: 'Jobs',
    streak: 'Streak',
    groupPot: 'Group pot',
    tomorrowIf: 'Tomorrow, if all {total} get done',
    goodMorning: 'Good morning',
    overnight: 'Overnight: {change}',
    dayChip: 'Day {day} · {left} days to normal',
    dayChipNormal: 'Day {day} of 30',
    soClose: 'So close',
    slippedBack: 'Slipped back',
    yesterdayJobs: '{done} of {total} jobs done yesterday',
    stillDay: 'Still day {day} · no step forward',
    dayToDay: 'Day {from} → Day {to}',
    ok: 'OK',
  },
  /** M6a: notifications on the phone (02 sections 8 and 9; docs/ERROR-MESSAGES.md 9 and 10; Grumani-notifications.png 4). */
  notify: {
    banner: "Turn on notifications or you'll miss {name}'s SOS",
    turnOn: 'Turn on',
    refused: 'You said no to notifications. You can change that any time.',
    openSettings: 'Open settings',
    row: 'Notifications',
    on: 'On',
    off: 'Off',
    nudge: 'Nudge',
    nudged: 'Nudged', // approved 28 Dec
  },
  /**
   * M6a: the group chat (Doc 2 section 5; Grumani-chats.png, -chat-m6a.png, -chat-more.png, -chat-privacy.png).
   * "M6a default" lines are logged in docs/DECISIONS.md under 28 Dec.
   */
  chat: {
    listTitle: 'Chats',
    disappear: 'Messages disappear after 24 hours',
    opensAtBirth: 'Chat opens at birth',
    another: 'Got another group chat?',
    privacyTitle: 'The group chat that never leaks.',
    // Owner, 27 Dec: each message has its own 24 hours.
    privacyBody: "Every message is wiped 24 hours after it's sent. What you say here doesn't stay.",
    privacyShort: "Every message is wiped 24 hours after it's sent.",
    gotIt: 'Got it',
    opensWhenBorn: 'Opens when {name} is born',
    placeholder: 'Message',
    invite: 'Invite',
    members: '{n} members',
    oneMember: '1 member',
    day: 'Day {day}',
    report: 'Report',
    block: 'Block {name}',
    reported: "Reported. Thanks, we'll look at it.",
    // 02 section 5 and error message 30: only the sender sees it, where the message was.
    removed: 'A message you sent broke the rules and was removed.',
    banned: "You can't send messages until {date}. You can still look after {name}.",
    solo: 'Invite someone to chat.',
    offline: "You're offline. Messages send when you're back.",
    gifButton: 'GIF',
    gifTitle: 'GIFs',
    gifSearch: 'Search KLIPY',
    gifPowered: 'Powered by KLIPY',
    gifDown: "GIFs aren't loading right now.",
    gifDownSub: 'Text and emoji still work.',
    tryAgain: 'Try again',
    gifUnavailable: 'GIF unavailable',
    slideToCancel: 'Slide to cancel',
    voiceNote: 'Voice note',
    earlier: 'Earlier messages', // approved 28 Dec
    mute: 'Mute chat',
    on: 'On',
    off: 'Off',
    blockedTitle: 'Blocked people',
    unblock: 'Unblock',
    noneBlocked: "You haven't blocked anyone.", // approved 28 Dec
    newMessages: '{n} new messages', // approved 28 Dec
    oneNewMessage: '1 new message', // approved 28 Dec
    yesterday: 'Yesterday',
    // 02 section 5, the creator bonus card: the line, then a New Grumani button under it.
    creatorCard: '{who} earned {points} for starting the group. Start your own',
  },
  /** M4b: the group vote card "Who is most likely to..." (GRUMANI 4; Doc 2 section 5). */
  vote: {
    title: 'Group vote',
    votes: '{n} votes',
    oneVote: '1 vote',
    closesIn: 'Closes in {time}',
    closed: 'Final result',
    hidden: 'Vote to see the results',
    none: 'No vote right now. Every 3 days {name} asks the group a question.',
  },
  /**
   * M5: the shop, the wardrobe, spending votes and Decorate (02 section 7 and 3.4; Grumani-shop.png, -shop-more.png,
   * -shop-need.png, -wardrobe.png, -decorate.png, -chat-more.png). "M5 default" lines are logged in docs/DECISIONS.md.
   */
  shop: {
    opensOn: 'Shop opens on day 7',
    opensWhenBorn: 'Opens when {name} is born',
    pointsWait: 'Your points keep building up until then.', // M5 default
    segShop: 'Shop',
    segWardrobe: 'Wardrobe',
    yourPoints: 'Your points',
    groupPot: 'Group pot',
    onHold: '{pot} · {hold} on hold',
    sections: { tops: 'Tops', bottoms: 'Bottoms', shoes: 'Shoes', hats: 'Hats', accessories: 'Accessories', hair: 'Hair', room: 'Room' },
    spots: { backwall: 'Back wall', leftwall: 'Left wall', rightwall: 'Right wall', window: 'Window', ceiling: 'Ceiling', bed: 'Bed', desk: 'Desk', seat: 'Seat', floor: 'Rugs', flooring: 'Flooring', corner: 'Corner', walls: 'Wall colour', mark: 'Grumani mark' },
    newItems: 'New items every 24h', // owner, 24 Dec
    allSpots: 'All', // M5 default
    inWardrobe: '✓ In wardrobe',
    inRoom: '✓ In {his} things', // M5 default (room pieces)
    premium: 'Premium',
    plusWord: 'Grumani+',
    back: 'Shop',
    onHim: 'On {name}',
    inHisRoom: 'Trying it in {his} room',
    buyPoints: 'Buy with my points',
    needMore: 'Need {n} more',
    ask: 'Ask the group · pot has {n}',
    askChip: 'Ask the group · you chip in {n}',
    voteStarted: 'Vote started in the chat',
    voteRunning: 'A group vote is running ({item}, {time} left)',
    voteRunningShort: 'A group vote is already running.',
    bought: '{item} is in the wardrobe', // M5 default
    // Shown only after a paid item was bought (owner, 30 Dec: "It stays with Sam." OK).
    staysWith: 'It stays with {name}.',
    boughtForRoom: '{item} is in {his} things', // M5 default
    wearNow: 'Wear now',
    placeNow: 'Put it in {his} room', // M5 default
    boughtBy: 'Bought by {nickname}',
    boughtByGroup: 'Bought by the group',
    alreadyHis: 'That one is already in the wardrobe.', // M5 default
    buyMoney: 'Buy · {price}',
    takePlus: 'Take it with Grumani+',
    takePlusLine: '2 premium items a week · {price} a month',
    takePlusLeft: '{left} of {all} left this week',
    backMonday: 'Back Monday',
    takeTitle: 'Take the {item}?',
    takeBody: 'It uses 1 of your 2 Grumani+ items this week. You will have {left} left until Monday.',
    takeIt: 'Take it',
    notNow: 'Not now',
    cancel: 'Cancel',
    backWithPlus: 'Back with Grumani+',
    noPlus: 'You need Grumani+ for that.', // M5 default (server refusal, never a screen's own words)
    notToday: 'That colour has gone for today. The shop has a new one.', // M5 default (server refusal, just after 4am)
    // The wardrobe.
    wearing: '{HeIs} wearing',
    trying: 'Trying it on', // M5 default
    owned: 'Owned',
    wearingNow: 'Wearing',
    lockedBy: "Locked by {nickname}'s outfit for {time}",
    lockedNow: 'The outfit is locked for now.', // M5 default (server refusal)
    outfitBy: 'Outfit by {nickname}',
    clash: 'No {acc} with a {hat}',
    clashShort: 'Those two do not go together.', // M5 default (server refusal)
    notHis: 'That one is not in the wardrobe.', // M5 default (server refusal)
    nothingYet: 'Nothing here yet. The Shop has some.', // M5 default
    // The spending vote card (Grumani-chat-more.png 3 and 4) and chipping in.
    asks: '{nickname} asks · {n} group points',
    votedLine: '{k} of {n} voted · closes in {time}',
    potPays: 'The pot pays {n}', // M5 default
    chipInsLine: 'Chipped in: {list}', // M5 default
    yes: 'Yes · {n}',
    no: 'No · {n}',
    chipIn: 'Chip in',
    chipTitle: 'Chip in for the {item}', // M5 default
    chipBody: '{n} still needed. If the vote fails, your points come back.', // M5 default
    chipTooMuch: 'That is more than is still needed.', // M5 default (server refusal)
    voteClosed: 'That vote has closed.', // M5 default
    notAVoter: 'This vote started before you were in it.', // M5 default
    closedPassed: '{item} vote closed: Bought',
    closedTie: '{item} vote closed: No buy (tie)',
    closedFailed: '{item} vote closed: No buy',
    cameBack: 'Your {n} came back to you',
    // Decorate.
    done: 'Done',
    decorate: 'Decorate',
    decorateLine: 'Tap a spot to change it. The Grumani mark above the bed stays.',
    spotsCount: '12 spots',
    tapToPlace: 'Tap one to place it',
    inTheRoom: 'In the room',
    starter: 'Starter', // M5 default: the free piece every spot begins with
    getMore: 'Get more',
  },
  /** M5: the Grumani+ sheet and the store's own situations (02 section 7; docs/ERROR-MESSAGES.md rows 23 to 27). */
  plus: {
    title: 'Grumani+',
    perMonth: '{price} a month',
    line1: '2 premium items every week, one colour each',
    line2: 'Take them on any Grumani you are in',
    subscribe: 'Subscribe · {price} a month',
    renewIos: 'Renews every month until you cancel. Cancel any time in your App Store subscriptions; deleting the app does not cancel it. Payment is taken from your Apple Account when you confirm.',
    renewAndroid: 'Renews every month until you cancel. Cancel any time in your Google Play subscriptions; deleting the app does not cancel it. Payment is taken from your Google Account when you confirm.',
    terms: 'Terms of Use',
    privacy: 'Privacy Policy',
    restore: 'Restore purchases',
    manage: 'Manage Grumani+',
    notSubscribed: 'Not subscribed',
    subscribed: 'Subscribed',
    endsOn: 'Ends {date}', // M5 default
    pending: 'Your purchase is waiting for approval. It will appear when it goes through.',
    failed: "The store couldn't complete that. You haven't been charged. Try again later.",
    tryAgain: 'Try again',
    nothingFound: "We couldn't find any purchases on this account.",
    restored: 'Your purchases are back.', // M5 default
    notNow: 'Not now',
    late: "Your purchase went through. It can take a minute to show. If it doesn't, Contact us.",
    ok: 'OK',
  },
  /** M5: the wallet sheet (02 section 7) and the leaderboard (02 section 4b; Grumani-leaderboard.png). */
  wallet: {
    title: 'Wallet',
    yourPoints: 'Your points',
    groupPot: 'Group pot',
    today: 'Today',
    todayOf: '{n} of {max}',
    movements: 'Last movements',
    none: 'Nothing yet. Do a job and your first points land here.', // M5 default
    perfect: '{job}, perfect',
    kinds: { job: 'Job', perfect_job: 'Perfect job', caress: 'Caress', vote: 'Who is most likely to...', creator_bonus: 'New Grumani bonus', purchase: 'Bought', chip_in: 'Chipped in', chip_in_back: 'Chip-in came back', merge: 'Moved from your other account', dev_gift: 'Test points' },
    chipFor: '{item}, chipped in', // M5 default
    toSpend: 'To spend',
    lifetime: 'Lifetime points',
    bestStreak: 'Best streak',
    days: '{n} days',
    oneDay: '1 day',
  },
  leaderboard: {
    // Owner, 29 and 30 Dec: the leaderboard says when a member is away.
    away: 'Away',
    title: 'Leaderboard',
    subtitle: 'Lifetime points',
    offer: 'Start a Grumani with another group chat and get ',
    offerPoints: '200 points',
  },
  care: {
    // A record or job by someone who has since gone (owner, 21 Dec: group records).
    someone: 'Someone',
    // docs/ERROR-MESSAGES.md row 13 and 02 section 13.
    tooLate: 'Too late, that day closed at 4am.',
    // M4a defaults (no wording in the docs yet; M4b's screens may replace them with drawn states).
    tooEarly: 'Jobs start at 7am.',
    notYours: "That one isn't yours. Anyone can rescue it after 9pm.",
    alreadyDone: 'That job is already done.',
    caressDone: 'You have already caressed today.',
    notBorn: 'Your Grumani is not born yet.',
  },
  /**
   * Push wording (M6a; GRUMANI 9 and 16.17). One Grumani: the lines of design/screens/Grumani-notifications.png.
   * Several Grumanis: the combined lines the owner approved on 27 Dec 2026. {name} is the Grumani's own name,
   * {names} a list ("Sam, Gina and Rex"), {job} the job's name, {jobs} "Mark's brain and Sara's tidy".
   */
  push: {
    morningJob: 'Morning. Your {job} is waiting. {name} is on Day {day}.',
    morning: 'Morning. {name} is on Day {day}.',
    // GRUMANI 4: added to the morning push of a group whose vote closed since yesterday's.
    votesFinal: 'Final votes are in.',
    morningMany: 'Morning. {names} are waiting for you.',
    reminderShower: "Your {job} still isn't done. {He} can smell {himself}.",
    reminder: "Your {job} still isn't done. {name} is waiting.",
    reminderMany: "Your jobs for {names} still aren't done.",
    // Owner, 28 Dec: the people, never the jobs, the first two by name and the rest counted; no "until 4am".
    rescue: 'Rescue {name}: help {people}.',
    rescueTwo: '{a} and {b}',
    rescueMore: '{a}, {b} and {n} more',
    rescueMany: 'Rescue time: {names} still have jobs open.',
    away: '{name} misses you. {HeIs} on Day {day}.',
    chatGif: '{who} sent a GIF',
    chatVoice: '{who} sent a voice note',
    born: '{name} is born. Come and meet {him}.',
    nudge: '{who} nudged you. {name} is knocking on the glass.',
    manyTitle: 'Grumani',
  },
} as const;

export type Messages = typeof messages;

/** Fill `{key}` placeholders. */
/** What each job is called on Home and in the wallet. */
export const jobWords = {
  meal: 'Feed',
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  shower: 'Shower',
  morning_shower: 'Morning shower',
  night_shower: 'Night shower',
  brain_2: 'Brain 2',
  gym_2: 'Gym 2',
  tidy_2: 'Tidy 2',
  brain: 'Brain',
  gym: 'Gym',
  tidy: 'Tidy',
} as const;

export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}
