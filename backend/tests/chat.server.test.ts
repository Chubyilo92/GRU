import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { chatViewSchema, chatsSchema, type ChatView } from '@grumani/api';
import { config } from '@grumani/config';
import { createTestServer, type TestServer } from './server';

/**
 * M6a "Done when" on the server, for the chat: a message, a GIF and a voice note (with its sound file) disappear
 * 24 hours after sending, on the mocked clock; chatting fills the pot (1 for every 3, at most 30 a day); report,
 * block, mute, the unread count and the Chat tab's dot. Real server code against the real migrations.
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const NAMES = ['Mark', 'Sara', 'Jon', 'Luke', 'Ana'];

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

async function bornGroup(size: number): Promise<Group> {
  const tokens: string[] = [];
  const people: string[] = [];
  for (let i = 0; i < size; i++) {
    people.push(id(nextPerson));
    tokens.push(await s.person(id(nextPerson++)));
  }
  const created = await s.call('POST', '/v1/groups', { token: tokens[0], body: { nickname: NAMES[0], groupName: 'The Lads', groupSize: Math.max(size, 2), timezone: 'Europe/London' } });
  expect(created.status, JSON.stringify(created.body)).toBe(200);
  for (let i = 1; i < size; i++) {
    s.clock.advance(1000);
    expect((await s.call('POST', '/v1/codes/redeem', { token: tokens[i], body: { code: created.body.inviteCode, nickname: NAMES[i] } })).body).toMatchObject({ result: 'joined' });
  }
  s.clock.advanceHours(8);
  s.clock.advance(60_000);
  expect((await s.call('GET', '/v1/me', { token: tokens[0] })).status).toBe(200);
  // Opening Home starts the first day (the pot's points belong to a day).
  expect((await s.call('GET', `/v1/groups/${created.body.id}/care`, { token: tokens[0] })).status).toBe(200);
  return { id: created.body.id, tokens, people };
}

const chat = async (g: Group, who = 0): Promise<ChatView> => {
  const res = await s.call('GET', `/v1/groups/${g.id}/chat`, { token: g.tokens[who] });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return chatViewSchema.parse(res.body);
};
const say = (g: Group, who: number, text: string) => s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[who], body: { kind: 'text', text } });
const knock = async () => {
  const secret = (await s.db.query<{ value: string }>(`select value from public.server_settings where key = 'cron_secret'`)).rows[0]?.value;
  return s.call('POST', '/v1/jobs/close-days', { headers: { 'x-cron-secret': String(secret ?? '') } });
};
const pot = async (g: Group) => Number((await s.db.query<{ points: number }>('select points from public.wallets where group_id = $1', [g.id])).rows[0]?.points ?? 0);
const texts = (v: ChatView) => v.messages.map((m) => m.text ?? m.kind);

describe('sending and reading', () => {
  it('a message reaches everyone in the group with the sender\'s nickname, and is "mine" only for the sender', async () => {
    const g = await bornGroup(3);
    expect((await say(g, 0, '  done my gym  ')).status).toBe(200);
    const forSara = await chat(g, 1);
    expect(forSara.messages).toMatchObject([{ kind: 'text', text: 'done my gym', nickname: 'Mark', mine: false }]);
    expect((await chat(g, 0)).messages[0]!.mine).toBe(true);
  });

  it('someone outside the group cannot read or send', async () => {
    const g = await bornGroup(2);
    const stranger = await s.person(id(99));
    expect((await s.call('GET', `/v1/groups/${g.id}/chat`, { token: stranger })).status).toBe(404);
    expect((await s.call('POST', `/v1/groups/${g.id}/chat`, { token: stranger, body: { kind: 'text', text: 'hi' } })).status).toBe(404);
  });

  it('a group of one has no input', async () => {
    const g = await bornGroup(1);
    expect((await chat(g)).cannotSend).toBe('solo');
    expect((await say(g, 0, 'hello?')).body.error.code).toBe('solo');
  });

  it('an empty message is refused; photos, links as attachments and unknown kinds do not exist', async () => {
    const g = await bornGroup(2);
    expect((await say(g, 0, '   ')).status).toBe(409);
    expect((await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[0], body: { kind: 'photo', url: 'https://x.test/a.jpg' } })).status).toBe(400);
  });

  it('unread counts what others sent since you last opened the chat; your own never count', async () => {
    const g = await bornGroup(3);
    await say(g, 0, 'one');
    s.clock.advance(1000);
    await say(g, 1, 'two');
    expect((await chat(g, 2)).unread).toBe(2);
    expect((await chat(g, 0)).unread).toBe(1);
    s.clock.advance(1000);
    expect((await s.call('POST', `/v1/groups/${g.id}/chat/read`, { token: g.tokens[2] })).body.unread).toBe(0);
    s.clock.advance(1000);
    await say(g, 0, 'three');
    expect((await chat(g, 2)).unread).toBe(1);
  });

  it('the chat list: unread and the last message per Grumani, and the Chat tab\'s dot goes out once read', async () => {
    const g = await bornGroup(2);
    await say(g, 0, 'anyone there');
    let list = chatsSchema.parse((await s.call('GET', '/v1/chats', { token: g.tokens[1] })).body);
    expect(list).toMatchObject({ dot: true, chats: [{ groupId: g.id, unread: 1, last: 'anyone there' }] });
    await s.call('POST', `/v1/groups/${g.id}/chat/read`, { token: g.tokens[1] });
    list = chatsSchema.parse((await s.call('GET', '/v1/chats', { token: g.tokens[1] })).body);
    expect(list).toMatchObject({ dot: false, chats: [{ unread: 0 }] });
  });

  it('the mute switch is per person and per group', async () => {
    const g = await bornGroup(2);
    expect((await s.call('POST', `/v1/groups/${g.id}/chat/mute`, { token: g.tokens[1], body: { muted: true } })).body.muted).toBe(true);
    expect((await chat(g, 0)).muted).toBe(false);
    expect((await s.call('POST', `/v1/groups/${g.id}/chat/mute`, { token: g.tokens[1], body: { muted: false } })).body.muted).toBe(false);
  });
});

describe('Done when: a message, a GIF and a voice note (with its sound file) disappear 24 hours after sending', () => {
  it('all three are there at 23 hours 59 minutes and gone at 24 hours, the sound file too', async () => {
    const g = await bornGroup(2);
    await say(g, 0, 'hello');
    await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[0], body: { kind: 'gif', gifId: 'klipy-123', preview: 'https://static.klipy.com/abc/sm.webp' } });
    const place = await s.call('POST', `/v1/groups/${g.id}/chat/voice`, { token: g.tokens[0] });
    expect(place.status).toBe(200);
    expect((await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[0], body: { kind: 'voice', path: place.body.path, seconds: 12 } })).status).toBe(200);

    const seen = await chat(g, 1);
    expect(seen.messages.map((m) => m.kind)).toEqual(['text', 'gif', 'voice']);
    expect(seen.messages[1]!.gif).toEqual({ id: 'klipy-123', preview: 'https://static.klipy.com/abc/sm.webp' });
    expect(seen.messages[2]!.voice).toEqual({ seconds: 12, url: `https://storage.test/play/${place.body.path}` });
    expect(s.sounds.has(place.body.path)).toBe(true);

    s.clock.advanceHours(23);
    s.clock.advance(59 * 60_000);
    expect((await knock()).status).toBe(200);
    expect((await chat(g, 1)).messages).toHaveLength(3);
    expect(s.sounds.has(place.body.path)).toBe(true);

    s.clock.advance(60_000);
    // Gone from view on the minute, even before the job has run.
    expect((await chat(g, 1)).messages).toHaveLength(0);
    expect((await knock()).status).toBe(200);
    expect((await s.db.query('select 1 from public.messages')).rows).toHaveLength(0);
    expect((await s.db.query('select 1 from public.voice_files')).rows).toHaveLength(0);
    expect(s.sounds.size).toBe(0);
    // Running it again changes nothing.
    expect((await knock()).status).toBe(200);
  });

  it('a recording that was never sent is deleted after 24 hours as well', async () => {
    const g = await bornGroup(2);
    const place = await s.call('POST', `/v1/groups/${g.id}/chat/voice`, { token: g.tokens[0] });
    s.clock.advanceHours(24);
    await knock();
    expect(s.sounds.has(place.body.path)).toBe(false);
  });

  it('a voice note can only be a recording this person just made for this group, once, and at most 2 minutes', async () => {
    const g = await bornGroup(2);
    const place = await s.call('POST', `/v1/groups/${g.id}/chat/voice`, { token: g.tokens[0] });
    const send = (who: number, path: string, seconds: number) => s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[who], body: { kind: 'voice', path, seconds } });
    expect((await send(1, place.body.path, 5)).body.error.code).toBe('no_recording');
    expect((await send(0, 'somewhere/else.m4a', 5)).body.error.code).toBe('no_recording');
    expect((await send(0, place.body.path, config.chat.voiceNoteMaxSeconds + 1)).body.error.code).toBe('voice_too_long');
    expect((await send(0, place.body.path, 5)).status).toBe(200);
    expect((await send(0, place.body.path, 5)).body.error.code).toBe('no_recording');
  });
});

describe('GRUMANI 7: chatting fills the pot, 1 point for every 3 messages, at most 30 a day per group', () => {
  it('the 3rd, 6th and 9th message each put 1 point in the pot, whoever sent them', async () => {
    const g = await bornGroup(3);
    const before = await pot(g);
    for (let n = 1; n <= 9; n++) {
      await say(g, n % 3, `message ${n}`);
      expect(await pot(g)).toBe(before + Math.floor(n / 3));
    }
    expect((await chat(g)).potToday).toBe(3);
    const lines = (await s.db.query<{ kind: string; points: number }>(`select kind, points from public.ledger where group_id = $1 and kind = 'chat'`, [g.id])).rows;
    expect(lines).toEqual([{ kind: 'chat', points: 1 }, { kind: 'chat', points: 1 }, { kind: 'chat', points: 1 }]);
  });

  it('at most 30 a day: 100 messages put 30 in the pot, and nobody\'s own wallet or daily cap is touched', async () => {
    const g = await bornGroup(2);
    const before = await pot(g);
    for (let n = 0; n < 100; n++) {
      s.clock.advance(3000);
      expect((await say(g, n % 2, `m${n}`)).status).toBe(200);
    }
    expect(await pot(g)).toBe(before + config.chat.potPointsMaxPerDay);
    expect((await chat(g)).potToday).toBe(30);
    expect((await s.db.query(`select 1 from public.wallets where user_id is not null and points > 0`)).rows).toHaveLength(0);
  }, 120_000);
});

describe('report and block', () => {
  it('Report: gone for the reporter at once, still there for everyone else, and a copy is kept', async () => {
    const g = await bornGroup(3);
    await say(g, 0, 'rude thing');
    const m = (await chat(g, 1)).messages[0]!;
    const after = await s.call('POST', `/v1/groups/${g.id}/chat/report`, { token: g.tokens[1], body: { messageId: m.id } });
    expect(after.body.messages).toHaveLength(0);
    expect(texts(await chat(g, 2))).toEqual(['rude thing']);
    expect((await s.db.query<{ body: string; sender: string }>('select body, sender from public.reports')).rows).toEqual([{ body: 'rude thing', sender: g.people[0] }]);
    // Reporting twice keeps one copy; the copy outlives the chat and goes after 30 days.
    await s.call('POST', `/v1/groups/${g.id}/chat/report`, { token: g.tokens[1], body: { messageId: m.id } });
    s.clock.advanceHours(25);
    await knock();
    expect((await s.db.query('select 1 from public.reports')).rows).toHaveLength(1);
    s.clock.advanceHours(24 * config.chat.reportCopyKeepDays);
    await knock();
    expect((await s.db.query('select 1 from public.reports')).rows).toHaveLength(0);
  });

  it('a reported voice note keeps its sound for the review after the chat is wiped, and loses it with the copy', async () => {
    const g = await bornGroup(2);
    const place = await s.call('POST', `/v1/groups/${g.id}/chat/voice`, { token: g.tokens[0] });
    await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[0], body: { kind: 'voice', path: place.body.path, seconds: 8 } });
    const m = (await chat(g, 1)).messages[0]!;
    await s.call('POST', `/v1/groups/${g.id}/chat/report`, { token: g.tokens[1], body: { messageId: m.id } });
    s.clock.advanceHours(25);
    await knock();
    expect((await s.db.query('select 1 from public.messages')).rows).toHaveLength(0);
    expect(s.sounds.has(place.body.path)).toBe(true);
    s.clock.advanceHours(24 * config.chat.reportCopyKeepDays);
    await knock();
    expect(s.sounds.has(place.body.path)).toBe(false);
  });

  it('you cannot report your own message, or one from another group', async () => {
    const g = await bornGroup(2);
    const other = await bornGroup(2);
    await say(g, 0, 'mine');
    const m = (await chat(g, 0)).messages[0]!;
    expect((await s.call('POST', `/v1/groups/${g.id}/chat/report`, { token: g.tokens[0], body: { messageId: m.id } })).body.error.code).toBe('own_message');
    await s.call('POST', `/v1/groups/${other.id}/chat/report`, { token: other.tokens[0], body: { messageId: m.id } });
    expect((await s.db.query('select 1 from public.reports')).rows).toHaveLength(0);
  });

  it('Block hides that person\'s messages for you only, old and new, and Unblock brings them back', async () => {
    const g = await bornGroup(3);
    await say(g, 0, 'before');
    const blocked = await s.call('POST', '/v1/account/blocks', { token: g.tokens[1], body: { userId: g.people[0], blocked: true } });
    expect(blocked.body.blocked).toEqual([{ userId: g.people[0], nickname: 'Mark' }]);
    s.clock.advance(1000);
    await say(g, 0, 'after');
    expect((await chat(g, 1)).messages).toHaveLength(0);
    expect((await chat(g, 1)).unread).toBe(0);
    expect(texts(await chat(g, 2))).toEqual(['before', 'after']);
    await s.call('POST', '/v1/account/blocks', { token: g.tokens[1], body: { userId: g.people[0], blocked: false } });
    expect(texts(await chat(g, 1))).toEqual(['before', 'after']);
  });

  it('you can only block someone you share a group with, and never yourself', async () => {
    const g = await bornGroup(2);
    const stranger = id(77);
    await s.person(stranger);
    expect((await s.call('POST', '/v1/account/blocks', { token: g.tokens[0], body: { userId: stranger, blocked: true } })).status).toBe(404);
    expect((await s.call('POST', '/v1/account/blocks', { token: g.tokens[0], body: { userId: g.people[0], blocked: true } })).status).toBe(409);
  });

  it('three strikes: no sending until the date, reading and Sam still work', async () => {
    const g = await bornGroup(2);
    await s.db.query('update public.users set chat_banned_until = $2 where id = $1', [g.people[0], '2027-01-03T08:00:00.000Z']);
    expect((await chat(g, 0)).cannotSend).toBe('muted');
    expect((await chat(g, 0)).bannedUntil).toBe('2027-01-03T08:00:00.000Z');
    expect((await say(g, 0, 'let me in')).body.error.code).toBe('muted');
    expect((await say(g, 1, 'fine here')).status).toBe(200);
    s.clock.advanceHours(24 * 8);
    expect((await chat(g, 0)).cannotSend).toBeNull();
  });
});

describe('a person who deletes their account disappears from the chat', () => {
  it('their messages go with them; the others stay', async () => {
    const g = await bornGroup(3);
    await say(g, 1, 'bye');
    await say(g, 2, 'still here');
    expect((await s.call('POST', '/v1/account/delete', { token: g.tokens[1] })).status).toBe(200);
    expect(texts(await chat(g, 0))).toEqual(['still here']);
  });
});

describe('phones cannot touch the chat\'s tables', () => {
  it('a signed-in person reads nothing from messages, reports or blocks directly', async () => {
    const g = await bornGroup(2);
    await say(g, 0, 'private');
    await s.db.exec('set role authenticated');
    await s.db.query("select set_config('request.jwt.claim.sub', $1, false)", [g.people[1]]);
    try {
      for (const table of ['messages', 'reports', 'blocks', 'chat_reads', 'chat_mutes', 'chat_counts', 'voice_files']) {
        expect((await s.db.query(`select 1 from public.${table}`)).rows, table).toHaveLength(0);
      }
    } finally {
      await s.db.exec('reset role');
    }
  });
});

describe('GIF search: through Klipy, strictest filter, and it fails open', () => {
  it('returns Klipy\'s GIFs (only pictures on Klipy\'s own hosts) with the strictest content filter', async () => {
    const g = await bornGroup(2);
    const found = await s.call('POST', '/v1/gifs/search', { token: g.tokens[0], body: { q: ' well done ' } });
    expect(found.body).toEqual({ ok: true, gifs: [{ id: 'well-done-1', preview: 'https://static.klipy.com/ii/a/sm.webp', width: 200, height: 150 }] });
    // Klipy gets a scrambled id, never the account id (owner, 30 Dec).
    expect(s.klipy.asked).toEqual([{ query: 'well done', contentFilter: 'high', customerId: expect.stringMatching(/^[0-9a-f]{32}$/) }]);
    expect(JSON.stringify(s.klipy.asked)).not.toContain(g.people[0]);
  });

  it('Done when: GIF search fails open if Klipy is down, and text still sends', async () => {
    const g = await bornGroup(2);
    s.klipy.down = true;
    const found = await s.call('POST', '/v1/gifs/search', { token: g.tokens[0], body: { q: 'cat' } });
    expect(found.status).toBe(200);
    expect(found.body).toEqual({ ok: false, gifs: [] });
    expect((await say(g, 0, 'no gifs today then')).status).toBe(200);
  });

  it('the gifs_enabled switch turns GIFs off for everyone without an update: no search, no sending, the button hidden', async () => {
    const g = await bornGroup(2);
    await s.db.query(`insert into public.app_config (key, value) values ('gifs_enabled', 'false'::jsonb) on conflict (key) do update set value = excluded.value`);
    expect((await s.call('POST', '/v1/gifs/search', { token: g.tokens[0], body: { q: 'cat' } })).body.ok).toBe(false);
    expect(s.klipy.asked).toHaveLength(0);
    expect((await chat(g)).gifsEnabled).toBe(false);
    expect((await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[0], body: { kind: 'gif', gifId: 'k', preview: 'https://static.klipy.com/a.webp' } })).body.error.code).toBe('gifs_off');
  });

  it('a "GIF" whose picture is not on Klipy cannot be sent (never photos or links)', async () => {
    const g = await bornGroup(2);
    for (const preview of ['https://evil.example/photo.jpg', 'https://klipy.com.evil.example/a.gif', 'http://static.klipy.com/a.gif']) {
      expect((await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[0], body: { kind: 'gif', gifId: 'k', preview } })).status).toBe(400);
    }
    expect((await chat(g, 1)).messages).toHaveLength(0);
  });
});

describe('GRUMANI 8: Sam starts the conversation when a record is broken', () => {
  const play = (g: Group, who: number, kind: string) => s.call('POST', `/v1/groups/${g.id}/care/play`, { token: g.tokens[who], body: { kind } });
  const doJob = (g: Group, who: number, body: Record<string, unknown>) => s.call('POST', `/v1/groups/${g.id}/care/job`, { token: g.tokens[who], body });
  const whoHas = async (g: Group, kind: string): Promise<number> => {
    const job = (await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[0] })).body.jobs.find((j: { kind: string }) => j.kind === kind);
    return g.people.indexOf(job.assignedTo);
  };
  const sam = (v: ChatView) => v.messages.filter((m) => m.kind === 'sam').map((m) => m.text);

  it('the creator bonus puts its card in the chat once, with the creator\'s nickname (02 section 5)', async () => {
    const g = await bornGroup(5);
    const jobs: { kind: string; assignedTo: string }[] = (await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[0] })).body.jobs.filter((j: { kind: string }) => j.kind !== 'caress' && j.kind !== 'brain');
    const who = (j: { assignedTo: string }) => g.people.indexOf(j.assignedTo);
    expect((await doJob(g, who(jobs[0]!), { kind: jobs[0]!.kind })).status).toBe(200);
    expect((await doJob(g, who(jobs[1]!), { kind: jobs[1]!.kind })).status).toBe(200);
    const cards = (await chat(g, 1)).messages.filter((m) => m.kind === 'card');
    expect(cards.map((c) => c.text)).toEqual([`${NAMES[0]} earned 200 for starting the group. Start your own`]);
  });

  it('a new #1 on the leaderboard: he says it once, names who lost the place, and says nothing for the very first #1', async () => {
    // Two people: no creator bonus (that needs 3), so the points are only the jobs'.
    const g = await bornGroup(2);
    const jobs: { kind: string; assignedTo: string }[] = (await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[0] })).body.jobs.filter((j: { kind: string }) => j.kind !== 'caress' && j.kind !== 'brain');
    // Someone who joined after the creator goes first and is the first #1: nothing is said.
    const later = jobs.find((j) => g.people.indexOf(j.assignedTo) > 0)!;
    const laterWho = g.people.indexOf(later.assignedTo);
    expect((await doJob(g, laterWho, { kind: later.kind })).status).toBe(200);
    expect(sam(await chat(g, 0)).filter((t) => /#1/.test(t ?? ''))).toEqual([]);
    // The creator's job brings the same points, and who joined first leads a tie: the creator is #1 now, said once.
    const mine = jobs.find((j) => g.people.indexOf(j.assignedTo) === 0);
    if (!mine) throw new Error('the creator has no game job today: pick another day for this test');
    expect((await doJob(g, 0, { kind: mine.kind })).status).toBe(200);
    const said = sam(await chat(g, 0)).filter((t) => /#1/.test(t ?? ''));
    expect(said).toEqual([`${NAMES[0]} just took #1 on the leaderboard`]);
    // More points for the one who is already #1 say nothing.
    s.clock.advanceHours(24);
    await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[0] });
    await s.call('POST', `/v1/groups/${g.id}/care/caress`, { token: g.tokens[0], body: {} });
    expect(sam(await chat(g, 0)).filter((t) => /#1/.test(t ?? ''))).toHaveLength(0); // yesterday's line is past its 24 hours, and no new one
  });

  it('someone beats their own record: he says plainly that they broke their own record, and nobody gets a push (owner, 29 Dec)', async () => {
    const g = await bornGroup(5);
    for (let i = 0; i < 5; i++) await s.call('POST', '/v1/account/push-token', { token: g.tokens[i], headers: { 'x-timezone': 'Europe/London' }, body: { token: `ExponentPushToken[p${i}xxxxxx]`, platform: 'android' } });
    const first = await whoHas(g, 'meal');
    await play(g, first, 'meal');
    s.clock.advance(40_000);
    expect((await doJob(g, first, { kind: 'meal', score: { got: 20, of: 25 }, run: 31 })).status).toBe(200);
    // The next evening, after 9pm, the same person rescues the meal and beats their own 31.
    s.clock.advanceHours(29);
    await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[0] });
    await play(g, first, 'meal');
    s.clock.advance(40_000);
    s.pushes.length = 0;
    const done = await doJob(g, first, { kind: 'meal', score: { got: 22, of: 25 }, run: 47 });
    expect(done.status, JSON.stringify(done.body)).toBe(200);
    expect(sam(await chat(g, 0))).toEqual([`${NAMES[first]} broke their own Feed record. 47. Nobody else was even involved.`]);
    expect(s.pushes.filter((p) => p.data.kind === 'record')).toHaveLength(0);
  });

  it('the first record, then someone else beats it: he speaks to whoever lost it, and only they get a push', async () => {
    const g = await bornGroup(5);
    for (let i = 0; i < 5; i++) await s.call('POST', '/v1/account/push-token', { token: g.tokens[i], headers: { 'x-timezone': 'Europe/London' }, body: { token: `ExponentPushToken[p${i}xxxxxx]`, platform: 'android' } });
    const first = await whoHas(g, 'meal');
    await play(g, first, 'meal');
    s.clock.advance(40_000);
    expect((await doJob(g, first, { kind: 'meal', score: { got: 20, of: 25 }, run: 31 })).status).toBe(200);
    expect(sam(await chat(g, 0))).toEqual([`First Feed record: ${NAMES[first]}, 31. Beat that.`]);
    expect(s.pushes.filter((p) => p.data.kind === 'record')).toHaveLength(0);

    // The next evening, after 9pm, someone else rescues the meal and beats it. His versions take turns, so this is
    // the second approved line, not the first again.
    s.clock.advanceHours(29);
    await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[0] });
    const second = (first + 1) % 5;
    await play(g, second, 'meal');
    s.clock.advance(40_000);
    s.pushes.length = 0;
    const done = await doJob(g, second, { kind: 'meal', score: { got: 22, of: 25 }, run: 47 });
    expect(done.status, JSON.stringify(done.body)).toBe(200);
    expect(sam(await chat(g, 0))).toEqual([`${NAMES[first]}, bad news. ${NAMES[second]} did 47 in the Feed. Your record is gone.`]);
    const record = s.pushes.filter((p) => p.data.kind === 'record');
    expect(record).toEqual([{ to: `ExponentPushToken[p${first}xxxxxx]`, title: 'Sam', body: `${NAMES[first]}, bad news. ${NAMES[second]} did 47 in the Feed. Your record is gone.`, data: { kind: 'record', groupId: g.id } }]);
    // His messages earn no pot points and count as unread for the others.
    expect((await chat(g, 0)).potToday).toBe(0);
    expect((await chat(g, 2)).unread).toBe(1);
  });

  it('a score that does not beat the record says nothing', async () => {
    const g = await bornGroup(5);
    const first = await whoHas(g, 'meal');
    await play(g, first, 'meal');
    s.clock.advance(40_000);
    await doJob(g, first, { kind: 'meal', score: { got: 20, of: 25 }, run: 31 });
    s.clock.advanceHours(29);
    await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[0] });
    const second = (first + 1) % 5;
    await play(g, second, 'meal');
    s.clock.advance(40_000);
    await doJob(g, second, { kind: 'meal', score: { got: 22, of: 25 }, run: 31 });
    expect(sam(await chat(g, 0))).toHaveLength(0);
  });
});

describe('error message 8: one person cannot flood a chat', () => {
  it('after 30 messages in a minute the next is refused with "Slow down a little", and a minute later it works again', async () => {
    const g = await bornGroup(2);
    for (let n = 0; n < config.chat.sendsPerMinute; n++) expect((await say(g, 0, `m${n}`)).status).toBe(200);
    const refused = await say(g, 0, 'one more');
    expect(refused.status).toBe(429);
    expect(refused.body.error.message).toBe('Slow down a little. Try again in a minute.');
    expect((await say(g, 1, 'the other person is fine')).status).toBe(200);
    s.clock.advance(61_000);
    expect((await say(g, 0, 'better')).status).toBe(200);
  });
});
