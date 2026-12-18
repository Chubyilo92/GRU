import { config, cardOptions, drawBase, fill, lookFromPicks, messages, PLAIN_LOOK, type BuildBase, type BuiltLook, type CardId } from '../_shared/config.ts';
import { inviteLinkFor, type BuildView, type InvitePreview } from '../_shared/api.ts';
import {
  allowanceFor,
  birthDue,
  buildEndsAt,
  canFinishEarly,
  checkMascotName,
  decidePick,
  nameWinner,
  pickedCount,
  randomFill,
  waitingFor,
  type BuildMember,
  type BuildPart,
  type GroupType,
} from '../_shared/build.ts';
import { classifyCode, isInGroup, normalizeCode, type GroupState, type MemberState } from '../_shared/groups.ts';
import { ApiFailure } from './groups.ts';
import type { Db, ServerDeps, Sql } from './ports.ts';

/**
 * Building him together, the birth, the reveal and the promise (M3). Every decision comes from the shared rules in
 * `_shared/build.ts` (packages/core). Birth is lazy and idempotent: whoever looks at the group after the 8 hours (or
 * once all 12 cards are picked) makes it happen, inside a transaction that locks the group, exactly once.
 */

interface GroupRow {
  id: string;
  name: string | null;
  state: GroupState;
  creator: string;
  invite_code: string | null;
  group_size: number | null;
  created_at: string | Date;
  build_ends_at: string | Date | null;
  base: BuildBase | null;
  group_type_asked: boolean;
  mascot_name: string | null;
  look: BuiltLook | string | null;
  fill_lines: { card: CardId; option: string }[] | string;
  born_at: string | Date | null;
}

interface MemberRow {
  user_id: string;
  role: 'creator' | 'member';
  state: MemberState;
  nickname: string | null;
  joined_at: string | Date;
  build_done_at: string | Date | null;
  reveal_seen_at: string | Date | null;
  promised_at: string | Date | null;
}

interface PartRow {
  card: CardId;
  option: string;
  picked_by: string | null;
  state: 'picked' | 'randomised';
  picked_at: string | Date;
}

const iso = (v: string | Date): string => (v instanceof Date ? v.toISOString() : new Date(v).toISOString());
const json = <T>(v: T | string): T => (typeof v === 'string' ? (JSON.parse(v) as T) : v);

const GROUP_COLUMNS = `id, name, state, creator, invite_code, group_size, created_at, build_ends_at, base, group_type_asked, mascot_name, look, fill_lines, born_at`;

async function loadGroup(db: Sql, groupId: string, lock: boolean): Promise<GroupRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(groupId)) return null;
  const rows = await db.query<GroupRow>(`select ${GROUP_COLUMNS} from public.groups where id = $1 ${lock ? 'for update' : ''}`, [groupId]);
  return rows[0] ?? null;
}

async function loadMembers(db: Sql, groupId: string): Promise<MemberRow[]> {
  return db.query<MemberRow>(
    `select user_id, role, state, nickname, joined_at, build_done_at, reveal_seen_at, promised_at from public.members where group_id = $1`,
    [groupId],
  );
}

async function loadParts(db: Sql, groupId: string): Promise<PartRow[]> {
  return db.query<PartRow>('select card, option, picked_by, state, picked_at from public.parts where group_id = $1', [groupId]);
}

/** Groups made before M3 have no deadline column yet: their 8 hours count from when they were made. */
const endsAtOf = (g: GroupRow): string => (g.build_ends_at ? iso(g.build_ends_at) : buildEndsAt(iso(g.created_at)));

const buildMembers = (members: MemberRow[]): BuildMember[] =>
  members.filter((m) => isInGroup(m.state)).map((m) => ({ userId: m.user_id, joinedAt: iso(m.joined_at), done: m.build_done_at !== null }));

const buildParts = (parts: PartRow[]): BuildPart[] => parts.map((p) => ({ card: p.card, pickedBy: p.picked_by ?? 'nobody', option: p.option }));

async function suggestions(db: Sql, groupId: string): Promise<{ id: string; name: string; createdAt: string; votes: number; by: string | null }[]> {
  const rows = await db.query<{ id: number | string; name: string; created_at: string | Date; suggested_by: string | null; votes: number | string }>(
    `select s.id, s.name, s.created_at, s.suggested_by, (select count(*) from public.name_votes v where v.suggestion_id = s.id)::int as votes
     from public.name_suggestions s where s.group_id = $1 order by s.created_at, s.id`,
    [groupId],
  );
  return rows.map((r) => ({ id: String(r.id), name: r.name, createdAt: iso(r.created_at), votes: Number(r.votes), by: r.suggested_by }));
}

/**
 * Birth, if it is due (or forced by Finish early): every card nobody picked is randomised, the name with the most
 * votes wins, the finished look is written down, and the group moves to `born`. Safe to call any number of times.
 */
async function settle(tx: Sql, deps: ServerDeps, group: GroupRow, now: Date, force = false): Promise<GroupRow> {
  if (group.state !== 'building') return group;
  const parts = await loadParts(tx, group.id);
  const due = birthDue({ building: true, parts: buildParts(parts), endsAt: endsAtOf(group), now });
  if (!due && !force) return group;
  const base: BuildBase = group.base ?? 'm';
  const filled = randomFill(base, buildParts(parts), deps.randomInt);
  for (const f of filled) {
    await tx.query(
      `insert into public.parts (group_id, card, option, picked_by, state, picked_at) values ($1, $2, $3, null, 'randomised', $4) on conflict do nothing`,
      [group.id, f.card, f.option, now.toISOString()],
    );
  }
  const picks: Partial<Record<CardId, string>> = {};
  for (const p of [...parts, ...filled.map((f) => ({ card: f.card, option: f.option }))]) picks[p.card] = p.option;
  const look = lookFromPicks(base, picks, PLAIN_LOOK[drawBase(base)]);
  const name = nameWinner(await suggestions(tx, group.id));
  await tx.query(
    `update public.groups set state = 'born', born_at = $2, base = $3, mascot_name = $4, look = $5, fill_lines = $6 where id = $1 and state = 'building'`,
    [group.id, now.toISOString(), base, name, JSON.stringify(look), JSON.stringify(filled)],
  );
  await tx.query(`insert into public.events (name, payload) values ('Born', $1)`, [JSON.stringify({ groupId: group.id, at: now.toISOString(), reason: due ?? 'finish_early' })]);
  return (await loadGroup(tx, group.id, false))!;
}

/** The caller's group, settled, or a 404 that says nothing about whether it exists. */
async function mine(tx: Sql, deps: ServerDeps, groupId: string, userId: string, now: Date, lock = true): Promise<{ group: GroupRow; members: MemberRow[]; me: MemberRow }> {
  let group = await loadGroup(tx, groupId, lock);
  if (!group || group.state === 'archived') throw new ApiFailure(404, 'not_found', 'Group not found.');
  const members = await loadMembers(tx, groupId);
  const me = members.find((m) => m.user_id === userId);
  if (!me || !isInGroup(me.state)) throw new ApiFailure(404, 'not_found', 'Group not found.');
  if (!lock && group.state === 'building') {
    // Reading only: lock and settle just when the birth is actually due (8 hours up, or all 12 picked).
    const due = birthDue({ building: true, parts: buildParts(await loadParts(tx, groupId)), endsAt: endsAtOf(group), now });
    if (!due) return { group, members, me };
    group = (await loadGroup(tx, groupId, true))!;
  }
  group = await settle(tx, deps, group, now);
  return { group, members, me };
}

async function view(db: Sql, groupId: string, userId: string, now: Date): Promise<BuildView> {
  const group = (await loadGroup(db, groupId, false))!;
  const members = await loadMembers(db, groupId);
  const parts = await loadParts(db, groupId);
  const names = await suggestions(db, groupId);
  const me = members.find((m) => m.user_id === userId)!;
  const inGroup = members.filter((m) => isInGroup(m.state));
  const nick = (id: string | null) => members.find((m) => m.user_id === id)?.nickname ?? '';
  const bm = buildMembers(members);
  const bp = buildParts(parts.filter((p) => p.state === 'picked'));
  const building = group.state === 'building';
  const myVote = (await db.query<{ suggestion_id: number | string }>('select suggestion_id from public.name_votes where group_id = $1 and voter = $2', [groupId, userId]))[0];
  const waiting = building ? waitingFor(bm, bp) : [];
  const picked = parts.filter((p) => p.state === 'picked' && p.picked_by);
  const orderedMembers = [...inGroup].sort((a, b) => iso(a.joined_at).localeCompare(iso(b.joined_at)) || a.user_id.localeCompare(b.user_id));
  return {
    groupId,
    groupName: group.name ?? '',
    state: group.state,
    isCreator: me.role === 'creator',
    base: group.base,
    groupSize: group.group_size ?? config.groups.maxMembers,
    endsAt: endsAtOf(group),
    serverTime: now.toISOString(),
    inviteCode: group.invite_code ?? '',
    inviteLink: inviteLinkFor(group.invite_code ?? ''),
    allowance: allowanceFor(group.group_size ?? config.groups.maxMembers, bm, userId),
    myPicks: picked.filter((p) => p.picked_by === userId).length,
    myDone: me.build_done_at !== null,
    pickedCount: building ? pickedCount(bp) : 12,
    cards: (['face', 'eyes', 'eyeColour', 'brows', 'nose', 'mouth', 'hair', 'hairColour', 'top', 'bottoms', 'shoes', 'extra'] as CardId[]).map((card) => {
      const p = parts.find((x) => x.card === card && x.state === 'picked' && x.picked_by);
      return {
        card,
        pickedBy: p ? { userId: p.picked_by!, nickname: nick(p.picked_by), isMe: p.picked_by === userId } : null,
        myOption: p && p.picked_by === userId ? p.option : null,
      };
    }),
    members: orderedMembers.map((m) => {
      const nickname = m.nickname ?? '';
      return {
        userId: m.user_id,
        nickname,
        initial: ([...nickname.trim()][0] ?? '?').toLocaleUpperCase(),
        isMe: m.user_id === userId,
        isCreator: m.role === 'creator',
        done: m.build_done_at !== null,
      };
    }),
    waitingFor: waiting.map((w) => nick(w.userId)),
    recent: [...picked]
      .sort((a, b) => iso(b.picked_at).localeCompare(iso(a.picked_at)))
      .slice(0, config.build.liveLines)
      .map((p) => ({ nickname: nick(p.picked_by), card: p.card })),
    canFinishEarly: canFinishEarly({ building, isCreator: me.role === 'creator', members: bm, parts: bp }),
    groupTypeAsked: group.group_type_asked,
    names: names.map((n) => ({ id: n.id, name: n.name, votes: n.votes, mine: n.by === userId })),
    myVote: myVote ? String(myVote.suggestion_id) : null,
    name: group.mascot_name ?? nameWinner(names),
    birth:
      group.state === 'building' || !group.look
        ? null
        : {
            bornAt: iso(group.born_at ?? group.created_at),
            look: json<BuiltLook>(group.look),
            filled: json<{ card: CardId; option: string }[]>(group.fill_lines),
            revealSeen: me.reveal_seen_at !== null,
            promised: me.promised_at !== null,
          },
  };
}

async function act(db: Db, deps: ServerDeps, groupId: string, userId: string, now: Date, fn: (tx: Sql, ctx: { group: GroupRow; members: MemberRow[]; me: MemberRow }) => Promise<void>): Promise<BuildView> {
  return db.transaction(async (tx) => {
    const ctx = await mine(tx, deps, groupId, userId, now);
    await fn(tx, ctx);
    // The Grumani you just used comes first on Home and in Me (as opening the group does).
    await tx.query('update public.members set last_active = $3 where group_id = $1 and user_id = $2', [groupId, userId, now.toISOString()]);
    const after = await loadGroup(tx, groupId, false);
    if (after) await settle(tx, deps, after, now);
    return view(tx, groupId, userId, now);
  });
}

const requireBuilding = (g: GroupRow): void => {
  if (g.state !== 'building') throw new ApiFailure(409, 'born', messages.build.alreadyBorn);
};

// ---------------------------------------------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------------------------------------------

/**
 * The build, as every build screen asks for it every few seconds while he is being built. Read-only unless the birth
 * is due: no lock on the group and at most one "last used" write a minute, so a phone checking in never holds up
 * someone pressing Done or Choose this (owner, 18 Dec: Done was slow).
 */
export function getBuild(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<BuildView> {
  return deps.db.transaction(async (tx) => {
    await mine(tx, deps, groupId, userId, now, false);
    await tx.query(
      `update public.members set last_active = $3 where group_id = $1 and user_id = $2 and (last_active is null or last_active < $3::timestamptz - interval '1 minute')`,
      [groupId, userId, now.toISOString()],
    );
    return view(tx, groupId, userId, now);
  });
}

export function setBase(deps: ServerDeps, userId: string, groupId: string, base: BuildBase, now: Date): Promise<BuildView> {
  return act(deps.db, deps, groupId, userId, now, async (tx, { group, me }) => {
    requireBuilding(group);
    if (me.role !== 'creator') throw new ApiFailure(403, 'not_allowed', 'Only the creator chooses this.');
    await tx.query('update public.groups set base = $2 where id = $1', [groupId, base]);
    // A hairstyle that is not on the new base's list goes back to the pile.
    const hair = (await loadParts(tx, groupId)).find((p) => p.card === 'hair');
    if (hair && !cardOptions('hair', base).includes(hair.option)) await tx.query(`delete from public.parts where group_id = $1 and card = 'hair'`, [groupId]);
  });
}

export function pick(deps: ServerDeps, userId: string, groupId: string, card: CardId, option: string, now: Date): Promise<BuildView> {
  return act(deps.db, deps, groupId, userId, now, async (tx, { group, members }) => {
    const parts = await loadParts(tx, groupId);
    const decision = decidePick({
      building: group.state === 'building',
      base: group.base ?? 'm',
      card,
      option,
      me: userId,
      allowance: allowanceFor(group.group_size ?? config.groups.maxMembers, buildMembers(members), userId),
      parts: buildParts(parts),
    });
    if (!decision.ok) {
      if (decision.reason === 'taken') {
        const nickname = members.find((m) => m.user_id === decision.takenBy)?.nickname ?? '';
        throw new ApiFailure(409, 'taken', fill(messages.build.justTaken, { nickname }));
      }
      if (decision.reason === 'not_building') requireBuilding(group);
      if (decision.reason === 'allowance') throw new ApiFailure(409, 'allowance', 'You have added all your parts.');
      throw new ApiFailure(400, 'bad_request', 'That option is not on this card.');
    }
    await tx.query(
      `insert into public.parts (group_id, card, option, picked_by, state, picked_at) values ($1, $2, $3, $4, 'picked', $5)
       on conflict (group_id, card) do update set option = excluded.option where public.parts.picked_by = excluded.picked_by`,
      [groupId, card, option, userId, now.toISOString()],
    );
  });
}

export function buildDone(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<BuildView> {
  return act(deps.db, deps, groupId, userId, now, async (tx, { group }) => {
    if (group.state !== 'building') return;
    await tx.query('update public.members set build_done_at = coalesce(build_done_at, $3) where group_id = $1 and user_id = $2', [groupId, userId, now.toISOString()]);
  });
}

export function suggestName(deps: ServerDeps, userId: string, groupId: string, raw: string, now: Date): Promise<BuildView> {
  const checked = checkMascotName(raw);
  if (!checked.ok) throw new ApiFailure(400, `name_${checked.reason}`, checked.reason === 'empty' ? 'Type a name.' : messages.build.nameTooLong);
  return act(deps.db, deps, groupId, userId, now, async (tx, { group }) => {
    requireBuilding(group);
    const all = await suggestions(tx, groupId);
    if (all.some((s) => s.name.toLocaleLowerCase() === checked.value.toLocaleLowerCase() && s.by !== userId)) {
      throw new ApiFailure(409, 'name_taken', messages.build.nameTaken);
    }
    // One suggestion each: a second one replaces the first (votes for the old one go with it).
    await tx.query('delete from public.name_suggestions where group_id = $1 and suggested_by = $2', [groupId, userId]);
    await tx.query('insert into public.name_suggestions (group_id, name, suggested_by, created_at) values ($1, $2, $3, $4)', [groupId, checked.value, userId, now.toISOString()]);
  });
}

export function voteName(deps: ServerDeps, userId: string, groupId: string, suggestionId: string, now: Date): Promise<BuildView> {
  return act(deps.db, deps, groupId, userId, now, async (tx, { group }) => {
    requireBuilding(group);
    if (!/^\d+$/.test(suggestionId)) throw new ApiFailure(404, 'not_found', 'Name not found.');
    const found = await tx.query('select 1 from public.name_suggestions where id = $1 and group_id = $2', [suggestionId, groupId]);
    if (found.length === 0) throw new ApiFailure(404, 'not_found', 'Name not found.');
    // One vote each: voting again moves it.
    await tx.query(
      `insert into public.name_votes (group_id, voter, suggestion_id) values ($1, $2, $3)
       on conflict (group_id, voter) do update set suggestion_id = excluded.suggestion_id`,
      [groupId, userId, suggestionId],
    );
  });
}

export function setGroupType(deps: ServerDeps, userId: string, groupId: string, type: GroupType | null, other: string | undefined, now: Date): Promise<BuildView> {
  return act(deps.db, deps, groupId, userId, now, async (tx, { me }) => {
    if (me.role !== 'creator') throw new ApiFailure(403, 'not_allowed', 'Only the creator chooses this.');
    const otherText = type === 'other' && other ? other.trim().slice(0, config.identity.groupNameMaxLength) || null : null;
    await tx.query('update public.groups set group_type = coalesce($2, group_type), group_type_other = coalesce($3, group_type_other), group_type_asked = true where id = $1', [groupId, type, otherText]);
  });
}

export function finishEarly(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<BuildView> {
  return deps.db.transaction(async (tx) => {
    const { group, members, me } = await mine(tx, deps, groupId, userId, now);
    if (group.state === 'building') {
      const parts = buildParts((await loadParts(tx, groupId)).filter((p) => p.state === 'picked'));
      if (!canFinishEarly({ building: true, isCreator: me.role === 'creator', members: buildMembers(members), parts })) {
        throw new ApiFailure(409, 'not_yet', 'Not everyone has picked yet.');
      }
      await settle(tx, deps, group, now, true);
    }
    return view(tx, groupId, userId, now);
  });
}

export function revealSeen(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<BuildView> {
  return act(deps.db, deps, groupId, userId, now, async (tx, { group }) => {
    if (group.state === 'building') return;
    await tx.query('update public.members set reveal_seen_at = coalesce(reveal_seen_at, $3) where group_id = $1 and user_id = $2', [groupId, userId, now.toISOString()]);
  });
}

export function promise(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<BuildView> {
  return act(deps.db, deps, groupId, userId, now, async (tx, { group }) => {
    if (group.state === 'building') throw new ApiFailure(409, 'not_born', messages.build.notBornYet);
    await tx.query(
      'update public.members set promised_at = coalesce(promised_at, $3), reveal_seen_at = coalesce(reveal_seen_at, $3) where group_id = $1 and user_id = $2',
      [groupId, userId, now.toISOString()],
    );
  });
}

/** Lazy birth for every group a person is in (Home and Me read this before showing anything). */
export async function settleMine(deps: ServerDeps, userId: string, now: Date): Promise<void> {
  const rows = await deps.db.query<{ group_id: string; build_ends_at: string | Date | null; created_at: string | Date }>(
    `select g.id as group_id, g.build_ends_at, g.created_at from public.members m join public.groups g on g.id = m.group_id
     where m.user_id = $1 and g.state = 'building' and m.state in ('guest', 'installed', 'active', 'away')`,
    [userId],
  );
  for (const r of rows) {
    const ends = r.build_ends_at ? iso(r.build_ends_at) : buildEndsAt(iso(r.created_at));
    if (now.getTime() < new Date(ends).getTime()) continue;
    await deps.db.transaction(async (tx) => {
      const g = await loadGroup(tx, r.group_id, true);
      if (g) await settle(tx, deps, g, now);
    });
  }
}

/** The public invite page (01 Flow 3 and 4, screen 1). Says only what the page shows; never who picked what. */
export async function invitePreview(deps: ServerDeps, rawCode: string, now: Date): Promise<InvitePreview> {
  const empty: InvitePreview = { result: 'not_found', groupName: null, creatorNickname: null, base: null, name: null, pickedCount: 0, groupSize: 0, memberCount: 0, endsAt: null, serverTime: now.toISOString() };
  if (classifyCode(rawCode) !== 'invite') return empty;
  const code = normalizeCode(rawCode);
  const groupId = (await deps.db.query<{ id: string }>('select id from public.groups where invite_code = $1', [code]))[0]?.id;
  if (!groupId) {
    const old = (await deps.db.query<{ group_id: string }>('select group_id from public.old_invite_codes where code = $1', [code]))[0];
    return old ? { ...empty, result: 'link_changed' } : empty;
  }
  return deps.db.transaction(async (tx) => {
    let group = (await loadGroup(tx, groupId!, true))!;
    if (group.state === 'archived') return { ...empty, result: 'group_deleted' as const };
    group = await settle(tx, deps, group, now);
    const members = await loadMembers(tx, group.id);
    const inGroup = members.filter((m) => isInGroup(m.state));
    const parts = await loadParts(tx, group.id);
    const creator = members.find((m) => m.user_id === group.creator);
    const names = await suggestions(tx, group.id);
    const full = inGroup.length >= config.groups.maxMembers;
    return {
      result: full ? 'full' : group.state === 'building' ? 'open' : 'born',
      groupName: group.name,
      creatorNickname: creator?.nickname ?? null,
      base: group.base,
      name: group.mascot_name ?? nameWinner(names),
      pickedCount: group.state === 'building' ? parts.filter((p) => p.state === 'picked').length : 12,
      groupSize: group.group_size ?? config.groups.maxMembers,
      memberCount: inGroup.length,
      endsAt: endsAtOf(group),
      serverTime: now.toISOString(),
    };
  });
}
