import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { careViewSchema, journeySchema, type CareView, type Journey } from '@grumani/api';
import { createTestServer, type TestServer } from './server';

/**
 * M6c "Done when", on the real server code against the real migrations, on the mocked clock: a group goes from day 0
 * to day 30 with one slip, and at each point the Journey shows the right step, week, numbers, streaks and badges.
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
let s: TestServer;
beforeEach(async () => {
  s = await createTestServer('2026-12-17T08:00:00.000Z');
});
afterEach(async () => {
  await s.db.close();
});

interface Group {
  id: string;
  tokens: string[];
}
async function bornGroup(): Promise<Group> {
  const tokens = [await s.person(id(1)), await s.person(id(2))];
  const created = await s.call('POST', '/v1/groups', { token: tokens[0], body: { nickname: 'Mark', groupName: 'The Lads', groupSize: 2, timezone: 'Europe/London' } });
  s.clock.advance(1000);
  expect((await s.call('POST', '/v1/codes/redeem', { token: tokens[1], body: { code: created.body.inviteCode, nickname: 'Sara' } })).body).toMatchObject({ result: 'joined' });
  s.clock.advanceHours(8);
  s.clock.advance(60_000);
  await s.call('GET', '/v1/me', { token: tokens[0] });
  return { id: created.body.id, tokens };
}
const care = async (g: Group): Promise<CareView> => careViewSchema.parse((await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[0] })).body);
const journey = async (g: Group, who = 0): Promise<Journey> => {
  const res = await s.call('GET', `/v1/groups/${g.id}/journey`, { token: g.tokens[who] });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return journeySchema.parse(res.body);
};
/** The first `done` jobs get done by whoever has them, then 4am passes. With `perfectMeal` the meal is fed perfectly; returns who fed it. */
async function play(g: Group, done: number, perfectMeal = false): Promise<number> {
  const v = await care(g);
  let feeder = -1;
  for (const job of v.jobs.slice(0, done)) {
    const who = g.tokens.findIndex((t) => t === `user:${job.assignedTo}`);
    const perfect = perfectMeal && job.kind === 'meal';
    if (perfect) feeder = who;
    const res = await s.call('POST', `/v1/groups/${g.id}/care/job`, { token: g.tokens[who], body: perfect ? { kind: job.kind, score: { got: 25, of: 25 } } : { kind: job.kind } });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
  }
  s.clock.advanceDays(1);
  return feeder;
}
const earned = (j: Journey) => j.badges.filter((b) => b.earned).map((b) => b.badge);

describe('the Journey from day 0 to day 30 with one slip', () => {
  it('shows the right step, week, numbers, streaks and badges at each point', async () => {
    const g = await bornGroup();

    // The day he is born: rock bottom, nothing to compare yet, nothing earned.
    let j = await journey(g);
    expect(j).toMatchObject({ groupName: 'The Lads', sam: { day: 0, daysToNormal: 10, goalWarning: false }, groupStreak: 0, myStreak: 0, week: [], totals: { days: 0, jobsDone: 0, fliesGone: 0 } });
    expect(j.sam.tomorrow).toBe('Smell fading, 3 flies fewer');
    expect(earned(j)).toEqual([]);
    expect(j.badges.map((b) => b.badge)).toEqual(['first_full_day', 'seven_day_streak', 'back_to_normal', 'goal_reached', 'perfect_scores']);

    // Six full days: day 6, the first full day badge, a streak of 6.
    for (let i = 0; i < 6; i++) await play(g, 5);
    j = await journey(g);
    expect(j).toMatchObject({ sam: { day: 6, daysToNormal: 4 }, groupStreak: 6, myStreak: 6, totals: { days: 6, jobsDone: 30, fliesGone: 10 } });
    expect(j.week.map((d) => d.mark)).toEqual(['full', 'full', 'full', 'full', 'full', 'full']);
    expect(j.week.map((d) => d.samDay)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(earned(j)).toEqual(['first_full_day']);

    // A so close day (3 of 5), then the seventh full day in a row is not reached: the streak restarted.
    await play(g, 3);
    j = await journey(g);
    expect(j).toMatchObject({ sam: { day: 6 }, groupStreak: 0 });
    expect(j.week.at(-1)).toMatchObject({ mark: 'so_close', samDay: 6 });

    // The slip (2 of 5): one step back, the badge stays.
    await play(g, 2);
    j = await journey(g);
    expect(j).toMatchObject({ sam: { day: 5, bestDay: 6 }, groupStreak: 0 });
    expect(j.week.at(-1)).toMatchObject({ mark: 'slipped', samDay: 5 });
    expect(j.week).toHaveLength(7);
    expect(earned(j)).toEqual(['first_full_day']);
    // Calendar days keep counting; the flies follow where he is now.
    expect(j.totals).toMatchObject({ days: 8, jobsDone: 35, fliesGone: 9 });

    // Back up to day 10, with one perfect score on the way: back to normal, the 7-day streak, his own badge.
    const feeder = await play(g, 5, true);
    expect(feeder).toBeGreaterThanOrEqual(0);
    while ((await journey(g)).sam.day < 10) await play(g, 5);
    for (let i = 0; i < 4; i++) await play(g, 5);
    j = await journey(g, feeder);
    expect(j.sam.day).toBeGreaterThanOrEqual(10);
    expect(j.groupStreak).toBeGreaterThanOrEqual(7);
    expect(earned(j)).toEqual(['first_full_day', 'seven_day_streak', 'back_to_normal', 'perfect_scores']);
    // "Perfect scores" is each person's own: the other one has the group's three only.
    expect(earned(await journey(g, 1 - feeder))).toEqual(['first_full_day', 'seven_day_streak', 'back_to_normal']);
    expect(j.week).toHaveLength(7); // never more than the last 7 days

    // On to the goal.
    while ((await journey(g)).sam.day < 30) await play(g, 5);
    j = await journey(g, feeder);
    expect(j).toMatchObject({ sam: { day: 30, daysToNormal: 0, tomorrow: null, goalWarning: false } });
    expect(earned(j)).toEqual(['first_full_day', 'seven_day_streak', 'back_to_normal', 'goal_reached', 'perfect_scores']);

    // One bad day at the goal: the warning, no step lost. A second: he slips to 29 and keeps every badge.
    await play(g, 1);
    j = await journey(g);
    expect(j).toMatchObject({ sam: { day: 30, goalWarning: true }, groupStreak: 0 });
    expect(j.week.at(-1)).toMatchObject({ mark: 'so_close', samDay: 30 });
    await play(g, 1);
    j = await journey(g, feeder);
    expect(j).toMatchObject({ sam: { day: 29, goalWarning: false } });
    expect(earned(j)).toEqual(['first_full_day', 'seven_day_streak', 'back_to_normal', 'goal_reached', 'perfect_scores']);

    // The badges are rows, written once each.
    const rows = await s.db.query<{ n: number }>('select count(*)::int as n from public.badges where group_id = $1', [g.id]);
    expect(rows.rows[0]!.n).toBe(5);
  });

  it('is only for the group: a stranger gets nothing', async () => {
    const g = await bornGroup();
    const stranger = await s.person(id(9));
    expect((await s.call('GET', `/v1/groups/${g.id}/journey`, { token: stranger })).status).not.toBe(200);
  });

  it('before birth there is no Journey yet', async () => {
    const token = await s.person(id(1));
    const created = await s.call('POST', '/v1/groups', { token, body: { nickname: 'Mark', groupName: 'The Lads', groupSize: 2, timezone: 'Europe/London' } });
    expect((await s.call('GET', `/v1/groups/${created.body.id}/journey`, { token })).status).toBe(409);
  });
});
