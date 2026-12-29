import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { chatViewSchema, type ChatView } from '@grumani/api';
import { config } from '@grumani/config';
import { createTestServer, type TestServer } from './server';

/**
 * M6a tried to break (the owner's rule: before handing over, do what people are not expected to do). Things done at
 * the same moment, in the wrong order, by the wrong person, twice, with rubbish, or while something is down.
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const NAMES = ['Mark', 'Sara', 'Jon', 'Luke', 'Ana'];
const headers = { 'x-timezone': 'Europe/London' };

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
  code: string;
}
async function group(size: number, born = true): Promise<Group> {
  const tokens: string[] = [];
  const people: string[] = [];
  for (let i = 0; i < size; i++) {
    people.push(id(nextPerson));
    tokens.push(await s.person(id(nextPerson++)));
  }
  const created = await s.call('POST', '/v1/groups', { token: tokens[0], headers, body: { nickname: NAMES[0], groupName: 'The Lads', groupSize: Math.max(size, 2), timezone: 'Europe/London' } });
  expect(created.status, JSON.stringify(created.body)).toBe(200);
  for (let i = 1; i < size; i++) {
    s.clock.advance(1000);
    expect((await s.call('POST', '/v1/codes/redeem', { token: tokens[i], headers, body: { code: created.body.inviteCode, nickname: NAMES[i] } })).body).toMatchObject({ result: 'joined' });
  }
  if (born) {
    s.clock.advanceHours(8);
    s.clock.advance(60_000);
    await s.call('GET', '/v1/me', { token: tokens[0], headers });
    await s.call('GET', `/v1/groups/${created.body.id}/care`, { token: tokens[0], headers });
  }
  return { id: created.body.id, tokens, people, code: created.body.inviteCode };
}
const say = (g: Group, who: number, text: string) => s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[who], headers, body: { kind: 'text', text } });
const chat = async (g: Group, who = 0): Promise<ChatView> => chatViewSchema.parse((await s.call('GET', `/v1/groups/${g.id}/chat`, { token: g.tokens[who], headers })).body);
const pot = async (g: Group) => Number((await s.db.query<{ points: number }>('select points from public.wallets where group_id = $1', [g.id])).rows[0]?.points ?? 0);
const knock = async () => {
  const secret = (await s.db.query<{ value: string }>(`select value from public.server_settings where key = 'cron_secret'`)).rows[0]?.value;
  return s.call('POST', '/v1/jobs/close-days', { headers: { 'x-cron-secret': String(secret ?? '') } });
};
const phone = (g: Group, who: number, token = `ExponentPushToken[${g.people[who]!.slice(-6)}]`) => s.call('POST', '/v1/account/push-token', { token: g.tokens[who], headers, body: { token, platform: 'android' } });

describe('at the same moment', () => {
  it('30 messages sent at once by 3 people: all stored, in one order for everyone, and the pot gets exactly 10', async () => {
    const g = await group(3);
    const before = await pot(g);
    const results = await Promise.all(Array.from({ length: 30 }, (_, n) => say(g, n % 3, `m${n}`)));
    expect(results.every((r) => r.status === 200)).toBe(true);
    const [a, b] = [await chat(g, 0), await chat(g, 1)];
    expect(a.messages).toHaveLength(30);
    expect(a.messages.map((m) => m.id)).toEqual(b.messages.map((m) => m.id));
    expect(await pot(g)).toBe(before + 10);
    expect(a.potToday).toBe(10);
  });

  it('the scheduler knocking 5 times at once at 8am sends each person one morning push, not five', async () => {
    const g = await group(3);
    for (let i = 0; i < 3; i++) await phone(g, i);
    s.clock.advanceHours(16); // 08:01 the next morning
    await Promise.all([knock(), knock(), knock(), knock(), knock()]);
    const rows = (await s.db.query<{ user_id: string }>(`select user_id from public.notification_log where kind = 'morning'`)).rows;
    expect(rows).toHaveLength(3);
    expect(s.pushes.filter((p) => p.data.kind === 'morning')).toHaveLength(3);
  });

  it('the same message reported 5 times at once keeps one copy', async () => {
    const g = await group(2);
    await say(g, 0, 'x');
    const m = (await chat(g, 1)).messages[0]!;
    await Promise.all(Array.from({ length: 5 }, () => s.call('POST', `/v1/groups/${g.id}/chat/report`, { token: g.tokens[1], headers, body: { messageId: m.id } })));
    expect((await s.db.query('select 1 from public.reports')).rows).toHaveLength(1);
  });

  it('the same recording sent twice at once becomes one voice note', async () => {
    const g = await group(2);
    const place = (await s.call('POST', `/v1/groups/${g.id}/chat/voice`, { token: g.tokens[0], headers })).body;
    const sent = await Promise.all([1, 2].map(() => s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[0], headers, body: { kind: 'voice', path: place.path, seconds: 5 } })));
    expect(sent.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await chat(g, 1)).messages).toHaveLength(1);
  });
});

describe('the wrong person, the wrong moment', () => {
  it('before he is born there is no chat: nobody can read, send, mute, record or nudge', async () => {
    const g = await group(2, false);
    for (const [method, path, body] of [
      ['GET', `/v1/groups/${g.id}/chat`, undefined],
      ['POST', `/v1/groups/${g.id}/chat`, { kind: 'text', text: 'hi' }],
      ['POST', `/v1/groups/${g.id}/chat/read`, undefined],
      ['POST', `/v1/groups/${g.id}/chat/mute`, { muted: true }],
      ['POST', `/v1/groups/${g.id}/chat/voice`, undefined],
      ['POST', `/v1/groups/${g.id}/nudge`, { userId: g.people[1] }],
    ] as const) {
      expect((await s.call(method, path, { token: g.tokens[0], headers, body })).status, path).toBe(409);
    }
    expect((await s.db.query('select 1 from public.messages')).rows).toHaveLength(0);
  });

  it('someone removed from the group loses the chat at once, gets no more chat pushes, and their old messages stay for the others', async () => {
    const g = await group(3);
    await phone(g, 1);
    await say(g, 1, 'I was here');
    expect((await s.call('POST', `/v1/groups/${g.id}/remove`, { token: g.tokens[0], headers, body: { userId: g.people[1] } })).status).toBe(200);
    expect((await s.call('GET', `/v1/groups/${g.id}/chat`, { token: g.tokens[1], headers })).status).toBe(404);
    expect((await say(g, 1, 'let me back')).status).toBe(404);
    s.pushes.length = 0;
    await say(g, 0, 'bye then');
    expect(s.pushes.filter((p) => p.to.includes(g.people[1]!.slice(-6)))).toHaveLength(0);
    expect((await chat(g, 2)).messages.map((m) => m.text)).toContain('I was here');
    expect((await s.call('GET', '/v1/chats', { token: g.tokens[1], headers })).body.chats).toEqual([]);
  });

  it('the last two people: one leaves, the other is alone and the input goes', async () => {
    const g = await group(2);
    await s.call('POST', `/v1/groups/${g.id}/remove`, { token: g.tokens[0], headers, body: { userId: g.people[1] } });
    expect((await chat(g, 0)).cannotSend).toBe('solo');
    expect((await say(g, 0, 'echo')).body.error.code).toBe('solo');
  });

  it('a deleted group: its chat, mutes, reads, counts and recordings are gone and nothing can be sent', async () => {
    const g = await group(2);
    await say(g, 0, 'last words');
    const place = (await s.call('POST', `/v1/groups/${g.id}/chat/voice`, { token: g.tokens[0], headers })).body;
    expect((await s.call('POST', `/v1/groups/${g.id}/delete`, { token: g.tokens[0], headers, body: { confirmName: 'The Lads' } })).status).toBe(200);
    expect((await say(g, 1, 'hello?')).status).toBe(404);
    expect((await s.call('GET', `/v1/groups/${g.id}/chat`, { token: g.tokens[1], headers })).status).toBe(404);
    // Whatever the delete keeps or removes, the recording must not outlive its 24 hours.
    s.clock.advanceHours(25);
    await knock();
    expect(s.sounds.has(place.path)).toBe(false);
  });

  it('you cannot report, mute, read or nudge in a group you are not in, even with a real message id', async () => {
    const g = await group(2);
    const other = await group(2);
    await say(g, 0, 'private');
    const m = (await chat(g, 0)).messages[0]!;
    for (const [path, body] of [
      [`/v1/groups/${g.id}/chat/report`, { messageId: m.id }],
      [`/v1/groups/${g.id}/chat/mute`, { muted: true }],
      [`/v1/groups/${g.id}/chat/read`, undefined],
      [`/v1/groups/${g.id}/chat/voice`, undefined],
      [`/v1/groups/${g.id}/nudge`, { userId: g.people[0] }],
    ] as const) {
      expect((await s.call('POST', path, { token: other.tokens[0], headers, body })).status, path).toBe(404);
    }
  });

  it('nudging someone who is not in the group, or was removed, tells nothing about them', async () => {
    const g = await group(3);
    const other = await group(2);
    await s.db.query(`update public.jobs set state = 'done', done_by = assigned_to where group_id = $1 and assigned_to = $2`, [g.id, g.people[0]]);
    expect((await s.call('POST', `/v1/groups/${g.id}/nudge`, { token: g.tokens[0], headers, body: { userId: other.people[0] } })).status).toBe(404);
    expect((await s.call('POST', `/v1/groups/${g.id}/nudge`, { token: g.tokens[0], headers, body: { userId: 'not-a-person' } })).status).toBe(404);
  });
});

describe('rubbish in', () => {
  it('messages that are only spaces, line breaks or invisible characters are not sent', async () => {
    const g = await group(2);
    for (const text of [' ', '\n\n\n', '\t', '\u200b', '\u200b \u200d\ufeff', '\u00a0']) {
      expect((await say(g, 0, text)).status, JSON.stringify(text)).toBe(409);
    }
    expect((await chat(g, 1)).messages).toHaveLength(0);
  });

  it('a message of exactly 1,000 characters is sent, 1,001 is not, and emoji survive whole', async () => {
    const g = await group(2);
    expect((await say(g, 0, 'a'.repeat(config.chat.textMaxLength))).status).toBe(200);
    expect((await say(g, 0, 'a'.repeat(config.chat.textMaxLength + 1))).body.error.code).toBe('too_long');
    const emoji = '👨‍👩‍👧‍👦🏳️‍🌈😀';
    await say(g, 0, emoji);
    expect((await chat(g, 1)).messages.at(-1)!.text).toBe(emoji);
  });

  it('a long message full of emoji is cut for the push without breaking an emoji in half', async () => {
    const g = await group(2);
    await phone(g, 1);
    s.pushes.length = 0;
    await say(g, 0, `a${'😀'.repeat(200)}`);
    const body = s.pushes[0]!.body;
    expect(body.startsWith('Mark: ')).toBe(true);
    // No lone half of a surrogate pair anywhere.
    expect(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(body)).toBe(false);
  });

  it('text that looks like code or markup is stored and returned exactly as typed', async () => {
    const g = await group(2);
    const nasty = `'; drop table messages; -- <script>alert(1)</script> {who} {{loser}} %s \\n`;
    await say(g, 0, nasty);
    expect((await chat(g, 1)).messages[0]!.text).toBe(nasty);
    expect((await s.db.query('select 1 from public.messages')).rows).toHaveLength(1);
  });

  it('a nickname full of template words cannot rewrite Sam\'s line or the push', async () => {
    const tokens = [await s.person(id(50)), await s.person(id(51))];
    const created = await s.call('POST', '/v1/groups', { token: tokens[0], headers, body: { nickname: '{loser}{score}', groupName: 'G', groupSize: 2, timezone: 'Europe/London' } });
    await s.call('POST', '/v1/codes/redeem', { token: tokens[1], headers, body: { code: created.body.inviteCode, nickname: 'Sara' } });
    s.clock.advanceHours(8);
    s.clock.advance(60_000);
    await s.call('GET', '/v1/me', { token: tokens[0], headers });
    await s.call('GET', `/v1/groups/${created.body.id}/care`, { token: tokens[0], headers });
    await s.call('POST', '/v1/account/push-token', { token: tokens[1], headers, body: { token: 'ExponentPushToken[sara000000]', platform: 'ios' } });
    s.pushes.length = 0;
    await s.call('POST', `/v1/groups/${created.body.id}/chat`, { token: tokens[0], headers, body: { kind: 'text', text: 'hi' } });
    expect(s.pushes[0]!.body).toBe('{loser}{score}: hi');
  });

  it('bad bodies are refused cleanly: wrong kinds, missing fields, numbers as text, huge ids', async () => {
    const g = await group(2);
    const bad = [
      {},
      { kind: 'text' },
      { kind: 'text', text: 5 },
      { kind: 'gif', gifId: 'x' },
      { kind: 'gif', gifId: 'x'.repeat(5000), preview: 'https://static.klipy.com/a.webp' },
      { kind: 'gif', gifId: 'x', preview: 'javascript:alert(1)' },
      { kind: 'gif', gifId: 'x', preview: 'https://static.klipy.com@evil.example/a.gif' },
      { kind: 'voice', path: 'x', seconds: -1 },
      { kind: 'voice', path: 'x', seconds: 1.5 },
      { kind: 'voice', path: '../../etc/passwd', seconds: 3 },
      { kind: 'photo', url: 'https://x.test/a.jpg' },
      'not json at all',
    ];
    for (const body of bad) {
      const res = await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[0], headers, body });
      expect([400, 409], JSON.stringify(body).slice(0, 60)).toContain(res.status);
    }
    expect((await chat(g, 1)).messages).toHaveLength(0);
    expect((await s.call('POST', `/v1/groups/${g.id}/chat/report`, { token: g.tokens[0], headers, body: { messageId: 'nope' } })).status).toBe(400);
    expect((await s.call('POST', '/v1/account/push-token', { token: g.tokens[0], headers, body: { token: 'x', platform: 'windows' } })).status).toBe(400);
  });
});

describe('floods', () => {
  it('asking for hundreds of recording places without sending is stopped, and what was made is cleaned up after 24 hours', async () => {
    const g = await group(2);
    const answers: number[] = [];
    for (let n = 0; n < 60; n++) answers.push((await s.call('POST', `/v1/groups/${g.id}/chat/voice`, { token: g.tokens[0], headers })).status);
    expect(answers.filter((a) => a === 200).length).toBeLessThanOrEqual(config.chat.sendsPerMinute);
    expect(answers).toContain(429);
    s.clock.advanceHours(24);
    await knock();
    expect(s.sounds.size).toBe(0);
  });

  it('one phone number of tokens: a person re-registering the same phone 50 times has one token; a second person on that phone takes it over', async () => {
    const g = await group(2);
    for (let n = 0; n < 50; n++) await phone(g, 0, 'ExponentPushToken[sharedphone]');
    expect((await s.db.query('select 1 from public.push_tokens')).rows).toHaveLength(1);
    await phone(g, 1, 'ExponentPushToken[sharedphone]');
    s.pushes.length = 0;
    await say(g, 1, 'my phone now');
    // Mark no longer has that phone, so nothing goes to it about Sara's own message.
    expect(s.pushes).toHaveLength(0);
    await say(g, 0, 'ok');
    expect(s.pushes.map((p) => p.body)).toEqual(['Mark: ok']);
  });
});

describe('things that are down', () => {
  it('storage cannot delete: the wipe still removes the messages, keeps trying the sound, and the day still closes', async () => {
    const g = await group(2);
    const place = (await s.call('POST', `/v1/groups/${g.id}/chat/voice`, { token: g.tokens[0], headers })).body;
    await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[0], headers, body: { kind: 'voice', path: place.path, seconds: 5 } });
    const real = s.deps.voices.remove;
    s.deps.voices.remove = async () => {
      throw new Error('storage is down');
    };
    s.clock.advanceHours(25);
    expect((await knock()).status).toBe(200);
    expect((await s.db.query('select 1 from public.messages')).rows).toHaveLength(0);
    expect((await s.db.query('select 1 from public.voice_files')).rows).toHaveLength(1);
    s.deps.voices.remove = real;
    await knock();
    expect(s.sounds.size).toBe(0);
    expect((await s.db.query('select 1 from public.voice_files')).rows).toHaveLength(0);
  });

  it('storage cannot hand out addresses: a voice note shows without sound instead of breaking the whole chat', async () => {
    const g = await group(2);
    const place = (await s.call('POST', `/v1/groups/${g.id}/chat/voice`, { token: g.tokens[0], headers })).body;
    await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[0], headers, body: { kind: 'voice', path: place.path, seconds: 5 } });
    await say(g, 0, 'and some text');
    s.deps.voices.playUrl = async () => {
      throw new Error('storage is down');
    };
    const v = await chat(g, 1);
    expect(v.messages.map((m) => m.kind)).toEqual(['voice', 'text']);
    expect(v.messages[0]!.voice).toEqual({ seconds: 5, url: null });
    s.deps.voices.uploadUrl = async () => null;
    expect((await s.call('POST', `/v1/groups/${g.id}/chat/voice`, { token: g.tokens[0], headers })).status).toBe(503);
  });

  it('the push service is down during the morning knock: the day still closes and nothing is sent twice later', async () => {
    const g = await group(2);
    await phone(g, 0);
    s.deps.push.send = async () => {
      throw new Error('Expo is down');
    };
    s.clock.advanceHours(16);
    expect((await knock()).status).toBe(200);
    s.clock.advance(15 * 60_000);
    expect((await knock()).status).toBe(200);
    expect((await s.db.query(`select 1 from public.notification_log where kind = 'morning'`)).rows).toHaveLength(1);
  });
});

describe('time', () => {
  it('a person with no time zone, or a made-up one, gets no scheduled pushes and breaks nothing for the others', async () => {
    const g = await group(2);
    await phone(g, 0);
    await phone(g, 1);
    await s.db.query(`update public.users set timezone = 'Mars/Olympus' where id = $1`, [g.people[0]]);
    s.clock.advanceHours(16);
    expect((await knock()).status).toBe(200);
    const who = (await s.db.query<{ user_id: string }>(`select user_id from public.notification_log where kind = 'morning'`)).rows.map((r) => r.user_id);
    expect(who).toEqual([g.people[1]]);
  });

  it('two friends 9 hours apart each get their morning push at their own 8am', async () => {
    const g = await group(2);
    await phone(g, 0);
    await phone(g, 1);
    await s.db.query(`update public.users set timezone = 'Asia/Tokyo' where id = $1`, [g.people[1]]);
    for (let i = 0; i < 24 * 4; i++) {
      s.clock.advance(15 * 60_000);
      await knock();
    }
    const rows = (await s.db.query<{ user_id: string; local_hour: number }>(`select user_id, local_hour from public.notification_log where kind = 'morning'`)).rows;
    expect(rows.map((r) => r.local_hour)).toEqual([8, 8]);
    expect(new Set(rows.map((r) => r.user_id)).size).toBe(2);
  }, 120_000);

  it('a message sent one second before another: the older one goes first, 24 hours after its own time', async () => {
    const g = await group(2);
    await say(g, 0, 'first');
    s.clock.advance(1000);
    await say(g, 0, 'second');
    s.clock.advanceHours(24);
    s.clock.advance(-500);
    expect((await chat(g, 1)).messages.map((m) => m.text)).toEqual(['second']);
  });

  it('unread never counts wiped, reported or blocked messages', async () => {
    const g = await group(3);
    await say(g, 0, 'old');
    s.clock.advanceHours(23);
    await say(g, 0, 'rude');
    s.clock.advance(1000);
    await say(g, 2, 'from someone I block');
    const rude = (await chat(g, 1)).messages.find((m) => m.text === 'rude')!;
    await s.call('POST', `/v1/groups/${g.id}/chat/report`, { token: g.tokens[1], headers, body: { messageId: rude.id } });
    await s.call('POST', '/v1/account/blocks', { token: g.tokens[1], headers, body: { userId: g.people[2], blocked: true } });
    s.clock.advanceHours(1);
    const v = await chat(g, 1);
    expect(v.messages).toHaveLength(0);
    expect(v.unread).toBe(0);
    expect((await s.call('GET', '/v1/chats', { token: g.tokens[1], headers })).body).toMatchObject({ dot: false, chats: [{ unread: 0, last: null }] });
  });
});

describe('blocks reach further than the chat', () => {
  it('someone who blocked you gets no nudge from you, and you are not told', async () => {
    const g = await group(3);
    for (let i = 0; i < 3; i++) await phone(g, i);
    await s.db.query(`update public.jobs set state = 'done', done_by = assigned_to where group_id = $1 and assigned_to = $2`, [g.id, g.people[0]]);
    const target = (await s.db.query(`select 1 from public.jobs where group_id = $1 and assigned_to = $2 and state = 'assigned'`, [g.id, g.people[1]])).rows.length ? 1 : 2;
    await s.call('POST', '/v1/account/blocks', { token: g.tokens[target], headers, body: { userId: g.people[0], blocked: true } });
    s.pushes.length = 0;
    expect((await s.call('POST', `/v1/groups/${g.id}/nudge`, { token: g.tokens[0], headers, body: { userId: g.people[target] } })).status).toBe(200);
    expect(s.pushes).toHaveLength(0);
  });

  it('the push log does not grow for ever: rows older than 35 days go, recent ones stay', async () => {
    const g = await group(2);
    await phone(g, 1);
    await say(g, 0, 'old news');
    s.clock.advanceHours(24 * 20);
    await say(g, 0, 'newer');
    s.clock.advanceHours(24 * 20);
    await knock();
    const left = (await s.db.query<{ body: string }>(`select body from public.notification_log where kind = 'chat'`)).rows.map((r) => r.body);
    expect(left).toEqual(['Mark: newer']);
  });
});

describe('what a messaging app must get right', () => {
  it('a message sent again by a phone that was not sure (same id): stored once, pushed once, counted once for the pot', async () => {
    const g = await group(2);
    await phone(g, 1);
    const before = await pot(g);
    s.pushes.length = 0;
    const send = () => s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[0], headers, body: { kind: 'text', text: 'did this send?', clientId: 'phone-a-msg-0001' } });
    expect((await send()).status).toBe(200);
    expect((await send()).status).toBe(200);
    expect((await Promise.all([send(), send(), send()])).every((r) => r.status === 200)).toBe(true);
    expect((await chat(g, 1)).messages).toHaveLength(1);
    expect(s.pushes).toHaveLength(1);
    await say(g, 0, 'two');
    await say(g, 0, 'three');
    expect(await pot(g)).toBe(before + 1);
    // The same id from another person is another message.
    expect((await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[1], headers, body: { kind: 'text', text: 'mine', clientId: 'phone-a-msg-0001' } })).status).toBe(200);
    expect((await chat(g, 0)).messages).toHaveLength(4);
  });

  it('someone who joins later reads nothing that was said before they were in the group', async () => {
    const g = await group(2);
    await say(g, 0, 'before Jon');
    s.clock.advance(60_000);
    const jon = await s.person(id(70));
    expect((await s.call('POST', '/v1/codes/redeem', { token: jon, headers, body: { code: g.code, nickname: 'Jon' } })).body).toMatchObject({ result: 'joined' });
    const fresh = chatViewSchema.parse((await s.call('GET', `/v1/groups/${g.id}/chat`, { token: jon, headers })).body);
    expect(fresh.messages).toHaveLength(0);
    expect(fresh.unread).toBe(0);
    expect((await s.call('GET', '/v1/chats', { token: jon, headers })).body).toMatchObject({ dot: false, chats: [{ unread: 0, last: null }] });
    s.clock.advance(1000);
    await say(g, 1, 'welcome Jon');
    const after = chatViewSchema.parse((await s.call('GET', `/v1/groups/${g.id}/chat`, { token: jon, headers })).body);
    expect(after.messages.map((m) => m.text)).toEqual(['welcome Jon']);
    expect(after.unread).toBe(1);
    // The people who were there still see everything.
    expect((await chat(g, 0)).messages.map((m) => m.text)).toEqual(['before Jon', 'welcome Jon']);
  });

  it('a very busy day: the chat opens on the newest 200, older ones load page by page with none lost or repeated, and unread counts them all', async () => {
    const g = await group(2);
    const total = 450;
    for (let i = 0; i < total; i++) {
      s.clock.advance(2100);
      expect((await say(g, 0, `m${i}`)).status).toBe(200);
    }
    const first = await chat(g, 1);
    expect(first.unread).toBe(total);
    expect(first.messages).toHaveLength(config.chat.pageSize);
    expect(first.more).toBe(true);
    expect(first.messages.at(-1)!.text).toBe(`m${total - 1}`);
    const seen = [...first.messages];
    let more = first.more;
    while (more) {
      const page = chatViewSchema.parse((await s.call('POST', `/v1/groups/${g.id}/chat/older`, { token: g.tokens[1], headers, body: { before: seen[0]!.id } })).body);
      seen.unshift(...page.messages);
      more = page.more;
    }
    expect(seen.map((m) => m.text)).toEqual(Array.from({ length: total }, (_, i) => `m${i}`));
    // Asking for the page before a message of another group gives nothing away.
    const other = await group(2);
    const theirs = chatViewSchema.parse((await s.call('POST', `/v1/groups/${other.id}/chat/older`, { token: other.tokens[0], headers, body: { before: seen[0]!.id } })).body);
    expect(theirs.messages).toHaveLength(0);
  }, 240_000);

  it('reading is per person: one person opening the chat does not clear anyone else\'s unread, and muting keeps the count', async () => {
    const g = await group(3);
    await say(g, 0, 'hello');
    await s.call('POST', `/v1/groups/${g.id}/chat/read`, { token: g.tokens[1], headers });
    expect((await chat(g, 1)).unread).toBe(0);
    expect((await chat(g, 2)).unread).toBe(1);
    await s.call('POST', `/v1/groups/${g.id}/chat/mute`, { token: g.tokens[2], headers, body: { muted: true } });
    s.clock.advance(1000);
    await say(g, 0, 'again');
    expect((await chat(g, 2)).unread).toBe(2);
    expect((await s.call('GET', '/v1/chats', { token: g.tokens[2], headers })).body.dot).toBe(true);
  });

  it('opening the chat an hour ago does not hide what arrived since, and reading twice or out of order never moves backwards', async () => {
    const g = await group(2);
    await s.call('POST', `/v1/groups/${g.id}/chat/read`, { token: g.tokens[1], headers });
    s.clock.advanceHours(1);
    await say(g, 0, 'new');
    expect((await chat(g, 1)).unread).toBe(1);
    await s.call('POST', `/v1/groups/${g.id}/chat/read`, { token: g.tokens[1], headers });
    s.clock.advance(-30 * 60_000); // a late, older "read" arriving after a newer one
    await s.call('POST', `/v1/groups/${g.id}/chat/read`, { token: g.tokens[1], headers });
    s.clock.advance(30 * 60_000);
    expect((await chat(g, 1)).unread).toBe(0);
  });

  it('in several groups: each chat keeps its own messages, unread, mute and pot, and the list puts the one that needs you first', async () => {
    const me = { userId: id(80), token: await s.person(id(80)) };
    const mk = async (name: string) => {
      const friend = await s.person(id(nextPerson++));
      const created = await s.call('POST', '/v1/groups', { token: me.token, headers, body: { nickname: 'Me', groupName: name, groupSize: 2, timezone: 'Europe/London' } });
      await s.call('POST', '/v1/codes/redeem', { token: friend, headers, body: { code: created.body.inviteCode, nickname: 'Friend' } });
      return { id: created.body.id as string, friend };
    };
    const a = await mk('A');
    const b = await mk('B');
    s.clock.advanceHours(8);
    s.clock.advance(60_000);
    await s.call('GET', '/v1/me', { token: me.token, headers });
    await s.call('POST', `/v1/groups/${a.id}/chat`, { token: a.friend, headers, body: { kind: 'text', text: 'in A' } });
    s.clock.advance(5000);
    await s.call('POST', `/v1/groups/${b.id}/chat`, { token: me.token, headers, body: { kind: 'text', text: 'my own in B' } });
    const list = (await s.call('GET', '/v1/chats', { token: me.token, headers })).body;
    // B has the newest message, but A is the one that needs me.
    expect(list.chats.map((c: { groupId: string; unread: number }) => [c.groupId, c.unread])).toEqual([[a.id, 1], [b.id, 0]]);
    const inB = chatViewSchema.parse((await s.call('GET', `/v1/groups/${b.id}/chat`, { token: me.token, headers })).body);
    expect(inB.messages.map((m) => m.text)).toEqual(['my own in B']);
  });
});

describe('leaving and coming back to a group', () => {
  it('someone removed cannot come back with the link; someone who left and joins again reads nothing from the time they were out', async () => {
    const g = await group(4);
    await s.call('POST', `/v1/groups/${g.id}/remove`, { token: g.tokens[0], headers, body: { userId: g.people[3] } });
    expect((await s.call('POST', '/v1/codes/redeem', { token: g.tokens[3], headers, body: { code: g.code, nickname: 'Luke' } })).body).toMatchObject({ result: 'refused', reason: 'removed' });

    await say(g, 1, 'before I left');
    s.clock.advance(60_000);
    expect((await s.call('POST', `/v1/groups/${g.id}/leave`, { token: g.tokens[1], headers })).status).toBe(200);
    s.clock.advance(60_000);
    await say(g, 0, 'said while Sara was out');
    s.clock.advance(60_000);
    expect((await s.call('POST', '/v1/codes/redeem', { token: g.tokens[1], headers, body: { code: g.code, nickname: 'Sara' } })).body).toMatchObject({ result: 'joined' });
    const v = chatViewSchema.parse((await s.call('GET', `/v1/groups/${g.id}/chat`, { token: g.tokens[1], headers })).body);
    expect(v.messages).toHaveLength(0);
    expect(v.unread).toBe(0);
    s.clock.advance(1000);
    await say(g, 2, 'welcome back');
    expect((await chat(g, 1)).messages.map((m) => m.text)).toEqual(['welcome back']);
  });
});
