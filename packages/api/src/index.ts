import { z } from 'zod';
import { BASES, CARD_IDS, JOURNEY_TYPES } from '@grumani/config';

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
  kind: z.enum(['no_longer_in', 'now_in_charge', 'groups_left_out']),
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
  headers?: Record<string, string>;
  /** The signed-in person's access token, read fresh for every call. */
  getToken?: () => Promise<string | null>;
}) {
  const base = options.baseUrl.replace(/\/$/, '');

  async function call<N extends EndpointName>(name: N, args: { id?: string | number; body?: RequestOf<N> } = {}): Promise<ResponseOf<N>> {
    const e = endpoints[name];
    const path = e.path.replace(':id', encodeURIComponent(String(args.id ?? '')));
    const headers: Record<string, string> = { ...(options.headers ?? {}) };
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
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
