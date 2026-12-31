/**
 * Every number and switch in Grumani lives here (CLAUDE.md: no number is hard-coded elsewhere).
 * Each value is copied from GRUMANI.md, BLUEPRINT.md or docs/ARCHITECTURE-RULES.md; the source is
 * named beside it. Change a rule there first, then here.
 */

export const JOURNEY_TYPES = ['grumani'] as const;
export type JourneyType = (typeof JOURNEY_TYPES)[number];

export const config = {
  /** ARCHITECTURE-RULES 8.1: the default value of the `journey_type` column. */
  defaultJourneyType: 'grumani' as JourneyType,

  /** BLUEPRINT 4 and GRUMANI 4 "Timing". Hours are local to the group's (creator's) time zone. */
  day: {
    resetHour: 4,
    jobsFromHour: 7,
    jobsUntilHour: 21,
    rescueUntilHour: 3,
    rescueUntilMinute: 59,
  },

  /** GRUMANI 3 and section 16.5. */
  journey: {
    steps: 30,
    goalDay: 30,
    stayThreshold: 0.6,
    fullDayStep: 1,
    catchUpExtraStep: 1,
    underThresholdStep: -1,
    nothingDoneStep: -2,
    recoveryDays: 10,
    neglectUndoneDaysPerFullCareDay: 2,
    /** GRUMANI 2 "After day 30": the first under-60% day is a warning, the second in a row slips him one step. */
    goalBadDaysBeforeSlip: 2,
    goalSlipStep: -1,
  },

  /** The Journey tab (02 section 6, M6c): how far back "This week" looks and what earns each badge. */
  journeyTab: {
    weekDays: 7,
    /** The "7-day streak" badge: the group's streak reaches this. */
    streakBadgeDays: 7,
    /** The "perfect scores" badge: this many perfect scores by one person in the group. */
    perfectScoresForBadge: 1,
  },

  /**
   * GRUMANI 2 "Recovery (day 0 to 10)": what shows on Sam by his day. Lists are indexed by Sam's day; past the end of
   * a list the last value holds. The drawings themselves come from packages/avatar; these are the rule's own numbers.
   */
  path: {
    smellLinesByDay: [6, 5, 4, 3, 2, 1, 0] as const,
    fliesByDay: [10, 7, 5, 3, 2, 1, 0] as const,
    missingTeethAtRockBottom: 2,
    teethReturnOnDay: 7,
    yellowFadesOnDay: 9,
    /** "One visible change per day": the line for the step Sam reaches overnight. */
    changeByDay: {
      1: 'Smell fading, 3 flies fewer',
      2: 'Fitter, standing straighter',
      3: 'Acne half gone',
      4: 'Hair growing back on top',
      5: 'Double chin gone',
      6: 'Hair growing to the chosen style',
      7: 'Teeth return',
      8: 'Hair growing to the chosen style',
      9: 'Yellow fades',
      10: 'Back to normal',
    } as Record<number, string>,
  },

  /**
   * GRUMANI 4 "How many jobs" and "Instant vs overnight". Each job belongs to one need; a need with several jobs
   * (3 meals, 2 showers) is cleared a share at a time. Lists are in the order the rules name them.
   */
  care: {
    jobsBySize: {
      5: ['meal', 'shower', 'brain', 'gym', 'tidy'],
      6: ['meal', 'lunch', 'shower', 'brain', 'gym', 'tidy'],
      7: ['meal', 'lunch', 'shower', 'night_shower', 'brain', 'gym', 'tidy'],
      8: ['breakfast', 'lunch', 'dinner', 'morning_shower', 'night_shower', 'brain', 'gym', 'tidy'],
      // One game for every member (owner, 22 Dec): from 9, a second gym, tidy, brain, then a third shower.
      9: ['breakfast', 'lunch', 'dinner', 'morning_shower', 'night_shower', 'brain', 'gym', 'gym_2', 'tidy'],
      10: ['breakfast', 'lunch', 'dinner', 'morning_shower', 'night_shower', 'brain', 'gym', 'gym_2', 'tidy', 'tidy_2'],
      11: ['breakfast', 'lunch', 'dinner', 'morning_shower', 'night_shower', 'brain', 'brain_2', 'gym', 'gym_2', 'tidy', 'tidy_2'],
      12: ['breakfast', 'lunch', 'dinner', 'morning_shower', 'shower', 'night_shower', 'brain', 'brain_2', 'gym', 'gym_2', 'tidy', 'tidy_2'],
    } as const,
    needOfJob: {
      meal: 'hunger',
      breakfast: 'hunger',
      lunch: 'hunger',
      dinner: 'hunger',
      shower: 'hygiene',
      morning_shower: 'hygiene',
      night_shower: 'hygiene',
      brain_2: 'brain',
      gym_2: 'fitness',
      tidy_2: 'tidy',
      brain: 'brain',
      gym: 'fitness',
      tidy: 'tidy',
    } as const,
    /** GRUMANI 4 "Timing": one attempt per job per day. */
    attemptsPerJobPerDay: 1,
    /** GRUMANI 4 "Caressing": counts once a day. */
    caressesCountedPerDay: 1,
  },

  /** GRUMANI 8. */
  moods: {
    /** Highest priority first. */
    priority: ['angry', 'sad', 'starving', 'disgusted', 'sleepy', 'confused', 'smug', 'happy'] as const,
    smugStreakDays: 5,
    maxNamesInLine: 3,
    /** "about 20 per mood": the file must hold at least this many for each mood. */
    minLinesPerMood: 20,
    /** M6d (owner, 30 Dec): after a job, he is happy and thanks the person who did it for this long, then goes back to what is still open. */
    thanksSeconds: 60,
  },

  /** GRUMANI 5. */
  groups: {
    minMembers: 1,
    maxMembers: 12,
    maxGroupsPerPerson: 10,
    awayAfterDaysWithoutJob: 2,
    removePromptAfterAwayDays: 14,
    minAgeYears: 13,
    maxJobsPerDayInBigGroup: 12,
    maxDaysWithoutRealJob: 2,
  },

  /** GRUMANI 4 "How many jobs": members -> jobs per day. */
  jobsPerGroupSize: {
    '1-5': 5,
    '6': 6,
    '7': 7,
    '8-12': 8,
  },

  /** M2 identity and groups (docs/build/M2.md). Defaults chosen in M2 are logged in docs/DECISIONS.md. */
  identity: {
    /** Invite codes: 8 characters (M2 brief). Personal codes (web guests): 5, as drawn in Grumani-arrival.png. */
    inviteCodeLength: 8,
    personalCodeLength: 5,
    /** No confusing characters: no 0/O, 1/I/L. */
    codeAlphabet: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
    /** Guess limits: wrong codes allowed per person, and per network address, in the window. */
    wrongCodeGuessesPerPerson: 10,
    wrongCodeGuessesPerAddress: 30,
    wrongCodeWindowMinutes: 60,
    /** How long a rate-limit or wrong-guess row is kept. Longer than the longest window that reads them (one day). */
    attemptsKeptHours: 48,
    /** Rate limits per window. */
    groupsCreatedPerPersonPerDay: 20,
    webGuestsPerAddressPerHour: 20,
    /** 02 section 4: group name up to 30 characters. Nicknames: up to 20 (no number in the docs). */
    groupNameMaxLength: 30,
    nicknameMaxLength: 20,
    /** 01 section 5.3: the "How many of you?" stepper starts at 5. */
    defaultGroupSize: 5,
    /** Cleanup job: abandoned web guests and unborn groups are removed after this many days. */
    cleanupAfterDays: 30,
    /** A ticket that lets a fresh account be merged into a backup after signing in. */
    mergeTicketMinutes: 15,
    /** M5: how often one person may make the server ask RevenueCat about them. */
    storeSyncsPerTenMinutes: 30,
    /** Age signals (TECH-COMPLIANCE 4b): below this lower bound the store says the person is too young. */
    minAgeFromStoreSignal: 13,
  },

  /** 01-WEB-AND-ONBOARDING and GRUMANI memory of build rules. */
  build: {
    deadlineHours: 8,
    /** M3 default: a suggested name is at most 20 characters, like a nickname (no number in the docs). */
    nameMaxLength: 20,
    /** M3 default: how many "Sara added his hair" lines the live board shows. */
    liveLines: 3,
  },

  /** GRUMANI 4 "The group vote" and section 7. */
  votes: {
    closeAfterHours: 8,
    whoIsMostLikelyEveryDays: 3,
    whoIsMostLikelyMinActiveMembers: 4,
    spendingMajorityActiveWithinDays: 7,
    /** Doc 2 section 7: the Chip in sheet's amounts, before "the rest". */
    chipInAmounts: [10, 25, 50] as const,
  },

  /** GRUMANI 7. */
  points: {
    job: 10,
    perfectJob: 15,
    caress: 5,
    vote: 5,
    potBonusRate: 0.3,
    dailyCapPerPerson: 100,
    /** GRUMANI 7: the cap's day runs 4am to 4am in the person's own phone time zone. */
    capResetHour: 4,
    creatorBonus: 200,
    creatorBonusMinMembers: 3,
    perfectBonusRate: 0.5,
    shopTiers: [50, 150, 400] as const,
  },

  shop: {
    opensOnDay: 7,
    outfitLockHours: 2,
    /** GRUMANI 11: "Wear limit: ... up to 2 accessories". */
    maxAccessories: 2,
    /** GRUMANI 7 and 16.15: an extra colour of an owned item costs about 30% of full price (15 / 45 / 120). */
    extraColourRate: 0.3,
    /** Bought pieces show in his room from the day the shop opens; earlier days keep their own room (22 Dec). */
    piecesShowFromDay: 7,
    premiumPriceGbp: 1.99,
    grumaniPlusPriceGbp: 3.99,
    grumaniPlusItemsPerWeek: 2,
    /** Doc 2 section 7: the wallet sheet lists the last 20 movements. */
    walletMovements: 20,
    /**
     * The two products in App Store Connect and Google Play (docs/DECISIONS.md, 22 Dec): one Premium item (bought again
     * for each item, so a consumable the server turns into an item kept forever) and the monthly subscription.
     */
    products: { premiumItem: 'grumani_premium_item', plusMonthly: 'grumani_plus_monthly' },
  },

  /** GRUMANI 4 "Caressing". */
  caress: {
    /** Seconds of stroking to fill the love meter (owner, 19 Dec: 30% shorter than the first 10). */
    seconds: 7,
    /** While stroking: a light tick this often, and a stronger one at each quarter of the meter (owner, 19 Dec). */
    tickMs: 200,
  },

  /**
   * GRUMANI 4 "Mini-games and scores" (M4b). Numbers the rules give are marked; the rest are the pictures'
   * (design/screens/Grumani-games.png) or simplest defaults, logged in docs/DECISIONS.md (19 Dec).
   */
  games: {
    /** Feed (owner, 20 and 21 Dec: 30 seconds, getting a little faster every 10 seconds from the start; was one minute
     * with a faster last 20 seconds): three steps of 10 seconds; each step more food lands (feedPerStep) and it falls
     * faster (feedFallFirst down to feedFallLast); a "Faster" tag flashes at each new step. From 20 seconds it stays
     * at that top speed (about the old version's fast end), and the bonus run keeps it. */
    feedSeconds: 30,
    feedStepSeconds: 10,
    feedPerStep: [6, 8, 11],
    /** Feed: every piece in the game (the sum of feedPerStep). */
    feedPieces: 25,
    /** Feed: earlier round sizes still accepted from phones that have not updated yet (21 Dec: 33 before it was made gentler). */
    feedPiecesBefore: [33],
    feedFallFirst: 2.1,
    feedFallLast: 1.75,
    /** Feed (owner, 19 Dec): the food drops in front of him and only counts if it goes in his mouth: the opening is
     * this share of his drawing's width each side of the middle (about his lips). The first piece comes at once and
     * falls in this many seconds (calm, then the faster last part). */
    feedLipsHalf: 0.06,
    /** Brain: 1 maths question and 2 trivia from two different categories, one 30-second timer for all three (rules). */
    brainSeconds: 30,
    brainMaths: 1,
    brainTrivia: 2,
    /** Brain: answers reaching the server this long after the 30 seconds still count (the phone's timer is the real one). */
    brainGraceSeconds: 5,
    /** Brain: Sam looks Confused for "a few seconds" after a wrong answer (rules). */
    confusedSeconds: 3,
    /** Gym: 8 reps (rules). */
    gymReps: 8,
    /** Gym: a tap counts if the marker touched the green at any point in this many ms before it (the screen shows it a
     * little late, and so does a thumb). The tap and the marker share one thread since 26 Dec, so this covers eyes and
     * thumbs only, not the app being busy. */
    gymTapGraceMs: 100,
    /** Gym: after a lift the marker stands where it was judged for this many ms; then it moves on and taps count again. */
    gymTapLockMs: 250,
    /** Gym (owner, 22 Dec: the zone shrinking made it too hard; only the marker gets faster): the sweep goes from the
     * first rep's to the last rep's, a step each rep. The green zone is always the same width, in the middle. */
    gymSweepMs: [1100, 650],
    gymZoneWidth: 0.14,
    /** Wash: dirty spots to scrub (picture: "Spots 4 / 6") and the timer (default). The rinse runs about 2 seconds (rules). */
    washSpots: 6,
    /** Wash (owner, 20 Dec: harder; was 15 seconds and 0.7 seconds of scrubbing a spot): less time, more rubbing. */
    washSeconds: 12,
    washScrubSeconds: 1.1,
    rinseSeconds: 2,
    /** Tidy: pieces of rubbish to flick into the bin (picture: "4 / 7"). */
    tidyPieces: 7,
    /** Tidy (owner, 19 Dec: a basketball-style throw): where the bin stands for each piece, as a share of the screen
     * width from the middle (a fixed pattern, never random), and how exact a throw must be: a power of 1 lands in the
     * bin; within tidyPowerIn it goes in, within tidyPowerRim it bounces off the rim and in. */
    tidyBinOffsets: [0, 0.16, -0.16, 0.24, -0.22, 0.08, -0.06],
    tidyPowerIn: 0.16,
    tidyPowerRim: 0.26,

    /**
     * The bonus run and group records (owner, 21 Dec; GRUMANI 4): after the round, whatever its score, each game goes
     * on until the first fail. The run never changes the points; its score (round plus run) sets the group's records.
     */
    /** Feed's bonus run (owner, 21 Dec: faster and faster, but a great run can go on without limit): every this many seconds the food comes closer together (gap times feedBonusGapEach) and falls faster (fall times feedBonusFallEach), down to the fastest pace a quick thumb can keep up with, where it stays. */
    // Owner, 22 Dec: it ended within 10 to 15 seconds. The run now starts calmer than the round's end (a piece every
    // 1.1 s, falling in 1.9 s, never more than half the screen from the last), and gets faster every 15 seconds.
    feedBonusGapFirst: 1.1,
    feedBonusFallFirst: 1.9,
    feedBonusReach: 0.5,
    /** Feed's bonus run: his mouth catches this share of his width each side of the middle (the round's is feedLipsHalf). */
    feedBonusLipsHalf: 0.1,
    feedBonusStepSeconds: 15,
    feedBonusGapEach: 0.95,
    feedBonusFallEach: 0.96,
    feedBonusGapMin: 0.6,
    feedBonusFallMin: 1.35,
    /** Shower (owner, 22 Dec: it always ended around round 3): 3 fresh spots a round; the first round has 8 seconds and
     * each next one 0.4 s less, down to 4.5 s (3 spots take 3.3 s of scrubbing), where it stays. A good player reaches
     * round 6 to 8; a great one can keep going. */
    washBonusFirst: 8,
    washBonusStep: 0.4,
    washBonusMin: 4.5,
    washBonusSpots: 3,
    /** Brain: the first bonus question's seconds, taking off brainBonusStep each time down to brainBonusMin. */
    brainBonusSeconds: 8,
    brainBonusStep: 0.5,
    brainBonusMin: 4,
    /** Gym: after the 8 reps each rep's sweep is gymBonusSweepStep ms quicker, down to gymBonusSweepMin (the zone stays). */
    gymBonusSweepMin: 420,
    gymBonusSweepStep: 15,
    /** Tidy: in the run the bin slides side to side: its first sweep time (ms), down by tidyBinStepMs per basket to the fastest. */
    tidyBinSlideMs: 2600,
    tidyBinStepMs: 160,
    tidyBinSlideMinMs: 900,
    /** Tidy: after "I'm ready" the bin takes this long (s) to get up to speed, so it never jerks away. */
    tidyBinEaseS: 1.5,
    /**
     * Fair play: the most a person can possibly score per second of play (well above anyone's real best), plus the
     * round's own count. A score above this for the time the server saw the game open is not a record.
     */
    runMaxPerSecond: { feed: 2.6, wash: 1.6, gym: 2.5, tidy: 1.2, brain: 0.6 },
  },

  /** GRUMANI 9 and section 16 (8, 9, 10). */
  notifications: {
    maxGroupPingsPerDay: 2,
    morningPushHour: 8,
    quietFromHour: 21,
    quietToHour: 7,
    awayReminderMax: 4,
    /** GRUMANI 9: the personal reminder at 6pm and the rescue ping at 9pm (M6a). */
    reminderHour: 18,
    rescuePingHour: 21,
    /** "Every 3 to 4 days": days without opening the app on which an away reminder goes out (gaps of 3, 4, 3, 4). */
    awayReminderDays: [3, 7, 10, 14] as readonly number[],
    /** GRUMANI 16.7: one nudge per person per day, 7am to 9pm. */
    nudgesPerPersonPerDay: 1,
    /** 02 section 9: the Home banner's cross hides it for 7 days. */
    bannerHideDays: 7,
    /** How long a sent push stays in the log (the caps and the away count need the last two weeks). */
    logKeepDays: 35,
    /** Away reminders go out at midday on the person's own clock (default, DECISIONS 28 Dec). */
    awayReminderHour: 12,
    nudgeFromHour: 7,
    nudgeToHour: 21,
  },

  /** GRUMANI 12 and ARCHITECTURE-RULES 10. */
  chat: {
    wipeAfterHours: 24,
    gifRating: 'pg' as const,
    /** Klipy's own name for that level: its strictest content filter (its docs: off, low, medium, high). */
    gifContentFilter: 'high' as const,
    /** A GIF's picture address must be on Klipy's own hosts. */
    gifHosts: ['klipy.com', 'klipy.co'] as readonly string[],
    gifsPerSearch: 24,
    /** Error message 8 ("Slow down a little"): the most messages and GIF searches one person can send in a minute (default, DECISIONS 27 Dec). */
    /** How many messages the chat loads at a time (the newest first; scrolling up loads the ones before). */
    pageSize: 200,
    sendsPerMinute: 30,
    gifSearchesPerMinute: 20,
    /** A phone remembers the trending GIFs it was last shown this long, so reopening the sheet asks nothing (28 Dec). */
    gifTrendingKeepSeconds: 300,
    /** GRUMANI 7 (owner, 25 Dec): 1 pot point for every 3 messages people send, at most 30 a day per group. */
    messagesPerPotPoint: 3,
    potPointsMaxPerDay: 30,
    /** Doc 2 section 5 (default, DECISIONS 25 Dec): a voice note is at most 2 minutes. */
    voiceNoteMaxSeconds: 120,
    /** The most a 2 minute recording can weigh; storage refuses anything bigger or that is not sound. */
    voiceNoteMaxBytes: 3_000_000,
    /** A text message's longest length (default, DECISIONS 27 Dec). */
    textMaxLength: 1000,
    reportCopyKeepDays: 30,
    strikesWindowDays: 30,
    strikesForChatBan: 3,
    chatBanDays: 7,
    contactEmailKeepDays: 30,
    /** GRUMANI 12: new reports are reviewed once an hour (the job rides on the scheduler's 15 minute knock). */
    reviewEveryMinutes: 60,
    /** A report the owner has not decided is emailed again after this long. */
    reviewRemindHours: 24,
    /** The most reports one review looks at; the rest wait for the next hour. */
    reviewBatch: 200,
    /** GRUMANI 12 point 4: a serious case is blocked from chat at once, until the owner lifts it (default, DECISIONS 30 Dec). */
    seriousBanDays: 3650,
    /** What a name is reset to when the review finds it breaks the rules (default, DECISIONS 30 Dec). */
    resetNickname: 'Friend',
    resetGroupName: 'Our group',
    /** Contact us: the longest message, and how many one person can send in a day. */
    contactMaxLength: 2000,
    contactPerDay: 5,
    /** Error message 8 for reports: the most one person can send in a minute. */
    reportsPerMinute: 20,
  },

  /** ARCHITECTURE-RULES 9 (no blank screens, ever). */
  /**
   * How often an open app asks the server for news (28 Dec, the owner's go to cut the load before launch). A screen
   * asks at `fastMs`; after `calmAfter` answers in a row with nothing new, each wait grows by `grow` up to `slowMs`;
   * anything new, or the person doing something, brings it straight back to fast. Nothing is asked in the background.
   */
  polling: {
    calmAfter: 5,
    grow: 1.5,
    chat: { fastMs: 4000, slowMs: 15000 },
    care: { fastMs: 4000, slowMs: 15000 },
    /** Every chat's unread count and the Chat tab's dot; the open chat has its own, faster ask. */
    chats: { fastMs: 10000, slowMs: 30000 },
    /** The vote cards in the chat: a vote lasts hours, and voting itself answers at once. */
    voteMs: 20000,
    /** The shop: it changes once a day, and buying or voting refreshes it at once. */
    shopMs: 60000,
    /** The Journey: it changes when a day closes; asked again when the tab is opened and once a minute. */
    journeyMs: 60000,
  },
  resilience: {
    /** 9.5: if the server has not answered after this long, show the last known Home. */
    startupServerWaitMs: 8_000,
    /** 9.5: retry by itself every 30 seconds. */
    startupRetryEveryMs: 30_000,
    /** 9.6: three crashes within five minutes clears saved screen data. */
    crashLoopCrashes: 3,
    crashLoopWindowMs: 5 * 60 * 1000,
    /** 9.2: "Something went wrong. Try again." */
    errorTitle: 'Something went wrong.',
    errorAction: 'Try again.',
    offlineBar: 'No connection',
    startupBreakCard: 'Grumani is taking a break',
  },

  /** BLUEPRINT D9 guard rails (billing alerts, in dollars a month). */
  billingAlertsUsd: [50, 150, 400] as const,

  /** Pages the app opens (02 section 7: the Grumani+ sheet needs working Terms and Privacy links). */
  links: {
    privacy: 'https://grumani.app/privacy',
    /** Grumani's own Terms (M7; owner, 30 Dec), the same page on iPhone and Android. */
    terms: 'https://grumani.app/terms',
    childSafety: 'https://grumani.app/child-safety',
    /** The owner's page for deciding a report; the email's link adds the key after a #. Not linked from anywhere. */
    review: 'https://grumani.app/review/',
    support: 'https://grumani.app/support',
    /** Where "Update" on the forced-update screen goes. */
    storeIos: 'https://apps.apple.com/app/id6848200022',
    storeAndroid: 'https://play.google.com/store/apps/details?id=app.grumani',
    manageIos: 'https://apps.apple.com/account/subscriptions',
    manageAndroid: 'https://play.google.com/store/account/subscriptions?package=app.grumani',
  },

  /** docs/TECH-COMPLIANCE.md section 1 and 3. */
  platform: {
    minExpoSdk: 55,
    androidTargetApi: 36,
    androidCompileApi: 36,
  },

  /** Switches (TECH-COMPLIANCE "GIF provider and fallback"). Server side copy lives in `app_config`. */
  flags: {
    gifsEnabled: true,
    analyticsEnabled: true,
    crashReportingEnabled: true,
  },
} as const;

export type Config = typeof config;
export { messages, fill, jobWords } from './messages';
export type { Messages } from './messages';
export { communityRules } from './communityRules';
export { samLines } from './samLines';
export type { SamLines, SamMood } from './samLines';
export * from './parts';
export * from './shop';
