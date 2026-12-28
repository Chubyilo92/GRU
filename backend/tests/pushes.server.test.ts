import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import { createTestServer, type TestServer } from './server';

/**
 * M6a "Done when" on the server, for the pushes: the notification log proves the cap (at most 2 group pings a day
 * per group), one combined push per slot, the quiet night, the 6pm reminder only for a job not done, away reminders
 * that stop after 4, and chat pushes with mute and block. Real server code, real migrations, mocked clock.
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const NAMES = ['Mark', 'Sara', 'Jon', 'Luke', 'Ana'];
const ZONE = 'Europe/London';

let s: TestServer;
let nextPerson = 1;
beforeEach(async () => {
  s = await createTestServer('2026-12-27T08:00:00.000Z');
  nextPerson = 1;
});
afterEach(async () => {
  await s.db.close();
});

interface Group {
  id: string;
  tokens: string[];
  people: string[];
}
const headers = { 'x-timezone': ZONE };

async function person(): Promise<{ token: string; userId: string }> {
  const userId = id(nextPerson++);
  const token = await s.person(userId);
  return { token, userId };
}

async function bornGroup(members: { token: string; userId: string }[], name = 'The Lads'): Promise<Group> {
  const created = await s.call('POST', '/v1/groups', { token: members[0]!.token, headers, body: { nickname: NAMES[0], groupName: name, groupSize: Math.max(members.length, 2), timezone: ZONE } });
  expect(created.status, JSON.stringify(created.body)).toBe(200);
  for (let i = 1; i < members.length; i++) {
    s.clock.advance(1000);
    expect((await s.call('POST', '/v1/codes/redeem', { token: members[i]!.token, headers, body: { code: created.body.inviteCode, nickname: NAMES[i] } })).body).toMatchObject({ result: 'joined' });
  }
  s.clock.advanceHours(8);
  s.clock.advance(60_000);
  expect((await s.call('GET', '/v1/me', { token: members[0]!.token, headers })).status).toBe(200);
  for (const m of members) expect((await s.call('GET', `/v1/groups/${created.body.id}/care`, { token: m.token, headers })).status).toBe(200);
  return { id: created.body.id, tokens: members.map((m) => m.token), people: members.map((m) => m.userId) };
}

const phone = async (m: { token: string; userId: string }) =>
  expect((await s.call('POST', '/v1/account/push-token', { token: m.token, headers, body: { token: `ExponentPushToken[${m.userId.slice(-4)}]`, platform: 'ios' } })).status).toBe(200);

const knock = async () => {
  const secret = (await s.db.query<{ value: string }>(`select value from public.server_settings where key = 'cron_secret'`)).rows[0]?.value;
  expect((await s.call('POST', '/v1/jobs/close-days', { headers: { 'x-cron-secret': String(secret ?? '') } })).status).toBe(200);
};
/** The scheduler knocks every 15 minutes for this many hours. */
async function live(hours: number): Promise<void> {
  for (let i = 0; i < hours * 4; i++) {
    s.clock.advance(15 * 60_000);
    await knock();
  }
}
interface Row {
  user_id: string;
  kind: string;
  local_day: string;
  local_hour: number;
  pings: string[];
  groups: string[];
  body: string;
  title: string;
}
const logRows = async (where = 'true') =>
  (await s.db.query<Row>(`select user_id, kind, local_day::text as local_day, local_hour, pings, groups, body, title from public.notification_log where ${where} order by id`)).rows;

describe('Done when: the notification log proves the cap', () => {
  it('over three whole days a group never gets more than 2 group pings a day, nobody gets a slot twice, and the night is quiet', async () => {
    const members = [await person(), await person(), await person()];
    const g = await bornGroup(members);
    for (const m of members) await phone(m);
    await live(72);

    const rows = await logRows(`kind in ('morning', 'reminder', 'rescue')`);
    expect(rows.length).toBeGreaterThan(0);
    // At most 2 group pings a day per group: per person and day, the pushes that count as a ping for this group.
    const pings = new Map<string, number>();
    for (const r of rows) if (r.pings.includes(g.id)) pings.set(`${r.user_id}|${r.local_day}`, (pings.get(`${r.user_id}|${r.local_day}`) ?? 0) + 1);
    expect(Math.max(...pings.values())).toBeLessThanOrEqual(config.notifications.maxGroupPingsPerDay);
    // Only the morning push and the rescue ping count as group pings; the 6pm reminder never does.
    expect(rows.filter((r) => r.kind === 'reminder').every((r) => r.pings.length === 0)).toBe(true);
    // One per slot per person per day.
    const once = new Set(rows.map((r) => `${r.user_id}|${r.kind}|${r.local_day}`));
    expect(once.size).toBe(rows.length);
    // Each slot at its own hour, in the person's own time; nothing between 9pm and 7am but the 9pm rescue ping.
    expect(new Set(rows.filter((r) => r.kind === 'morning').map((r) => r.local_hour))).toEqual(new Set([8]));
    expect(new Set(rows.filter((r) => r.kind === 'reminder').map((r) => r.local_hour))).toEqual(new Set([18]));
    expect(new Set(rows.filter((r) => r.kind === 'rescue').map((r) => r.local_hour))).toEqual(new Set([21]));
    // Everything in the log was really sent, once per phone.
    expect(s.pushes.filter((p) => ['morning', 'reminder', 'rescue'].includes(p.data.kind!))).toHaveLength(rows.length);
  }, 240_000);

  it('"Final votes are in." rides in the morning push of a group whose vote closed since yesterday (GRUMANI 4)', async () => {
    const members = [await person(), await person()];
    const g = await bornGroup(members);
    for (const m of members) await phone(m);
    // A vote of this group closes now, the afternoon before the first morning push.
    const now = s.clock.now();
    await s.db.query(`insert into public.votes (group_id, day, question, candidates, opens_at, closes_at) values ($1, $2, 'Who is most likely to forget the shower?', '[]'::jsonb, $3, $4)`, [g.id, now.toISOString().slice(0, 10), new Date(now.getTime() - 8 * 3600_000).toISOString(), new Date(now.getTime() + 1000).toISOString()]);
    await live(24);
    const morning = (await logRows(`kind = 'morning'`)).map((r) => r.body);
    expect(morning).toHaveLength(2);
    expect(morning.every((b) => /^Morning\. Your \w+ is waiting\. Sam is on Day 0\. Final votes are in\.$/.test(b))).toBe(true);
    // No push of its own for the vote closing.
    expect((await logRows()).some((r) => r.kind !== 'morning' && r.body.includes('votes'))).toBe(false);
  });

  it('with no vote closed, the morning push says nothing about votes', async () => {
    const members = [await person(), await person()];
    await bornGroup(members);
    for (const m of members) await phone(m);
    await live(24);
    const morning = (await logRows(`kind = 'morning'`)).map((r) => r.body);
    expect(morning).toHaveLength(2);
    expect(morning.every((b) => !b.includes('votes'))).toBe(true);
  });

  it('a group that already had its 2 group pings today gets no third, whatever asks for it', async () => {
    const members = [await person(), await person()];
    const g = await bornGroup(members);
    for (const m of members) await phone(m);
    // Two group pings already in today's log for this group (as if a second kind had gone out this morning).
    const day = (await s.db.query<{ opens_at: string }>('select opens_at from public.days where group_id = $1 order by day desc limit 1', [g.id])).rows[0]!;
    for (const kind of ['morning', 'birth']) {
      await s.db.query(`insert into public.notification_log (user_id, kind, local_day, local_hour, groups, pings, title, body, sent_at) values ($1, $2, '2026-12-27', 8, $3, $3, 'Sam', 'x', $4)`, [members[0]!.userId, kind, [g.id], day.opens_at]);
    }
    await live(8);
    expect(await logRows(`kind = 'rescue'`)).toHaveLength(0);
    // The personal 6pm reminder is not a group ping, so it still goes.
    expect((await logRows(`kind = 'reminder'`)).length).toBeGreaterThan(0);
  }, 120_000);
});

describe('who gets what', () => {
  it('the 6pm reminder goes only to people whose own job is not done; the 9pm rescue to everyone while jobs are left', async () => {
    const members = [await person(), await person(), await person()];
    const g = await bornGroup(members);
    for (const m of members) await phone(m);
    // Mark's own jobs are done before 6pm.
    await s.db.query(`update public.jobs set state = 'done', done_by = assigned_to where group_id = $1 and assigned_to = $2 and kind <> 'caress'`, [g.id, members[0]!.userId]);
    await live(8);
    const reminded = new Set((await logRows(`kind = 'reminder'`)).map((r) => r.user_id));
    expect(reminded.has(members[0]!.userId)).toBe(false);
    expect(reminded.has(members[1]!.userId)).toBe(true);
    const rescue = await logRows(`kind = 'rescue'`);
    expect(new Set(rescue.map((r) => r.user_id)).size).toBe(3);
    // Owner, 28 Dec: the people, not the jobs; two names here (Mark's own jobs are done), no "until 4am".
    expect(rescue[0]!.body).toMatch(/^Rescue Sam: help \S+ and \S+\.$/);
    expect(rescue[0]!.body).not.toMatch(/4am|shower|gym|brain|tidy|meal|feed/i);
  }, 120_000);

  it('someone in two groups gets one combined push per slot that lists both Grumanis, never one per group', async () => {
    const me = await person();
    const a = await bornGroup([me, await person()], 'The Lads');
    const b = await bornGroup([me, await person()], 'Family');
    await phone(me);
    await live(24);
    const mine = await logRows(`user_id = '${me.userId}' and kind in ('morning', 'reminder', 'rescue')`);
    const perSlot = new Map<string, number>();
    for (const r of mine) perSlot.set(`${r.kind}|${r.local_day}`, (perSlot.get(`${r.kind}|${r.local_day}`) ?? 0) + 1);
    expect(Math.max(...perSlot.values())).toBe(1);
    const morning = mine.find((r) => r.kind === 'morning')!;
    expect(new Set(morning.groups)).toEqual(new Set([a.id, b.id]));
    expect(morning).toMatchObject({ title: 'Grumani', body: 'Morning. Sam and Sam are waiting for you.' });
    const rescue = mine.find((r) => r.kind === 'rescue');
    if (rescue && rescue.groups.length > 1) expect(rescue.body).toBe('Rescue time: Sam and Sam still have jobs open.');
  }, 240_000);

  it('nobody without a phone token is in the log, and a forgotten token gets nothing more', async () => {
    const members = [await person(), await person()];
    await bornGroup(members);
    await phone(members[0]!);
    await live(12);
    expect(new Set((await logRows()).map((r) => r.user_id))).toEqual(new Set([members[0]!.userId]));
    await s.call('POST', '/v1/account/push-token/forget', { token: members[0]!.token, headers, body: { token: `ExponentPushToken[${members[0]!.userId.slice(-4)}]` } });
    const before = s.pushes.length;
    await live(24);
    expect(s.pushes.length).toBe(before);
  }, 240_000);
});

describe('GRUMANI 16.10: away reminders stop after 4 and start again when the app is opened', () => {
  it('day 3, 7, 10 and 14 without opening the app, at midday, then silence', async () => {
    const members = [await person(), await person()];
    await bornGroup(members);
    await phone(members[1]!);
    // The scheduler knocks through 30 days (every hour is enough here).
    for (let h = 0; h < 30 * 24; h++) {
      s.clock.advanceHours(1);
      await knock();
    }
    const away = await logRows(`kind = 'away' and user_id = '${members[1]!.userId}'`);
    expect(away).toHaveLength(config.notifications.awayReminderMax);
    expect(away.every((r) => r.local_hour === 12)).toBe(true);
    expect(away[0]!.body).toMatch(/^Sam misses you\. (He|She|They) (is|are) on Day \d+\.$/);
    // Opening the app starts the count again.
    await s.call('GET', '/v1/me', { token: members[1]!.token, headers });
    for (let h = 0; h < 4 * 24; h++) {
      s.clock.advanceHours(1);
      await knock();
    }
    expect((await logRows(`kind = 'away' and user_id = '${members[1]!.userId}'`)).length).toBe(config.notifications.awayReminderMax + 1);
  }, 240_000);
});

describe('GRUMANI 16.8: chat messages push like WhatsApp, with mute per group', () => {
  it('everyone but the sender gets it, at any hour; not those who muted the group or blocked the sender', async () => {
    const members = [await person(), await person(), await person(), await person()];
    const g = await bornGroup(members);
    for (const m of members) await phone(m);
    await s.call('POST', `/v1/groups/${g.id}/chat/mute`, { token: members[2]!.token, headers, body: { muted: true } });
    await s.call('POST', '/v1/account/blocks', { token: members[3]!.token, headers, body: { userId: members[0]!.userId, blocked: true } });
    s.clock.advanceHours(10); // the middle of the night
    s.pushes.length = 0;
    expect((await s.call('POST', `/v1/groups/${g.id}/chat`, { token: members[0]!.token, headers, body: { kind: 'text', text: 'ok ok doing it after lunch' } })).status).toBe(200);
    expect(s.pushes).toEqual([{ to: `ExponentPushToken[${members[1]!.userId.slice(-4)}]`, title: 'The Lads', body: 'Mark: ok ok doing it after lunch', data: { kind: 'chat', groupId: g.id } }]);
    // A chat push is never a group ping.
    expect((await logRows(`kind = 'chat'`)).every((r) => r.pings.length === 0)).toBe(true);
    await s.call('POST', `/v1/groups/${g.id}/chat`, { token: members[1]!.token, headers, body: { kind: 'gif', gifId: 'k1', preview: 'https://static.klipy.com/a.webp' } });
    expect(s.pushes.at(-1)!.body).toBe('Sara sent a GIF');
  });

  it('a push that cannot be sent never stops the message', async () => {
    const members = [await person(), await person()];
    const g = await bornGroup(members);
    await phone(members[1]!);
    s.deps.push.send = async () => {
      throw new Error('Expo is down');
    };
    expect((await s.call('POST', `/v1/groups/${g.id}/chat`, { token: members[0]!.token, headers, body: { kind: 'text', text: 'still works' } })).status).toBe(200);
  });
});

describe('the birth push and the nudge', () => {
  it('everyone with the app is told once that he is born, and never again', async () => {
    const members = [await person(), await person()];
    const g = await bornGroup(members);
    for (const m of members) await phone(m);
    await live(1);
    const birth = await logRows(`kind = 'birth'`);
    expect(birth.map((r) => r.body)).toEqual(['Sam is born. Come and meet him.', 'Sam is born. Come and meet him.']);
    expect(birth.every((r) => r.pings.length === 0 && r.groups[0] === g.id)).toBe(true);
    await live(30);
    expect(await logRows(`kind = 'birth'`)).toHaveLength(2);
  }, 120_000);

  it('GRUMANI 16.7: a nudge only once your own jobs are done, to someone whose job is not, one per person per day', async () => {
    const members = [await person(), await person(), await person()];
    const g = await bornGroup(members);
    for (const m of members) await phone(m);
    const nudge = (from: number, to: number) => s.call('POST', `/v1/groups/${g.id}/nudge`, { token: members[from]!.token, headers, body: { userId: members[to]!.userId } });
    const open = async (userId: string) => (await s.db.query(`select 1 from public.jobs where group_id = $1 and assigned_to = $2 and state = 'assigned'`, [g.id, userId])).rows.length;
    // Find someone with a job still open to be nudged, and finish the nudger's own jobs.
    const target = (await open(members[1]!.userId)) > 0 ? 1 : 2;
    expect((await nudge(0, target)).body.error.code).toBe((await open(members[0]!.userId)) > 0 ? 'own_job_not_done' : undefined);
    await s.db.query(`update public.jobs set state = 'done', done_by = assigned_to where group_id = $1 and assigned_to = $2`, [g.id, members[0]!.userId]);
    s.pushes.length = 0;
    expect((await nudge(0, target)).status).toBe(200);
    expect(s.pushes).toEqual([{ to: `ExponentPushToken[${members[target]!.userId.slice(-4)}]`, title: 'Sam', body: 'Mark nudged you. Sam is knocking on the glass.', data: { kind: 'nudge', groupId: g.id } }]);
    expect((await nudge(0, target)).body.error.code).toBe('already_nudged');
    expect((await nudge(0, 0)).status).toBe(409);
    // Not after 9pm.
    const other = target === 1 ? 2 : 1;
    if ((await open(members[other]!.userId)) > 0) {
      s.clock.advanceHours(5);
      expect((await nudge(0, other)).body.error.code).toBe('too_early_or_late');
    }
    expect((await logRows(`kind = 'nudge'`)).every((r) => r.pings.length === 0)).toBe(true);
  });
});
