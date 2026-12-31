import { config } from '../_shared/config.ts';
import { inviteLinkFor, type GroupDetail, type GroupSummary, type Me, type Notice, type RedeemResponse } from '../_shared/api.ts';
import {
  canChangeTimezone,
  canRemove,
  canStartGroup,
  checkGroupName,
  checkGroupSize,
  checkNickname,
  classifyCode,
  combineGroups,
  decideJoin,
  deleteConfirmationMatches,
  generateCode,
  groupNameOrDefault,
  isInGroup,
  mayDo,
  nextCreator,
  nicknameTaken,
  normalizeCode,
  tooManyWrongGuesses,
  type GroupState,
  type MemberFacts,
  type MemberState,
} from '../_shared/groups.ts';
import { buildEndsAt } from '../_shared/build.ts';
import { plusIsActive } from '../_shared/economy.ts';
import { mergeWallets } from './ledger.ts';
import { cancelSpend } from './spend.ts';
import type { Db, ServerDeps, Sql } from './ports.ts';

/**
 * Identity and groups on the server (M2). Every decision is made by the shared rules in `_shared/groups.ts`
 * (packages/core); this file only reads the facts, asks the rules, and writes the result in one transaction.
 * The database itself also enforces the two caps (12 per group, 10 per person), so a race can never break them.
 */

export class ApiFailure extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const IN_GROUP = `('guest', 'installed', 'active', 'away')`;

interface MemberRow {
  group_id: string;
  user_id: string;
  role: 'creator' | 'member';
  state: MemberState;
  nickname: string | null;
  joined_at: string | Date;
  kind?: string;
}

interface GroupRow {
  id: string;
  name: string | null;
  state: GroupState;
  creator: string;
  timezone: string;
  invite_code: string | null;
  group_size: number | null;
  timezone_changed: boolean;
}

const iso = (v: string | Date): string => (v instanceof Date ? v.toISOString() : new Date(v).toISOString());

function facts(m: MemberRow): MemberFacts {
  return { userId: m.user_id, role: m.role, state: m.state, joinedAt: iso(m.joined_at) };
}

export function validTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: tz });
    return tz.length > 0;
  } catch {
    return false;
  }
}

/** The person's account row; made on first contact (the invisible account). */
export async function ensureUser(db: Sql, userId: string, kind: 'app' | 'web', now: Date, timezone: string | null = null): Promise<void> {
  await db.query(
    `insert into public.users (id, kind, last_seen_at, timezone) values ($1, $2, $3, $4)
     on conflict (id) do update set last_seen_at = excluded.last_seen_at, timezone = coalesce(excluded.timezone, public.users.timezone)`,
    [userId, kind, now.toISOString(), timezone && validTimezone(timezone) ? timezone : null],
  );
}

export async function countRecent(db: Sql, actor: string, action: string, since: Date, ok: boolean | null): Promise<number> {
  const rows = await db.query<{ n: number | string }>(
    `select count(*)::int as n from public.rate_events where actor = $1 and action = $2 and at > $3 ${ok === null ? '' : 'and ok = $4'}`,
    ok === null ? [actor, action, since.toISOString()] : [actor, action, since.toISOString(), ok],
  );
  return Number(rows[0]?.n ?? 0);
}

export async function recordEvent(db: Sql, actor: string, action: string, ok: boolean, now: Date): Promise<void> {
  await db.query('insert into public.rate_events (actor, action, ok, at) values ($1, $2, $3, $4)', [actor, action, ok, now.toISOString()]);
}

async function myGroupCount(db: Sql, userId: string): Promise<number> {
  const rows = await db.query<{ n: number | string }>(
    `select count(*)::int as n from public.members m join public.groups g on g.id = m.group_id
     where m.user_id = $1 and m.state in ${IN_GROUP} and g.state <> 'archived'`,
    [userId],
  );
  return Number(rows[0]?.n ?? 0);
}

async function newUniqueCode(db: Sql, kind: 'invite' | 'personal', randomInt: (n: number) => number): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const code = generateCode(kind, randomInt);
    const taken =
      kind === 'invite'
        ? await db.query('select 1 from public.groups where invite_code = $1 union all select 1 from public.old_invite_codes where code = $1', [code])
        : await db.query('select 1 from public.guests where personal_code = $1', [code]);
    if (taken.length === 0) return code;
  }
  throw new ApiFailure(503, 'busy', "That's on us. Try again.");
}

async function loadGroup(db: Sql, groupId: string, forUpdate = false): Promise<GroupRow | null> {
  const rows = await db.query<GroupRow>(
    `select id, name, state, creator, timezone, invite_code, group_size, timezone_changed from public.groups where id = $1 ${forUpdate ? 'for update' : ''}`,
    [groupId],
  );
  return rows[0] ?? null;
}

async function loadMembers(db: Sql, groupId: string): Promise<MemberRow[]> {
  return db.query<MemberRow>(
    `select m.group_id, m.user_id, m.role, m.state, m.nickname, m.joined_at, u.kind
     from public.members m join public.users u on u.id = m.user_id where m.group_id = $1`,
    [groupId],
  );
}

/** The caller's own row in a group they are in, or a 404 that says nothing about whether the group exists. */
async function requireMembership(db: Sql, groupId: string, userId: string): Promise<{ group: GroupRow; me: MemberRow; members: MemberRow[] }> {
  if (!/^[0-9a-f-]{36}$/i.test(groupId)) throw new ApiFailure(404, 'not_found', 'Group not found.');
  const group = await loadGroup(db, groupId);
  if (!group || group.state === 'archived') throw new ApiFailure(404, 'not_found', 'Group not found.');
  const members = await loadMembers(db, groupId);
  const me = members.find((m) => m.user_id === userId);
  if (!me || !isInGroup(me.state)) throw new ApiFailure(404, 'not_found', 'Group not found.');
  return { group, me, members };
}

function summary(group: GroupRow, me: MemberRow, members: MemberRow[]): GroupSummary {
  return {
    id: group.id,
    name: group.name ?? '',
    state: group.state,
    role: me.role,
    memberCount: members.filter((m) => isInGroup(m.state)).length,
    maxMembers: config.groups.maxMembers,
  };
}

function detail(group: GroupRow, me: MemberRow, members: MemberRow[]): GroupDetail {
  const inGroup = members
    .filter((m) => isInGroup(m.state))
    .sort((a, b) => Number(b.user_id === me.user_id) - Number(a.user_id === me.user_id) || iso(a.joined_at).localeCompare(iso(b.joined_at)));
  return {
    ...summary(group, me, members),
    inviteCode: group.invite_code ?? '',
    inviteLink: inviteLinkFor(group.invite_code ?? ''),
    timezone: group.timezone,
    timezoneChanged: group.timezone_changed,
    groupSize: group.group_size ?? config.groups.maxMembers,
    members: inGroup.map((m) => {
      const nickname = m.nickname ?? '';
      return {
        userId: m.user_id,
        nickname,
        initial: ([...nickname.trim()][0] ?? '?').toLocaleUpperCase(),
        role: m.role,
        state: m.state,
        isMe: m.user_id === me.user_id,
      };
    }),
  };
}

async function groupDetailFor(db: Sql, groupId: string, userId: string): Promise<GroupDetail> {
  const { group, me, members } = await requireMembership(db, groupId, userId);
  return detail(group, me, members);
}

async function addNotice(db: Sql, userId: string, kind: Notice['kind'], groupId: string | null, payload: Record<string, unknown>): Promise<void> {
  const rows = await db.query<{ kind: string }>('select kind from public.users where id = $1', [userId]);
  // Web guests cannot see a sheet in the app, so only app accounts get one.
  if (rows[0]?.kind !== 'app') return;
  await db.query('insert into public.notices (user_id, kind, group_id, payload) values ($1, $2, $3, $4)', [userId, kind, groupId, JSON.stringify(payload)]);
}

/** The parts, name and vote a seat made while building go with the seat when it moves to another account (M3). */
async function moveBuildRecords(tx: Sql, groupId: string, from: string, to: string): Promise<void> {
  await tx.query('update public.parts set picked_by = $3 where group_id = $1 and picked_by = $2', [groupId, from, to]);
  if ((await tx.query('select 1 from public.name_suggestions where group_id = $1 and suggested_by = $2', [groupId, to])).length === 0) {
    await tx.query('update public.name_suggestions set suggested_by = $3 where group_id = $1 and suggested_by = $2', [groupId, from, to]);
  }
  if ((await tx.query('select 1 from public.name_votes where group_id = $1 and voter = $2', [groupId, to])).length === 0) {
    await tx.query('update public.name_votes set voter = $3 where group_id = $1 and voter = $2', [groupId, from, to]);
  }
}

/** M5: everything the economy ties to a person, when two accounts become one. */
async function moveEconomy(tx: Sql, from: string, to: string, now: Date): Promise<void> {
  await mergeWallets(tx, from, to, now);
  for (const [table, column] of [['owned_items', 'bought_by'], ['outfit_changes', 'user_id'], ['spend_votes', 'asked_by'], ['purchases', 'user_id'], ['premium_intents', 'user_id'], ['plus_takes', 'user_id'], ['groups', 'outfit_by']] as const) {
    await tx.query(`update public.${table} set ${column} = $2 where ${column} = $1`, [from, to]);
  }
  // A chip-in still held goes back to the wallet that lives on.
  await tx.query('update public.chip_ins set user_id = $2, wallet_id = (select id from public.wallets where user_id = $2) where user_id = $1', [from, to]);
  await tx.query(`update public.spend_votes set voters = replace(voters::text, $1::text, $2::text)::jsonb where state = 'open' and voters::text like '%' || $1::text || '%'`, [from, to]);
  await tx.query('update public.spend_ballots b set voter = $2 where voter = $1 and not exists (select 1 from public.spend_ballots x where x.vote_id = b.vote_id and x.voter = $2)', [from, to]);
  // Whichever Grumani+ runs longer stays; the store's next word settles it.
  await tx.query(
    `insert into public.entitlements (user_id, active_until, will_renew, store, sandbox, updated_at) select $2, active_until, will_renew, store, sandbox, updated_at from public.entitlements where user_id = $1
     on conflict (user_id) do update set active_until = excluded.active_until, will_renew = excluded.will_renew, store = excluded.store, sandbox = excluded.sandbox, updated_at = excluded.updated_at
       where coalesce(excluded.active_until, '-infinity') > coalesce(public.entitlements.active_until, '-infinity')`,
    [from, to],
  );
}

/** A web guest (built on the web page, no app yet) sits in a group as 'guest'; an app account as 'installed'. */
async function seatState(db: Sql, userId: string): Promise<'guest' | 'installed'> {
  const rows = await db.query<{ kind: string }>('select kind from public.users where id = $1', [userId]);
  return rows[0]?.kind === 'web' ? 'guest' : 'installed';
}

/** Map the database's own cap errors to the refusals the screens know. */
function capRefusal(error: unknown): 'full' | 'too_many_groups' | null {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes('group_full')) return 'full';
  if (message.includes('too_many_groups')) return 'too_many_groups';
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------------------------------------------

export async function getMe(db: Sql, userId: string, now: Date): Promise<Me> {
  const user = (await db.query<{ nickname: string | null; backup_provider: 'apple' | 'google' | null }>(
    'select nickname, backup_provider from public.users where id = $1',
    [userId],
  ))[0];
  const groups = await db.query<GroupRow & { role: 'creator' | 'member'; member_count: number | string; mascot_name: string | null; promised_at: string | Date | null }>(
    `select g.id, g.name, g.state, g.creator, g.timezone, g.invite_code, g.group_size, g.timezone_changed, m.role, g.mascot_name, m.promised_at,
            (select count(*) from public.members x where x.group_id = g.id and x.state in ${IN_GROUP})::int as member_count
     from public.members m join public.groups g on g.id = m.group_id
     where m.user_id = $1 and m.state in ${IN_GROUP} and g.state <> 'archived'
     order by m.last_active desc, g.created_at desc`,
    [userId],
  );
  const notices = await db.query<{ id: number | string; kind: Notice['kind']; group_id: string | null; payload: Record<string, unknown> | string }>(
    'select id, kind, group_id, payload from public.notices where user_id = $1 and seen_at is null order by id',
    [userId],
  );
  const wallet = (await db.query<{ points: number; lifetime: number }>('select points, lifetime from public.wallets where user_id = $1', [userId]))[0];
  const best = (await db.query<{ best: number | null }>('select max(best_streak)::int as best from public.members where user_id = $1', [userId]))[0]?.best ?? 0;
  const plus = (await db.query<{ active_until: string | Date | null; will_renew: boolean }>('select active_until, will_renew from public.entitlements where user_id = $1', [userId]))[0];
  const until = plus?.active_until ? iso(plus.active_until) : null;
  return {
    userId,
    wallet: { points: wallet?.points ?? 0, lifetime: wallet?.lifetime ?? 0, bestStreak: best },
    plus: { active: plusIsActive(until, now), until, willRenew: plus?.will_renew ?? false },
    nickname: user?.nickname ?? null,
    backupProvider: user?.backup_provider ?? null,
    maxGroups: config.groups.maxGroupsPerPerson,
    groups: groups.map((g) => ({
      id: g.id,
      name: g.name ?? '',
      state: g.state,
      role: g.role,
      memberCount: Number(g.member_count),
      maxMembers: config.groups.maxMembers,
      mascotName: g.mascot_name,
      pendingReveal: g.state !== 'building' && !g.promised_at,
    })),
    notices: notices.map((n) => {
      const payload = (typeof n.payload === 'string' ? JSON.parse(n.payload) : n.payload) as { groupName?: string; leftOut?: string[]; what?: 'nickname' | 'group_name' };
      return {
        id: Number(n.id),
        kind: n.kind,
        groupId: n.group_id,
        groupName: payload.groupName ?? null,
        leftOut: payload.leftOut ?? [],
        ...(payload.what ? { what: payload.what } : {}),
      };
    }),
  };
}

export async function createGroup(
  deps: ServerDeps,
  userId: string,
  body: { nickname: string; groupName?: string; groupSize: number; timezone: string },
  now: Date,
): Promise<GroupDetail> {
  const nickname = checkNickname(body.nickname);
  if (!nickname.ok) throw new ApiFailure(400, `nickname_${nickname.reason}`, 'Type your nickname.');
  const name = groupNameOrDefault(body.groupName, nickname.value);
  if (!name.ok) throw new ApiFailure(400, 'group_name_too_long', 'That group name is too long.');
  if (!checkGroupSize(body.groupSize)) throw new ApiFailure(400, 'group_size', 'Pick 1 to 12 people.');
  if (!validTimezone(body.timezone)) throw new ApiFailure(400, 'timezone', 'Unknown time zone.');

  return deps.db.transaction(async (tx) => {
    const since = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    if ((await countRecent(tx, userId, 'create_group', since, null)) >= config.identity.groupsCreatedPerPersonPerDay) {
      throw new ApiFailure(429, 'slow_down', 'Too many new groups today. Try again tomorrow.');
    }
    if (!canStartGroup(await myGroupCount(tx, userId))) throw new ApiFailure(409, 'too_many_groups', "You're in 10 groups. Leave one to start a new Grumani.");
    const code = await newUniqueCode(tx, 'invite', deps.randomInt);
    const [group] = await tx.query<{ id: string }>(
      `insert into public.groups (creator, timezone, name, invite_code, group_size, created_at, build_ends_at) values ($1, $2, $3, $4, $5, $6, $7) returning id`,
      [userId, body.timezone, name.value, code, body.groupSize, now.toISOString(), buildEndsAt(now.toISOString())],
    );
    // The 8 hours start now: the creator has just pressed Next on the group screen (01 section 2).
    await tx.query(
      `insert into public.members (group_id, user_id, role, state, nickname, joined_at, last_active) values ($1, $2, 'creator', $5, $3, $4, $4)`,
      [group!.id, userId, nickname.value, now.toISOString(), await seatState(tx, userId)],
    );
    await tx.query('update public.users set nickname = $2 where id = $1', [userId, nickname.value]);
    await recordEvent(tx, userId, 'create_group', true, now);
    return groupDetailFor(tx, group!.id, userId);
  });
}

export async function getGroup(db: Sql, userId: string, groupId: string, now: Date): Promise<GroupDetail> {
  const result = await groupDetailFor(db, groupId, userId);
  await db.query('update public.members set last_active = $3 where group_id = $1 and user_id = $2', [groupId, userId, now.toISOString()]);
  return result;
}

export async function redeemCode(
  deps: ServerDeps,
  userId: string,
  address: string | null,
  body: { code: string; nickname?: string },
  now: Date,
): Promise<RedeemResponse> {
  const db = deps.db;
  const since = new Date(now.getTime() - config.identity.wrongCodeWindowMinutes * 60 * 1000);
  const wrongByPerson = await countRecent(db, userId, 'code_guess', since, false);
  const wrongByAddress = address ? await countRecent(db, `ip:${address}`, 'code_guess', since, false) : 0;
  if (tooManyWrongGuesses(wrongByPerson, wrongByAddress)) return { result: 'too_many_guesses' };

  const wrong = async (): Promise<void> => {
    await recordEvent(db, userId, 'code_guess', false, now);
    if (address) await recordEvent(db, `ip:${address}`, 'code_guess', false, now);
  };

  const kind = classifyCode(body.code);
  const code = normalizeCode(body.code);
  if (!kind) {
    await wrong();
    return { result: 'invalid' };
  }
  if (kind === 'personal') return mergeWebSeat(deps, userId, code, now, wrong);

  const groups = await db.query<GroupRow>('select id, name, state, creator, timezone, invite_code, group_size, timezone_changed from public.groups where invite_code = $1', [code]);
  let group = groups[0] ?? null;
  let codeStatus: 'current' | 'old' | 'unknown' = group ? 'current' : 'unknown';
  if (!group) {
    const old = await db.query<{ group_id: string }>('select group_id from public.old_invite_codes where code = $1', [code]);
    if (old[0]) {
      group = await loadGroup(db, old[0].group_id);
      codeStatus = group ? 'old' : 'unknown';
    }
  }
  if (codeStatus === 'unknown') {
    await wrong();
    return { result: 'refused', reason: 'not_found', groupName: null };
  }
  const g = group!;

  const attempt = async (tx: Sql): Promise<RedeemResponse> => {
    const members = await loadMembers(tx, g.id);
    const mine = members.find((m) => m.user_id === userId) ?? null;
    const decision = decideJoin({
      code: codeStatus,
      groupState: g.state,
      memberCount: members.filter((m) => isInGroup(m.state)).length,
      myState: mine?.state ?? null,
      myGroupCount: await myGroupCount(tx, userId),
    });
    if (!decision.ok) {
      return { result: 'refused', reason: decision.reason, groupName: decision.reason === 'removed' ? null : g.name };
    }
    if (decision.alreadyMember) return { result: 'joined', groupId: g.id, alreadyMember: true };
    if (body.nickname === undefined) {
      return { result: 'preview', groupId: g.id, groupName: g.name ?? '', memberCount: members.filter((m) => isInGroup(m.state)).length, maxMembers: config.groups.maxMembers };
    }
    const nickname = checkNickname(body.nickname);
    if (!nickname.ok) throw new ApiFailure(400, `nickname_${nickname.reason}`, 'Type your nickname.');
    const others = members.filter((m) => isInGroup(m.state) && m.user_id !== userId).map((m) => m.nickname ?? '');
    if (nicknameTaken(nickname.value, others)) return { result: 'nickname_taken', nickname: nickname.value };
    const seat = await seatState(tx, userId);
    if (mine) {
      await tx.query(
        `update public.members set state = $5, role = 'member', nickname = $3, joined_at = $4, last_active = $4, left_at = null, away_since = null,
           build_done_at = null, reveal_seen_at = null, promised_at = null
         where group_id = $1 and user_id = $2`,
        [g.id, userId, nickname.value, now.toISOString(), seat],
      );
    } else {
      await tx.query(
        `insert into public.members (group_id, user_id, role, state, nickname, joined_at, last_active) values ($1, $2, 'member', $5, $3, $4, $4)`,
        [g.id, userId, nickname.value, now.toISOString(), seat],
      );
    }
    await tx.query('update public.users set nickname = $2 where id = $1', [userId, nickname.value]);
    return { result: 'joined', groupId: g.id, alreadyMember: false };
  };

  try {
    return await db.transaction(async (tx) => {
      await tx.query('select 1 from public.groups where id = $1 for update', [g.id]);
      return attempt(tx);
    });
  } catch (error) {
    const reason = capRefusal(error);
    if (reason) return { result: 'refused', reason, groupName: g.name };
    throw error;
  }
}

/** A personal code typed in the app: that web seat now belongs to this phone (01 section 3b.3). */
async function mergeWebSeat(deps: ServerDeps, userId: string, code: string, now: Date, wrong: () => Promise<void>): Promise<RedeemResponse> {
  const guest = (await deps.db.query<{ user_id: string; linked_user: string | null }>(
    'select user_id, linked_user from public.guests where personal_code = $1',
    [code],
  ))[0];
  if (!guest || (guest.linked_user && guest.linked_user !== userId) || guest.user_id === userId) {
    await wrong();
    return { result: 'invalid' };
  }
  return deps.db.transaction(async (tx) => {
    const seats = await tx.query<MemberRow & { name: string | null; gstate: GroupState }>(
      `select m.group_id, m.user_id, m.role, m.state, m.nickname, m.joined_at, g.name, g.state as gstate
       from public.members m join public.groups g on g.id = m.group_id
       where m.user_id = $1 and m.state in ${IN_GROUP} and g.state <> 'archived' order by m.joined_at`,
      [guest.user_id],
    );
    const moved: string[] = [];
    const leftOut: string[] = [];
    for (const seat of seats) {
      const mine = (await tx.query<{ state: MemberState; role: string }>('select state, role from public.members where group_id = $1 and user_id = $2', [seat.group_id, userId]))[0];
      if (mine && isInGroup(mine.state)) {
        // Already in that group from this phone: keep this phone's seat; the web seat goes when the guest does.
        moved.push(seat.group_id);
        continue;
      }
      if (mine?.state === 'removed' || (await myGroupCount(tx, userId)) >= config.groups.maxGroupsPerPerson) {
        leftOut.push(seat.name ?? '');
        continue;
      }
      if (mine) await tx.query('delete from public.members where group_id = $1 and user_id = $2', [seat.group_id, userId]);
      await tx.query(
        `update public.members set user_id = $3, state = 'installed', last_active = $4 where group_id = $1 and user_id = $2`,
        [seat.group_id, guest.user_id, userId, now.toISOString()],
      );
      if (seat.role === 'creator') await tx.query('update public.groups set creator = $2 where id = $1', [seat.group_id, userId]);
      await moveBuildRecords(tx, seat.group_id, guest.user_id, userId);
      moved.push(seat.group_id);
    }
    // M5: a web guest who started the group may have earned its +200.
    await mergeWallets(tx, guest.user_id, userId, now);
    // Linked only when everything came across; otherwise the code still works after they leave a group.
    if (leftOut.length === 0) await tx.query('update public.guests set linked_user = $2 where user_id = $1', [guest.user_id, userId]);
    const nick = seats.find((s) => s.nickname)?.nickname;
    if (nick) await tx.query('update public.users set nickname = coalesce(nickname, $2) where id = $1', [userId, nick]);
    return { result: 'merged', groupIds: moved, leftOut };
  });
}

/**
 * Leave a group (or be taken out of it by account deletion). The creator's role passes to the longest-active member
 * (packages/core nextCreator) and they get the one-time "You're now in charge of [group]" sheet. A group with nobody
 * left in it is archived; when the account itself is going, it is deleted instead (`deleteIfEmpty`).
 */
async function leaveGroup(tx: Sql, groupId: string, userId: string, now: Date, deleteIfEmpty: boolean): Promise<string | null> {
  const group = await loadGroup(tx, groupId, true);
  if (!group) return null;
  const members = await loadMembers(tx, groupId);
  const me = members.find((m) => m.user_id === userId);
  if (!me) return null;
  const heir = group.creator === userId ? nextCreator(members.map(facts), userId) : null;
  const others = members.filter((m) => m.user_id !== userId && isInGroup(m.state));
  await tx.query(`update public.members set state = 'left', role = 'member', left_at = $3 where group_id = $1 and user_id = $2`, [groupId, userId, now.toISOString()]);
  if (group.creator === userId) {
    if (heir) {
      await tx.query(`update public.members set role = 'creator' where group_id = $1 and user_id = $2`, [groupId, heir]);
      await tx.query('update public.groups set creator = $2 where id = $1', [groupId, heir]);
      await addNotice(tx, heir, 'now_in_charge', groupId, { groupName: group.name });
      return members.find((m) => m.user_id === heir)?.nickname ?? null;
    }
    if (others.length === 0) {
      if (deleteIfEmpty) await tx.query('delete from public.groups where id = $1', [groupId]);
      else await tx.query(`update public.groups set state = 'archived', archived_at = $2 where id = $1`, [groupId, now.toISOString()]);
    }
  }
  return null;
}

export async function leave(db: Db, userId: string, groupId: string, now: Date): Promise<{ ok: true; newCreatorNickname: string | null }> {
  return db.transaction(async (tx) => {
    await requireMembership(tx, groupId, userId);
    const newCreatorNickname = await leaveGroup(tx, groupId, userId, now, false);
    return { ok: true as const, newCreatorNickname };
  });
}

export async function removeMember(db: Db, userId: string, groupId: string, targetId: string, now: Date): Promise<{ ok: true }> {
  return db.transaction(async (tx) => {
    const { group, me, members } = await requireMembership(tx, groupId, userId);
    const target = members.find((m) => m.user_id === targetId);
    if (!canRemove(facts(me), target ? facts(target) : undefined)) throw new ApiFailure(403, 'not_allowed', 'Only the creator can remove people.');
    await tx.query(`update public.members set state = 'removed', left_at = $3 where group_id = $1 and user_id = $2`, [groupId, targetId, now.toISOString()]);
    await addNotice(tx, targetId, 'no_longer_in', groupId, { groupName: group.name });
    return { ok: true as const };
  });
}

export async function resetInvite(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<GroupDetail> {
  return deps.db.transaction(async (tx) => {
    const { group, me } = await requireMembership(tx, groupId, userId);
    if (!mayDo('reset_invite', me)) throw new ApiFailure(403, 'not_allowed', 'Only the creator can reset the invite link.');
    if (group.invite_code) {
      await tx.query('insert into public.old_invite_codes (code, group_id, retired_at) values ($1, $2, $3) on conflict do nothing', [group.invite_code, groupId, now.toISOString()]);
    }
    const code = await newUniqueCode(tx, 'invite', deps.randomInt);
    await tx.query('update public.groups set invite_code = $2 where id = $1', [groupId, code]);
    return groupDetailFor(tx, groupId, userId);
  });
}

export async function rename(db: Db, userId: string, groupId: string, name: string): Promise<GroupDetail> {
  const checked = checkGroupName(name);
  if (!checked.ok) throw new ApiFailure(400, `group_name_${checked.reason}`, checked.reason === 'empty' ? 'Type a group name.' : 'That group name is too long.');
  return db.transaction(async (tx) => {
    const { me } = await requireMembership(tx, groupId, userId);
    if (!mayDo('rename', me)) throw new ApiFailure(403, 'not_allowed', 'Only the creator can rename the group.');
    await tx.query('update public.groups set name = $2, name_reset = false where id = $1', [groupId, checked.value]);
    return groupDetailFor(tx, groupId, userId);
  });
}

export async function changeTimezone(db: Db, userId: string, groupId: string, timezone: string): Promise<GroupDetail> {
  if (!validTimezone(timezone)) throw new ApiFailure(400, 'timezone', 'Unknown time zone.');
  return db.transaction(async (tx) => {
    const { group, me } = await requireMembership(tx, groupId, userId);
    if (!canChangeTimezone(me, group.timezone_changed)) throw new ApiFailure(403, 'not_allowed', 'The time zone can only be changed once, by the creator.');
    await tx.query('update public.groups set timezone = $2, timezone_changed = true where id = $1', [groupId, timezone]);
    return groupDetailFor(tx, groupId, userId);
  });
}

export async function deleteGroup(db: Db, userId: string, groupId: string, confirmName: string, now: Date): Promise<{ ok: true }> {
  return db.transaction(async (tx) => {
    const { group, me, members } = await requireMembership(tx, groupId, userId);
    if (!mayDo('delete_group', me)) throw new ApiFailure(403, 'not_allowed', 'Only the creator can delete the group.');
    if (!deleteConfirmationMatches(confirmName, group.name ?? '')) throw new ApiFailure(400, 'confirm_name', 'Type the group name to confirm.');
    await cancelSpend(tx, groupId, now);
    await tx.query(`update public.groups set state = 'archived', archived_at = $2 where id = $1`, [groupId, now.toISOString()]);
    for (const m of members) {
      if (m.user_id === userId || !isInGroup(m.state)) continue;
      await addNotice(tx, m.user_id, 'no_longer_in', groupId, { groupName: group.name });
    }
    await tx.query(`update public.members set state = 'left', role = 'member', left_at = $2 where group_id = $1 and state in ${IN_GROUP}`, [groupId, now.toISOString()]);
    return { ok: true as const };
  });
}

export async function noticeSeen(db: Sql, userId: string, noticeId: string, now: Date): Promise<{ ok: true }> {
  if (!/^\d+$/.test(noticeId)) throw new ApiFailure(404, 'not_found', 'Notice not found.');
  await db.query('update public.notices set seen_at = $3 where id = $1 and user_id = $2 and seen_at is null', [noticeId, userId, now.toISOString()]);
  return { ok: true };
}

// ---------------------------------------------------------------------------------------------------------------
// Backup, restore, deletion
// ---------------------------------------------------------------------------------------------------------------

export async function recordBackup(
  deps: ServerDeps,
  user: { userId: string; providers: string[]; isAnonymous: boolean },
  body: { provider: 'apple' | 'google'; appleAuthorizationCode?: string; appleRefreshToken?: string },
  now: Date,
): Promise<Me> {
  if (user.isAnonymous || !user.providers.includes(body.provider)) {
    throw new ApiFailure(409, 'not_linked', 'The sign-in did not finish. Try again.');
  }
  let token: { refreshToken: string; clientId: string } | null = null;
  if (body.provider === 'apple' && body.appleAuthorizationCode) token = await deps.apple.exchangeCode(body.appleAuthorizationCode);
  if (body.provider === 'apple' && !token && body.appleRefreshToken && deps.apple.webClientId) {
    token = { refreshToken: body.appleRefreshToken, clientId: deps.apple.webClientId };
  }
  await deps.db.transaction(async (tx) => {
    await tx.query('update public.users set backup_provider = $2, last_seen_at = $3 where id = $1', [user.userId, body.provider, now.toISOString()]);
    if (token) {
      await tx.query(
        `insert into public.apple_tokens (user_id, refresh_token, client_id) values ($1, $2, $3)
         on conflict (user_id) do update set refresh_token = excluded.refresh_token, client_id = excluded.client_id`,
        [user.userId, token.refreshToken, token.clientId],
      );
    }
  });
  return getMe(deps.db, user.userId, now);
}

export async function createMergeTicket(deps: ServerDeps, userId: string, now: Date): Promise<{ ticket: string }> {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let ticket = '';
  for (let i = 0; i < 40; i++) ticket += alphabet[deps.randomInt(alphabet.length)];
  const expires = new Date(now.getTime() + config.identity.mergeTicketMinutes * 60 * 1000);
  await deps.db.query('insert into public.merge_tickets (ticket, user_id, expires_at) values ($1, $2, $3)', [ticket, userId, expires.toISOString()]);
  return { ticket };
}

/**
 * "Sign in to your backup" after starting fresh: the fresh account's groups join the backed-up account, up to 10,
 * keeping the most recently used (01 section 3b.4). The fresh account is then removed.
 */
export async function mergeInto(deps: ServerDeps, userId: string, ticket: string, now: Date): Promise<{ kept: string[]; leftOut: string[] }> {
  const row = (await deps.db.query<{ user_id: string; expires_at: string | Date }>('select user_id, expires_at from public.merge_tickets where ticket = $1', [ticket]))[0];
  if (!row || new Date(row.expires_at).getTime() <= now.getTime()) throw new ApiFailure(410, 'ticket_expired', 'That took too long. Try again.');
  const freshId = row.user_id;
  await deps.db.query('delete from public.merge_tickets where ticket = $1', [ticket]);
  if (freshId === userId) return { kept: [], leftOut: [] };

  const result = await deps.db.transaction(async (tx) => {
    const held = await tx.query<{ group_id: string; user_id: string; name: string | null; last_active: string | Date; role: string }>(
      `select m.group_id, m.user_id, g.name, m.last_active, m.role from public.members m join public.groups g on g.id = m.group_id
       where m.user_id in ($1, $2) and m.state in ${IN_GROUP} and g.state <> 'archived'`,
      [userId, freshId],
    );
    const { kept, leftOut } = combineGroups(
      held.map((h) => ({ groupId: h.group_id, name: h.name ?? '', lastUsedAt: iso(h.last_active), fromBackup: h.user_id === userId })),
    );
    const keptIds = new Set(kept.map((k) => k.groupId));
    // First let go of groups that did not make the cut, so the 10-group cap is never crossed on the way.
    for (const h of held) if (!keptIds.has(h.group_id)) await leaveGroup(tx, h.group_id, h.user_id, now, false);
    for (const h of held) {
      if (h.user_id !== freshId || !keptIds.has(h.group_id)) continue;
      const mine = held.find((x) => x.user_id === userId && x.group_id === h.group_id);
      if (mine) {
        // In the group from both accounts: keep the backed-up seat; it inherits the creator role if the fresh one had it.
        if (h.role === 'creator') {
          await tx.query(`update public.members set role = 'member' where group_id = $1 and user_id = $2`, [h.group_id, freshId]);
          await tx.query(`update public.members set role = 'creator' where group_id = $1 and user_id = $2`, [h.group_id, userId]);
          await tx.query('update public.groups set creator = $2 where id = $1', [h.group_id, userId]);
        }
        continue;
      }
      await tx.query('delete from public.members where group_id = $1 and user_id = $2 and state not in ' + IN_GROUP, [h.group_id, userId]);
      await tx.query('update public.members set user_id = $3 where group_id = $1 and user_id = $2', [h.group_id, freshId, userId]);
      await moveBuildRecords(tx, h.group_id, freshId, userId);
      if (h.role === 'creator') await tx.query('update public.groups set creator = $2 where id = $1', [h.group_id, userId]);
    }
    if (leftOut.length > 0) await addNotice(tx, userId, 'groups_left_out', null, { leftOut: leftOut.map((g) => g.name) });
    // M5: points, what they bought and what they are owed come along.
    await moveEconomy(tx, freshId, userId, now);
    // Groups the fresh account still created (it left them) must not point at it any more.
    await releaseCreatedGroups(tx, freshId, now);
    return { kept: kept.map((k) => k.name), leftOut: leftOut.map((g) => g.name) };
  });
  await deps.authAdmin.deleteUser(freshId);
  return result;
}

/** Before an account is removed: every group it still created is passed on, or deleted if nobody else is in it. */
async function releaseCreatedGroups(tx: Sql, userId: string, now: Date): Promise<void> {
  const created = await tx.query<{ id: string }>('select id from public.groups where creator = $1', [userId]);
  for (const g of created) {
    const members = await loadMembers(tx, g.id);
    const heir = nextCreator(members.map(facts), userId);
    if (!heir) {
      await tx.query('delete from public.groups where id = $1', [g.id]);
      continue;
    }
    const group = await loadGroup(tx, g.id);
    await tx.query(`update public.members set role = 'member' where group_id = $1 and user_id = $2`, [g.id, userId]);
    await tx.query(`update public.members set role = 'creator' where group_id = $1 and user_id = $2`, [g.id, heir]);
    await tx.query('update public.groups set creator = $2 where id = $1', [g.id, heir]);
    if (group && group.state !== 'archived') await addNotice(tx, heir, 'now_in_charge', g.id, { groupName: group.name });
  }
  void now;
}

/**
 * Delete an account (02 section 8; GRUMANI 5 and 12): the person fades out of every group with no message, the
 * groups and their Grumanis stay, a Sign in with Apple token is revoked, and every row about the person goes.
 */
export async function deleteAccount(deps: ServerDeps, userId: string, now: Date): Promise<{ ok: true }> {
  const token = (await deps.db.query<{ refresh_token: string; client_id: string }>('select refresh_token, client_id from public.apple_tokens where user_id = $1', [userId]))[0];
  await deps.db.transaction(async (tx) => {
    const groups = await tx.query<{ group_id: string }>(`select group_id from public.members where user_id = $1 and state in ${IN_GROUP}`, [userId]);
    for (const g of groups) await leaveGroup(tx, g.group_id, userId, now, true);
    await releaseCreatedGroups(tx, userId, now);
  });
  if (token) {
    try {
      await deps.apple.revoke(token.refresh_token, token.client_id);
    } catch {
      // Apple 5.1.1(v): the deletion must go ahead even when the token cannot be revoked.
    }
  }
  // Found by the M7 security pass: the person's id also sat in the server's own two logs. The rate-limit rows go; in
  // the event log (who did which job, who voted) the id is blanked, so the group's own history keeps its counts.
  await deps.db.query('delete from public.rate_events where actor = $1', [userId]);
  // A reported message's copy stays for its review (up to 30 days) but no longer says who sent it; a report about
  // the person's own nickname has nothing left to review.
  await deps.db.query(`delete from public.reports where target = 'nickname' and sender = $1`, [userId]);
  await deps.db.query('update public.reports set sender = null where sender = $1', [userId]);
  await deps.db.query(`update public.events set payload = replace(payload::text, $1, 'deleted')::jsonb where payload::text like '%' || $1 || '%'`, [userId]);
  await deps.authAdmin.deleteUser(userId);
  return { ok: true };
}

/** Apple's server-to-server notification (required for the Services ID): stop backing up, or delete the account. */
export async function appleNotification(deps: ServerDeps, payload: string, now: Date): Promise<void> {
  const note = await deps.apple.readNotification(payload);
  if (!note) throw new ApiFailure(400, 'bad_notification', 'Not a valid notification.');
  const rows = await deps.db.query<{ user_id: string }>(`select user_id from auth.identities where provider = 'apple' and provider_id = $1`, [note.appleUserId]);
  const userId = rows[0]?.user_id;
  if (!userId) return;
  if (note.type === 'account-delete') {
    await deleteAccount(deps, userId, now);
  } else if (note.type === 'consent-revoked') {
    await deps.db.query(`update public.users set backup_provider = null where id = $1 and backup_provider = 'apple'`, [userId]);
    await deps.db.query('delete from public.apple_tokens where user_id = $1', [userId]);
  }
}

/** A web guest (the web page in M3): bot-checked, rate limited, gets a personal code. */
export async function startWebGuest(deps: ServerDeps, userId: string, address: string | null, botToken: string, now: Date): Promise<{ personalCode: string }> {
  if (!(await deps.botCheck.verify(botToken, address))) throw new ApiFailure(403, 'bot_check', "We couldn't check you're a person. Try again.");
  const existing = (await deps.db.query<{ personal_code: string }>('select personal_code from public.guests where user_id = $1', [userId]))[0];
  if (existing) return { personalCode: existing.personal_code };
  if (address) {
    const since = new Date(now.getTime() - 60 * 60 * 1000);
    if ((await countRecent(deps.db, `ip:${address}`, 'web_guest', since, null)) >= config.identity.webGuestsPerAddressPerHour) {
      throw new ApiFailure(429, 'slow_down', 'Too many tries. Wait a little and try again.');
    }
  }
  return deps.db.transaction(async (tx) => {
    await ensureUser(tx, userId, 'web', now);
    const code = await newUniqueCode(tx, 'personal', deps.randomInt);
    await tx.query('insert into public.guests (user_id, personal_code, created_at) values ($1, $2, $3)', [userId, code, now.toISOString()]);
    if (address) await recordEvent(tx, `ip:${address}`, 'web_guest', true, now);
    return { personalCode: code };
  });
}
