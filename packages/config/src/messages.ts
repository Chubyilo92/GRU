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
    pageLine: 'Type the code from the web page. Your web parts will join this phone.',
    sheetTitle: 'Enter a code',
    sheetLine: 'Built something on the web? Type your code to bring it here.',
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
    // Grumani-me.png and Grumani-chats.png (owner, 19 Dec): the Grumani's name, the group and his day underneath.
    // While he is being built he has no name yet: "Being built" (the switcher picture), the group underneath.
    beingBuilt: 'Being built',
    rowLine: '{group} · Day {day}',
    rowLineBuilding: '{group} · Building',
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
    deleteAccount: 'Delete account',
    deleteTitle: 'Delete your account?',
    deleteBody: "You'll fade out of every group. Your Grumanis stay with their groups.",
    deleteButton: 'Delete my account',
    cancel: 'Cancel',
    version: 'Grumani {version}',
    // ERROR-MESSAGES rows 21, 22 and 33.
    restoreFailed: "That didn't work. Nothing has changed. Try again.",
    backupFailed: "We couldn't back up your account. Try again.",
    deleteFailed: "We couldn't delete your account. Nothing was changed. Try again.",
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
  care: {
    // docs/ERROR-MESSAGES.md row 13 and 02 section 13.
    tooLate: 'Too late, that day closed at 4am.',
    // M4a defaults (no wording in the docs yet; M4b's screens may replace them with drawn states).
    tooEarly: 'Jobs start at 7am.',
    notYours: "That one isn't yours. Anyone can rescue it after 9pm.",
    alreadyDone: 'That job is already done.',
    caressDone: 'You have already caressed today.',
    notBorn: 'Your Grumani is not born yet.',
  },
} as const;

export type Messages = typeof messages;

/** Fill `{key}` placeholders. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}
