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
  },

  /** GRUMANI 5. */
  groups: {
    minMembers: 1,
    maxMembers: 12,
    maxGroupsPerPerson: 10,
    awayAfterDaysWithoutJob: 2,
    removePromptAfterAwayDays: 14,
    minAgeYears: 13,
    maxJobsPerDayInBigGroup: 8,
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
  },

  /** GRUMANI 7. */
  points: {
    job: 10,
    perfectJob: 15,
    caress: 5,
    vote: 5,
    potBonusRate: 0.3,
    dailyCapPerPerson: 100,
    creatorBonus: 200,
    creatorBonusMinMembers: 3,
    perfectBonusRate: 0.5,
    shopTiers: [50, 150, 400] as const,
  },

  shop: {
    opensOnDay: 7,
    outfitChangesPerMemberPerDay: 1,
    outfitLockHours: 2,
    premiumPriceGbp: 1.99,
    grumaniPlusPriceGbp: 3.99,
    grumaniPlusItemsPerWeek: 2,
  },

  /** GRUMANI 4 "Caressing". */
  caress: {
    seconds: 10,
  },

  /** GRUMANI 9 and section 16 (8, 9, 10). */
  notifications: {
    maxGroupPingsPerDay: 2,
    morningPushHour: 8,
    quietFromHour: 21,
    quietToHour: 7,
    awayReminderMax: 4,
  },

  /** GRUMANI 12 and ARCHITECTURE-RULES 10. */
  chat: {
    wipeAfterHours: 24,
    gifRating: 'pg' as const,
    reportCopyKeepDays: 30,
    strikesWindowDays: 30,
    strikesForChatBan: 3,
    chatBanDays: 7,
    contactEmailKeepDays: 30,
  },

  /** ARCHITECTURE-RULES 9 (no blank screens, ever). */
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
export { messages, fill } from './messages';
export type { Messages } from './messages';
export { communityRules } from './communityRules';
export * from './parts';
