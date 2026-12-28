import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { careViewSchema, type CareView } from '@grumani/api';
import { createTestServer, type TestServer } from './server';

/**
 * The away path walked day by day (owner, 28 Dec): how a person goes away, what the others and Sam do meanwhile,
 * and every way of coming back. Real server code, mocked clock. The card the app shows for each of these views is
 * the app's own rule, tested in apps/mobile/src/features/home/today.test.tsx (late joiner, rescue, fell asleep).
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const NAMES = ['Mark', 'Sara', 'Jon', 'Luke'];
const headers = { 'x-timezone': 'Europe/London' };

let s: TestServer;
let n = 1;
beforeEach(async () => {
  s = await createTestServer('2026-12-17T08:00:00.000Z');
  n = 1;
});
afterEach(async () => {
  await s.db.close();
});

interface Group {
  id: string;
  tokens: string[];
  people: string[];
}
async function bornGroup(size: number, existing: { token: string; userId: string }[] = []): Promise<Group> {
  const tokens = existing.map((e) => e.token);
  const people = existing.map((e) => e.userId);
  while (tokens.length < size) {
    people.push(id(n));
    tokens.push(await s.person(id(n++)));
  }
  const created = await s.call('POST', '/v1/groups', { token: tokens[0], headers, body: { nickname: NAMES[0], groupName: 'The Lads', groupSize: Math.max(size, 2), timezone: 'Europe/London' } });
  for (let i = 1; i < size; i++) {
    s.clock.advance(1000);
    expect((await s.call('POST', '/v1/codes/redeem', { token: tokens[i], headers, body: { code: created.body.inviteCode, nickname: NAMES[i] } })).body).toMatchObject({ result: 'joined' });
  }
  s.clock.advanceHours(8);
  s.clock.advance(60_000);
  await s.call('GET', '/v1/me', { token: tokens[0], headers });
  return { id: created.body.id, tokens, people };
}
const care = async (g: Group, who: number): Promise<CareView> => {
  const res = await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[who], headers });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return careViewSchema.parse(res.body);
};
const doJob = (g: Group, who: number, kind: string) => s.call('POST', `/v1/groups/${g.id}/care/job`, { token: g.tokens[who], headers, body: { kind } });
const caress = (g: Group, who: number) => s.call('POST', `/v1/groups/${g.id}/care/caress`, { token: g.tokens[who], headers, body: {} });
const goTo = (day: string, hhmm: string) => s.clock.set(`${day}T${hhmm}:00.000Z`);
const states = async (g: Group) => Object.fromEntries((await s.db.query<{ nickname: string; state: string }>('select nickname, state from public.members where group_id = $1', [g.id])).rows.map((r) => [r.nickname, r.state]));
const knock = async () => {
  const secret = (await s.db.query<{ value: string }>(`select value from public.server_settings where key = 'cron_secret'`)).rows[0]!.value;
  return s.call('POST', '/v1/jobs/close-days', { headers: { 'x-cron-secret': secret } });
};
/** Everyone but `skip` does their own jobs and caresses (between 7am and 9pm). */
async function othersCare(g: Group, skip: number): Promise<void> {
  const v = await care(g, skip === 0 ? 1 : 0);
  for (const job of v.jobs) {
    const who = g.people.indexOf(job.assignedTo ?? '');
    if (who >= 0 && who !== skip && job.state === 'assigned') expect((await doJob(g, who, job.kind)).status).toBe(200);
  }
  for (let i = 0; i < g.people.length; i++) if (i !== skip) await caress(g, i);
}
/** Jon (index 2) does nothing on the 17th and the 18th, the others do everything: he is away from the 19th. */
async function jonGoesAway(g: Group): Promise<void> {
  await othersCare(g, 2);
  goTo('2026-12-18', '12:00');
  await othersCare(g, 2);
  goTo('2026-12-19', '12:00');
  await care(g, 0);
  expect((await states(g)).Jon).toBe('away');
}

describe('going away', () => {
  it('two days with no job and no caress: named after 9pm on both days, then marked away, his jobs go to the others and he is never named again', async () => {
    const g = await bornGroup(3);
    await othersCare(g, 2);
    goTo('2026-12-17', '21:30');
    expect((await care(g, 0)).line).toContain('Jon');
    expect((await states(g)).Jon).toBe('active');
    goTo('2026-12-18', '12:00');
    await othersCare(g, 2);
    goTo('2026-12-19', '12:00');
    const v = await care(g, 0);
    expect((await states(g)).Jon).toBe('away');
    expect(v.jobs.every((j) => j.nickname !== 'Jon')).toBe(true);
    goTo('2026-12-19', '21:30');
    expect((await care(g, 0)).line).not.toContain('Jon');
  });

  it('a caress alone keeps you in: someone who only strokes Sam every day is never marked away', async () => {
    const g = await bornGroup(3);
    for (const day of ['17', '18', '19', '20']) {
      if (day !== '17') goTo(`2026-12-${day}`, '12:00');
      await othersCare(g, 2);
      expect((await caress(g, 2)).status).toBe(200);
    }
    goTo('2026-12-21', '12:00');
    await care(g, 0);
    expect((await states(g)).Jon).toBe('active');
  });

  it('away is per group: away in one, still active with jobs in the other', async () => {
    const jon = { userId: id(90), token: await s.person(id(90)) };
    const mark = { userId: id(91), token: await s.person(id(91)) };
    const a = await bornGroup(3, [mark, { userId: id(92), token: await s.person(id(92)) }, jon]);
    s.clock.set('2026-12-17T08:00:00.000Z');
    const b = await bornGroup(2, [{ userId: id(93), token: await s.person(id(93)) }, jon]);
    // Jon looks after B every day and never touches A.
    for (const day of ['17', '18']) {
      goTo(`2026-12-${day}`, '17:00');
      await othersCare(a, 2);
      await care(b, 1);
      await caress(b, 1);
    }
    goTo('2026-12-19', '12:00');
    await care(a, 0);
    await care(b, 0);
    expect((await states(a)).Jon).toBe('away');
    expect((await s.db.query<{ state: string }>('select state from public.members where group_id = $1 and user_id = $2', [b.id, jon.userId])).rows[0]!.state).toBe('active');
  });
});

describe('coming back', () => {
  it('opening the Grumani is enough: active at once, the card says "You\'re on the rota from tomorrow / Caress today? +5", and a job is his the next day', async () => {
    const g = await bornGroup(3);
    await jonGoesAway(g);
    const back = await care(g, 2);
    expect((await states(g)).Jon).toBe('active');
    expect(back.me.onRota).toBe(false);
    expect(back.jobs.every((j) => !j.isMine)).toBe(true);
    // Off the rota with the caress as his task: the app's Today card for this is "You're on the rota from tomorrow".
    expect(back.caress).toMatchObject({ isMyTask: true, doneByMe: false });
    expect(back.sam.frozen).toBe(false);
    expect((await caress(g, 2)).status).toBe(200);
    goTo('2026-12-20', '12:00');
    const next = await care(g, 2);
    expect(next.jobs.some((j) => j.isMine)).toBe(true);
    expect(next.me.onRota).toBe(true);
  });

  it('he cannot take a job back from the person it went to before 9pm, and it is not "his" job that day', async () => {
    const g = await bornGroup(3);
    await jonGoesAway(g);
    const v = await care(g, 2);
    const someoneElses = v.jobs.find((j) => j.state === 'assigned')!;
    expect(someoneElses.canDo).toBe(false);
    expect((await doJob(g, 2, someoneElses.kind)).status).toBe(409);
  });

  it('coming back after 9pm he can rescue an open job like anyone else, and that also counts as his care for the day', async () => {
    const g = await bornGroup(3);
    await jonGoesAway(g);
    goTo('2026-12-19', '21:30');
    const v = await care(g, 2);
    expect(v.day.phase).toBe('rescue');
    const open = v.jobs.find((j) => j.canDo)!;
    expect((await doJob(g, 2, open.kind)).status).toBe(200);
    expect((await care(g, 0)).jobs.find((j) => j.kind === open.kind)).toMatchObject({ state: 'rescued' });
    // He cared today, so he does not slide back towards away.
    goTo('2026-12-20', '12:00');
    await care(g, 0);
    expect((await states(g)).Jon).toBe('active');
  });

  it('he comes back but does nothing again: the day he opened the app counts, then two missed days (named on both evenings) and he is away again', async () => {
    const g = await bornGroup(3);
    await jonGoesAway(g);
    await care(g, 2); // the 19th: opens the app, does not even caress
    expect((await states(g)).Jon).toBe('active');
    await othersCare(g, 2);
    for (const day of ['20', '21']) {
      goTo(`2026-12-${day}`, '12:00');
      expect((await care(g, 0)).jobs.some((j) => j.nickname === 'Jon')).toBe(true);
      await othersCare(g, 2);
      goTo(`2026-12-${day}`, '21:30');
      expect((await care(g, 0)).line).toContain('Jon');
      expect((await states(g)).Jon).toBe('active');
    }
    goTo('2026-12-22', '12:00');
    const v = await care(g, 0);
    expect((await states(g)).Jon).toBe('away');
    expect(v.jobs.every((j) => j.nickname !== 'Jon')).toBe(true);
  });

  it('while away he earns nothing, cannot be nudged, is left out of the scheduled pushes, and still reads and writes in the chat', async () => {
    const g = await bornGroup(3);
    for (let i = 0; i < 3; i++) await s.call('POST', '/v1/account/push-token', { token: g.tokens[i], headers, body: { token: `ExponentPushToken[walk${i}00000]`, platform: 'ios' } });
    await jonGoesAway(g);
    await s.db.query(`update public.jobs set state = 'done', done_by = assigned_to where group_id = $1 and assigned_to = $2`, [g.id, g.people[0]]);
    expect((await s.call('POST', `/v1/groups/${g.id}/nudge`, { token: g.tokens[0], headers, body: { userId: g.people[2] } })).status).toBe(404);
    // A whole day of knocks: no morning, 6pm or 9pm push for him in this group.
    s.pushes.length = 0;
    for (let i = 0; i < 24 * 4; i++) {
      s.clock.advance(15 * 60_000);
      await knock();
    }
    const his = s.pushes.filter((p) => p.to === 'ExponentPushToken[walk200000]' && ['morning', 'reminder', 'rescue'].includes(p.data.kind!));
    expect(his).toHaveLength(0);
    // The chat is still his: reading or writing there does not bring him back (only looking after Sam does).
    expect((await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[2], headers, body: { kind: 'text', text: 'sorry lads, been busy' } })).status).toBe(200);
    expect((await states(g)).Jon).toBe('away');
    expect((await s.db.query<{ points: number }>('select points from public.wallets where user_id = $1', [g.people[2]])).rows[0]?.points ?? 0).toBe(0);
  }, 120_000);
});

describe('everyone away', () => {
  it('Sam falls asleep and nothing changes; the first person back sees "Sam fell asleep / Do any job to wake him", strokes him, and the day after everyone who came back has jobs', async () => {
    const g = await bornGroup(2);
    goTo('2026-12-19', '12:00');
    await knock();
    goTo('2026-12-30', '12:00');
    await knock();
    expect(await states(g)).toEqual({ Mark: 'away', Sara: 'away' });
    const day = (await s.db.query<{ sam_day: number }>('select sam_day from public.groups where id = $1', [g.id])).rows[0]!.sam_day;

    const back = await care(g, 0);
    expect(back.sam.frozen).toBe(true);
    expect(back.caress.doneByMe).toBe(false);
    expect((await caress(g, 0)).status).toBe(200);
    expect((await states(g)).Mark).toBe('active');
    expect((await s.db.query<{ sam_day: number }>('select sam_day from public.groups where id = $1', [g.id])).rows[0]!.sam_day).toBe(day);
    goTo('2026-12-31', '12:00');
    const next = await care(g, 0);
    expect(next.sam.frozen).toBe(false);
    expect(next.jobs.length).toBeGreaterThan(0);
    expect(next.jobs.every((j) => j.nickname === 'Mark')).toBe(true);
  });
});
