import { z } from 'zod';
import { BASES, CARD_IDS, JOURNEY_TYPES, ROOM_SPOTS, type Outfit, type RoomSpot, type Worn } from '@grumani/config';

/**
 * The one schema file for the API (ARCHITECTURE-RULES 6). Edge Functions live under /v1.
 * Requests and responses are checked at the edge with these schemas, and by the typed client.
 * A breaking change creates /v2 and keeps /v1 working until the minimum app version passes it.
 */
export const API_VERSION = 'v1' as const;

export const healthResponseSchema = z.object({
  ok: z.literal(true),
  api: z.literal(API_VERSION),
  journeyType: z.enum(JOURNEY_TYPES),
  serverTime: z.string(),
  /** M7: the oldest app version the server still works with; an older app shows "Update Grumani". Read from the server's settings, so it can be lowered again without a new build. */
  minAppVersion: z.string().optional(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

// ---------------------------------------------------------------------------------------------------------------
// M2: identity and groups
// ---------------------------------------------------------------------------------------------------------------

const groupStateSchema = z.enum(['building', 'born', 'active', 'archived']);
const memberStateSchema = z.enum(['guest', 'installed', 'active', 'away', 'left', 'removed']);
const roleSchema = z.enum(['creator', 'member']);

export const groupSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  state: groupStateSchema,
  role: roleSchema,
  memberCount: z.number().int(),
  maxMembers: z.number().int(),
  /** M3: his name (once born; before that the leading suggestion is on the build). */
  mascotName: z.string().nullable().optional(),
  /** M3: born, and this person has not made the promise yet: the reveal and the promise come before Home. */
  pendingReveal: z.boolean().optional(),
});
export type GroupSummary = z.infer<typeof groupSummarySchema>;

export const memberViewSchema = z.object({
  userId: z.string(),
  nickname: z.string(),
  /** First letter of the nickname, for the grey circle (people are never drawn). */
  initial: z.string(),
  role: roleSchema,
  state: memberStateSchema,
  isMe: z.boolean(),
});
export type MemberView = z.infer<typeof memberViewSchema>;

export const groupDetailSchema = groupSummarySchema.extend({
  inviteCode: z.string(),
  inviteLink: z.string(),
  timezone: z.string(),
  timezoneChanged: z.boolean(),
  groupSize: z.number().int(),
  members: z.array(memberViewSchema),
});
export type GroupDetail = z.infer<typeof groupDetailSchema>;

export const noticeSchema = z.object({
  id: z.number().int(),
  kind: z.enum(['no_longer_in', 'now_in_charge', 'groups_left_out', 'name_reset']),
  /** M7, for "name_reset": which name the review reset, so the sheet can ask for a new one. */
  what: z.enum(['nickname', 'group_name']).optional(),
  groupId: z.string().nullable(),
  groupName: z.string().nullable(),
  /** For "Some groups were left out": the names that were dropped. */
  leftOut: z.array(z.string()),
});
export type Notice = z.infer<typeof noticeSchema>;

export const meSchema = z.object({
  userId: z.string(),
  nickname: z.string().nullable(),
  backupProvider: z.enum(['apple', 'google']).nullable(),
  groups: z.array(groupSummarySchema),
  notices: z.array(noticeSchema),
  maxGroups: z.number().int(),
  /** M5: the person's points to spend, lifetime points and best streak (Me), and whether Grumani+ is on (Settings). */
  wallet: z.object({ points: z.number().int(), lifetime: z.number().int(), bestStreak: z.number().int() }).optional(),
  plus: z.object({ active: z.boolean(), until: z.string().nullable(), willRenew: z.boolean() }).optional(),
});
export type Me = z.infer<typeof meSchema>;

export const createGroupRequestSchema = z.object({
  nickname: z.string(),
  groupName: z.string().optional(),
  groupSize: z.number().int(),
  timezone: z.string(),
});
export type CreateGroupRequest = z.infer<typeof createGroupRequestSchema>;

export const joinRefusalSchema = z.enum(['not_found', 'link_changed', 'group_deleted', 'removed', 'too_many_groups', 'full']);
export type JoinRefusalReason = z.infer<typeof joinRefusalSchema>;

export const redeemRequestSchema = z.object({ code: z.string(), nickname: z.string().optional() });
export type RedeemRequest = z.infer<typeof redeemRequestSchema>;

export const redeemResponseSchema = z.discriminatedUnion('result', [
  /** An invite code, no nickname yet: what the group is, so the phone can ask "What's your nickname?". */
  z.object({ result: z.literal('preview'), groupId: z.string(), groupName: z.string(), memberCount: z.number().int(), maxMembers: z.number().int() }),
  z.object({ result: z.literal('joined'), groupId: z.string(), alreadyMember: z.boolean() }),
  z.object({ result: z.literal('refused'), reason: joinRefusalSchema, groupName: z.string().nullable() }),
  z.object({ result: z.literal('nickname_taken'), nickname: z.string() }),
  /** A personal code: the web seats now belong to this phone. */
  z.object({ result: z.literal('merged'), groupIds: z.array(z.string()), leftOut: z.array(z.string()) }),
  z.object({ result: z.literal('invalid') }),
  z.object({ result: z.literal('too_many_guesses') }),
]);
export type RedeemResponse = z.infer<typeof redeemResponseSchema>;

export const okResponseSchema = z.object({ ok: z.literal(true) });
export const renameRequestSchema = z.object({ name: z.string() });
export const timezoneRequestSchema = z.object({ timezone: z.string() });
export const deleteGroupRequestSchema = z.object({ confirmName: z.string() });
export const removeMemberRequestSchema = z.object({ userId: z.string() });
export const leaveResponseSchema = z.object({ ok: z.literal(true), newCreatorNickname: z.string().nullable() });
export const backupRequestSchema = z.object({
  provider: z.enum(['apple', 'google']),
  /** Sign in with Apple only: the one-time code, swapped on the server for a token that can be revoked later. */
  appleAuthorizationCode: z.string().optional(),
  /** Sign in with Apple through the web (Android): the provider refresh token from the session. */
  appleRefreshToken: z.string().optional(),
});
export type BackupRequest = z.infer<typeof backupRequestSchema>;
export const mergeTicketResponseSchema = z.object({ ticket: z.string() });
export const mergeRequestSchema = z.object({ ticket: z.string() });
export const mergeResponseSchema = z.object({ kept: z.array(z.string()), leftOut: z.array(z.string()) });
export const webGuestRequestSchema = z.object({ botToken: z.string() });
export const webGuestResponseSchema = z.object({ personalCode: z.string() });


// ---------------------------------------------------------------------------------------------------------------
// M3: building him together, the reveal and the promise
// ---------------------------------------------------------------------------------------------------------------

const baseSchema = z.enum(BASES);
const cardSchema = z.enum(CARD_IDS);
export const groupTypeSchema = z.enum(['close_friends', 'family', 'school', 'sports', 'housemates', 'club', 'work', 'other']);

export const builtLookSchema = z.object({
  base: baseSchema,
  tone: z.number().int(),
  ey: z.number().int(),
  ecol: z.number().int(),
  br: z.number().int(),
  no: z.number().int(),
  mo: z.number().int(),
  style: z.string(),
  hcol: z.number().int(),
  top: z.string(),
  bottom: z.string(),
  shoes: z.string(),
  hat: z.string(),
  acc: z.string(),
});

export const buildCardSchema = z.object({
  card: cardSchema,
  /** Who chose it (never what they chose, except for your own cards). */
  pickedBy: z.object({ userId: z.string(), nickname: z.string(), isMe: z.boolean() }).nullable(),
  myOption: z.string().nullable(),
});

export const buildMemberSchema = z.object({
  userId: z.string(),
  nickname: z.string(),
  initial: z.string(),
  isMe: z.boolean(),
  isCreator: z.boolean(),
  done: z.boolean(),
});

export const nameEntrySchema = z.object({ id: z.string(), name: z.string(), votes: z.number().int(), mine: z.boolean() });

export const buildViewSchema = z.object({
  groupId: z.string(),
  groupName: z.string(),
  state: z.enum(['building', 'born', 'active', 'archived']),
  isCreator: z.boolean(),
  base: baseSchema.nullable(),
  groupSize: z.number().int(),
  endsAt: z.string(),
  serverTime: z.string(),
  inviteCode: z.string(),
  inviteLink: z.string(),
  allowance: z.number().int(),
  myPicks: z.number().int(),
  myDone: z.boolean(),
  pickedCount: z.number().int(),
  cards: z.array(buildCardSchema),
  members: z.array(buildMemberSchema),
  /** Nicknames of the people who have not picked yet ("waiting for Jon and Luke"). */
  waitingFor: z.array(z.string()),
  /** The latest picks, newest first ("Sara added his hair"). */
  recent: z.array(z.object({ nickname: z.string(), card: cardSchema })),
  canFinishEarly: z.boolean(),
  groupTypeAsked: z.boolean(),
  names: z.array(nameEntrySchema),
  myVote: z.string().nullable(),
  /** The name he has now: the leading suggestion, or Sam. At birth, the winner. */
  name: z.string(),
  /** Only once he is born. */
  birth: z
    .object({
      bornAt: z.string(),
      look: builtLookSchema,
      /** Cards nobody picked, and what he got ("Nobody picked his shoes, so he got Boots."). */
      filled: z.array(z.object({ card: cardSchema, option: z.string() })),
      revealSeen: z.boolean(),
      promised: z.boolean(),
    })
    .nullable(),
});
export type BuildView = z.infer<typeof buildViewSchema>;
export type BuildCard = z.infer<typeof buildCardSchema>;
export type BuiltLookView = z.infer<typeof builtLookSchema>;

export const setBaseRequestSchema = z.object({ base: baseSchema });
export const pickRequestSchema = z.object({ card: cardSchema, option: z.string() });
export const suggestNameRequestSchema = z.object({ name: z.string() });
export const voteNameRequestSchema = z.object({ suggestionId: z.string() });
export const groupTypeRequestSchema = z.object({ type: groupTypeSchema.nullable(), other: z.string().optional() });

/** What an invite link shows before joining (01 Flow 3 and 4, screen 1). Public: the code is the key. */
export const invitePreviewSchema = z.object({
  result: z.enum(['open', 'born', 'full', 'link_changed', 'not_found', 'group_deleted']),
  groupName: z.string().nullable(),
  creatorNickname: z.string().nullable(),
  base: baseSchema.nullable(),
  name: z.string().nullable(),
  pickedCount: z.number().int(),
  groupSize: z.number().int(),
  memberCount: z.number().int(),
  endsAt: z.string().nullable(),
  serverTime: z.string(),
});
export type InvitePreview = z.infer<typeof invitePreviewSchema>;

/** Every endpoint in one table: the contract tests check each function against its entry. `:id` is a group id. */

// ---------------------------------------------------------------------------------------------------------------
// M4a: the care loop (the day, the jobs, Sam's progress) and the dev tools
// ---------------------------------------------------------------------------------------------------------------

export const JOB_KINDS = ['meal', 'breakfast', 'lunch', 'dinner', 'shower', 'morning_shower', 'night_shower', 'brain', 'gym', 'tidy', 'brain_2', 'gym_2', 'tidy_2'] as const;
const jobKindSchema = z.enum(JOB_KINDS);
const needSchema = z.enum(['hunger', 'hygiene', 'brain', 'fitness', 'tidy']);
const moodSchema = z.enum(['happy', 'smug', 'starving', 'disgusted', 'sleepy', 'angry', 'sad', 'confused']);
const dayOutcomeSchema = z.enum(['full', 'so_close', 'slipped', 'nothing', 'warning', 'frozen']);
const share = z.number().min(0).max(1);

export const careJobSchema = z.object({
  kind: jobKindSchema,
  need: needSchema,
  state: z.enum(['assigned', 'done', 'rescued', 'missed']),
  /** Whose job it is; null when that person left mid-day (anyone may rescue it at once). */
  assignedTo: z.string().nullable(),
  nickname: z.string().nullable(),
  isMine: z.boolean(),
  /** Who did it, when it is done or rescued. */
  doneBy: z.string().nullable(),
  /** Whether this person may do it right now, and whether that would be their own job or a rescue. */
  canDo: z.boolean(),
  as: z.enum(['done', 'rescued']).nullable(),
  /** M4b: a perfect score (+15 and the sparkle), and the score when it was played as a game. */
  perfect: z.boolean(),
  score: z.object({ got: z.number().int(), of: z.number().int() }).nullable(),
  /** The game's whole score (round plus bonus run), when the server timed it: what the group records are made of. */
  run: z.number().int().nullable(),
});
export type CareJob = z.infer<typeof careJobSchema>;

/** One worn or placed item and which of its colours (packages/config shop.ts). */
export const wornSchema = z.object({ item: z.string().max(64), colour: z.number().int().min(0).max(20) });
export const outfitSchema = z.object({
  top: wornSchema,
  bottom: wornSchema,
  shoes: wornSchema,
  hat: wornSchema.nullable(),
  accs: z.array(wornSchema).max(4),
  hair: wornSchema,
  hairColour: wornSchema,
});
export const roomSchema = z.partialRecord(z.enum(ROOM_SPOTS), wornSchema);

export const careViewSchema = z.object({
  groupId: z.string(),
  groupName: z.string(),
  /** Sam's name, base and the look the group built. */
  name: z.string(),
  base: baseSchema,
  look: builtLookSchema,
  timezone: z.string(),
  /** The group's clock (the server's, plus any dev skip). No screen computes its own "today". */
  now: z.string(),
  day: z.object({
    key: z.string(),
    /** Calendar days since he was born (0 = the birth day). Sam's own day is in `sam.day`. */
    number: z.number().int(),
    phase: z.enum(['early', 'jobs', 'rescue']),
    opensAt: z.string(),
    jobsFrom: z.string(),
    rescueFrom: z.string(),
    closesAt: z.string(),
  }),
  sam: z.object({
    day: z.number().int(),
    bestDay: z.number().int(),
    goalWarning: z.boolean(),
    groupStreak: z.number().int(),
    stage: z.enum(['rock_bottom', 'recovery', 'normal', 'glow_up', 'goal']),
    daysToGoal: z.number().int(),
    daysToNormal: z.number().int(),
    flies: z.number().int(),
    smellLines: z.number().int(),
    /** What changes overnight if every job is done today ("Acne half gone"); null when nothing is listed. */
    tomorrow: z.string().nullable(),
    /** Asleep: everyone is away, so nothing changes. */
    frozen: z.boolean(),
  }),
  needs: z.object({ hunger: share, hygiene: share, brain: share, fitness: share, tidy: share }),
  mood: moodSchema,
  line: z.string(),
  jobs: z.array(careJobSchema),
  jobsDone: z.number().int(),
  jobsTotal: z.number().int(),
  caress: z.object({
    /** This person has no real job today, so the caress is their task. */
    isMyTask: z.boolean(),
    doneByMe: z.boolean(),
    /** Everyone whose task today is the caress, and whether they have done it. */
    people: z.array(z.object({ userId: z.string(), nickname: z.string(), done: z.boolean(), isMe: z.boolean() })),
  }),
  me: z.object({
    /** False for someone who joined after today's 4am: on the rota from tomorrow. */
    /** Marked away in this group (2 days with no job and no caress). A caress or a rescue brings them back. Older servers do not send it. */
    away: z.boolean().default(false),
    onRota: z.boolean(),
    streak: z.number().int(),
    bestStreak: z.number().int(),
    /** M4b: points this person earned in this group today (jobs, rescues and the caress), for the Today card. */
    earnedToday: z.number().int(),
  }),
  /** How the last closed day went, for the morning reveal; null on the birth day. */
  lastClose: z.object({ day: z.string(), outcome: dayOutcomeSchema, step: z.number().int(), samDayBefore: z.number().int(), samDayAfter: z.number().int(), jobsDone: z.number().int(), jobsTotal: z.number().int() }).nullable(),
  /** Dev tools: this is the seeded test group, whose clock can be skipped. */
  devSeed: z.boolean(),
  /** M4b: someone got a perfect score today, so Sam sparkles for the rest of the day. */
  sparkle: z.boolean(),
  /**
   * M4b: the points this person has earned (jobs, perfect scores, caresses, votes) in all their groups, worked out
   * from what they did with the points rules and the daily cap. M5's wallet and ledger take over from it.
   */
  wallet: z.object({ points: z.number().int(), today: z.number().int(), capReached: z.boolean() }),
  /** M5: the group's pot, what he wears (null: the outfit the group chose), his room, and the trophy's dot. */
  pot: z.number().int().default(0),
  outfit: outfitSchema.nullable().default(null),
  room: roomSchema.default({}),
  newLeader: z.boolean().default(false),
  /**
   * The group's records, one per game that has one (owner, 21 Dec): the best whole score ever and who set it, and
   * today's best. "Beat 47" before playing; a crown on that game's jobs in Today's jobs.
   */
  records: z.array(
    z.object({
      game: z.enum(['feed', 'wash', 'brain', 'gym', 'tidy']),
      best: z.number().int(),
      by: z.string(),
      byMe: z.boolean(),
      today: z.number().int().nullable(),
      todayBy: z.string().nullable(),
      todayByMe: z.boolean(),
    }),
  ),
  /** This person's own best whole score in each game they have a run in, across all their groups, kept for good. */
  myBests: z.array(z.object({ game: z.enum(['feed', 'wash', 'brain', 'gym', 'tidy']), best: z.number().int() })).default([]),
});
export type CareView = z.infer<typeof careViewSchema>;

export const doJobRequestSchema = z.object({
  kind: jobKindSchema,
  /** When the phone finished it (a job done offline is sent later); left out when sent straight away. */
  doneAt: z.string().datetime().optional(),
  /** M4b: the game's score (feed, wash, gym, tidy). The brain quiz sends its quizId instead: the server scores it. */
  score: z.object({ got: z.number().int().min(0).max(100), of: z.number().int().min(1).max(100) }).optional(),
  quizId: z.string().uuid().optional(),
  /** The game's whole score (round plus bonus run); the server keeps it only if it fits the time it saw the game open. */
  run: z.number().int().min(0).max(100_000).optional(),
});

/** M4b: the brain quiz. The phone gets the questions and the choices, never the answers. */
export const quizQuestionSchema = z.object({ kind: z.enum(['maths', 'trivia']), text: z.string(), choices: z.array(z.string()).length(4), category: z.string().nullable() });
export const quizStartRequestSchema = z.object({ kind: jobKindSchema });
export const quizRoundSchema = z.object({
  quizId: z.string(),
  startedAt: z.string(),
  /** The server's clock now, so the phone's 30-second timer starts from the same moment. */
  serverTime: z.string(),
  seconds: z.number().int(),
  questions: z.array(quizQuestionSchema),
  /** Answers already given (a quiz picked up again after closing the app). */
  answers: z.array(z.object({ choice: z.number().int(), correct: z.boolean(), right: z.number().int() }).nullable()),
});
export type QuizRound = z.infer<typeof quizRoundSchema>;
export const quizAnswerRequestSchema = z.object({ quizId: z.string().uuid(), index: z.number().int().min(0).max(999), choice: z.number().int().min(0).max(3).nullable() });
/** Bonus run (owner, 21 Dec): the next brain bonus question, one at a time, each with its own short timer. */
export const quizBonusRequestSchema = z.object({ quizId: z.string().uuid() });
export const quizBonusSchema = z.object({ index: z.number().int(), question: quizQuestionSchema, seconds: z.number(), serverTime: z.string() });
export type QuizBonus = z.infer<typeof quizBonusSchema>;
/** Opening a job's game: the server notes the time, the clock for fair play. */
export const playStartRequestSchema = z.object({ kind: jobKindSchema });
export const playStartSchema = z.object({ serverTime: z.string() });
export const quizAnswerSchema = z.object({ correct: z.boolean(), late: z.boolean(), right: z.number().int(), got: z.number().int(), answered: z.number().int() });
export type QuizAnswer = z.infer<typeof quizAnswerSchema>;

/** M4b: the group vote card ("Who is most likely to..."). Results are hidden until you vote; counts only. */
export const voteCardSchema = z.object({
  id: z.string(),
  question: z.string(),
  opensAt: z.string(),
  closesAt: z.string(),
  open: z.boolean(),
  candidates: z.array(z.object({ userId: z.string(), nickname: z.string() })),
  /** This person's own vote, or null. */
  myChoice: z.string().nullable(),
  /** The tally, shown only once you have voted or the vote has closed; otherwise null. */
  tally: z.array(z.object({ userId: z.string(), nickname: z.string(), votes: z.number().int() })).nullable(),
  voters: z.number().int(),
});
export type VoteCard = z.infer<typeof voteCardSchema>;
export const voteViewSchema = z.object({ vote: voteCardSchema.nullable() });
export type VoteView = z.infer<typeof voteViewSchema>;
export const castVoteRequestSchema = z.object({ voteId: z.string().uuid(), choice: z.string().min(1).max(64) });
export const caressRequestSchema = z.object({ doneAt: z.string().datetime().optional() });
export const devSeedRequestSchema = z.object({ timezone: z.string().max(64).optional(), size: z.number().int().min(5).max(12).optional() });
export const devSkipRequestSchema = z.object({ to: z.enum(['jobs', 'rescue', 'next_day']) });
// M6a: the group chat (Doc 2 section 5).
export const chatMessageSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(['text', 'gif', 'voice', 'sam', 'card']),
  /** Null for Sam. */
  from: z.string().nullable(),
  nickname: z.string().nullable(),
  mine: z.boolean(),
  text: z.string().nullable(),
  gif: z.object({ id: z.string(), preview: z.string() }).nullable(),
  voice: z.object({ seconds: z.number().int(), url: z.string().nullable() }).nullable(),
  sentAt: z.string().datetime(),
  /** M7: the review removed it. Only its sender is ever sent it, as the line "A message you sent broke the rules and was removed." */
  removed: z.boolean().optional(),
});
export const chatViewSchema = z.object({
  messages: z.array(chatMessageSchema),
  unread: z.number().int(),
  muted: z.boolean(),
  /** Why this person cannot send, or null: a group of one, or three strikes (until the date). */
  cannotSend: z.enum(['solo', 'muted']).nullable(),
  bannedUntil: z.string().datetime().nullable(),
  gifsEnabled: z.boolean(),
  /** What chatting has put in the pot today, and the most it can. */
  potToday: z.number().int(),
  potMax: z.number().int(),
  /** Older messages exist before the first one here: ask again with `before` set to its id. */
  more: z.boolean(),
});
/** The phone's own id for a message, so one sent twice (bad signal, the offline queue) is stored once. */
const clientIdSchema = z.string().min(8).max(64).optional();
export const chatSendRequestSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('text'), text: z.string().min(1).max(4000), clientId: clientIdSchema }),
  z.object({ kind: z.literal('gif'), gifId: z.string().min(1).max(200), preview: z.string().url().max(600), clientId: clientIdSchema }),
  z.object({ kind: z.literal('voice'), path: z.string().min(1).max(300), seconds: z.number().int().min(1).max(3600), clientId: clientIdSchema }),
]);
export const chatOlderRequestSchema = z.object({ before: z.string().uuid() });
export const chatMuteRequestSchema = z.object({ muted: z.boolean() });
export const chatReportRequestSchema = z.object({ messageId: z.string().uuid() });
export const chatVoiceResponseSchema = z.object({ path: z.string(), uploadUrl: z.string() });
export const blockRequestSchema = z.object({ userId: z.string().min(1).max(64), blocked: z.boolean() });
export const reportNameRequestSchema = z.object({ target: z.enum(['nickname', 'group_name', 'grumani_name']), userId: z.string().max(64).optional() });
export const newNicknameRequestSchema = z.object({ nickname: z.string().max(200) });
/** The owner's review page (M7): the key from the email, what was reported, and the owner's answer. */
export const reviewLookRequestSchema = z.object({ token: z.string().min(20).max(100) });
export const reviewLookResponseSchema = z.object({
  what: z.enum(['message', 'nickname', 'group_name', 'grumani_name']),
  kind: z.enum(['text', 'gif', 'voice', 'name']),
  text: z.string().nullable(),
  pictureUrl: z.string().nullable(),
  soundUrl: z.string().nullable(),
  reports: z.number().int(),
  decided: z.enum(['ok', 'violation', 'serious']).nullable(),
});
export const reviewDecideRequestSchema = z.object({ token: z.string().min(20).max(100), verdict: z.enum(['ok', 'violation', 'serious']) });
export const contactRequestSchema = z.object({ message: z.string().max(5000), email: z.string().max(320).optional() });
export const blocksSchema = z.object({ blocked: z.array(z.object({ userId: z.string(), nickname: z.string().nullable() })) });
export const chatsSchema = z.object({
  chats: z.array(z.object({ groupId: z.string().uuid(), unread: z.number().int(), voteWaiting: z.boolean(), lastAt: z.string().datetime(), last: z.string().nullable() })),
  dot: z.boolean(),
});
export const pushTokenRequestSchema = z.object({ token: z.string().min(10).max(300), platform: z.enum(['ios', 'android']) });
export const pushTokenForgetRequestSchema = z.object({ token: z.string().min(10).max(300) });
export const gifSearchRequestSchema = z.object({ q: z.string().max(80) });
/** `ok` is false when GIFs cannot be loaded right now (Klipy down, the limit, or switched off): the chat carries on. */
export const gifSearchResponseSchema = z.object({ ok: z.boolean(), gifs: z.array(z.object({ id: z.string(), preview: z.string(), width: z.number().nullable(), height: z.number().nullable() })) });
export const nudgeRequestSchema = z.object({ userId: z.string().min(1).max(64) });
export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type ChatView = z.infer<typeof chatViewSchema>;
export type ChatSend = z.infer<typeof chatSendRequestSchema>;
export type Chats = z.infer<typeof chatsSchema>;
export const closeDaysResponseSchema = z.object({ ok: z.boolean(), closed: z.number().int(), failed: z.number().int() });
export const jobsStatusSchema = z.object({
  ok: z.boolean(),
  /** Days that should have closed more than an hour ago and have not. */
  overdue: z.number().int(),
  lastRunAt: z.string().nullable(),
  lastRunOk: z.boolean().nullable(),
});
export type JobsStatus = z.infer<typeof jobsStatusSchema>;

// ---------------------------------------------------------------------------------------------------------------
// M5: the economy (GRUMANI 7; Doc 2 sections 4b and 7)
// ---------------------------------------------------------------------------------------------------------------

export const spendVoteSchema = z.object({
  id: z.string(),
  item: z.string(),
  colour: z.number().int(),
  price: z.number().int(),
  askedBy: z.string(),
  state: z.enum(['open', 'passed', 'tie', 'failed', 'cancelled']),
  closesAt: z.string(),
  yes: z.number().int(),
  no: z.number().int(),
  voters: z.number().int(),
  /** This person's own vote, and whether they have one (active in the last 7 days when it opened). */
  myVote: z.boolean().nullable(),
  canVote: z.boolean(),
  /** What the pot pays and who has chipped in; a failed vote sends every chip-in back. */
  potPays: z.number().int(),
  chipIns: z.array(z.object({ nickname: z.string(), points: z.number().int() })),
  myChipIn: z.number().int(),
  stillNeeded: z.number().int(),
});
export type SpendVote = z.infer<typeof spendVoteSchema>;

export const ownedItemSchema = z.object({
  item: z.string(),
  colour: z.number().int(),
  /** starter: chosen when the group built him; member: "Bought by Sara"; group: "Bought by the group". */
  by: z.enum(['starter', 'member', 'group']),
  /** Null when that person has deleted their account. */
  nickname: z.string().nullable(),
  /** Taken with Grumani+ and that person's subscription has ended: greyed out, "Back with Grumani+". */
  locked: z.boolean(),
});
export type OwnedItem = z.infer<typeof ownedItemSchema>;

export const shopViewSchema = z.object({
  groupId: z.string(),
  name: z.string(),
  base: baseSchema,
  look: builtLookSchema,
  samDay: z.number().int(),
  /** Opens on day 7 and stays open after that. */
  open: z.boolean(),
  now: z.string(),
  /** Whose shop this is and their own day: which colour of each points item they see (core todaysColour). */
  rack: z.object({ person: z.string(), day: z.string() }).nullable().default(null),
  points: z.number().int(),
  pot: z.object({ points: z.number().int(), onHold: z.number().int() }),
  owned: z.array(ownedItemSchema),
  outfit: outfitSchema,
  /** "Outfit by Sara". */
  outfitBy: z.string().nullable(),
  /** Nobody else can change him for 2 hours after a change; whoever dressed him gets null. */
  lock: z.object({ until: z.string(), by: z.string().nullable() }).nullable(),
  room: roomSchema,
  vote: spendVoteSchema.nullable(),
  plus: z.object({ active: z.boolean(), left: z.number().int(), perWeek: z.number().int() }),
});
export type ShopView = z.infer<typeof shopViewSchema>;

export const shopItemRequestSchema = wornSchema;
export const shopAskRequestSchema = wornSchema.extend({ chipIn: z.number().int().min(0).max(100_000).default(0) });
export const spendBallotRequestSchema = z.object({ voteId: z.string().uuid(), yes: z.boolean() });
export const chipInRequestSchema = z.object({ voteId: z.string().uuid(), points: z.number().int().min(1).max(100_000) });
export const wearRequestSchema = z.object({ outfit: outfitSchema });
export const placeRequestSchema = z.object({ spot: z.enum(ROOM_SPOTS), piece: wornSchema.nullable() });
/** pay: open the store's own payment sheet now. granted: already paid for (a payment that was waiting), it is his. */
export const premiumStartSchema = z.object({ result: z.enum(['pay', 'granted']), shop: shopViewSchema });
export const walletViewSchema = z.object({
  points: z.number().int(),
  lifetime: z.number().int(),
  today: z.number().int(),
  dailyMax: z.number().int(),
  pot: z.object({ points: z.number().int(), onHold: z.number().int() }),
  movements: z.array(z.object({ kind: z.enum(['job', 'perfect_job', 'caress', 'vote', 'creator_bonus', 'purchase', 'chip_in', 'chip_in_back', 'merge', 'dev_gift']), points: z.number().int(), item: z.string().nullable(), /** Which job it was for ("Shower, perfect"). */ job: jobKindSchema.nullable(), at: z.string() })),
});
export type WalletView = z.infer<typeof walletViewSchema>;
/**
 * M6c: the Journey tab of one Grumani, in one call (02 section 6). How to draw him (base, look, outfit), where he is
 * on the path, the last closed days, the before and after numbers, both streaks and the badges.
 */
export const journeyBadgeSchema = z.enum(['first_full_day', 'seven_day_streak', 'back_to_normal', 'goal_reached', 'perfect_scores']);
export const journeySchema = z.object({
  groupId: z.string(),
  groupName: z.string(),
  name: z.string(),
  base: baseSchema,
  look: builtLookSchema,
  outfit: outfitSchema.nullable(),
  sam: z.object({
    day: z.number().int(),
    bestDay: z.number().int(),
    goalWarning: z.boolean(),
    daysToNormal: z.number().int(),
    /** What changes overnight if every job is done today; null when nothing is listed. */
    tomorrow: z.string().nullable(),
  }),
  /** Today's real jobs, for "if all jobs are done". */
  jobsTotal: z.number().int(),
  groupStreak: z.number().int(),
  myStreak: z.number().int(),
  /** The last closed days, oldest first (7 at most). */
  week: z.array(z.object({ day: z.string(), mark: z.enum(['full', 'so_close', 'slipped', 'asleep']), samDay: z.number().int() })),
  /** Before and after: calendar days since he was born, real jobs done ever, flies gone since day 0. */
  totals: z.object({ days: z.number().int(), jobsDone: z.number().int(), fliesGone: z.number().int() }),
  badges: z.array(z.object({ badge: journeyBadgeSchema, earned: z.boolean() })),
});
export type Journey = z.infer<typeof journeySchema>;

export const leaderboardSchema = z.object({ groupName: z.string(), rows: z.array(z.object({ userId: z.string(), nickname: z.string(), lifetime: z.number().int(), isMe: z.boolean(), /** Marked away in this group (owner, 29 and 30 Dec: the leaderboard says so). Older servers do not send it. */ away: z.boolean().default(false) })) });
export type Leaderboard = z.infer<typeof leaderboardSchema>;
/** After a purchase or Restore purchases: the server asks RevenueCat what this person really has. */
export const storeSyncSchema = z.object({ plusActive: z.boolean(), found: z.boolean(), waiting: z.number().int() });
export type StoreSync = z.infer<typeof storeSyncSchema>;

export const endpoints = {
  health: { method: 'GET', path: `/${API_VERSION}/health`, response: healthResponseSchema },
  me: { method: 'GET', path: `/${API_VERSION}/me`, response: meSchema },
  createGroup: { method: 'POST', path: `/${API_VERSION}/groups`, request: createGroupRequestSchema, response: groupDetailSchema },
  group: { method: 'GET', path: `/${API_VERSION}/groups/:id`, response: groupDetailSchema },
  redeem: { method: 'POST', path: `/${API_VERSION}/codes/redeem`, request: redeemRequestSchema, response: redeemResponseSchema },
  leave: { method: 'POST', path: `/${API_VERSION}/groups/:id/leave`, response: leaveResponseSchema },
  removeMember: { method: 'POST', path: `/${API_VERSION}/groups/:id/remove`, request: removeMemberRequestSchema, response: okResponseSchema },
  resetInvite: { method: 'POST', path: `/${API_VERSION}/groups/:id/reset-invite`, response: groupDetailSchema },
  rename: { method: 'POST', path: `/${API_VERSION}/groups/:id/rename`, request: renameRequestSchema, response: groupDetailSchema },
  timezone: { method: 'POST', path: `/${API_VERSION}/groups/:id/timezone`, request: timezoneRequestSchema, response: groupDetailSchema },
  deleteGroup: { method: 'POST', path: `/${API_VERSION}/groups/:id/delete`, request: deleteGroupRequestSchema, response: okResponseSchema },
  noticeSeen: { method: 'POST', path: `/${API_VERSION}/notices/:id/seen`, response: okResponseSchema },
  backup: { method: 'POST', path: `/${API_VERSION}/account/backup`, request: backupRequestSchema, response: meSchema },
  mergeTicket: { method: 'POST', path: `/${API_VERSION}/account/merge-ticket`, response: mergeTicketResponseSchema },
  merge: { method: 'POST', path: `/${API_VERSION}/account/merge`, request: mergeRequestSchema, response: mergeResponseSchema },
  deleteAccount: { method: 'POST', path: `/${API_VERSION}/account/delete`, response: okResponseSchema },
  webGuest: { method: 'POST', path: `/${API_VERSION}/web/guest`, request: webGuestRequestSchema, response: webGuestResponseSchema },
  build: { method: 'GET', path: `/${API_VERSION}/groups/:id/build`, response: buildViewSchema },
  setBase: { method: 'POST', path: `/${API_VERSION}/groups/:id/build/base`, request: setBaseRequestSchema, response: buildViewSchema },
  pick: { method: 'POST', path: `/${API_VERSION}/groups/:id/build/pick`, request: pickRequestSchema, response: buildViewSchema },
  buildDone: { method: 'POST', path: `/${API_VERSION}/groups/:id/build/done`, response: buildViewSchema },
  suggestName: { method: 'POST', path: `/${API_VERSION}/groups/:id/build/suggest`, request: suggestNameRequestSchema, response: buildViewSchema },
  voteName: { method: 'POST', path: `/${API_VERSION}/groups/:id/build/vote`, request: voteNameRequestSchema, response: buildViewSchema },
  groupType: { method: 'POST', path: `/${API_VERSION}/groups/:id/build/group-type`, request: groupTypeRequestSchema, response: buildViewSchema },
  finishEarly: { method: 'POST', path: `/${API_VERSION}/groups/:id/build/finish`, response: buildViewSchema },
  revealSeen: { method: 'POST', path: `/${API_VERSION}/groups/:id/reveal-seen`, response: buildViewSchema },
  promise: { method: 'POST', path: `/${API_VERSION}/groups/:id/promise`, response: buildViewSchema },
  /** Public (no sign-in): the invite page before anyone taps "Let's build". `:id` is the invite code. */
  invite: { method: 'GET', path: `/${API_VERSION}/invites/:id`, response: invitePreviewSchema },
  // M4a: the care loop.
  care: { method: 'GET', path: `/${API_VERSION}/groups/:id/care`, response: careViewSchema },
  doJob: { method: 'POST', path: `/${API_VERSION}/groups/:id/care/job`, request: doJobRequestSchema, response: careViewSchema },
  caress: { method: 'POST', path: `/${API_VERSION}/groups/:id/care/caress`, request: caressRequestSchema, response: careViewSchema },
  // M4b: the brain quiz (checked on the server) and the group vote.
  quizStart: { method: 'POST', path: `/${API_VERSION}/groups/:id/care/quiz`, request: quizStartRequestSchema, response: quizRoundSchema },
  quizAnswer: { method: 'POST', path: `/${API_VERSION}/groups/:id/care/quiz/answer`, request: quizAnswerRequestSchema, response: quizAnswerSchema },
  quizBonus: { method: 'POST', path: `/${API_VERSION}/groups/:id/care/quiz/bonus`, request: quizBonusRequestSchema, response: quizBonusSchema },
  playStart: { method: 'POST', path: `/${API_VERSION}/groups/:id/care/play`, request: playStartRequestSchema, response: playStartSchema },
  vote: { method: 'GET', path: `/${API_VERSION}/groups/:id/vote`, response: voteViewSchema },
  castVote: { method: 'POST', path: `/${API_VERSION}/groups/:id/vote`, request: castVoteRequestSchema, response: voteViewSchema },
  // M5: the shop, the wardrobe, spending votes, his room, the wallet and the leaderboard.
  shop: { method: 'GET', path: `/${API_VERSION}/groups/:id/shop`, response: shopViewSchema },
  shopBuy: { method: 'POST', path: `/${API_VERSION}/groups/:id/shop/buy`, request: shopItemRequestSchema, response: shopViewSchema },
  shopAsk: { method: 'POST', path: `/${API_VERSION}/groups/:id/shop/ask`, request: shopAskRequestSchema, response: shopViewSchema },
  shopVote: { method: 'POST', path: `/${API_VERSION}/groups/:id/shop/vote`, request: spendBallotRequestSchema, response: shopViewSchema },
  shopChipIn: { method: 'POST', path: `/${API_VERSION}/groups/:id/shop/chip-in`, request: chipInRequestSchema, response: shopViewSchema },
  shopWear: { method: 'POST', path: `/${API_VERSION}/groups/:id/shop/wear`, request: wearRequestSchema, response: shopViewSchema },
  shopPlace: { method: 'POST', path: `/${API_VERSION}/groups/:id/shop/place`, request: placeRequestSchema, response: shopViewSchema },
  shopPremium: { method: 'POST', path: `/${API_VERSION}/groups/:id/shop/premium`, request: shopItemRequestSchema, response: premiumStartSchema },
  shopTake: { method: 'POST', path: `/${API_VERSION}/groups/:id/shop/take`, request: shopItemRequestSchema, response: shopViewSchema },
  wallet: { method: 'GET', path: `/${API_VERSION}/groups/:id/wallet`, response: walletViewSchema },
  leaderboard: { method: 'POST', path: `/${API_VERSION}/groups/:id/leaderboard`, response: leaderboardSchema },
  // M6c: the Journey tab.
  journey: { method: 'GET', path: `/${API_VERSION}/groups/:id/journey`, response: journeySchema },
  storeSync: { method: 'POST', path: `/${API_VERSION}/account/store-sync`, response: storeSyncSchema },
  /** Dev tools only: opens the test group's shop (day 10) and hands out points to try it with. */
  devShop: { method: 'POST', path: `/${API_VERSION}/dev/groups/:id/shop`, response: careViewSchema },
  // M6a: the group chat, report, block and mute.
  chats: { method: 'GET', path: `/${API_VERSION}/chats`, response: chatsSchema },
  chat: { method: 'GET', path: `/${API_VERSION}/groups/:id/chat`, response: chatViewSchema },
  chatSend: { method: 'POST', path: `/${API_VERSION}/groups/:id/chat`, request: chatSendRequestSchema, response: chatViewSchema },
  chatOlder: { method: 'POST', path: `/${API_VERSION}/groups/:id/chat/older`, request: chatOlderRequestSchema, response: chatViewSchema },
  chatRead: { method: 'POST', path: `/${API_VERSION}/groups/:id/chat/read`, response: chatViewSchema },
  chatMute: { method: 'POST', path: `/${API_VERSION}/groups/:id/chat/mute`, request: chatMuteRequestSchema, response: chatViewSchema },
  chatReport: { method: 'POST', path: `/${API_VERSION}/groups/:id/chat/report`, request: chatReportRequestSchema, response: chatViewSchema },
  chatVoice: { method: 'POST', path: `/${API_VERSION}/groups/:id/chat/voice`, response: chatVoiceResponseSchema },
  blocks: { method: 'GET', path: `/${API_VERSION}/account/blocks`, response: blocksSchema },
  block: { method: 'POST', path: `/${API_VERSION}/account/blocks`, request: blockRequestSchema, response: blocksSchema },
  // M7: reporting a name, a new nickname after the review reset one, and Contact us.
  reportName: { method: 'POST', path: `/${API_VERSION}/groups/:id/report-name`, request: reportNameRequestSchema, response: okResponseSchema },
  newNickname: { method: 'POST', path: `/${API_VERSION}/groups/:id/nickname`, request: newNicknameRequestSchema, response: okResponseSchema },
  contact: { method: 'POST', path: `/${API_VERSION}/account/contact`, request: contactRequestSchema, response: okResponseSchema },
  /** Public (no sign-in): the key in the owner's email is the key. */
  reviewLook: { method: 'POST', path: `/${API_VERSION}/review/look`, request: reviewLookRequestSchema, response: reviewLookResponseSchema },
  reviewDecide: { method: 'POST', path: `/${API_VERSION}/review/decide`, request: reviewDecideRequestSchema, response: okResponseSchema },
  nudge: { method: 'POST', path: `/${API_VERSION}/groups/:id/nudge`, request: nudgeRequestSchema, response: okResponseSchema },
  gifSearch: { method: 'POST', path: `/${API_VERSION}/gifs/search`, request: gifSearchRequestSchema, response: gifSearchResponseSchema },
  // M6a: where to reach this phone with a push, and forgetting it.
  pushToken: { method: 'POST', path: `/${API_VERSION}/account/push-token`, request: pushTokenRequestSchema, response: okResponseSchema },
  pushTokenForget: { method: 'POST', path: `/${API_VERSION}/account/push-token/forget`, request: pushTokenForgetRequestSchema, response: okResponseSchema },
  /** Dev tools only (off before the store launch): a seeded test group, and skipping its clock. */
  devSeed: { method: 'POST', path: `/${API_VERSION}/dev/seed`, request: devSeedRequestSchema, response: careViewSchema },
  devSkip: { method: 'POST', path: `/${API_VERSION}/dev/groups/:id/skip`, request: devSkipRequestSchema, response: careViewSchema },
  devOthers: { method: 'POST', path: `/${API_VERSION}/dev/groups/:id/others`, response: careViewSchema },
  devTalk: { method: 'POST', path: `/${API_VERSION}/dev/groups/:id/talk`, response: careViewSchema },
  /** The scheduler's knock (needs the server's own secret) and a public "is the 4am close healthy" answer. */
  closeDays: { method: 'POST', path: `/${API_VERSION}/jobs/close-days`, response: closeDaysResponseSchema },
  jobsStatus: { method: 'GET', path: `/${API_VERSION}/jobs/status`, response: jobsStatusSchema },
} as const;

export type Endpoints = typeof endpoints;
export type EndpointName = keyof Endpoints;

/** The share link for an invite code (the page it opens is built in M3). */
export function inviteLinkFor(code: string): string {
  return `https://grumani.app/i/${code}`;
}

export type FetchLike = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string = 'unknown',
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

type Infer<S> = S extends z.ZodType<infer T> ? T : never;
type RequestOf<N extends EndpointName> = Endpoints[N] extends { request: infer R } ? Infer<R> : undefined;
type ResponseOf<N extends EndpointName> = Infer<Endpoints[N]['response']>;

/** Typed client shared by web and mobile. Phones only ask; they never decide outcomes. */
export function createApiClient(options: {
  baseUrl: string;
  fetch: FetchLike;
  /** Sent with every call; a function is asked fresh each time (the phone's time zone can change). */
  headers?: Record<string, string> | (() => Record<string, string>);
  /** The signed-in person's access token, read fresh for every call. */
  getToken?: () => Promise<string | null>;
}) {
  const base = options.baseUrl.replace(/\/$/, '');

  async function call<N extends EndpointName>(name: N, args: { id?: string | number; body?: RequestOf<N> } = {}): Promise<ResponseOf<N>> {
    const e = endpoints[name];
    const path = e.path.replace(':id', encodeURIComponent(String(args.id ?? '')));
    const headers: Record<string, string> = { ...(typeof options.headers === 'function' ? options.headers() : options.headers) };
    const token = options.getToken ? await options.getToken() : null;
    if (token) headers.authorization = `Bearer ${token}`;
    const init: { method: string; headers: Record<string, string>; body?: string } = { method: e.method, headers };
    if (e.method === 'POST') {
      headers['content-type'] = 'application/json';
      init.body = JSON.stringify(args.body ?? {});
    }
    const res = await options.fetch(`${base}${path}`, init);
    const body = await res.json();
    if (!res.ok) {
      const parsed = apiErrorSchema.safeParse(body);
      throw new ApiRequestError(parsed.success ? parsed.data.error.message : 'Request failed', res.status, parsed.success ? parsed.data.error.code : 'unknown');
    }
    return e.response.parse(body) as ResponseOf<N>;
  }

  return {
    call,
    health: () => call('health'),
    me: () => call('me'),
    createGroup: (body: CreateGroupRequest) => call('createGroup', { body }),
    group: (id: string) => call('group', { id }),
    redeem: (body: RedeemRequest) => call('redeem', { body }),
    leave: (id: string) => call('leave', { id }),
    removeMember: (id: string, userId: string) => call('removeMember', { id, body: { userId } }),
    resetInvite: (id: string) => call('resetInvite', { id }),
    rename: (id: string, name: string) => call('rename', { id, body: { name } }),
    setTimezone: (id: string, timezone: string) => call('timezone', { id, body: { timezone } }),
    deleteGroup: (id: string, confirmName: string) => call('deleteGroup', { id, body: { confirmName } }),
    noticeSeen: (id: number) => call('noticeSeen', { id }),
    backup: (body: BackupRequest) => call('backup', { body }),
    mergeTicket: () => call('mergeTicket'),
    merge: (ticket: string) => call('merge', { body: { ticket } }),
    deleteAccount: () => call('deleteAccount'),
    build: (id: string) => call('build', { id }),
    setBase: (id: string, base: z.infer<typeof baseSchema>) => call('setBase', { id, body: { base } }),
    pick: (id: string, card: z.infer<typeof cardSchema>, option: string) => call('pick', { id, body: { card, option } }),
    buildDone: (id: string) => call('buildDone', { id }),
    suggestName: (id: string, name: string) => call('suggestName', { id, body: { name } }),
    voteName: (id: string, suggestionId: string) => call('voteName', { id, body: { suggestionId } }),
    setGroupType: (id: string, type: z.infer<typeof groupTypeSchema> | null, other?: string) => call('groupType', { id, body: other === undefined ? { type } : { type, other } }),
    finishEarly: (id: string) => call('finishEarly', { id }),
    revealSeen: (id: string) => call('revealSeen', { id }),
    promise: (id: string) => call('promise', { id }),
    invite: (code: string) => call('invite', { id: code }),
    care: (id: string) => call('care', { id }),
    doJob: (id: string, kind: (typeof JOB_KINDS)[number], doneAt?: string, extra: { score?: { got: number; of: number }; quizId?: string; run?: number } = {}) =>
      call('doJob', { id, body: { kind, ...(doneAt ? { doneAt } : {}), ...extra } }),
    quizStart: (id: string, kind: (typeof JOB_KINDS)[number]) => call('quizStart', { id, body: { kind } }),
    quizAnswer: (id: string, quizId: string, index: number, choice: number | null) => call('quizAnswer', { id, body: { quizId, index, choice } }),
    quizBonus: (id: string, quizId: string) => call('quizBonus', { id, body: { quizId } }),
    playStart: (id: string, kind: (typeof JOB_KINDS)[number]) => call('playStart', { id, body: { kind } }),
    vote: (id: string) => call('vote', { id }),
    castVote: (id: string, voteId: string, choice: string) => call('castVote', { id, body: { voteId, choice } }),
    caress: (id: string, doneAt?: string) => call('caress', { id, body: doneAt ? { doneAt } : {} }),
    devSeed: (timezone?: string, size?: number) => call('devSeed', { body: { ...(timezone ? { timezone } : {}), ...(size ? { size } : {}) } }),
    devSkip: (id: string, to: 'jobs' | 'rescue' | 'next_day') => call('devSkip', { id, body: { to } }),
    devOthers: (id: string) => call('devOthers', { id }),
    devTalk: (id: string) => call('devTalk', { id }),
    devShop: (id: string) => call('devShop', { id }),
    shop: (id: string) => call('shop', { id }),
    shopBuy: (id: string, w: Worn) => call('shopBuy', { id, body: w }),
    shopAsk: (id: string, w: Worn, chipIn: number) => call('shopAsk', { id, body: { ...w, chipIn } }),
    shopVote: (id: string, voteId: string, yes: boolean) => call('shopVote', { id, body: { voteId, yes } }),
    shopChipIn: (id: string, voteId: string, points: number) => call('shopChipIn', { id, body: { voteId, points } }),
    shopWear: (id: string, outfit: Outfit) => call('shopWear', { id, body: { outfit } }),
    shopPlace: (id: string, spot: RoomSpot, piece: Worn | null) => call('shopPlace', { id, body: { spot, piece } }),
    shopPremium: (id: string, w: Worn) => call('shopPremium', { id, body: w }),
    shopTake: (id: string, w: Worn) => call('shopTake', { id, body: w }),
    wallet: (id: string) => call('wallet', { id }),
    leaderboard: (id: string) => call('leaderboard', { id }),
    journey: (id: string) => call('journey', { id }),
    chats: () => call('chats'),
    chat: (id: string) => call('chat', { id }),
    chatOlder: (id: string, before: string) => call('chatOlder', { id, body: { before } }),
    chatSend: (id: string, message: ChatSend) => call('chatSend', { id, body: message }),
    chatRead: (id: string) => call('chatRead', { id }),
    chatMute: (id: string, muted: boolean) => call('chatMute', { id, body: { muted } }),
    chatReport: (id: string, messageId: string) => call('chatReport', { id, body: { messageId } }),
    chatVoice: (id: string) => call('chatVoice', { id }),
    reportName: (id: string, target: 'nickname' | 'group_name' | 'grumani_name', userId?: string) => call('reportName', { id, body: userId ? { target, userId } : { target } }),
    newNickname: (id: string, nickname: string) => call('newNickname', { id, body: { nickname } }),
    contact: (message: string, email?: string) => call('contact', { body: email ? { message, email } : { message } }),
    blocks: () => call('blocks'),
    block: (userId: string, blocked: boolean) => call('block', { body: { userId, blocked } }),
    pushToken: (token: string, platform: 'ios' | 'android') => call('pushToken', { body: { token, platform } }),
    pushTokenForget: (token: string) => call('pushTokenForget', { body: { token } }),
    nudge: (id: string, userId: string) => call('nudge', { id, body: { userId } }),
    gifSearch: (q: string) => call('gifSearch', { body: { q } }),
    storeSync: () => call('storeSync'),
    jobsStatus: () => call('jobsStatus'),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
