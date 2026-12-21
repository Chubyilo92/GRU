import { afterEach, describe, expect, it } from 'vitest';
import { careViewSchema, type CareView } from '@grumani/api';
import { createTestServer, type TestServer } from './server';

/**
 * The day's clock, hour by hour (owner, 21 Dec: "when it's 4am, 2am, 3am: test it so that bit is not broken"). On the
 * real server code and migrations with the mocked clock: a whole day from 4:00am to the next 4:00am, every hour and
 * the minutes either side of 7am, 9pm and 4am, in London in winter and summer, on both clock-change nights, and in
 * time zones ahead of and behind London (where 4am local falls on another UTC date).
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const NAMES = ['Mark', 'Sara'];
let s: TestServer;
let next = 1;
afterEach(async () => {
  await s.db.close();
});

interface Group {
  id: string;
  tokens: string[];
}

/** Sam born (two people) at the given UTC moment in the given zone. */
async function bornAt(startUtc: string, timezone: string): Promise<Group> {
  s = await createTestServer(startUtc);
  next = 1;
  const tokens = [await s.person(id(next++)), await s.person(id(next++))];
  const created = await s.call('POST', '/v1/groups', { token: tokens[0], body: { nickname: NAMES[0], groupName: 'Clock', groupSize: 2, timezone } });
  expect(created.status).toBe(200);
  await s.call('POST', '/v1/codes/redeem', { token: tokens[1], body: { code: created.body.inviteCode, nickname: NAMES[1] } });
  s.clock.advanceHours(8);
  s.clock.advance(60_000);
  await s.call('GET', '/v1/me', { token: tokens[0] });
  return { id: created.body.id, tokens };
}
const care = async (g: Group, who = 0): Promise<CareView> => careViewSchema.parse((await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[who] })).body);
/** The UTC instant of a wall-clock time in a zone. */
function utcOf(local: string, timeZone: string): string {
  const guess = new Date(`${local}:00.000Z`);
  for (let k = 0; k < 2; k++) {
    const shown = new Date(guess.toLocaleString('en-US', { timeZone }));
    const want = new Date(`${local}:00.000Z`);
    const diff = want.getTime() - new Date(Date.UTC(shown.getFullYear(), shown.getMonth(), shown.getDate(), shown.getHours(), shown.getMinutes())).getTime();
    guess.setTime(guess.getTime() + diff);
  }
  return guess.toISOString();
}
const closedDays = async (g: Group) => (await s.db.query<{ day: string; closed_at: string | null }>(`select day::text as day, closed_at from public.days where group_id = $1 and state = 'closed' order by day`, [g.id])).rows;

/**
 * Walks one day from its 4:00am to the next, checking at each moment which day it is, its phase, and what can be
 * done: nothing before 7am, your own job 7am to 9pm, anyone's from 9pm to 3:59am, and the close at exactly 4:00am.
 */
async function walkDay(timezone: string, birthUtc: string, day: string, nextDay: string) {
  const g = await bornAt(birthUtc, timezone);
  const at = (d: string, hhmm: string) => s.clock.set(utcOf(`${d}T${hhmm}`, timezone));
  const moments: [string, string, string, 'early' | 'jobs' | 'rescue'][] = [
    [day, '04:00', day, 'early'], [day, '05:00', day, 'early'], [day, '06:00', day, 'early'], [day, '06:59', day, 'early'],
    [day, '07:00', day, 'jobs'], [day, '08:00', day, 'jobs'], [day, '12:00', day, 'jobs'], [day, '15:00', day, 'jobs'], [day, '20:00', day, 'jobs'], [day, '20:59', day, 'jobs'],
    [day, '21:00', day, 'rescue'], [day, '22:00', day, 'rescue'], [day, '23:00', day, 'rescue'], [day, '23:59', day, 'rescue'],
    [nextDay, '00:00', day, 'rescue'], [nextDay, '01:00', day, 'rescue'], [nextDay, '02:00', day, 'rescue'], [nextDay, '03:00', day, 'rescue'], [nextDay, '03:59', day, 'rescue'],
  ];
  // At this day's 4:00am the day before (the birth day) has just closed; from here until the next 4:00am nothing more may.
  at(day, '04:00');
  await care(g);
  const before = (await closedDays(g)).length;
  for (const [d, hhmm, key, phase] of moments) {
    at(d, hhmm);
    const v = await care(g);
    expect({ when: `${d} ${hhmm} ${timezone}`, key: v.day.key, phase: v.day.phase }).toEqual({ when: `${d} ${hhmm} ${timezone}`, key, phase });
    const mine = v.jobs.find((j) => j.isMine && j.state === 'assigned');
    const theirs = v.jobs.find((j) => !j.isMine && j.state === 'assigned');
    expect(mine?.canDo ?? false, `own job at ${hhmm}`).toBe(phase !== 'early');
    expect(theirs?.canDo ?? false, `someone else's at ${hhmm}`).toBe(phase === 'rescue');
    // Nothing closes before 4:00am (not at midnight, not 24 hours after he was born).
    expect((await closedDays(g)).length, `closed early at ${hhmm}`).toBe(before);
  }
  // 4:00am: this day closes, once, at 4:00am exactly; the new day opens; its jobs wait for 7am.
  at(nextDay, '04:00');
  const v = await care(g);
  expect(v.day).toMatchObject({ key: nextDay, phase: 'early' });
  const closed = await closedDays(g);
  expect(closed.map((c) => c.day)).toContain(day);
  expect(new Date(closed.find((c) => c.day === day)!.closed_at!).toISOString()).toBe(utcOf(`${nextDay}T04:00`, timezone));
  // Looking again a minute later closes nothing more.
  at(nextDay, '04:01');
  await care(g);
  expect((await closedDays(g)).length).toBe(closed.length);
  return g;
}

describe('the day, hour by hour', () => {
  it('London in winter (GMT): 4am to 4am, own jobs 7am to 9pm, rescue 9pm to 3:59am, closed at 4:00am', async () => {
    await walkDay('Europe/London', '2026-12-17T08:00:00.000Z', '2026-12-18', '2026-12-19');
  });
  it('London in summer (BST, an hour ahead of UTC)', async () => {
    await walkDay('Europe/London', '2027-07-01T08:00:00.000Z', '2027-07-02', '2027-07-03');
  });
  it('the night the clocks go forward (28 March 2027, 1am jumps to 2am): the day is 23 hours, still 4am to 4am', async () => {
    await walkDay('Europe/London', '2027-03-26T08:00:00.000Z', '2027-03-27', '2027-03-28');
  });
  it('the night the clocks go back (31 October 2027, 2am back to 1am): the day is 25 hours, still 4am to 4am', async () => {
    await walkDay('Europe/London', '2027-10-29T08:00:00.000Z', '2027-10-30', '2027-10-31');
  });
  it('Tokyo (9 hours ahead: 4am there is 7pm the day before in UTC)', async () => {
    await walkDay('Asia/Tokyo', '2026-12-16T23:00:00.000Z', '2026-12-18', '2026-12-19');
  });
  it('Los Angeles (8 hours behind: 4am there is noon in UTC)', async () => {
    await walkDay('America/Los_Angeles', '2026-12-17T16:00:00.000Z', '2026-12-18', '2026-12-19');
  });
  it('Rome (an hour ahead), where the owner grew up', async () => {
    await walkDay('Europe/Rome', '2026-12-17T08:00:00.000Z', '2026-12-18', '2026-12-19');
  });
});

describe('what a day counts', () => {
  it('both jobs done on the day: no day missed at 4am, Sam goes up a day; a day with nothing done is the only missed one', async () => {
    const g = await bornAt('2026-12-17T08:00:00.000Z', 'Europe/London');
    // The 18th: both do their jobs in the afternoon.
    s.clock.set('2026-12-18T15:00:00.000Z');
    const v = await care(g);
    for (const j of v.jobs) {
      const who = g.tokens.findIndex((t) => t === `user:${j.assignedTo}`);
      if (who >= 0) expect((await s.call('POST', `/v1/groups/${g.id}/care/job`, { token: g.tokens[who], body: { kind: j.kind } })).status).toBe(200);
    }
    s.clock.set('2026-12-19T04:00:00.000Z');
    await care(g);
    const days = (await s.db.query<{ day: string; outcome: string }>(`select day::text as day, outcome from public.days where group_id = $1 and state = 'closed' order by day`, [g.id])).rows;
    expect(days.find((d) => d.day === '2026-12-18')!.outcome).toBe('full');
    // A whole day later with nothing done: that day, and only that day, is the one missed.
    s.clock.set('2026-12-20T04:00:00.000Z');
    await care(g);
    const after = (await s.db.query<{ day: string; outcome: string }>(`select day::text as day, outcome from public.days where group_id = $1 and state = 'closed' order by day`, [g.id])).rows;
    expect(after.find((d) => d.day === '2026-12-18')!.outcome).toBe('full');
    expect(after.find((d) => d.day === '2026-12-19')!.outcome).toBe('nothing');
  });
});
