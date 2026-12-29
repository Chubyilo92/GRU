import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { config, samLines } from '@grumani/config';
import { careViewSchema, jobsStatusSchema, type CareView } from '@grumani/api';
import { createTestServer, type TestServer } from './server';
import { asPerson } from './harness';

/**
 * M4a "Done when", on the real server code against the real migrations (in-memory Postgres), on the mocked clock:
 * the day (4:00am to 3:59am), jobs and rescue, the 4am close (scored once, late but never skipped), the offline-job
 * rule, needs, the rota, away, Sam's lines, a whole 30 day path with a slip back, and the dev tools.
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const NAMES = ['Mark', 'Sara', 'Jon', 'Luke', 'Ana', 'Ben', 'Cat', 'Dan', 'Eve', 'Fay', 'Gus', 'Hal'];

let s: TestServer;
beforeEach(async () => {
  // A Thursday morning in London (GMT): 8:00am.
  s = await createTestServer('2026-12-17T08:00:00.000Z');
});
afterEach(async () => {
  await s.db.close();
});

interface Group {
  id: string;
  tokens: string[];
}

let nextPerson = 1;
beforeEach(() => {
  nextPerson = 1;
});

/** A group of `size` people, built and born (the 8 hours pass). Born at 4:01pm on the 17th unless the clock was moved. */
async function bornGroup(size: number, opts: { timezone?: string; tokens?: (string | null)[] } = {}): Promise<Group> {
  const tokens: string[] = [];
  for (let i = 0; i < size; i++) tokens.push(opts.tokens?.[i] ?? (await s.person(id(nextPerson++))));
  const created = await s.call('POST', '/v1/groups', { token: tokens[0], body: { nickname: NAMES[0], groupName: 'The Lads', groupSize: Math.min(size, 12), timezone: opts.timezone ?? 'Europe/London' } });
  expect(created.status).toBe(200);
  for (let i = 1; i < size; i++) {
    s.clock.advance(1000);
    expect((await s.call('POST', '/v1/codes/redeem', { token: tokens[i], body: { code: created.body.inviteCode, nickname: NAMES[i] } })).body).toMatchObject({ result: 'joined' });
  }
  s.clock.advanceHours(8);
  s.clock.advance(60_000);
  expect((await s.call('GET', '/v1/me', { token: tokens[0] })).status).toBe(200);
  return { id: created.body.id, tokens };
}

const care = async (g: Group, who = 0): Promise<CareView> => {
  const res = await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[who] });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return careViewSchema.parse(res.body);
};
const doJob = (g: Group, who: number, kind: string, doneAt?: string) => s.call('POST', `/v1/groups/${g.id}/care/job`, { token: g.tokens[who], body: doneAt ? { kind, doneAt } : { kind } });
const caress = (g: Group, who: number) => s.call('POST', `/v1/groups/${g.id}/care/caress`, { token: g.tokens[who], body: {} });
const secret = async () => (await s.db.query<{ value: string }>(`select value from public.server_settings where key = 'cron_secret'`)).rows[0]!.value;
const knock = async () => s.call('POST', '/v1/jobs/close-days', { headers: { 'x-cron-secret': await secret() } });
const groupRow = async (g: Group) => (await s.db.query<{ sam_day: number; best_day: number; state: string; group_streak: number; goal_warning: boolean }>('select sam_day, best_day, state, group_streak, goal_warning from public.groups where id = $1', [g.id])).rows[0]!;
const memberStates = async (g: Group) => Object.fromEntries((await s.db.query<{ nickname: string; state: string }>('select nickname, state from public.members where group_id = $1', [g.id])).rows.map((r) => [r.nickname, r.state]));

/** Everyone does their own job today (first `count` jobs only, when given). Call between 7am and 9pm. */
async function everyoneDoes(g: Group, count?: number): Promise<void> {
  const v = await care(g);
  const todo = count === undefined ? v.jobs : v.jobs.slice(0, count);
  for (const job of todo) {
    const who = g.tokens.findIndex((t) => t === `user:${job.assignedTo}`);
    expect((await doJob(g, who, job.kind)).status, `${job.kind} by ${job.nickname}`).toBe(200);
  }
}

/** Jump to a London wall-clock time on the group's current day or the next (hours 0-3 mean after midnight). */
function goTo(dayIso: string, hhmm: string): void {
  s.clock.set(`${dayIso}T${hhmm}:00.000Z`);
}

describe('the day he is born: jobs start the same day, whatever the time', () => {
  it('a group of 5 gets its 5 jobs, one each, at rock bottom (day 0)', async () => {
    const g = await bornGroup(5);
    const v = await care(g);
    expect(v.day).toMatchObject({ key: '2026-12-17', number: 0, phase: 'jobs', opensAt: '2026-12-17T04:00:00.000Z', jobsFrom: '2026-12-17T07:00:00.000Z', rescueFrom: '2026-12-17T21:00:00.000Z', closesAt: '2026-12-18T04:00:00.000Z' });
    expect(v.sam).toMatchObject({ day: 0, stage: 'rock_bottom', daysToGoal: 30, daysToNormal: 10, flies: 10, smellLines: 6, tomorrow: 'Smell fading, 3 flies fewer', frozen: false });
    expect(v.jobs.map((j) => j.kind)).toEqual(['meal', 'shower', 'brain', 'gym', 'tidy']);
    expect(new Set(v.jobs.map((j) => j.nickname))).toEqual(new Set(NAMES.slice(0, 5)));
    expect(v.needs).toEqual({ hunger: 0, hygiene: 0, brain: 0, fitness: 0, tidy: 0 });
    expect(v.mood).toBe('starving');
    expect(samLines.moods.starving).toContain(v.line);
    expect(v.lastClose).toBeNull();
    expect(v.me.onRota).toBe(true);
    // The group has started its days, and the people on the rota are active (BLUEPRINT 6).
    expect((await groupRow(g)).state).toBe('active');
    expect(Object.values(await memberStates(g)).every((st) => st === 'active')).toBe(true);
    // The group's time zone is on the view, so the phone shows deadlines in local time.
    expect(v.timezone).toBe('Europe/London');
  });

  it('starting the days does not get in the way of the reveal and the promise', async () => {
    const g = await bornGroup(2);
    await care(g);
    expect((await groupRow(g)).state).toBe('active');
    expect((await s.call('POST', `/v1/groups/${g.id}/reveal-seen`, { token: g.tokens[1], body: {} })).status).toBe(200);
    expect((await s.call('POST', `/v1/groups/${g.id}/promise`, { token: g.tokens[1], body: {} })).status).toBe(200);
    const mine = (await s.call('GET', '/v1/me', { token: g.tokens[1] })).body;
    expect(mine.groups[0]).toMatchObject({ state: 'active', pendingReveal: false });
  });

  it('a group still being built has no day yet', async () => {
    const mark = await s.person(id(90));
    const created = await s.call('POST', '/v1/groups', { token: mark, body: { nickname: 'Mark', groupName: 'New', groupSize: 3, timezone: 'Europe/London' } });
    const res = await s.call('GET', `/v1/groups/${created.body.id}/care`, { token: mark });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('Your Grumani is not born yet.');
  });

  it('someone outside the group sees nothing, not even that it exists', async () => {
    const g = await bornGroup(2);
    const stranger = await s.person(id(77));
    await s.call('GET', '/v1/me', { token: stranger });
    expect((await s.call('GET', `/v1/groups/${g.id}/care`, { token: stranger })).status).toBe(404);
    expect((await s.call('POST', `/v1/groups/${g.id}/care/job`, { token: stranger, body: { kind: 'meal' } })).status).toBe(404);
    expect((await s.call('GET', `/v1/groups/${g.id}/care`)).status).toBe(401);
  });
});

describe('GRUMANI 4 "Timing": your own job 7am to 9pm, rescue 9pm to 3:59am, closed at 4:00am', () => {
  it('your job counts at once: its need is met, the mood switches, and it cannot be done twice', async () => {
    const g = await bornGroup(5);
    const before = await care(g);
    const meal = before.jobs.find((j) => j.kind === 'meal')!;
    const who = g.tokens.indexOf(`user:${meal.assignedTo}`);
    const mine = await care(g, who);
    expect(mine.jobs.find((j) => j.kind === 'meal')).toMatchObject({ isMine: true, canDo: true, as: 'done' });

    const done = careViewSchema.parse((await doJob(g, who, 'meal')).body);
    expect(done.jobs.find((j) => j.kind === 'meal')).toMatchObject({ state: 'done', doneBy: meal.nickname, canDo: false });
    expect(done.needs.hunger).toBe(1);
    expect(done.mood).toBe('disgusted');
    expect(done.jobsDone).toBe(1);

    const again = await doJob(g, who, 'meal');
    expect(again.status).toBe(409);
    expect(again.body.error).toEqual({ code: 'already_done', message: 'That job is already done.' });
  });

  it('before 9pm nobody else can do your job; after 9pm anyone can rescue it, right up to 3:59am', async () => {
    const g = await bornGroup(5);
    const v = await care(g, 0);
    const theirs = v.jobs.find((j) => !j.isMine)!;
    expect(theirs.canDo).toBe(false);
    const early = await doJob(g, 0, theirs.kind);
    expect(early.status).toBe(409);
    expect(early.body.error.code).toBe('not_yours');

    goTo('2026-12-17', '21:00');
    const night = await care(g, 0);
    expect(night.day.phase).toBe('rescue');
    expect(night.jobs.find((j) => j.kind === theirs.kind)).toMatchObject({ canDo: true, as: 'rescued' });
    const rescued = careViewSchema.parse((await doJob(g, 0, theirs.kind)).body);
    expect(rescued.jobs.find((j) => j.kind === theirs.kind)).toMatchObject({ state: 'rescued', doneBy: 'Mark', nickname: theirs.nickname });

    goTo('2026-12-18', '03:59');
    const other = (await care(g, 0)).jobs.find((j) => j.state === 'assigned' && !j.isMine)!;
    expect((await doJob(g, 0, other.kind)).status).toBe(200);
  });

  it('before 7am nothing can be done yet', async () => {
    const g = await bornGroup(2);
    goTo('2026-12-18', '05:30');
    const v = await care(g, 0);
    expect(v.day).toMatchObject({ key: '2026-12-18', phase: 'early' });
    const mine = v.jobs.find((j) => j.isMine)!;
    expect(mine.canDo).toBe(false);
    const res = await doJob(g, 0, mine.kind);
    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({ code: 'too_early', message: 'Jobs start at 7am.' });
  });

  it('a job that is not on today\'s list is refused', async () => {
    const g = await bornGroup(5);
    expect((await doJob(g, 0, 'breakfast')).status).toBe(404);
    expect((await doJob(g, 0, 'sleep')).status).toBe(400);
  });
});

describe('BLUEPRINT 4: at 4:00am the day closes and the server scores it once', () => {
  it('all jobs done: +1 step overnight; the new day opens with its own jobs and every need back at nothing', async () => {
    const g = await bornGroup(5);
    await everyoneDoes(g);
    expect((await care(g)).mood).toBe('happy');
    goTo('2026-12-18', '04:00');
    const v = await care(g);
    expect(v.day).toMatchObject({ key: '2026-12-18', number: 1, phase: 'early' });
    expect(v.sam).toMatchObject({ day: 1, bestDay: 1, groupStreak: 1, flies: 7, smellLines: 5, tomorrow: 'Fitter, standing straighter' });
    expect(v.lastClose).toEqual({ day: '2026-12-17', outcome: 'full', step: 1, samDayBefore: 0, samDayAfter: 1, jobsDone: 5, jobsTotal: 5 });
    expect(v.jobs.every((j) => j.state === 'assigned')).toBe(true);
    expect(v.needs).toEqual({ hunger: 0, hygiene: 0, brain: 0, fitness: 0, tidy: 0 });
    expect(v.me.streak).toBe(1);
  });

  it('scoring is idempotent: looking again, and the scheduler knocking again, change nothing', async () => {
    const g = await bornGroup(5);
    await everyoneDoes(g);
    goTo('2026-12-18', '04:00');
    expect((await knock()).body).toEqual({ ok: true, closed: 1, failed: 0 });
    expect((await knock()).body).toEqual({ ok: true, closed: 0, failed: 0 });
    await care(g);
    await care(g, 3);
    expect((await knock()).body).toEqual({ ok: true, closed: 0, failed: 0 });
    expect(await groupRow(g)).toMatchObject({ sam_day: 1, group_streak: 1 });
    const closedEvents = await s.db.query(`select 1 from public.events where name = 'DayClosed' and payload->>'groupId' = $1`, [g.id]);
    expect(closedEvents.rows).toHaveLength(1);
    const days = await s.db.query<{ day: string; state: string }>(`select day::text as day, state from public.days where group_id = $1 order by day`, [g.id]);
    expect(days.rows).toEqual([{ day: '2026-12-17', state: 'closed' }, { day: '2026-12-18', state: 'open' }]);
  });

  it('nothing can be changed after 4:00am: undone jobs are missed', async () => {
    const g = await bornGroup(5);
    await everyoneDoes(g, 3);
    goTo('2026-12-18', '04:00');
    const v = await care(g);
    expect(v.lastClose).toMatchObject({ outcome: 'so_close', step: 0, jobsDone: 3 });
    const old = await s.db.query<{ state: string }>(`select state from public.jobs where group_id = $1 and day = '2026-12-17' and kind <> 'caress' order by id`, [g.id]);
    expect(old.rows.map((r) => r.state).sort()).toEqual(['done', 'done', 'done', 'missed', 'missed']);
  });

  it('a late close is a late close, never a skipped day: nobody looks until the next afternoon', async () => {
    const g = await bornGroup(5);
    await everyoneDoes(g);
    // No scheduler, no phone: the first look is at 3pm the next day.
    goTo('2026-12-18', '15:00');
    const v = await care(g);
    expect(v.day).toMatchObject({ key: '2026-12-18', number: 1, phase: 'jobs' });
    expect(v.sam.day).toBe(1);
    expect(v.lastClose).toMatchObject({ day: '2026-12-17', outcome: 'full' });
    const closedAt = await s.db.query<{ closed_at: Date }>(`select closed_at from public.days where group_id = $1 and day = '2026-12-17'`, [g.id]);
    expect(new Date(closedAt.rows[0]!.closed_at).toISOString()).toBe('2026-12-18T04:00:00.000Z');
  });

  it('several days with nobody looking are each closed in turn', async () => {
    const g = await bornGroup(5);
    for (let d = 0; d < 3; d++) {
      await everyoneDoes(g);
      s.clock.advanceDays(1);
    }
    expect((await care(g)).sam.day).toBe(3);
    await everyoneDoes(g);
    // One full day, then two days nobody does anything: 4 -> -2 -> 2, then -2 -> 0 (everyone is away by then).
    s.clock.advanceDays(3);
    const v = await care(g);
    expect(v.day.number).toBe(6);
    const days = await s.db.query<{ day_number: number; outcome: string; sam_day_after: number }>(`select day_number, outcome, sam_day_after from public.days where group_id = $1 and state = 'closed' order by day`, [g.id]);
    expect(days.rows.map((r) => [r.day_number, r.outcome, r.sam_day_after])).toEqual([[0, 'full', 1], [1, 'full', 2], [2, 'full', 3], [3, 'full', 4], [4, 'nothing', 2], [5, 'nothing', 0]]);
  });

  it('GRUMANI 3 through the server: 60% or more stays, under 60% is -1, nothing at all is -2, never below day 0', async () => {
    const g = await bornGroup(5);
    const play = async (done: number) => {
      await everyoneDoes(g, done);
      s.clock.advanceDays(1);
      return (await care(g)).lastClose!;
    };
    expect(await play(5)).toMatchObject({ outcome: 'full', step: 1 });
    expect(await play(5)).toMatchObject({ outcome: 'full', step: 1 });
    expect(await play(5)).toMatchObject({ outcome: 'full', samDayAfter: 3 });
    expect(await play(4)).toMatchObject({ outcome: 'so_close', step: 0 });
    expect(await play(3)).toMatchObject({ outcome: 'so_close', step: 0 });
    expect(await play(2)).toMatchObject({ outcome: 'slipped', step: -1, samDayAfter: 2 });
    // Sad until the group does something about it.
    expect((await care(g)).mood).toBe('sad');
    // The catch-up bonus: +2 per full day while he is below his best day.
    expect(await play(5)).toMatchObject({ outcome: 'full', step: 2, samDayAfter: 4 });
    expect(await play(1)).toMatchObject({ outcome: 'slipped', samDayAfter: 3 });
    expect(await play(0)).toMatchObject({ outcome: 'nothing', step: -2, samDayAfter: 1 });
    expect(await groupRow(g)).toMatchObject({ sam_day: 1, best_day: 4, group_streak: 0 });
  });
});

describe('a job finished offline: phone time counts if it arrives before 4am', () => {
  it('done at 8pm on the phone, sent at 11pm: it counts as your own job, done at 8pm', async () => {
    const g = await bornGroup(5);
    goTo('2026-12-17', '23:00');
    const mine = (await care(g, 1)).jobs.find((j) => j.isMine)!;
    const res = await doJob(g, 1, mine.kind, '2026-12-17T20:00:00.000Z');
    expect(res.status).toBe(200);
    expect(careViewSchema.parse(res.body).jobs.find((j) => j.kind === mine.kind)!.state).toBe('done');
    const row = await s.db.query<{ done_at: Date; received_at: Date }>(`select done_at, received_at from public.jobs where group_id = $1 and kind = $2`, [g.id, mine.kind]);
    expect(new Date(row.rows[0]!.done_at).toISOString()).toBe('2026-12-17T20:00:00.000Z');
    expect(new Date(row.rows[0]!.received_at).toISOString()).toBe('2026-12-17T23:00:00.000Z');
  });

  it('it arrives after 4:00am: "Too late, that day closed at 4am." and the day stays as it was scored', async () => {
    const g = await bornGroup(5);
    await everyoneDoes(g, 4);
    const last = (await care(g)).jobs.find((j) => j.state === 'assigned')!;
    const who = g.tokens.indexOf(`user:${last.assignedTo}`);
    goTo('2026-12-18', '04:00');
    const res = await doJob(g, who, last.kind, '2026-12-17T20:00:00.000Z');
    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({ code: 'too_late', message: 'Too late, that day closed at 4am.' });
    const v = await care(g);
    expect(v.lastClose).toMatchObject({ outcome: 'so_close', jobsDone: 4 });
    expect(v.sam.day).toBe(0);
  });

  it('a phone clock set ahead is not believed', async () => {
    const g = await bornGroup(5);
    const mine = (await care(g, 0)).jobs.find((j) => j.isMine)!;
    expect((await doJob(g, 0, mine.kind, '2026-12-17T22:30:00.000Z')).status).toBe(200);
    const row = await s.db.query<{ done_at: Date }>(`select done_at from public.jobs where group_id = $1 and kind = $2`, [g.id, mine.kind]);
    expect(new Date(row.rows[0]!.done_at).getTime()).toBe(s.clock.now().getTime());
  });
});

describe('GRUMANI 4: caressing, and joining after birth', () => {
  it('a group of 9: 9 jobs, one game each (owner, 22 Dec); a caress is an extra that never moves Sam', async () => {
    const g = await bornGroup(9);
    const v = await care(g);
    expect(v.jobs).toHaveLength(9);
    expect(new Set(v.jobs.map((j) => j.assignedTo)).size).toBe(9);
    expect(v.jobs.map((j) => j.kind)).toContain('gym_2');
    expect(v.caress.people).toHaveLength(0);
    const after = careViewSchema.parse((await caress(g, 3)).body);
    expect(after.caress).toMatchObject({ doneByMe: true });
    expect(after.jobsDone).toBe(0);
    // It counts once a day: a second caress changes nothing.
    expect((await caress(g, 3)).status).toBe(200);
    const rows = await s.db.query(`select 1 from public.jobs where group_id = $1 and kind = 'caress' and state = 'caressed'`, [g.id]);
    expect(rows.rows).toHaveLength(1);
    s.clock.advanceDays(1);
    expect((await care(g, 3)).lastClose).toMatchObject({ outcome: 'nothing', jobsTotal: 9, jobsDone: 0 });
  });

  it('a group of 12: 12 jobs, everyone plays, and the second gym, tidy and brain are real games', async () => {
    const g = await bornGroup(12);
    const v = await care(g);
    expect(v.jobs).toHaveLength(12);
    expect(new Set(v.jobs.map((j) => j.assignedTo)).size).toBe(12);
    expect(v.jobs.map((j) => j.kind).sort()).toEqual(['brain', 'brain_2', 'breakfast', 'dinner', 'gym', 'gym_2', 'lunch', 'morning_shower', 'night_shower', 'shower', 'tidy', 'tidy_2']);
  });

  it('anyone can caress any time, even with a real job, and it does not make them a caresser', async () => {
    const g = await bornGroup(5);
    const v = careViewSchema.parse((await caress(g, 0)).body);
    expect(v.caress).toEqual({ isMyTask: false, doneByMe: true, people: [] });
    expect(v.jobs.some((j) => j.isMine)).toBe(true);
  });

  it('someone joining after birth starts tomorrow: on the rota from the next 4am, caress today', async () => {
    const g = await bornGroup(5);
    const late = await s.person(id(50));
    s.clock.advance(60_000);
    const code = (await s.call('GET', `/v1/groups/${g.id}`, { token: g.tokens[0] })).body.inviteCode;
    expect((await s.call('POST', '/v1/codes/redeem', { token: late, body: { code, nickname: 'Zoe' } })).body).toMatchObject({ result: 'joined' });
    g.tokens.push(late);
    const today = await care(g, 5);
    expect(today.me.onRota).toBe(false);
    expect(today.jobs).toHaveLength(5);
    expect(today.caress.isMyTask).toBe(true);
    expect((await caress(g, 5)).status).toBe(200);

    s.clock.advanceDays(1);
    const tomorrow = await care(g, 5);
    expect(tomorrow.me.onRota).toBe(true);
    expect(tomorrow.jobs).toHaveLength(6);
    expect(tomorrow.jobs.map((j) => j.kind)).toEqual(['meal', 'lunch', 'shower', 'brain', 'gym', 'tidy']);
    expect(tomorrow.jobs.some((j) => j.isMine)).toBe(true);
  });

  it('someone leaving mid-day leaves their undone job open for anyone to rescue at once', async () => {
    const g = await bornGroup(5);
    const theirs = (await care(g, 2)).jobs.find((j) => j.isMine)!;
    expect((await s.call('POST', `/v1/groups/${g.id}/leave`, { token: g.tokens[2] })).status).toBe(200);
    const v = await care(g, 0);
    expect(v.jobs.find((j) => j.kind === theirs.kind)).toMatchObject({ assignedTo: null, nickname: null, canDo: true, as: 'rescued' });
    expect(v.day.phase).toBe('jobs');
    expect((await doJob(g, 0, theirs.kind)).status).toBe(200);
  });

  it('a solo player does all five jobs', async () => {
    const g = await bornGroup(1);
    const v = await care(g);
    expect(v.jobs).toHaveLength(5);
    expect(v.jobs.every((j) => j.isMine && j.canDo)).toBe(true);
    await everyoneDoes(g);
    s.clock.advanceDays(1);
    expect((await care(g)).sam.day).toBe(1);
  });

  it('a group of 8 has the 8 jobs with 3 meals and 2 showers: each meal clears a third, each shower half', async () => {
    const g = await bornGroup(8);
    const v = await care(g);
    expect(v.jobs.map((j) => j.kind)).toEqual(['breakfast', 'lunch', 'dinner', 'morning_shower', 'night_shower', 'brain', 'gym', 'tidy']);
    const by = (kind: string) => g.tokens.indexOf(`user:${v.jobs.find((j) => j.kind === kind)!.assignedTo}`);
    expect(careViewSchema.parse((await doJob(g, by('breakfast'), 'breakfast')).body).needs.hunger).toBeCloseTo(1 / 3);
    expect(careViewSchema.parse((await doJob(g, by('night_shower'), 'night_shower')).body).needs.hygiene).toBe(0.5);
  });
});

describe('GRUMANI 5 "Away": 2 days with no job and no caress', () => {
  it('missed jobs are named for the first 2 days, then the person is marked away and their jobs go to the active ones', async () => {
    const g = await bornGroup(3);
    const others = async () => {
      const v = await care(g, 0);
      for (const job of v.jobs) {
        const who = g.tokens.indexOf(`user:${job.assignedTo}`);
        if (who !== 2) await doJob(g, who, job.kind);
      }
    };
    // Day 0 and day 1: Jon does nothing. After 9pm Sam names him.
    await others();
    goTo('2026-12-17', '21:30');
    let v = await care(g, 0);
    expect(v.mood).toBe('angry');
    expect(v.line).toContain('Jon');
    expect(v.line).not.toContain('Mark');
    goTo('2026-12-18', '12:00');
    expect((await memberStates(g)).Jon).toBe('active');
    await others();
    goTo('2026-12-18', '21:30');
    expect((await care(g, 0)).line).toContain('Jon');

    // The second close: away. From now on he has no jobs and is never named.
    goTo('2026-12-19', '12:00');
    v = await care(g, 0);
    expect((await memberStates(g)).Jon).toBe('away');
    expect(v.jobs.every((j) => j.nickname === 'Mark' || j.nickname === 'Sara')).toBe(true);
    goTo('2026-12-19', '21:30');
    v = await care(g, 0);
    expect(v.mood).toBe('angry');
    expect(v.line).not.toContain('Jon');

    // He opens the app: still away until he looks after Sam (owner, 28 Dec). The caress brings him back: active at
    // once, a job from tomorrow.
    const back = await care(g, 2);
    expect((await memberStates(g)).Jon).toBe('away');
    expect(back.me).toMatchObject({ away: true, onRota: false });
    expect(back.caress.isMyTask).toBe(true);
    expect((await caress(g, 2)).status).toBe(200);
    expect((await memberStates(g)).Jon).toBe('active');
    expect((await care(g, 2)).me.away).toBe(false);
    goTo('2026-12-20', '12:00');
    expect((await care(g, 2)).jobs.some((j) => j.isMine)).toBe(true);
  });

  it('everyone away: Sam freezes and falls asleep; the group picks up where it stopped', async () => {
    const g = await bornGroup(2);
    for (let d = 0; d < 4; d++) {
      await everyoneDoes(g);
      s.clock.advanceDays(1);
    }
    expect((await care(g)).sam.day).toBe(4);
    // Three weeks of nobody: two bad days (4 -> 2 -> 0), then both are away and nothing more changes.
    s.clock.advanceDays(21);
    expect((await knock()).body.ok).toBe(true);
    expect(await memberStates(g)).toEqual({ Mark: 'away', Sara: 'away' });
    const frozen = (await s.db.query<{ sam_day: number }>('select sam_day from public.groups where id = $1', [g.id])).rows[0]!.sam_day;
    expect(frozen).toBe(0);
    // The empty days in between were not played one by one.
    expect((await s.db.query(`select 1 from public.days where group_id = $1`, [g.id])).rows.length).toBeLessThan(10);

    const v = await care(g, 0);
    expect(v.sam).toMatchObject({ day: 0, frozen: true });
    expect(v.mood).toBe('sleepy');
    expect(v.jobs).toEqual([]);
    expect(v.caress.isMyTask).toBe(true);
    // Looking is not enough (owner, 28 Dec): the next day is still frozen until someone strokes him.
    s.clock.advanceDays(1);
    expect((await care(g, 0)).sam.frozen).toBe(true);
    expect((await caress(g, 0)).status).toBe(200);
    s.clock.advanceDays(1);
    const next = await care(g, 0);
    expect(next.lastClose).toMatchObject({ outcome: 'frozen', step: 0 });
    expect(next.jobs).toHaveLength(5);
    expect(next.jobs.every((j) => j.isMine)).toBe(true);
  });
});

describe('GRUMANI 8: what Sam says', () => {
  it('the line stays the same while nothing changes, and changes when the mood does', async () => {
    const g = await bornGroup(5);
    const first = await care(g, 0);
    expect((await care(g, 1)).line).toBe(first.line);
    expect((await care(g, 0)).line).toBe(first.line);
    const meal = first.jobs.find((j) => j.kind === 'meal')!;
    const after = careViewSchema.parse((await doJob(g, g.tokens.indexOf(`user:${meal.assignedTo}`), 'meal')).body);
    expect(after.mood).toBe('disgusted');
    expect(samLines.moods.disgusted).toContain(after.line);
  });

  it('before 9pm lines nudge rather than blame; after 9pm the line names everyone who missed, up to 3', async () => {
    const g = await bornGroup(5);
    const noon = await care(g, 0);
    for (const name of NAMES.slice(0, 5)) expect(noon.line).not.toContain(name);
    await everyoneDoes(g, 3);
    const missing = (await care(g)).jobs.filter((j) => j.state === 'assigned').map((j) => j.nickname!);
    goTo('2026-12-17', '21:00');
    const night = await care(g, 0);
    expect(night.mood).toBe('angry');
    for (const name of missing) expect(night.line).toContain(name);
  });

  it('more than 3 missed: "4 of you ghosted me today"', async () => {
    const g = await bornGroup(5);
    await everyoneDoes(g, 1);
    goTo('2026-12-17', '22:00');
    expect((await care(g, 0)).line).toBe('4 of you ghosted me today');
  });

  it('the same line never shows twice in a row in a group', async () => {
    const g = await bornGroup(1);
    const seen: string[] = [];
    for (let d = 0; d < 12; d++) {
      seen.push((await care(g)).line);
      s.clock.advanceDays(1);
    }
    for (let i = 1; i < seen.length; i++) expect(seen[i], `look ${i}`).not.toBe(seen[i - 1]);
  });
});

describe('a whole 30 day path through the server on the mocked clock, including a slip back', () => {
  it('rock bottom to the goal: one slip on the way, the warning and the slip at day 30, and back', async () => {
    const g = await bornGroup(2);
    const play = async (done: number) => {
      await everyoneDoes(g, done);
      s.clock.advanceDays(1);
      return (await care(g)).lastClose!;
    };
    const samDays: number[] = [0];
    const step = async (done: number) => {
      const r = await play(done);
      samDays.push(r.samDayAfter);
      return r;
    };

    for (let i = 0; i < 6; i++) await step(5);
    expect(samDays.at(-1)).toBe(6);
    expect(await step(2)).toMatchObject({ outcome: 'slipped', step: -1 });
    let v = await care(g);
    // "Day" always means Sam's day: day 5 on the eighth calendar day.
    expect(v.sam.day).toBe(5);
    expect(v.day.number).toBe(7);
    expect(v.mood).toBe('sad');
    expect(await step(5)).toMatchObject({ outcome: 'full', step: 2 });
    while (samDays.at(-1)! < 10) await step(5);
    v = await care(g);
    expect(v.sam).toMatchObject({ day: 10, stage: 'normal', daysToNormal: 0, daysToGoal: 20, flies: 0 });
    while (samDays.at(-1)! < 30) expect((await step(5)).step).toBe(1);
    v = await care(g);
    expect(v.sam).toMatchObject({ day: 30, stage: 'goal', daysToGoal: 0, tomorrow: null });
    expect(v.mood).toBe('starving');

    // At the goal: a full day keeps him there, one bad day is only a warning, the second in a row slips him to 29.
    expect(await step(5)).toMatchObject({ outcome: 'full', step: 0 });
    expect(await step(1)).toMatchObject({ outcome: 'warning', step: 0 });
    expect((await care(g)).sam).toMatchObject({ day: 30, goalWarning: true });
    expect(await step(1)).toMatchObject({ outcome: 'slipped', step: -1, samDayAfter: 29 });
    expect(await step(5)).toMatchObject({ outcome: 'full', samDayAfter: 30 });

    expect(samDays.every((d) => d >= 0 && d <= 30)).toBe(true);
    expect(v.day.number).toBeGreaterThan(30);
    const row = await groupRow(g);
    expect(row).toMatchObject({ sam_day: 30, best_day: 30, goal_warning: false });
    const members = await s.db.query<{ streak: number; best_streak: number }>('select streak, best_streak from public.members where group_id = $1', [g.id]);
    expect(members.rows.every((m) => m.best_streak >= 20)).toBe(true);
  });
});

describe('the group\'s day follows the creator\'s time zone', () => {
  it('a New York group closes at 4:00am New York time (9:00am UTC), not London\'s', async () => {
    const g = await bornGroup(2, { timezone: 'America/New_York' });
    const v = await care(g);
    expect(v.day).toMatchObject({ key: '2026-12-17', opensAt: '2026-12-17T09:00:00.000Z', closesAt: '2026-12-18T09:00:00.000Z' });
    await everyoneDoes(g);
    goTo('2026-12-18', '08:59');
    expect((await knock()).body.closed).toBe(0);
    expect((await care(g)).day.key).toBe('2026-12-17');
    goTo('2026-12-18', '09:00');
    expect((await knock()).body.closed).toBe(1);
    expect((await care(g)).sam.day).toBe(1);
  });
});

describe('GRUMANI 4: people in several groups get at least one real job a day', () => {
  it('in two groups of 12 with the same people, everyone has a real job in both (one game each)', async () => {
    const shared: string[] = [];
    for (let i = 0; i < 12; i++) shared.push(await s.person(id(200 + i)));
    s.clock.set('2026-12-17T08:00:00.000Z');
    const a = await bornGroup(12, { tokens: shared });
    s.clock.set('2026-12-17T08:00:00.000Z');
    const b = await bornGroup(12, { tokens: shared });
    for (const v of [await care(a), await care(b)]) {
      expect(v.jobs).toHaveLength(12);
      expect(v.caress.people).toHaveLength(0);
      for (const token of shared) expect(v.jobs.some((j) => j.assignedTo === token.replace('user:', ''))).toBe(true);
    }
  });
});

describe('the scheduler\'s knock and the alert on failure', () => {
  it('only the server\'s own secret may knock', async () => {
    expect((await s.call('POST', '/v1/jobs/close-days')).status).toBe(403);
    expect((await s.call('POST', '/v1/jobs/close-days', { headers: { 'x-cron-secret': 'guess' } })).status).toBe(403);
    expect((await knock()).status).toBe(200);
  });

  it('opens the first day of a group born while nobody was looking, and closes every group that is due', async () => {
    const a = await bornGroup(2);
    s.clock.set('2026-12-17T08:00:00.000Z');
    const b = await bornGroup(2);
    expect((await s.db.query('select 1 from public.days')).rows).toHaveLength(0);
    expect((await knock()).body).toEqual({ ok: true, closed: 0, failed: 0 });
    expect((await s.db.query('select 1 from public.days')).rows).toHaveLength(2);
    goTo('2026-12-18', '04:15');
    expect((await knock()).body).toEqual({ ok: true, closed: 2, failed: 0 });
    expect((await care(a)).day.number).toBe(1);
    expect((await care(b)).day.number).toBe(1);
    const runs = await s.db.query<{ ok: boolean; closed: number }>(`select ok, closed from public.job_runs where name = 'day_close' order by id`);
    expect(runs.rows).toEqual([{ ok: true, closed: 0 }, { ok: true, closed: 2 }]);
    expect(s.alerts).toEqual([]);
  });

  it('a group that cannot be closed raises an alert, is recorded, and does not stop the others', async () => {
    const good = await bornGroup(2);
    s.clock.set('2026-12-17T08:00:00.000Z');
    const bad = await bornGroup(2);
    await knock();
    // Break one group so its close throws.
    await s.db.query(`update public.groups set timezone = 'Mars/Olympus' where id = $1`, [bad.id]);
    goTo('2026-12-18', '04:15');
    const res = await knock();
    expect(res.body).toEqual({ ok: false, closed: 1, failed: 1 });
    expect(s.alerts).toHaveLength(1);
    expect(s.alerts[0]!.subject).toBe('Grumani: the 4am day close failed');
    expect(s.alerts[0]!.body).toContain(bad.id);
    expect((await care(good)).day.number).toBe(1);
    const status = jobsStatusSchema.parse((await s.call('GET', '/v1/jobs/status')).body);
    expect(status).toMatchObject({ ok: false, lastRunOk: false });

    // Fixed: the day is closed late, never skipped.
    await s.db.query(`update public.groups set timezone = 'Europe/London' where id = $1`, [bad.id]);
    goTo('2026-12-18', '06:00');
    expect((await knock()).body).toEqual({ ok: true, closed: 1, failed: 0 });
    expect(jobsStatusSchema.parse((await s.call('GET', '/v1/jobs/status')).body)).toMatchObject({ ok: true, overdue: 0, lastRunOk: true });
  });

  it('the public status says when a day is more than an hour overdue, and nothing else', async () => {
    const g = await bornGroup(2);
    await care(g);
    expect(jobsStatusSchema.parse((await s.call('GET', '/v1/jobs/status')).body)).toEqual({ ok: true, overdue: 0, lastRunAt: null, lastRunOk: null });
    goTo('2026-12-18', '04:59');
    expect((await s.call('GET', '/v1/jobs/status')).body.overdue).toBe(0);
    goTo('2026-12-18', '05:00');
    expect((await s.call('GET', '/v1/jobs/status')).body).toMatchObject({ ok: false, overdue: 1 });
  });
});

describe('dev tools: a seeded test group and its clock (off before the store launch)', () => {
  const seed = async (token: string) => {
    const res = await s.call('POST', '/v1/dev/seed', { token, body: { timezone: 'Europe/London' } });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    return careViewSchema.parse(res.body);
  };
  const skip = async (token: string, groupId: string, to: string) => careViewSchema.parse((await s.call('POST', `/v1/dev/groups/${groupId}/skip`, { token, body: { to } })).body);
  const others = async (token: string, groupId: string) => careViewSchema.parse((await s.call('POST', `/v1/dev/groups/${groupId}/others`, { token })).body);

  it('a test group of 12 (22 Dec): twelve jobs, one each, with the repeated games; the group of five stays separate', async () => {
    const me = await s.person(id(1));
    await s.call('GET', '/v1/me', { token: me });
    const five = await seed(me);
    const res = await s.call('POST', '/v1/dev/seed', { token: me, body: { timezone: 'Europe/London', size: 12 } });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const big = careViewSchema.parse(res.body);
    expect(big.groupId).not.toBe(five.groupId);
    expect(big.groupName).toBe('Test group of 12');
    expect(big.jobs).toHaveLength(12);
    expect(new Set(big.jobs.map((j) => j.nickname)).size).toBe(12);
    expect(big.jobs.map((j) => j.kind)).toEqual(expect.arrayContaining(['gym_2', 'tidy_2', 'brain_2']));
    // Asking again gives the same big group; the pretend eleven do their jobs on the test clock.
    expect(careViewSchema.parse((await s.call('POST', '/v1/dev/seed', { token: me, body: { size: 12 } })).body).groupId).toBe(big.groupId);
    await skip(me, big.groupId, 'jobs');
    const after = await others(me, big.groupId);
    expect(after.jobs.filter((j) => j.state === 'done')).toHaveLength(11);
    expect((await s.call('POST', '/v1/dev/seed', { token: me, body: { size: 13 } })).status).toBe(400);
  });

  it('seeds a born group of five at rock bottom: you plus Sara, Mark, Jon and Luke', async () => {
    const me = await s.person(id(1));
    await s.call('GET', '/v1/me', { token: me });
    const v = await seed(me);
    expect(v).toMatchObject({ groupName: 'Test group', name: 'Sam', base: 'm', devSeed: true });
    expect(v.sam.day).toBe(0);
    expect(v.jobs).toHaveLength(5);
    expect(v.jobs.map((j) => `${j.kind}: ${j.nickname}`)).toEqual(['meal: You', 'shower: Sara', 'brain: Mark', 'gym: Jon', 'tidy: Luke']);
    // Asking again gives the same group, not a second one.
    expect((await seed(me)).groupId).toBe(v.groupId);
    // It shows in the person's list like any other born Grumani, with nothing left to reveal.
    const mine = (await s.call('GET', '/v1/me', { token: me })).body;
    expect(mine.groups).toHaveLength(1);
    expect(mine.groups[0]).toMatchObject({ name: 'Test group', state: 'active', memberCount: 5, pendingReveal: false, mascotName: 'Sam' });
  });

  it('someone called Mark gets a test group with no second Mark in it', async () => {
    const mark = await s.person(id(1));
    await s.call('POST', '/v1/groups', { token: mark, body: { nickname: 'Mark', groupName: 'Mine', groupSize: 1, timezone: 'Europe/London' } });
    const v = await seed(mark);
    expect(v.jobs.map((j) => j.nickname).sort()).toEqual(['Ana', 'Jon', 'Luke', 'Mark', 'Sara']);
    const night = await skip(mark, v.groupId, 'rescue');
    expect(night.line).toBe('5 of you ghosted me today');
  });

  it('moves a day at a time: your job, the others do theirs, skip to 4am, and Sam is on day 1', async () => {
    const me = await s.person(id(1));
    await s.call('GET', '/v1/me', { token: me });
    let v = await seed(me);
    const groupId = v.groupId;
    expect(v.day.phase).toBe('jobs');
    const mine = v.jobs.find((j) => j.isMine)!;
    expect((await s.call('POST', `/v1/groups/${groupId}/care/job`, { token: me, body: { kind: mine.kind } })).status).toBe(200);
    v = await others(me, groupId);
    expect(v.jobsDone).toBe(5);
    expect(v.mood).toBe('happy');

    v = await skip(me, groupId, 'next_day');
    expect(v.day).toMatchObject({ key: '2026-12-18', number: 1, phase: 'early' });
    expect(v.now).toBe('2026-12-18T04:00:00.000Z');
    expect(v.sam).toMatchObject({ day: 1, flies: 7 });
    expect(v.lastClose).toMatchObject({ outcome: 'full', step: 1 });

    // The real clock has not moved, and other calls still run on it.
    expect(s.clock.now().toISOString()).toBe('2026-12-17T08:00:00.000Z');
    v = await skip(me, groupId, 'jobs');
    expect(v.day.phase).toBe('jobs');
    expect(v.now).toBe('2026-12-18T07:00:00.000Z');
    v = await skip(me, groupId, 'rescue');
    expect(v).toMatchObject({ mood: 'angry', line: '5 of you ghosted me today' });
    // After 9pm you can rescue everyone's jobs yourself.
    for (const job of v.jobs) expect((await s.call('POST', `/v1/groups/${groupId}/care/job`, { token: me, body: { kind: job.kind } })).status).toBe(200);
    v = await skip(me, groupId, 'next_day');
    expect(v.sam.day).toBe(2);
    // Skipping back is not possible: asking for 7am after it has passed changes nothing.
    await skip(me, groupId, 'jobs');
    const again = await skip(me, groupId, 'jobs');
    expect(again.now).toBe('2026-12-19T07:00:00.000Z');
  });

  it('a whole recovery and neglect in seconds: ten full days up, two bad days down, then everyone is away and he freezes', async () => {
    const me = await s.person(id(1));
    await s.call('GET', '/v1/me', { token: me });
    let v = await seed(me);
    for (let d = 0; d < 10; d++) {
      v = await skip(me, v.groupId, 'jobs');
      await s.call('POST', `/v1/groups/${v.groupId}/care/job`, { token: me, body: { kind: v.jobs.find((j) => j.isMine)!.kind } });
      await others(me, v.groupId);
      v = await skip(me, v.groupId, 'next_day');
    }
    expect(v.sam).toMatchObject({ day: 10, stage: 'normal' });
    v = await skip(me, v.groupId, 'next_day');
    expect(v).toMatchObject({ sam: { day: 8 }, lastClose: { outcome: 'nothing', step: -2 }, mood: 'sad' });
    v = await skip(me, v.groupId, 'next_day');
    expect(v.sam.day).toBe(6);
    // Two days with no job and no caress: the pretend members are away, so the next day changes nothing.
    v = await skip(me, v.groupId, 'next_day');
    expect(v).toMatchObject({ sam: { day: 6 }, lastClose: { outcome: 'frozen' } });
    // "Others do their jobs" brings them back: they caress today and are on the rota again tomorrow.
    v = await skip(me, v.groupId, 'jobs');
    expect(v.jobs.every((j) => j.isMine)).toBe(true);
    v = await others(me, v.groupId);
    v = await skip(me, v.groupId, 'next_day');
    expect(new Set(v.jobs.map((j) => j.nickname))).toEqual(new Set(['You', 'Sara', 'Mark', 'Jon', 'Luke']));
  });

  it('only the seeded group\'s clock can be moved: a real group is refused, by the route and by the database', async () => {
    const g = await bornGroup(2);
    expect((await s.call('POST', `/v1/dev/groups/${g.id}/skip`, { token: g.tokens[0], body: { to: 'next_day' } })).status).toBe(404);
    expect((await s.call('POST', `/v1/dev/groups/${g.id}/others`, { token: g.tokens[0] })).status).toBe(404);
    await expect(s.db.query('update public.groups set clock_offset_ms = 1000 where id = $1', [g.id])).rejects.toThrow(/groups_clock_only_for_dev/);
  });

  it('someone else cannot move your test group', async () => {
    const me = await s.person(id(1));
    const other = await s.person(id(2));
    await s.call('GET', '/v1/me', { token: me });
    await s.call('GET', '/v1/me', { token: other });
    const v = await seed(me);
    expect((await s.call('POST', `/v1/dev/groups/${v.groupId}/skip`, { token: other, body: { to: 'next_day' } })).status).toBe(404);
  });

  it('with the switch off (before the store launch) none of it exists', async () => {
    const me = await s.person(id(1));
    await s.call('GET', '/v1/me', { token: me });
    const v = await seed(me);
    await s.db.query(`update public.app_config set value = 'false' where key = 'dev_tools'`);
    expect((await s.call('POST', '/v1/dev/seed', { token: me, body: {} })).status).toBe(404);
    expect((await s.call('POST', `/v1/dev/groups/${v.groupId}/skip`, { token: me, body: { to: 'next_day' } })).status).toBe(404);
    expect((await s.call('POST', `/v1/dev/groups/${v.groupId}/others`, { token: me })).status).toBe(404);
    // The care routes themselves are not dev tools.
    expect((await s.call('GET', `/v1/groups/${v.groupId}/care`, { token: me })).status).toBe(200);
  });

  it('the dev switch is on for now and the database says so', async () => {
    const row = await s.db.query<{ value: unknown }>(`select value from public.app_config where key = 'dev_tools'`);
    expect(row.rows[0]!.value).toBe(true);
    expect(config.groups.maxGroupsPerPerson).toBe(10);
  });
});

describe('trying to break it: things people are not expected to do', () => {
  it('two phones send the same job at the same moment: it is done once', async () => {
    const g = await bornGroup(5);
    goTo('2026-12-17', '21:30');
    const [a, b] = await Promise.all([doJob(g, 0, 'tidy'), doJob(g, 1, 'tidy')]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const rows = await s.db.query(`select 1 from public.events where name = 'JobDone' and payload->>'groupId' = $1`, [g.id]);
    expect(rows.rows).toHaveLength(1);
  });

  it('the same press sent five times (a bad connection retrying) changes nothing after the first', async () => {
    const g = await bornGroup(5);
    const mine = (await care(g, 0)).jobs.find((j) => j.isMine)!;
    const all = await Promise.all([1, 2, 3, 4, 5].map(() => doJob(g, 0, mine.kind)));
    expect(all.filter((r) => r.status === 200)).toHaveLength(1);
    expect((await care(g, 0)).jobsDone).toBe(1);
    const five = await Promise.all([1, 2, 3, 4, 5].map(() => caress(g, 0)));
    expect(five.every((r) => r.status === 200)).toBe(true);
    expect((await s.db.query(`select 1 from public.jobs where group_id = $1 and kind = 'caress'`, [g.id])).rows).toHaveLength(1);
  });

  it('rubbish in the request is refused and nothing is saved', async () => {
    const g = await bornGroup(2);
    const post = (path: string, body: unknown) => s.call('POST', `/v1/groups/${g.id}/care/${path}`, { token: g.tokens[0], body });
    expect((await post('job', {})).status).toBe(400);
    expect((await post('job', { kind: 'caress' })).status).toBe(400);
    expect((await post('job', { kind: 'meal', doneAt: 'yesterday' })).status).toBe(400);
    expect((await post('job', { kind: 'meal', doneAt: '2026-12-17 20:00' })).status).toBe(400);
    expect((await post('caress', { doneAt: 12 })).status).toBe(400);
    expect((await s.call('POST', `/v1/groups/not-a-group/care/job`, { token: g.tokens[0], body: { kind: 'meal' } })).status).toBe(404);
    expect((await s.call('GET', `/v1/groups/${g.id.replace(/.$/, g.id.endsWith('0') ? '1' : '0')}/care`, { token: g.tokens[0] })).status).toBe(404);
    expect((await care(g)).jobsDone).toBe(0);
  });

  it('a phone time from years ago, or from next year, never lands a job in the wrong day', async () => {
    const g = await bornGroup(2);
    const mine = (await care(g, 0)).jobs.find((j) => j.isMine)!;
    const old = await doJob(g, 0, mine.kind, '2020-01-01T12:00:00.000Z');
    expect(old.status).toBe(409);
    expect(old.body.error.code).toBe('too_late');
    expect((await doJob(g, 0, mine.kind, '2027-06-01T12:00:00.000Z')).status).toBe(200);
    const row = await s.db.query<{ done_at: Date }>(`select done_at from public.jobs where group_id = $1 and kind = $2`, [g.id, mine.kind]);
    expect(new Date(row.rows[0]!.done_at).getTime()).toBe(s.clock.now().getTime());
  });

  it('someone removed, or who left, can no longer see or do anything; a deleted group answers the same', async () => {
    const g = await bornGroup(3);
    const sara = (await s.db.query<{ user_id: string }>(`select user_id from public.members where group_id = $1 and nickname = 'Sara'`, [g.id])).rows[0]!.user_id;
    expect((await s.call('POST', `/v1/groups/${g.id}/remove`, { token: g.tokens[0], body: { userId: sara } })).status).toBe(200);
    expect((await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[1] })).status).toBe(404);
    expect((await doJob(g, 1, 'meal')).status).toBe(404);
    expect((await caress(g, 1)).status).toBe(404);
    expect((await s.call('POST', `/v1/groups/${g.id}/delete`, { token: g.tokens[0], body: { confirmName: 'The Lads' } })).status).toBe(200);
    expect((await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[0] })).status).toBe(404);
    expect((await doJob(g, 0, 'meal')).status).toBe(404);
    // The scheduler leaves a deleted group alone.
    s.clock.advanceDays(2);
    expect((await knock()).body).toEqual({ ok: true, closed: 0, failed: 0 });
  });

  it('the creator leaves in the middle of the day: the group carries on and their job is open to rescue', async () => {
    const g = await bornGroup(3);
    const theirs = (await care(g, 0)).jobs.filter((j) => j.isMine).map((j) => j.kind);
    expect((await s.call('POST', `/v1/groups/${g.id}/leave`, { token: g.tokens[0] })).status).toBe(200);
    const v = await care(g, 1);
    for (const kind of theirs) expect(v.jobs.find((j) => j.kind === kind)).toMatchObject({ assignedTo: null, canDo: true });
    s.clock.advanceDays(1);
    const next = await care(g, 1);
    expect(next.jobs).toHaveLength(5);
    expect(next.jobs.every((j) => j.nickname === 'Sara' || j.nickname === 'Jon')).toBe(true);
  });

  it('the creator changes the time zone in the middle of the day: no day is skipped and none is lost', async () => {
    for (const [from, to] of [['America/New_York', 'Asia/Tokyo'], ['Asia/Tokyo', 'America/New_York']] as const) {
      s.clock.set('2026-12-17T08:00:00.000Z');
      const g = await bornGroup(1, { timezone: from });
      await care(g);
      // Mid-day in the old zone.
      const first = await care(g);
      s.clock.set(new Date(new Date(first.day.jobsFrom).getTime() + 3_600_000));
      await everyoneDoes(g);
      expect((await s.call('POST', `/v1/groups/${g.id}/timezone`, { token: g.tokens[0], body: { timezone: to } })).status).toBe(200);
      // The day already open keeps its own end; then the days follow the new zone.
      s.clock.set(first.day.closesAt);
      let v = await care(g);
      expect(v.lastClose, `${from} to ${to}`).toMatchObject({ outcome: 'full', samDayAfter: 1 });
      expect(v.timezone).toBe(to);
      expect(new Date(v.day.closesAt).getTime(), `${from} to ${to}: the new day is still open`).toBeGreaterThan(s.clock.now().getTime());
      // Play the new day properly: it counts like any other.
      const noon = Math.max(new Date(v.day.jobsFrom).getTime(), s.clock.now().getTime()) + 60_000;
      s.clock.set(new Date(noon));
      await everyoneDoes(g);
      s.clock.set(v.day.closesAt);
      v = await care(g);
      expect(v.sam.day, `${from} to ${to}`).toBe(2);
      const days = await s.db.query<{ outcome: string }>(`select outcome from public.days where group_id = $1 and state = 'closed' order by day`, [g.id]);
      expect(days.rows.map((r) => r.outcome), `${from} to ${to}`).toEqual(['full', 'full']);
    }
  });

  it('the test group is deleted, or left, and opened again: a fresh one is made and the old one is not touched', async () => {
    const me = await s.person(id(1));
    await s.call('GET', '/v1/me', { token: me });
    const seedIt = async () => careViewSchema.parse((await s.call('POST', '/v1/dev/seed', { token: me, body: {} })).body);
    const first = await seedIt();
    expect((await s.call('POST', `/v1/groups/${first.groupId}/delete`, { token: me, body: { confirmName: 'Test group' } })).status).toBe(200);
    expect((await s.call('POST', `/v1/dev/groups/${first.groupId}/skip`, { token: me, body: { to: 'next_day' } })).status).toBe(404);
    const second = await seedIt();
    expect(second.groupId).not.toBe(first.groupId);
    expect(second.sam.day).toBe(0);
    expect((await s.call('POST', `/v1/groups/${second.groupId}/leave`, { token: me })).status).toBe(200);
    const third = await seedIt();
    expect(third.groupId).not.toBe(second.groupId);
    expect(third.jobs).toHaveLength(5);
    // Skips with nonsense are refused.
    expect((await s.call('POST', `/v1/dev/groups/${third.groupId}/skip`, { token: me, body: { to: 'yesterday' } })).status).toBe(400);
    expect((await s.call('POST', `/v1/dev/groups/${third.groupId}/skip`, { token: me, body: {} })).status).toBe(400);
  });

  it('hammering "next day" forty times never takes Sam off the path or breaks the group', async () => {
    const me = await s.person(id(1));
    await s.call('GET', '/v1/me', { token: me });
    let v = careViewSchema.parse((await s.call('POST', '/v1/dev/seed', { token: me, body: {} })).body);
    for (let i = 0; i < 40; i++) {
      const res = await s.call('POST', `/v1/dev/groups/${v.groupId}/skip`, { token: me, body: { to: 'next_day' } });
      expect(res.status, `press ${i}`).toBe(200);
      v = careViewSchema.parse(res.body);
      expect(v.sam.day).toBe(0);
    }
    expect(v.day.number).toBe(40);
    expect(v.line.length).toBeGreaterThan(0);
  });

  it('with the account deleted, the group carries on without that person', async () => {
    const g = await bornGroup(3);
    await care(g);
    expect((await s.call('POST', '/v1/account/delete', { token: g.tokens[2] })).status).toBe(200);
    const v = await care(g, 0);
    expect(v.jobs.some((j) => j.assignedTo === null)).toBe(true);
    goTo('2026-12-17', '21:30');
    const night = await care(g, 0);
    expect(night.line).not.toContain('Jon');
    s.clock.advanceDays(1);
    expect((await care(g, 0)).jobs.every((j) => j.nickname === 'Mark' || j.nickname === 'Sara')).toBe(true);
  });
});

describe('the server owns the truth: phones cannot read or write the care tables directly', () => {
  it('days, jobs, job runs and server settings are closed to every phone', async () => {
    const g = await bornGroup(2);
    await care(g);
    const user = g.tokens[0]!.replace('user:', '');
    for (const table of ['days', 'jobs', 'job_runs', 'server_settings']) {
      await expect(asPerson(s.db, user, () => s.db.query(`select * from public.${table}`)), table).rejects.toThrow(/permission denied/);
    }
    await expect(asPerson(s.db, user, () => s.db.query(`update public.groups set sam_day = 30 where id = $1`, [g.id]))).rejects.toThrow(/permission denied/);
  });
});
