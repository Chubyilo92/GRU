import { config, messages, samLines, PLAIN_LOOK, type BuildBase, type BuiltLook } from '../_shared/config.ts';
import { JOB_KINDS, type CareView, type JobsStatus } from '../_shared/api.ts';
import { addDays, dayKeyAt, dayPhase, daysBetween, dayWindow, isTimeZone, offlineArrival, type DayKey, type DayWindow } from '../_shared/day.ts';
import { decideJob, goesAway, jobCounts, jobIsDone, needLevels, needOf, nextStreak, pathStep, scoreDay, type DayJob, type DayOutcome, type JobKind, type Need, type SamProgress } from '../_shared/care.ts';
import { gameOf, isPerfect, runFits, scoreFits, type Score } from '../_shared/games.ts';
import { buildRota, oneRealJobADay, type RotaMember } from '../_shared/rota.ts';
import { missedBy, moodFor, pickLine, type Mood } from '../_shared/mood.ts';
import { generateCode, isInGroup, nextGroupState, type GroupState, type MemberState } from '../_shared/groups.ts';
import { ApiFailure } from './groups.ts';
import { award, earnedInGroup, leaderOf, potOf, walletOf } from './ledger.ts';
import { undressLocked, wardrobeOf } from './wardrobe.ts';
import { sayIfNewLeader, sayIfRecord } from './sam.ts';
import type { ServerDeps, Sql } from './ports.ts';

/**
 * The care loop on the server (M4a): the day, the rota, jobs, caresses, the 4am close and Sam's progress. Every
 * decision comes from the shared rules in `_shared/` (packages/core); this file only loads and saves.
 *
 * The day is settled lazily and idempotently, like the birth: whoever looks at the group (or the scheduler's knock
 * every 15 minutes) closes any day whose 4:00am has passed, scores it once inside a transaction that locks the
 * group, and opens the next one with its rota. A late close is a late close, never a skipped day.
 */

export interface CareGroup {
  id: string;
  name: string | null;
  state: GroupState;
  creator: string;
  timezone: string;
  base: BuildBase | null;
  mascot_name: string | null;
  look: BuiltLook | string | null;
  born_at: string | Date | null;
  sam_day: number;
  best_day: number;
  goal_warning: boolean;
  group_streak: number;
  best_group_streak: number;
  slipped_back: boolean;
  last_line_key: string | null;
  dev_seed: boolean;
  clock_offset_ms: number | string;
}

export interface CareMember {
  user_id: string;
  state: MemberState;
  nickname: string | null;
  joined_at: string | Date;
  streak: number;
  best_streak: number;
  idle_days: number;
  /** The last time they used the app or cared here (the 7-day say in a spending vote). */
  last_seen: string | Date;
  leader_seen: string | null;
  kind: 'app' | 'web';
  dev_seed: boolean;
}

export interface DayRow {
  day: DayKey;
  day_number: number;
  state: 'open' | 'closed';
  opens_at: string | Date;
  jobs_from: string | Date;
  rescue_from: string | Date;
  closes_at: string | Date;
  outcome: DayOutcome | null;
  jobs_total: number | null;
  jobs_done: number | null;
  sam_day_before: number | null;
  sam_day_after: number | null;
  line_mood: Mood | null;
  line_names: string | null;
  line_key: string | null;
  line_text: string | null;
}

interface JobRow {
  id: number | string;
  kind: JobKind | 'caress';
  assigned_to: string | null;
  state: 'assigned' | 'done' | 'rescued' | 'missed' | 'caressed';
  done_by: string | null;
  perfect: boolean | null;
  on_rota: boolean;
  score_got: number | null;
  score_of: number | null;
  run_score: number | null;
}

export const iso = (v: string | Date): string => (v instanceof Date ? v.toISOString() : new Date(v).toISOString());
export const parse = <T>(v: T | string): T => (typeof v === 'string' ? (JSON.parse(v) as T) : v);
export const ON_ROTA_STATES: readonly MemberState[] = ['guest', 'installed', 'active'];

const GROUP_COLUMNS = `id, name, state, creator, timezone, base, mascot_name, look, born_at, sam_day, best_day, goal_warning, group_streak,
  best_group_streak, slipped_back, last_line_key, dev_seed, clock_offset_ms`;
const DAY_COLUMNS = `day::text as day, day_number, state, opens_at, jobs_from, rescue_from, closes_at, outcome, jobs_total, jobs_done,
  sam_day_before, sam_day_after, line_mood, line_names, line_key, line_text`;

/** The group's own clock: the server's, plus whatever a dev skip added (always 0 for a real group). */
export const groupNow = (group: CareGroup, now: Date): Date => new Date(now.getTime() + Number(group.clock_offset_ms));

async function loadGroup(db: Sql, groupId: string, lock: boolean): Promise<CareGroup | null> {
  if (!/^[0-9a-f-]{36}$/i.test(groupId)) return null;
  return (await db.query<CareGroup>(`select ${GROUP_COLUMNS} from public.groups where id = $1 ${lock ? 'for update' : ''}`, [groupId]))[0] ?? null;
}

export async function loadMembers(db: Sql, groupId: string): Promise<CareMember[]> {
  return db.query<CareMember>(
    `select m.user_id, m.state, m.nickname, m.joined_at, m.streak, m.best_streak, m.idle_days, greatest(m.last_active, m.last_care_at) as last_seen, m.leader_seen, u.kind, u.dev_seed
     from public.members m join public.users u on u.id = m.user_id where m.group_id = $1 order by m.joined_at, m.user_id`,
    [groupId],
  );
}

export async function latestDay(db: Sql, groupId: string): Promise<DayRow | null> {
  return (await db.query<DayRow>(`select ${DAY_COLUMNS} from public.days where group_id = $1 order by day desc limit 1`, [groupId]))[0] ?? null;
}

export async function loadJobs(db: Sql, groupId: string, day: DayKey): Promise<JobRow[]> {
  return db.query<JobRow>('select id, kind, assigned_to, state, done_by, perfect, on_rota, score_got, score_of, run_score from public.jobs where group_id = $1 and day = $2 order by id', [groupId, day]);
}

export const windowOf = (day: DayRow): DayWindow => ({ day: day.day, opensAt: iso(day.opens_at), jobsFrom: iso(day.jobs_from), rescueFrom: iso(day.rescue_from), closesAt: iso(day.closes_at) });
const progressOf = (g: CareGroup): SamProgress => ({ day: g.sam_day, bestDay: g.best_day, goalWarning: g.goal_warning, groupStreak: g.group_streak });
const realJobs = (jobs: readonly JobRow[]): (JobRow & { kind: JobKind })[] => jobs.filter((j): j is JobRow & { kind: JobKind } => j.kind !== 'caress');
const asDayJobs = (jobs: readonly JobRow[]): DayJob[] => realJobs(jobs).map((j) => ({ kind: j.kind, state: j.state as DayJob['state'], assignedTo: j.assigned_to }));

// ---------------------------------------------------------------------------------------------------------------
// Opening and closing days
// ---------------------------------------------------------------------------------------------------------------

/** Opens a day: the four times, the rota (fixed for the whole day) and its jobs and caresses. */
async function openDay(tx: Sql, group: CareGroup, key: DayKey, dayNumber: number): Promise<DayRow> {
  const window = dayWindow(key, group.timezone);
  // On the birth day everyone who built him is on the first rota; later, someone joining starts tomorrow.
  const born = group.born_at ? iso(group.born_at) : window.opensAt;
  const joinedBy = dayNumber === 0 && born > window.opensAt ? born : window.opensAt;
  const members = (await loadMembers(tx, group.id)).filter((m) => ON_ROTA_STATES.includes(m.state) && iso(m.joined_at) <= joinedBy);

  // What each person did before today: their last real job (and its kind), or how long they have only caressed.
  const lastReal = await tx.query<{ assigned_to: string; day_number: number; kind: JobKind }>(
    `select distinct on (j.assigned_to) j.assigned_to, d.day_number, j.kind
     from public.jobs j join public.days d on d.group_id = j.group_id and d.day = j.day
     where j.group_id = $1 and j.kind <> 'caress' and j.assigned_to is not null
     order by j.assigned_to, d.day_number desc, j.id desc`,
    [group.id],
  );
  const firstSeen = await tx.query<{ assigned_to: string; day_number: number }>(
    `select j.assigned_to, min(d.day_number)::int as day_number
     from public.jobs j join public.days d on d.group_id = j.group_id and d.day = j.day
     where j.group_id = $1 and j.assigned_to is not null and j.on_rota group by j.assigned_to`,
    [group.id],
  );
  const rotaMembers: RotaMember[] = members.map((m) => {
    const last = lastReal.find((r) => r.assigned_to === m.user_id);
    const first = firstSeen.find((r) => r.assigned_to === m.user_id);
    const waited = last ? dayNumber - Number(last.day_number) - 1 : first ? dayNumber - Number(first.day_number) : 0;
    return { userId: m.user_id, joinedAt: iso(m.joined_at), daysWithoutRealJob: Math.max(0, waited), lastNeed: last ? needOf(last.kind) : null };
  });

  let rota = buildRota(rotaMembers, dayNumber);
  if (rota.caress.length > 0) {
    // People in several groups get at least one real job a day in total (GRUMANI 4).
    const elsewhere = await tx.query<{ user_id: string; has_real: boolean }>(
      `select m.user_id, bool_or(j.id is not null) as has_real
       from public.members m
       join public.groups g on g.id = m.group_id and g.state in ('born', 'active')
       left join public.days d on d.group_id = m.group_id and d.state = 'open'
       left join public.jobs j on j.group_id = d.group_id and j.day = d.day and j.assigned_to = m.user_id and j.kind <> 'caress'
       where m.group_id <> $1 and m.state in ('guest', 'installed', 'active')
         and m.user_id in (select x.user_id from public.members x where x.group_id = $1)
       group by m.user_id`,
      [group.id],
    );
    rota = oneRealJobADay(rota, {
      onlyCaressesElsewhere: new Set(elsewhere.filter((e) => !e.has_real).map((e) => e.user_id)),
      realJobElsewhere: new Set(elsewhere.filter((e) => e.has_real).map((e) => e.user_id)),
    });
  }

  await tx.query(
    `insert into public.days (group_id, day, day_number, state, opens_at, jobs_from, rescue_from, closes_at) values ($1, $2, $3, 'open', $4, $5, $6, $7)`,
    [group.id, key, dayNumber, window.opensAt, window.jobsFrom, window.rescueFrom, window.closesAt],
  );
  for (const job of rota.jobs) {
    await tx.query(`insert into public.jobs (group_id, day, kind, assigned_to) values ($1, $2, $3, $4)`, [group.id, key, job.kind, job.userId]);
  }
  for (const userId of rota.caress) {
    await tx.query(`insert into public.jobs (group_id, day, kind, assigned_to) values ($1, $2, 'caress', $3)`, [group.id, key, userId]);
  }
  // Member: installed -> active once they are on a rota (BLUEPRINT 6, "start").
  await tx.query(
    `update public.members set state = 'active' where group_id = $1 and state = 'installed'
       and user_id in (select assigned_to from public.jobs where group_id = $1 and day = $2 and on_rota)`,
    [group.id, key],
  );
  return (await latestDay(tx, group.id))!;
}

/** Scores a day whose 4:00am has passed, once: Sam moves, streaks and away are settled, a DayClosed event is written. */
async function closeDay(tx: Sql, group: CareGroup, day: DayRow, now: Date): Promise<void> {
  const closesAt = iso(day.closes_at);
  const jobs = await loadJobs(tx, group.id, day.day);
  const counts = jobCounts(asDayJobs(jobs));
  const before = progressOf(group);
  const result = scoreDay(before, { jobsTotal: counts.total, jobsDone: counts.done, anyoneActive: counts.total > 0 });

  await tx.query(`update public.jobs set state = 'missed' where group_id = $1 and day = $2 and state = 'assigned'`, [group.id, day.day]);

  if (result.outcome !== 'frozen') {
    for (const m of await loadMembers(tx, group.id)) {
      if (!ON_ROTA_STATES.includes(m.state)) continue;
      const mine = jobs.filter((j) => j.assigned_to === m.user_id && j.on_rota);
      const cared = jobs.some((j) => j.done_by === m.user_id);
      // Someone who joined during the day was not on the rota; they are judged from tomorrow.
      if (mine.length === 0 && !cared) continue;
      const streak = nextStreak(m.streak, cared);
      const idle = cared ? 0 : m.idle_days + 1;
      const away = !cared && goesAway(idle);
      await tx.query(
        `update public.members set streak = $3, best_streak = greatest(best_streak, $3), idle_days = $4,
           state = case when $5 then 'away' else state end, away_since = case when $5 then $6::timestamptz else away_since end
         where group_id = $1 and user_id = $2`,
        [group.id, m.user_id, away ? 0 : streak, idle, away, closesAt],
      );
    }
  }

  const after = result.after;
  await tx.query(
    `update public.groups set sam_day = $2, best_day = $3, goal_warning = $4, group_streak = $5, best_group_streak = greatest(best_group_streak, $5), slipped_back = $6 where id = $1`,
    [group.id, after.day, after.bestDay, after.goalWarning, after.groupStreak, result.step < 0],
  );
  await tx.query(
    `update public.days set state = 'closed', outcome = $3, jobs_total = $4, jobs_done = $5, sam_day_before = $6, sam_day_after = $7, closed_at = $8
     where group_id = $1 and day = $2 and state = 'open'`,
    [group.id, day.day, result.outcome, counts.total, counts.done, before.day, after.day, closesAt],
  );
  await tx.query(`insert into public.events (name, payload) values ('DayClosed', $1)`, [
    JSON.stringify({ groupId: group.id, day: day.day, outcome: result.outcome, step: result.step, samDay: after.day, jobsDone: counts.done, jobsTotal: counts.total }),
  ]);
  // M5: a Grumani+ item whose subscription has ended comes off him at the close.
  await undressLocked(tx, { id: group.id, look: group.look ? parse<BuiltLook>(group.look) : null }, now);
  Object.assign(group, { sam_day: after.day, best_day: after.bestDay, goal_warning: after.goalWarning, group_streak: after.groupStreak, slipped_back: result.step < 0 });
}

/**
 * Brings a born group up to date: opens its first day (jobs start the day he is born, whatever the time), closes
 * every day whose 4:00am has passed and opens the next. Safe to call any number of times; the caller holds the
 * group's lock. Returns how many days it closed.
 */
async function settle(tx: Sql, group: CareGroup, now: Date): Promise<number> {
  if (group.state !== 'born' && group.state !== 'active') return 0;
  const at = groupNow(group, now);
  let closed = 0;
  let day = await latestDay(tx, group.id);
  if (!day) {
    const born = group.born_at ? new Date(iso(group.born_at)) : at;
    day = await openDay(tx, group, dayKeyAt(born.getTime() > at.getTime() ? at : born, group.timezone), 0);
  }
  if (group.state === 'born' && nextGroupState('born', 'start_days') === 'active') {
    await tx.query(`update public.groups set state = 'active' where id = $1 and state = 'born'`, [group.id]);
    group.state = 'active';
  }
  // Each pass closes one day and opens the next; a group nobody looked at for a while catches up day by day.
  for (let guard = 0; guard < 1000 && day.state === 'open' && at.getTime() >= new Date(iso(day.closes_at)).getTime(); guard++) {
    await closeDay(tx, group, day, now);
    closed++;
    let next = addDays(day.day, 1);
    // Everyone away: Sam is frozen and nothing changes, so the empty days in between need not be played one by one.
    const anyoneOnRota = (await loadMembers(tx, group.id)).some((m) => ON_ROTA_STATES.includes(m.state));
    const today = dayKeyAt(at, group.timezone);
    if (!anyoneOnRota && daysBetween(next, today) > 0) next = today;
    day = await openDay(tx, group, next, day.day_number + daysBetween(day.day, next));
  }
  return closed;
}

/** What Sam is saying: worked out again only when his mood or the people he names change (GRUMANI 8). */
export async function settleLine(tx: Sql, deps: ServerDeps, group: CareGroup, now: Date): Promise<void> {
  const day = await latestDay(tx, group.id);
  if (!day || day.state !== 'open') return;
  const said = sayNow(group, await loadMembers(tx, group.id), day, await loadJobs(tx, group.id, day.day), now);
  if (day.line_mood === said.mood && (day.line_names ?? '') === said.names.join('|') && day.line_text) return;
  const line = pickLine({ mood: said.mood, lines: samLines, lastKey: group.last_line_key, missed: said.names, base: group.base, name: group.mascot_name ?? messages.me.defaultName, randomInt: deps.randomInt });
  await tx.query(`update public.days set line_mood = $3, line_names = $4, line_key = $5, line_text = $6 where group_id = $1 and day = $2`, [group.id, day.day, said.mood, said.names.join('|'), line.key, line.text]);
  await tx.query(`update public.groups set last_line_key = $2 where id = $1`, [group.id, line.key]);
  group.last_line_key = line.key;
}

function sayNow(group: CareGroup, members: readonly CareMember[], day: DayRow, jobs: readonly JobRow[], now: Date): { mood: Mood; names: string[] } {
  const phase = dayPhase(groupNow(group, now), windowOf(day));
  const dayJobs = asDayJobs(jobs);
  const mood = moodFor({ phase, jobs: dayJobs, slippedBack: group.slipped_back, perfectToday: jobs.some((j) => j.perfect === true), groupStreak: group.group_streak });
  const names = mood === 'angry' ? missedBy(dayJobs, members.map((m) => ({ userId: m.user_id, nickname: m.nickname ?? '', away: m.state === 'away' }))) : [];
  return { mood, names };
}

// ---------------------------------------------------------------------------------------------------------------
// The view
// ---------------------------------------------------------------------------------------------------------------

function notFound(): ApiFailure {
  return new ApiFailure(404, 'not_found', 'Group not found.');
}

export async function mine(db: Sql, groupId: string, userId: string, lock: boolean): Promise<{ group: CareGroup; members: CareMember[]; me: CareMember }> {
  const group = await loadGroup(db, groupId, lock);
  if (!group || group.state === 'archived') throw notFound();
  const members = await loadMembers(db, groupId);
  const me = members.find((m) => m.user_id === userId);
  if (!me || !isInGroup(me.state)) throw notFound();
  if (group.state === 'building') throw new ApiFailure(409, 'not_born', messages.care.notBorn);
  return { group, members, me };
}

/**
 * An away member comes back by looking after him: a caress, or a job rescued (owner, 28 Dec). Opening the app is not
 * enough, so nobody is handed jobs they will miss. Active at once; a job of their own from tomorrow.
 */
async function comeBack(tx: Sql, group: CareGroup, me: CareMember, now: Date): Promise<void> {
  if (me.state !== 'away' || me.kind !== 'app') return;
  await tx.query(`update public.members set state = 'active', away_since = null, idle_days = 0, last_care_at = $3 where group_id = $1 and user_id = $2`, [group.id, me.user_id, groupNow(group, now).toISOString()]);
  me.state = 'active';
}

async function view(db: Sql, groupId: string, userId: string, now: Date): Promise<CareView> {
  const { group, members, me } = await mine(db, groupId, userId, false);
  const day = await latestDay(db, group.id);
  if (!day) throw new ApiFailure(409, 'not_born', messages.care.notBorn);
  const jobs = await loadJobs(db, group.id, day.day);
  const at = groupNow(group, now);
  const window = windowOf(day);
  const reached = dayPhase(at, window);
  const phase = reached === 'closed' ? 'rescue' : reached;
  const nick = (id: string | null): string | null => (id ? (members.find((m) => m.user_id === id)?.nickname ?? null) : null);
  const real = realJobs(jobs);
  const dayJobs = asDayJobs(jobs);
  const counts = jobCounts(dayJobs);
  const step = pathStep(group.sam_day);
  const canCare = me.kind === 'app' && day.state === 'open' && reached !== 'closed';
  const said = sayNow(group, members, day, jobs, now);
  const myCaress = jobs.find((j) => j.kind === 'caress' && j.assigned_to === userId);
  const hasRealJob = (id: string): boolean => real.some((j) => j.assigned_to === id);
  const lastClosed = (await db.query<DayRow>(`select ${DAY_COLUMNS} from public.days where group_id = $1 and state = 'closed' order by day desc limit 1`, [group.id]))[0];
  const base: BuildBase = group.base ?? 'm';
  // What a full day today would bring overnight (+1, or +2 with the catch-up bonus).
  const nextDay = scoreDay(progressOf(group), { jobsTotal: 1, jobsDone: 1, anyoneActive: true }).after.day;
  const wardrobe = await wardrobeOf(db, group.id);
  const leader = await leaderOf(db, group.id);
  const { points, today, capReached } = await walletOf(db, userId, at, group.timezone);

  return {
    groupId: group.id,
    groupName: group.name ?? '',
    name: group.mascot_name ?? messages.me.defaultName,
    base,
    look: group.look ? parse<BuiltLook>(group.look) : PLAIN_LOOK[base === 'f' ? 'f' : 'm'],
    timezone: group.timezone,
    now: at.toISOString(),
    day: { key: day.day, number: day.day_number, phase, opensAt: window.opensAt, jobsFrom: window.jobsFrom, rescueFrom: window.rescueFrom, closesAt: window.closesAt },
    sam: {
      day: step.day,
      bestDay: group.best_day,
      goalWarning: group.goal_warning,
      groupStreak: group.group_streak,
      stage: step.stage,
      daysToGoal: step.daysToGoal,
      daysToNormal: step.daysToNormal,
      flies: step.flies,
      smellLines: step.smellLines,
      tomorrow: nextDay > step.day ? pathStep(nextDay).change : null,
      frozen: real.length === 0,
    },
    needs: needLevels(dayJobs) as Record<Need, number>,
    mood: said.mood,
    line: day.line_text ?? '',
    jobs: real.map((j) => {
      const decision = canCare ? decideJob({ phase, job: { state: j.state as DayJob['state'], assignedTo: j.assigned_to }, userId }) : null;
      return {
        kind: j.kind,
        need: needOf(j.kind),
        state: j.state as DayJob['state'],
        assignedTo: j.assigned_to,
        nickname: nick(j.assigned_to),
        isMine: j.assigned_to === userId,
        doneBy: jobIsDone({ state: j.state as DayJob['state'] }) ? nick(j.done_by) : null,
        canDo: decision?.ok === true,
        as: decision?.ok ? decision.as : null,
        perfect: j.perfect === true,
        score: j.score_of !== null && j.score_got !== null ? { got: j.score_got, of: j.score_of } : null,
        run: j.run_score,
      };
    }),
    jobsDone: counts.done,
    jobsTotal: counts.total,
    caress: {
      isMyTask: !hasRealJob(userId),
      doneByMe: myCaress?.state === 'caressed',
      people: jobs.filter((j) => j.kind === 'caress' && j.on_rota && j.assigned_to).map((j) => ({ userId: j.assigned_to!, nickname: nick(j.assigned_to) ?? '', done: j.state === 'caressed', isMe: j.assigned_to === userId })),
    },
    me: {
      // Marked away in this group: a caress or a rescue brings them back.
      away: me.state === 'away',
      onRota: jobs.some((j) => j.assigned_to === userId && j.on_rota),
      streak: me.streak,
      bestStreak: me.best_streak,
      earnedToday: await earnedInGroup(db, userId, group.id, day.day),
    },
    lastClose: lastClosed
      ? {
          day: lastClosed.day,
          outcome: lastClosed.outcome ?? 'frozen',
          step: (lastClosed.sam_day_after ?? 0) - (lastClosed.sam_day_before ?? 0),
          samDayBefore: lastClosed.sam_day_before ?? 0,
          samDayAfter: lastClosed.sam_day_after ?? 0,
          jobsDone: lastClosed.jobs_done ?? 0,
          jobsTotal: lastClosed.jobs_total ?? 0,
        }
      : null,
    devSeed: group.dev_seed,
    sparkle: jobs.some((j) => j.perfect === true),
    wallet: { points, today, capReached },
    pot: await potOf(db, group.id),
    outfit: wardrobe.outfit,
    room: wardrobe.room,
    // The trophy's dot: #1 changed since this person last opened the leaderboard.
    newLeader: me.leader_seen !== null && leader !== null && leader !== me.leader_seen,
    records: await recordsOf(db, group.id, day.day, userId, nick),
    myBests: (await db.query<{ game: CareView['myBests'][number]['game']; best: number }>(`select game, best from public.personal_bests where user_id = $1 order by game`, [userId])).map((r) => ({ game: r.game, best: r.best })),
  };
}

/** Everything a write needs: the group locked and brought up to date, and the caller in it. */
export async function ready(tx: Sql, groupId: string, userId: string, now: Date): Promise<{ group: CareGroup; me: CareMember; day: DayRow }> {
  const { group, me } = await mine(tx, groupId, userId, true);
  await settle(tx, group, now);
  const day = await latestDay(tx, group.id);
  if (!day || day.state !== 'open') throw new ApiFailure(409, 'not_born', messages.care.notBorn);
  return { group, me, day };
}

/** The group's day as this person sees it. Reading locks nothing unless the day, a return from away or Sam's line is due. */
export async function getCare(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<CareView> {
  const { group, members } = await mine(deps.db, groupId, userId, false);
  const day = await latestDay(deps.db, group.id);
  let due = !day || day.state !== 'open' || group.state === 'born' || groupNow(group, now).getTime() >= new Date(iso(day.closes_at)).getTime();
  if (!due && day) {
    const said = sayNow(group, members, day, await loadJobs(deps.db, group.id, day.day), now);
    due = day.line_mood !== said.mood || (day.line_names ?? '') !== said.names.join('|') || !day.line_text;
  }
  if (due) {
    await deps.db.transaction(async (tx) => {
      const r = await ready(tx, groupId, userId, now);
      await settleLine(tx, deps, r.group, now);
    });
  }
  return view(deps.db, groupId, userId, now);
}

function needsApp(me: CareMember): void {
  // The web page shows him and nothing else: all care is in the app (01, web status page).
  if (me.kind !== 'app') throw new ApiFailure(403, 'needs_app', 'Get the app to look after him.');
}

/** "I did the job": the server decides whether it counts (own job, rescue, too early, too late, already done). */
export async function doJob(deps: ServerDeps, userId: string, groupId: string, kind: JobKind, doneAt: string | undefined, now: Date, played: { score?: Score; quizId?: string; run?: number } = {}): Promise<CareView> {
  await deps.db.transaction(async (tx) => {
    const { group, me, day } = await ready(tx, groupId, userId, now);
    needsApp(me);
    // If this job counts (anything refused below undoes it), an away member is back.
    await comeBack(tx, group, me, now);
    const at = groupNow(group, now);
    const window = windowOf(day);
    const arrival = offlineArrival(doneAt, at, window);
    if (!arrival.ok) throw new ApiFailure(409, 'too_late', messages.care.tooLate);
    const job = (await loadJobs(tx, group.id, day.day)).find((j) => j.kind === kind);
    if (!job) throw new ApiFailure(404, 'no_such_job', 'That job is not on today\'s list.');
    // Your own job counts at the time your phone finished it; a rescue counts when it reaches the server.
    const countedAt = job.assigned_to === userId ? new Date(arrival.countedAt) : at;
    const decision = decideJob({ phase: dayPhase(countedAt, window), job: { state: job.state as DayJob['state'], assignedTo: job.assigned_to }, userId });
    if (!decision.ok) {
      const text = { already_done: messages.care.alreadyDone, too_early: messages.care.tooEarly, not_yours: messages.care.notYours, day_closed: messages.care.tooLate }[decision.reason];
      throw new ApiFailure(409, decision.reason === 'day_closed' ? 'too_late' : decision.reason, text);
    }
    // The score: the brain quiz is scored here from its answers; the other games send theirs, which must fit the game.
    const { score, run } = await scoreOf(tx, group.id, day.day, userId, kind, played, at);
    // A new group record: Sam tells the group himself, in the same step (owner, 25 Dec).
    if (run !== null && run > 0) {
      const all = await loadMembers(tx, group.id);
      const game = gameOf(kind);
      await sayIfRecord(tx, {
        groupId: group.id,
        game,
        kinds: JOB_KINDS.filter((k) => gameOf(k) === game),
        by: userId,
        score: run,
        nick: (id) => all.find((m) => m.user_id === id)?.nickname ?? messages.care.someone,
        memberStates: new Map(all.map((m) => [m.user_id, m.state])),
        now,
      });
    }
    await tx.query(`update public.jobs set state = $2, done_by = $3, done_at = $4, received_at = $5, perfect = $6, score_got = $7, score_of = $8, run_score = $9 where id = $1 and state = 'assigned'`, [
      job.id,
      decision.as,
      userId,
      countedAt.toISOString(),
      at.toISOString(),
      score ? isPerfect(score) : false,
      score?.got ?? null,
      score?.of ?? null,
      run,
    ]);
    const leaderBefore = await leaderOf(tx, group.id);
    await award(tx, { userId, group, what: score && isPerfect(score) ? 'perfect_job' : 'job', ref: `job:${job.id}`, day: day.day, at: countedAt });
    // A new #1 on the leaderboard: Sam says so in the chat (lines approved 27 Dec).
    {
      const all = await loadMembers(tx, group.id);
      await sayIfNewLeader(tx, { groupId: group.id, before: leaderBefore, after: await leaderOf(tx, group.id), nick: (id) => all.find((m) => m.user_id === id)?.nickname ?? messages.care.someone, memberStates: new Map(all.map((m) => [m.user_id, m.state])), now: at });
    }
    // The person's own best in this game, kept for good (owner, 21 Dec): raised only when beaten.
    if (run !== null && run > 0) {
      await tx.query(
        `insert into public.personal_bests (user_id, game, best, set_at, group_id) values ($1, $2, $3, $4, $5) on conflict (user_id, game) do update set best = excluded.best, set_at = excluded.set_at, group_id = excluded.group_id where public.personal_bests.best < excluded.best`,
        [userId, gameOf(kind), run, at.toISOString(), group.id],
      );
    }
    await tx.query(`update public.members set last_care_at = $3 where group_id = $1 and user_id = $2`, [group.id, userId, at.toISOString()]);
    await tx.query(`insert into public.events (name, payload) values ('JobDone', $1)`, [JSON.stringify({ groupId: group.id, day: day.day, kind, by: userId, as: decision.as, at: countedAt.toISOString() })]);
    await settleLine(tx, deps, group, now);
  });
  return view(deps.db, groupId, userId, now);
}

/**
 * A job's score and its whole score in the game (round plus bonus run, for the group records). A quiz is scored here
 * from its answers (its bonus questions too); any other game's score must fit that game, and its whole score must fit
 * the time the server saw the game open (else it is simply not a record; the job still counts).
 */
async function scoreOf(tx: Sql, groupId: string, day: DayKey, userId: string, kind: JobKind, played: { score?: Score; quizId?: string; run?: number }, at: Date): Promise<{ score: Score | null; run: number | null }> {
  const game = gameOf(kind);
  if (game === 'brain') {
    if (!played.quizId) return { score: null, run: null };
    // The quiz must be this job's own (Brain and Brain 2 each have one) and not already handed in for another job.
    const round = (await tx.query<{ id: string; answers: unknown; questions: unknown; bonus: unknown; finished_at: string | null }>(`select id, answers, questions, bonus, finished_at from public.quiz_rounds where id = $1 and group_id = $2 and day = $3 and user_id = $4 and kind = $5 for update`, [played.quizId, groupId, day, userId, kind]))[0];
    if (!round) throw new ApiFailure(409, 'no_quiz', 'That quiz is not yours today.');
    if (round.finished_at) throw new ApiFailure(409, 'already_done', messages.care.alreadyDone);
    const answers = parse<({ correct: boolean } | null)[]>(round.answers as string);
    const total = parse<unknown[]>(round.questions as string).length;
    const bonus = parse<{ answer: { correct: boolean } | null }[]>((round.bonus ?? '[]') as string);
    await tx.query(`update public.quiz_rounds set finished_at = $2 where id = $1`, [round.id, at.toISOString()]);
    const got = answers.filter((a) => a?.correct === true).length;
    let streak = 0;
    for (const b of bonus) {
      if (b.answer?.correct !== true) break;
      streak++;
    }
    return { score: { got, of: total }, run: got + streak };
  }
  if (!played.score) return { score: null, run: null };
  if (!scoreFits(game, played.score)) throw new ApiFailure(400, 'bad_score', 'That score does not fit the game.');
  let run: number | null = null;
  if (played.run !== undefined) {
    const play = (await tx.query<{ started_at: string | Date }>(`select started_at from public.game_plays where group_id = $1 and day = $2 and kind = $3 and user_id = $4`, [groupId, day, kind, userId]))[0];
    const seconds = play ? (at.getTime() - new Date(iso(play.started_at)).getTime()) / 1000 : -1;
    if (play && played.run >= played.score.got && runFits(game, played.run, seconds)) run = played.run;
  }
  return { score: played.score, run };
}

/**
 * The group's records (owner, 21 Dec): for each game, the best whole score ever (the first to reach it holds it) and
 * today's best.
 */
async function recordsOf(db: Sql, groupId: string, today: DayKey, userId: string, nick: (id: string | null) => string | null): Promise<CareView['records']> {
  const rows = await db.query<{ kind: string; run_score: number; done_by: string | null; day: string; done_at: string | Date | null }>(
    `select kind, run_score, done_by, day::text as day, done_at from public.jobs where group_id = $1 and run_score is not null order by done_at nulls last`,
    [groupId],
  );
  const out: CareView['records'] = [];
  for (const game of ['feed', 'wash', 'brain', 'gym', 'tidy'] as const) {
    const mineRows = rows.filter((r) => r.kind !== 'caress' && gameOf(r.kind) === game);
    if (mineRows.length === 0) continue;
    let best = mineRows[0]!;
    for (const r of mineRows) if (r.run_score > best.run_score) best = r;
    const todays = mineRows.filter((r) => r.day === today);
    let top: (typeof mineRows)[number] | null = null;
    for (const r of todays) if (!top || r.run_score > top.run_score) top = r;
    out.push({ game, best: best.run_score, by: nick(best.done_by) ?? messages.care.someone, byMe: best.done_by === userId, today: top?.run_score ?? null, todayBy: top ? (nick(top.done_by) ?? messages.care.someone) : null, todayByMe: !!top && top.done_by === userId });
  }
  return out;
}

/** Opening a job's game: the server notes the time (each opening starts the clock again), the clock for fair play. */
export async function playStart(deps: ServerDeps, userId: string, groupId: string, kind: JobKind, now: Date): Promise<{ serverTime: string }> {
  return deps.db.transaction(async (tx) => {
    const { group, day } = await ready(tx, groupId, userId, now);
    const at = groupNow(group, now);
    await tx.query(
      `insert into public.game_plays (group_id, day, kind, user_id, started_at) values ($1, $2, $3, $4, $5) on conflict (group_id, day, kind, user_id) do update set started_at = excluded.started_at`,
      [group.id, day.day, kind, userId, at.toISOString()],
    );
    return { serverTime: at.toISOString() };
  });
}

/** A caress: anyone, any time, but it counts once a day. It keeps your streak and never moves Sam. */
export async function caress(deps: ServerDeps, userId: string, groupId: string, doneAt: string | undefined, now: Date): Promise<CareView> {
  await deps.db.transaction(async (tx) => {
    const { group, me, day } = await ready(tx, groupId, userId, now);
    needsApp(me);
    await comeBack(tx, group, me, now);
    const at = groupNow(group, now);
    const arrival = offlineArrival(doneAt, at, windowOf(day));
    if (!arrival.ok) throw new ApiFailure(409, 'too_late', messages.care.tooLate);
    const mineToday = (await loadJobs(tx, group.id, day.day)).find((j) => j.kind === 'caress' && j.assigned_to === userId);
    if (mineToday?.state === 'caressed') return;
    let jobId = mineToday?.id;
    if (mineToday) {
      await tx.query(`update public.jobs set state = 'caressed', done_by = $2, done_at = $3, received_at = $4 where id = $1`, [mineToday.id, userId, arrival.countedAt, at.toISOString()]);
    } else {
      jobId = (
        await tx.query<{ id: number | string }>(
          `insert into public.jobs (group_id, day, kind, assigned_to, state, done_by, done_at, received_at, on_rota) values ($1, $2, 'caress', $3, 'caressed', $3, $4, $5, false) returning id`,
          [group.id, day.day, userId, arrival.countedAt, at.toISOString()],
        )
      )[0]!.id;
    }
    const leaderBefore = await leaderOf(tx, group.id);
    await award(tx, { userId, group, what: 'caress', ref: `job:${jobId}`, day: day.day, at: new Date(arrival.countedAt) });
    {
      const all = await loadMembers(tx, group.id);
      await sayIfNewLeader(tx, { groupId: group.id, before: leaderBefore, after: await leaderOf(tx, group.id), nick: (id) => all.find((m) => m.user_id === id)?.nickname ?? messages.care.someone, memberStates: new Map(all.map((m) => [m.user_id, m.state])), now: at });
    }
    await tx.query(`update public.members set last_care_at = $3 where group_id = $1 and user_id = $2`, [group.id, userId, at.toISOString()]);
    await tx.query(`insert into public.events (name, payload) values ('Caressed', $1)`, [JSON.stringify({ groupId: group.id, day: day.day, by: userId, at: arrival.countedAt })]);
  });
  return view(deps.db, groupId, userId, now);
}

// ---------------------------------------------------------------------------------------------------------------
// The scheduler's knock: close every day whose 4:00am has passed, and tell the owner if any could not be closed
// ---------------------------------------------------------------------------------------------------------------

export async function closeDueDays(deps: ServerDeps, secret: string | null, now: Date): Promise<{ ok: boolean; closed: number; failed: number }> {
  const expected = (await deps.db.query<{ value: string }>(`select value from public.server_settings where key = 'cron_secret'`))[0]?.value;
  if (!expected || !secret || secret !== expected) throw new ApiFailure(403, 'not_allowed', 'Not allowed.');
  let closed = 0;
  const failures: string[] = [];
  try {
    const due = await deps.db.query<{ id: string }>(
      `select g.id from public.groups g where g.state in ('born', 'active') and (
         not exists (select 1 from public.days d where d.group_id = g.id)
         or exists (select 1 from public.days d where d.group_id = g.id and d.state = 'open'
                    and d.closes_at <= $1::timestamptz + make_interval(secs => (g.clock_offset_ms / 1000.0)::double precision)))
       order by g.id limit 500`,
      [now.toISOString()],
    );
    for (const g of due) {
      try {
        closed += await deps.db.transaction(async (tx) => {
          const group = await loadGroup(tx, g.id, true);
          if (!group) return 0;
          const n = await settle(tx, group, now);
          await settleLine(tx, deps, group, now);
          return n;
        });
      } catch (e) {
        failures.push(`${g.id}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  } catch (e) {
    failures.push(`could not list the groups: ${e instanceof Error ? e.message : String(e)}`);
  }
  const ok = failures.length === 0;
  try {
    await deps.db.query(`insert into public.job_runs (name, ran_at, ok, closed, failed, detail) values ('day_close', $1, $2, $3, $4, $5)`, [now.toISOString(), ok, closed, failures.length, failures.join('\n').slice(0, 4000) || null]);
  } catch (e) {
    failures.push(`could not record the run: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (failures.length > 0) {
    try {
      await deps.alerts.send('Grumani: the 4am day close failed', `${failures.length} group(s) could not be closed at ${now.toISOString()}. They will be closed late, not skipped.\n\n${failures.join('\n')}`);
    } catch (e) {
      console.error('alert failed', e instanceof Error ? e.message : e);
    }
  }
  return { ok: failures.length === 0, closed, failed: failures.length };
}

/** Public and tiny: is the 4am close healthy? No names, no ids. A watch on GitHub reads it every hour. */
export async function jobsStatus(deps: ServerDeps, now: Date): Promise<JobsStatus> {
  const overdue = Number(
    (await deps.db.query<{ n: number | string }>(
      `select count(*)::int as n from public.days d join public.groups g on g.id = d.group_id
       where d.state = 'open' and g.state in ('born', 'active')
         and d.closes_at + interval '1 hour' <= $1::timestamptz + make_interval(secs => (g.clock_offset_ms / 1000.0)::double precision)`,
      [now.toISOString()],
    ))[0]?.n ?? 0,
  );
  const last = (await deps.db.query<{ ran_at: string | Date; ok: boolean }>(`select ran_at, ok from public.job_runs where name = 'day_close' order by ran_at desc, id desc limit 1`))[0];
  return { ok: overdue === 0 && last?.ok !== false, overdue, lastRunAt: last ? iso(last.ran_at) : null, lastRunOk: last ? last.ok : null };
}

// ---------------------------------------------------------------------------------------------------------------
// Dev tools (M4a): a seeded test group and its clock. Off before the store launch (app_config `dev_tools`).
// ---------------------------------------------------------------------------------------------------------------

/** Four of these join the test group; a spare is used if the person's own nickname is one of them. */
const DEV_NAMES = ['Sara', 'Mark', 'Jon', 'Luke', 'Ana', 'Ben', 'Cat', 'Dan', 'Eve', 'Fay', 'Gus', 'Hal'] as const;
const DEV_MEMBER_COUNT = 4;
const DEV_GROUP_NAME = 'Test group';
/** The big test group (22 Dec): 12 people, to see one game each with repeats (Gym 2, Tidy 2, Brain 2). */
const DEV_BIG_GROUP_NAME = 'Test group of 12';

async function devToolsOn(db: Sql): Promise<boolean> {
  const value = (await db.query<{ value: unknown }>(`select value from public.app_config where key = 'dev_tools'`))[0]?.value;
  return value === true || value === 'true';
}

async function devGroup(tx: Sql, groupId: string, userId: string, force = false): Promise<{ group: CareGroup; me: CareMember }> {
  // `force` is only ever passed by the store reviewers' demo (review-demo.ts), which has its own key.
  if (!force && !(await devToolsOn(tx))) throw notFound();
  const found = await mine(tx, groupId, userId, true);
  // Only the seeded test group has a clock that can be moved. A real group's time is the server's, always.
  if (!found.group.dev_seed) throw notFound();
  return found;
}

/** Makes (or finds) this person's seeded test group: them plus four pretend members, born at rock bottom, day 0. */
export async function devSeed(deps: ServerDeps, userId: string, timezone: string | undefined, now: Date, size = DEV_MEMBER_COUNT + 1, force = false, groupName?: string): Promise<CareView> {
  if (!force && !(await devToolsOn(deps.db))) throw notFound();
  const memberCount = Math.min(config.groups.maxMembers, Math.max(DEV_MEMBER_COUNT + 1, size)) - 1;
  const existing = (await deps.db.query<{ id: string }>(
    `select g.id from public.groups g join public.members m on m.group_id = g.id
     where g.dev_seed and g.state <> 'archived' and g.group_size = $2 and ($3::text is null or g.name = $3) and m.user_id = $1 and m.state in ('guest', 'installed', 'active', 'away') order by g.created_at desc limit 1`,
    [userId, memberCount + 1, groupName ?? null],
  ))[0];
  if (existing) return getCare(deps, userId, existing.id, now);

  const inGroups = Number((await deps.db.query<{ n: number | string }>(
    `select count(*)::int as n from public.members m join public.groups g on g.id = m.group_id
     where m.user_id = $1 and m.state in ('guest', 'installed', 'active', 'away') and g.state <> 'archived'`,
    [userId],
  ))[0]?.n ?? 0);
  if (inGroups >= config.groups.maxGroupsPerPerson) throw new ApiFailure(409, 'too_many_groups', messages.refused.tooManyStartTitle);

  const others: string[] = [];
  for (let i = 0; i < memberCount; i++) others.push(await deps.authAdmin.createTestUser());
  const zone = timezone && isTimeZone(timezone) ? timezone : 'Europe/London';
  const at = now.toISOString();
  // Joined a second apart, you first and all before the birth, so the rota's order is always the same.
  const joined = (place: number): string => new Date(now.getTime() - (memberCount + 1 - place) * 1000).toISOString();

  const groupId = await deps.db.transaction(async (tx) => {
    const nickname = (await tx.query<{ nickname: string | null }>('select nickname from public.users where id = $1', [userId]))[0]?.nickname ?? 'You';
    const names = DEV_NAMES.filter((n) => n.toLocaleLowerCase() !== nickname.trim().toLocaleLowerCase()).slice(0, memberCount);
    let code = '';
    for (let i = 0; i < 10 && !code; i++) {
      const tryCode = generateCode('invite', deps.randomInt);
      const taken = await tx.query('select 1 from public.groups where invite_code = $1 union all select 1 from public.old_invite_codes where code = $1', [tryCode]);
      if (taken.length === 0) code = tryCode;
    }
    if (!code) throw new ApiFailure(503, 'busy', "That's on us. Try again.");
    const id = (await tx.query<{ id: string }>(
      `insert into public.groups (creator, timezone, name, invite_code, group_size, state, born_at, build_ends_at, base, mascot_name, look, group_type_asked, dev_seed, created_at)
       values ($1, $2, $3, $4, $5, 'born', $6, $6, 'm', $7, $8, true, true, $6) returning id`,
      [userId, zone, groupName ?? (memberCount + 1 > DEV_MEMBER_COUNT + 1 ? DEV_BIG_GROUP_NAME : DEV_GROUP_NAME), code, memberCount + 1, at, messages.me.defaultName, JSON.stringify(PLAIN_LOOK.m)],
    ))[0]!.id;
    await tx.query(
      `insert into public.members (group_id, user_id, role, state, nickname, joined_at, last_active, build_done_at, reveal_seen_at, promised_at)
       values ($1, $2, 'creator', 'installed', $3, $4, $4, $4, $4, $4)`,
      [id, userId, nickname, joined(0)],
    );
    for (let i = 0; i < others.length; i++) {
      await tx.query(`insert into public.users (id, kind, nickname, dev_seed, created_at, last_seen_at) values ($1, 'app', $2, true, $3, $3) on conflict (id) do update set dev_seed = true, nickname = $2`, [others[i], names[i], at]);
      await tx.query(
        `insert into public.members (group_id, user_id, role, state, nickname, joined_at, last_active, build_done_at, reveal_seen_at, promised_at)
         values ($1, $2, 'member', 'installed', $3, $4, $4, $4, $4, $4)`,
        [id, others[i], names[i], joined(i + 1)],
      );
    }
    const group = (await loadGroup(tx, id, true))!;
    await settle(tx, group, now);
    await settleLine(tx, deps, group, now);
    return id;
  });
  return view(deps.db, groupId, userId, now);
}

/** Moves the test group's own clock forward: to 7am (jobs open), to 9pm (rescue) or to 4:00am (the day closes). */
export async function devSkip(deps: ServerDeps, userId: string, groupId: string, to: 'jobs' | 'rescue' | 'next_day', now: Date): Promise<CareView> {
  await deps.db.transaction(async (tx) => {
    const { group, me } = await devGroup(tx, groupId, userId);
    await settle(tx, group, now);
    await comeBack(tx, group, me, now);
    const day = await latestDay(tx, group.id);
    if (!day) throw new ApiFailure(409, 'not_born', messages.care.notBorn);
    const target = new Date(iso(to === 'jobs' ? day.jobs_from : to === 'rescue' ? day.rescue_from : day.closes_at)).getTime();
    const ahead = target - groupNow(group, now).getTime();
    if (ahead > 0) {
      group.clock_offset_ms = Number(group.clock_offset_ms) + ahead;
      await tx.query('update public.groups set clock_offset_ms = $2 where id = $1 and dev_seed', [group.id, group.clock_offset_ms]);
      await settle(tx, group, now);
    }
    await settleLine(tx, deps, group, now);
  });
  return view(deps.db, groupId, userId, now);
}

/** The four pretend members do their own jobs and caresses for today (so a full day can be played from one phone). */
/**
 * Test group only (M6a): the pretend members say something in the chat, so the chat can be looked at with other
 * people's messages in it: Sam's line, two texts and a voice note (its sound does not exist: the button is greyed).
 */
export async function devTalk(deps: ServerDeps, userId: string, groupId: string, now: Date, force = false): Promise<CareView> {
  await deps.db.transaction(async (tx) => {
    const { group } = await devGroup(tx, groupId, userId, force);
    const pretend = (await loadMembers(tx, group.id)).filter((m) => m.dev_seed);
    const [a, b] = [pretend[0], pretend[1] ?? pretend[0]];
    if (!a || !b) return;
    // A moment ago, in order (never ahead of the clock, or reading the chat would not clear them).
    const at = (ms: number) => new Date(now.getTime() - 4 + ms).toISOString();
    await tx.query(`insert into public.messages (group_id, sender, kind, body, sent_at) values ($1, null, 'sam', $2, $3)`, [group.id, `Morning. ${a.nickname}, I can still smell yesterday. That's on you.`, at(0)]);
    await tx.query(`insert into public.messages (group_id, sender, kind, body, sent_at) values ($1, $2, 'text', $3, $4)`, [group.id, a.user_id, 'ok ok doing it after lunch', at(1)]);
    await tx.query(`insert into public.messages (group_id, sender, kind, voice_path, voice_seconds, sent_at) values ($1, $2, 'voice', $3, 12, $4)`, [group.id, b.user_id, `dev/${group.id}/${b.user_id}/note.m4a`, at(2)]);
    await tx.query(`insert into public.messages (group_id, sender, kind, body, sent_at) values ($1, $2, 'text', $3, $4)`, [group.id, b.user_id, 'not for long', at(3)]);
  });
  return getCare(deps, userId, groupId, now);
}

export async function devOthers(deps: ServerDeps, userId: string, groupId: string, now: Date, force = false): Promise<CareView> {
  await deps.db.transaction(async (tx) => {
    const { group, me } = await devGroup(tx, groupId, userId, force);
    await settle(tx, group, now);
    await comeBack(tx, group, me, now);
    const day = await latestDay(tx, group.id);
    if (!day || day.state !== 'open') throw new ApiFailure(409, 'not_born', messages.care.notBorn);
    const at = groupNow(group, now);
    const phase = dayPhase(at, windowOf(day));
    if (phase === 'early') throw new ApiFailure(409, 'too_early', messages.care.tooEarly);
    const pretend = (await loadMembers(tx, group.id)).filter((m) => m.dev_seed);
    const jobs = await loadJobs(tx, group.id, day.day);
    for (const m of pretend) {
      // A pretend member who went away comes back, like a person opening the app: caress today, a job from tomorrow.
      if (m.state === 'away') await tx.query(`update public.members set state = 'active', away_since = null, idle_days = 0 where group_id = $1 and user_id = $2`, [group.id, m.user_id]);
      const mine = jobs.filter((j) => j.assigned_to === m.user_id);
      for (const job of mine) {
        if (job.state !== 'assigned') continue;
        await tx.query(`update public.jobs set state = $2, done_by = assigned_to, done_at = $3, received_at = $3 where id = $1`, [job.id, job.kind === 'caress' ? 'caressed' : 'done', at.toISOString()]);
        await award(tx, { userId: m.user_id, group, what: job.kind === 'caress' ? 'caress' : 'job', ref: `job:${job.id}`, day: day.day, at });
      }
      if (mine.length === 0) {
        await tx.query(
          `insert into public.jobs (group_id, day, kind, assigned_to, state, done_by, done_at, received_at, on_rota) values ($1, $2, 'caress', $3, 'caressed', $3, $4, $4, false)`,
          [group.id, day.day, m.user_id, at.toISOString()],
        );
      }
      await tx.query(`update public.members set last_care_at = $3 where group_id = $1 and user_id = $2`, [group.id, m.user_id, at.toISOString()]);
    }
    await settleLine(tx, deps, group, now);
  });
  return view(deps.db, groupId, userId, now);
}
