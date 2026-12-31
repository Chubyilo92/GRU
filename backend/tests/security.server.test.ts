import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { endpoints } from '@grumani/api';
import { config } from '@grumani/config';
import { createTestServer, type TestServer } from './server';

/**
 * M7 security pass (owner said yes, 29 Dec): try to break in as a signed-in stranger, as someone who left or was
 * removed, and as another member of your own group; and hammer the routes that can be hammered. Every check stays.
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const NAMES = ['Mark', 'Sara', 'Jon', 'Luke', 'Ana'];

let s: TestServer;
let nextPerson = 1;
beforeEach(async () => {
  s = await createTestServer('2026-12-30T08:00:00.000Z');
  nextPerson = 1;
});
afterEach(async () => {
  await s.db.close();
});

interface Group {
  id: string;
  code: string;
  tokens: string[];
  people: string[];
}
async function bornGroup(size: number, name = 'The Lads'): Promise<Group> {
  const tokens: string[] = [];
  const people: string[] = [];
  for (let i = 0; i < size; i++) {
    people.push(id(nextPerson));
    tokens.push(await s.person(id(nextPerson++)));
  }
  const created = await s.call('POST', '/v1/groups', { token: tokens[0], body: { nickname: NAMES[0], groupName: name, groupSize: Math.max(size, 2), timezone: 'Europe/London' } });
  expect(created.status, JSON.stringify(created.body)).toBe(200);
  for (let i = 1; i < size; i++) {
    s.clock.advance(1000);
    expect((await s.call('POST', '/v1/codes/redeem', { token: tokens[i], body: { code: created.body.inviteCode, nickname: NAMES[i] } })).body).toMatchObject({ result: 'joined' });
  }
  s.clock.advanceHours(8);
  s.clock.advance(60_000);
  expect((await s.call('GET', '/v1/me', { token: tokens[0] })).status).toBe(200);
  expect((await s.call('GET', `/v1/groups/${created.body.id}/care`, { token: tokens[0] })).status).toBe(200);
  return { id: created.body.id, code: created.body.inviteCode, tokens, people };
}
const say = async (g: Group, who: number, text: string): Promise<string> => {
  const res = await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[who], body: { kind: 'text', text } });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return (res.body.messages as { id: string; text: string | null }[]).filter((m) => m.text === text).at(-1)!.id;
};

/** Everything a break-in could change or add, counted, so "nothing happened" is checked in the database itself. */
async function fingerprint(groupId: string): Promise<string> {
  const one = async (sql: string) => JSON.stringify((await s.db.query(sql, [groupId])).rows);
  return [
    await one(`select name, mascot_name, timezone, invite_code, state, creator from public.groups where id = $1`),
    await one(`select user_id, role, state, nickname from public.members where group_id = $1 order by user_id`),
    await one(`select count(*)::int as n from public.messages where group_id = $1`),
    await one(`select count(*)::int as n from public.chat_mutes where group_id = $1`),
    await one(`select kind, state, done_by from public.jobs where group_id = $1 order by id`),
    await one(`select count(*)::int as n from public.reports where group_id = $1`),
    await one(`select count(*)::int as n from public.ledger where group_id = $1`),
  ].join('|');
}

/** A body that passes each route's own checks, so the refusal that comes back is about who is asking. */
function bodyFor(name: string, g: Group, messageId: string): unknown {
  const bodies: Record<string, unknown> = {
    removeMember: { userId: g.people[1] },
    rename: { name: 'Hacked' },
    timezone: { timezone: 'Europe/Rome' },
    deleteGroup: { confirmName: 'The Lads' },
    doJob: { kind: 'meal', score: { got: 10, of: 10 } },
    caress: {},
    chatSend: { kind: 'text', text: 'let me in' },
    chatOlder: { before: messageId },
    chatMute: { muted: true },
    chatReport: { messageId },
    reportName: { target: 'group_name' },
    newNickname: { nickname: 'Hacker' },
    nudge: { userId: g.people[1] },
    devSkip: { to: 'next_day' },
  };
  return bodies[name] ?? {};
}
const groupRoutes = Object.entries(endpoints).filter(([, e]) => e.path.includes('/groups/:id'));

describe('breaking in', () => {
  it('there are group routes to try, and every one of them is tried below', () => {
    expect(groupRoutes.length).toBeGreaterThan(40);
  });

  it('nobody without a sign-in gets anything from any route about a group', async () => {
    const g = await bornGroup(3);
    const messageId = await say(g, 1, 'only for us');
    const before = await fingerprint(g.id);
    for (const [name, e] of groupRoutes) {
      const res = await s.call(e.method, e.path.replace(':id', g.id), { body: e.method === 'GET' ? undefined : bodyFor(name, g, messageId) });
      expect(res.status, name).toBe(401);
    }
    expect(await fingerprint(g.id)).toBe(before);
  });

  it('a signed-in stranger can read nothing and change nothing in a group they are not in', async () => {
    const g = await bornGroup(3);
    const messageId = await say(g, 1, 'only for us');
    const stranger = await s.person(id(900));
    const before = await fingerprint(g.id);
    for (const [name, e] of groupRoutes) {
      const res = await s.call(e.method, e.path.replace(':id', g.id), { token: stranger, body: e.method === 'GET' ? undefined : bodyFor(name, g, messageId) });
      expect(res.status, `${name} answered ${res.status} ${JSON.stringify(res.body).slice(0, 200)}`).toBeGreaterThanOrEqual(400);
      expect(JSON.stringify(res.body), name).not.toContain('only for us');
      expect(JSON.stringify(res.body), name).not.toContain(g.code);
    }
    expect(await fingerprint(g.id)).toBe(before);
    // Their own list of chats and their own account show nothing of it either.
    expect(JSON.stringify((await s.call('GET', '/v1/chats', { token: stranger })).body)).not.toContain(g.id);
    expect(JSON.stringify((await s.call('GET', '/v1/me', { token: stranger })).body)).not.toContain(g.id);
  });

  it('someone who left, and someone who was removed, are strangers again: no chat, no voice link, no shop, no vote', async () => {
    const g = await bornGroup(4);
    const messageId = await say(g, 1, 'only for us');
    expect((await s.call('POST', `/v1/groups/${g.id}/leave`, { token: g.tokens[2], body: {} })).status).toBe(200);
    expect((await s.call('POST', `/v1/groups/${g.id}/remove`, { token: g.tokens[0], body: { userId: g.people[3] } })).status).toBe(200);
    const before = await fingerprint(g.id);
    for (const who of [2, 3]) {
      for (const [name, e] of groupRoutes) {
        const res = await s.call(e.method, e.path.replace(':id', g.id), { token: g.tokens[who], body: e.method === 'GET' ? undefined : bodyFor(name, g, messageId) });
        expect(res.status, `${name} for person ${who} answered ${res.status}`).toBeGreaterThanOrEqual(400);
        expect(JSON.stringify(res.body), name).not.toContain('only for us');
      }
    }
    expect(await fingerprint(g.id)).toBe(before);
  });

  it('a member of one group gets nothing from another group by using its id, or a message id from it', async () => {
    const mine = await bornGroup(2, 'Mine');
    const theirs = await bornGroup(2, 'Theirs');
    const theirMessage = await say(theirs, 0, 'only for us');
    const before = await fingerprint(theirs.id);
    // Their message id, reported or paged from inside my own group, finds nothing.
    const reported = await s.call('POST', `/v1/groups/${mine.id}/chat/report`, { token: mine.tokens[0], body: { messageId: theirMessage } });
    expect(JSON.stringify(reported.body)).not.toContain('only for us');
    expect((await s.db.query(`select 1 from public.reports`)).rows).toHaveLength(0);
    const older = await s.call('POST', `/v1/groups/${mine.id}/chat/older`, { token: mine.tokens[0], body: { before: theirMessage } });
    expect(JSON.stringify(older.body)).not.toContain('only for us');
    // Their people cannot be nudged, removed or reported from my group.
    expect((await s.call('POST', `/v1/groups/${mine.id}/nudge`, { token: mine.tokens[0], body: { userId: theirs.people[0] } })).status).toBeGreaterThanOrEqual(400);
    expect((await s.call('POST', `/v1/groups/${mine.id}/remove`, { token: mine.tokens[0], body: { userId: theirs.people[0] } })).status).toBeGreaterThanOrEqual(400);
    expect((await s.call('POST', `/v1/groups/${mine.id}/report-name`, { token: mine.tokens[0], body: { target: 'nickname', userId: theirs.people[0] } })).status).toBeGreaterThanOrEqual(400);
    expect(await fingerprint(theirs.id)).toBe(before);
  });
});

describe('acting as someone else in your own group', () => {
  it('only the creator can remove, rename, reset the invite, change the time zone or delete the group', async () => {
    const g = await bornGroup(3);
    const before = await fingerprint(g.id);
    for (const [path, body] of [
      ['remove', { userId: g.people[2] }],
      ['remove', { userId: g.people[0] }],
      ['rename', { name: 'Hacked' }],
      ['reset-invite', {}],
      ['timezone', { timezone: 'Europe/Rome' }],
      ['delete', { confirmName: 'The Lads' }],
    ] as const) {
      const res = await s.call('POST', `/v1/groups/${g.id}/${path}`, { token: g.tokens[1], body });
      expect(res.status, `${path} answered ${res.status}`).toBe(403);
    }
    expect(await fingerprint(g.id)).toBe(before);
  });

  it("nobody can do another member's job before the rescue hour, and a request cannot name who did it or whose points to spend", async () => {
    const g = await bornGroup(3);
    const jobs = (await s.db.query<{ kind: string; assigned_to: string }>(`select kind, assigned_to from public.jobs where group_id = $1 and kind <> 'caress'`, [g.id])).rows;
    const notMine = jobs.find((j) => j.assigned_to !== g.people[1])!;
    const res = await s.call('POST', `/v1/groups/${g.id}/care/job`, { token: g.tokens[1], body: { kind: notMine.kind, score: { got: 10, of: 10 } } });
    expect(res.status).toBe(409);
    expect((await s.db.query<{ state: string }>(`select state from public.jobs where group_id = $1 and kind = $2`, [g.id, notMine.kind])).rows[0]!.state).toBe('assigned');
    // Extra fields naming another person are thrown away, not obeyed: the job done is the caller's own.
    const own = jobs.find((j) => j.assigned_to === g.people[1])!;
    const sneaky = await s.call('POST', `/v1/groups/${g.id}/care/job`, { token: g.tokens[1], body: { kind: own.kind, score: { got: 10, of: 10 }, userId: g.people[0], doneBy: g.people[0], assignedTo: g.people[0] } });
    if (sneaky.status === 200) {
      expect((await s.db.query<{ done_by: string }>(`select done_by from public.jobs where group_id = $1 and kind = $2`, [g.id, own.kind])).rows[0]!.done_by).toBe(g.people[1]);
    }
    const wallets = (await s.db.query<{ user_id: string; balance: number }>(`select w.user_id, w.points as balance from public.wallets w where w.user_id = any($1::uuid[])`, [g.people])).rows;
    for (const w of wallets.filter((x) => x.user_id !== g.people[1])) expect(Number(w.balance), 'someone else was paid or charged').toBe(0);
  });
});

describe('guessing and hammering', () => {
  it('invite codes cannot be guessed in bulk: after the allowed wrong tries even the right code is refused for a while', async () => {
    const g = await bornGroup(2);
    const guesser = await s.person(id(901));
    const answers: string[] = [];
    for (let i = 0; i < 40; i++) {
      const res = await s.call('POST', '/v1/codes/redeem', { token: guesser, body: { code: `ZZ${String(1000 + i)}`, nickname: 'Guess' } });
      answers.push(String(res.body.result ?? res.body.error?.code ?? res.status));
    }
    expect(answers.at(-1)).toBe('too_many_guesses');
    expect(answers.filter((a) => a !== 'too_many_guesses').length).toBeLessThan(40);
    const right = await s.call('POST', '/v1/codes/redeem', { token: guesser, body: { code: g.code, nickname: 'Guess' } });
    expect(right.body.result).toBe('too_many_guesses');
    expect((await s.db.query(`select 1 from public.members where group_id = $1 and user_id = $2`, [g.id, id(901)])).rows).toHaveLength(0);
  });

  it('a network address that keeps guessing is stopped too, whoever it signs in as', async () => {
    await bornGroup(2);
    let last = '';
    for (let i = 0; i < 80; i++) {
      const token = await s.person(id(1000 + i));
      last = String((await s.call('POST', '/v1/codes/redeem', { token, address: '203.0.113.9', body: { code: `QQ${String(1000 + i)}`, nickname: 'Guess' } })).body.result);
      if (last === 'too_many_guesses') break;
    }
    expect(last).toBe('too_many_guesses');
  });

  it('chat, reports and nudges sent in a loop are slowed down with words the person can read, never a blank error', async () => {
    const g = await bornGroup(3);
    let res = { status: 200, body: {} as { error?: { message?: string } } };
    for (let i = 0; i <= config.chat.sendsPerMinute; i++) res = await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[1], body: { kind: 'text', text: `spam ${i}` } });
    expect(res.status).toBe(429);
    expect(String(res.body.error?.message ?? '')).toMatch(/\w+ \w+/);
    const messageId = await say(g, 2, 'report me');
    for (let i = 0; i <= config.chat.reportsPerMinute; i++) res = await s.call('POST', `/v1/groups/${g.id}/chat/report`, { token: g.tokens[0], body: { messageId } });
    expect(res.status).toBe(429);
    expect(String(res.body.error?.message ?? '')).toMatch(/\w+ \w+/);
    // One nudge per person per day: the second is refused.
    const first = await s.call('POST', `/v1/groups/${g.id}/nudge`, { token: g.tokens[0], body: { userId: g.people[1] } });
    const second = await s.call('POST', `/v1/groups/${g.id}/nudge`, { token: g.tokens[0], body: { userId: g.people[2] } });
    if (first.status === 200) expect(second.status).toBeGreaterThanOrEqual(400);
  });
});

describe('what is left behind', () => {
  it("deleting an account leaves that person's id in no table at all, and the other member keeps everything", async () => {
    const g = await bornGroup(2);
    await say(g, 0, 'mine');
    const theirs = await say(g, 1, 'yours');
    // A report about them, a wrong code guess, a job and a caress: everything that writes their id somewhere.
    expect((await s.call('POST', `/v1/groups/${g.id}/chat/report`, { token: g.tokens[0], body: { messageId: theirs } })).status).toBe(200);
    expect((await s.call('POST', `/v1/groups/${g.id}/report-name`, { token: g.tokens[0], body: { target: 'nickname', userId: g.people[1] } })).status).toBe(200);
    await s.call('POST', '/v1/codes/redeem', { token: g.tokens[1], body: { code: 'ZZ999', nickname: 'x' } });
    await s.call('POST', `/v1/groups/${g.id}/care/caress`, { token: g.tokens[1], body: {} });
    const gone = g.people[1]!;
    const kept = async () => JSON.stringify((await s.db.query(`select m.nickname, m.role, m.state, (select points from public.wallets w where w.user_id = m.user_id) as points, (select count(*)::int from public.messages x where x.sender = m.user_id) as said from public.members m where m.user_id = $1`, [g.people[0]])).rows);
    const before = await kept();
    expect((await s.call('POST', '/v1/account/delete', { token: g.tokens[1], body: {} })).status).toBe(200);
    expect(await kept()).toBe(before);
    // Every column of every table: the deleted person's id is nowhere.
    const columns = (await s.db.query<{ t: string; c: string }>(`select table_name as t, column_name as c from information_schema.columns where table_schema = 'public' and data_type in ('uuid', 'text', 'jsonb')`)).rows;
    const found: string[] = [];
    for (const { t, c } of columns) {
      const n = (await s.db.query<{ n: number }>(`select count(*)::int as n from public."${t}" where "${c}"::text like $1`, [`%${gone}%`])).rows[0]!.n;
      if (n) found.push(`${t}.${c} (${n})`);
    }
    expect(found).toEqual([]);
    // The reported message's copy is still there for its review, with nobody's name on it.
    expect((await s.db.query<{ body: string; sender: string | null }>(`select body, sender from public.reports where target = 'message'`)).rows).toEqual([{ body: 'yours', sender: null }]);
  });
});

describe('the server\'s own logs', () => {
  it('rate-limit rows, some holding a network address, are gone after two days', async () => {
    await bornGroup(2);
    const guesser = await s.person(id(950));
    await s.call('POST', '/v1/codes/redeem', { token: guesser, address: '203.0.113.9', body: { code: 'ZZ999', nickname: 'x' } });
    const rows = async () => (await s.db.query<{ n: number }>(`select count(*)::int as n from public.rate_events`)).rows[0]!.n;
    expect(await rows()).toBeGreaterThan(0);
    const secret = (await s.db.query<{ value: string }>(`select value from public.server_settings where key = 'cron_secret'`)).rows[0]!.value;
    s.clock.advanceHours(config.identity.attemptsKeptHours + 1);
    expect((await s.call('POST', '/v1/jobs/close-days', { headers: { 'x-cron-secret': secret } })).status).toBe(200);
    expect(await rows()).toBe(0);
  });
});
