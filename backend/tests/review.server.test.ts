import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { chatViewSchema, type ChatView } from '@grumani/api';
import { config } from '@grumani/config';
import { createTestServer, type TestServer } from './server';

/**
 * M7 "Done when": a report is hidden by the hourly job. GRUMANI 12: nobody reads the chat; a reported message is
 * reviewed within the hour; a violation is hidden for everyone and only the sender sees the line; three in 30 days
 * is 7 days without chat; a serious case is blocked at once and the owner is emailed; a reported name that breaks the
 * rules is reset and its owner asked for a new one; Contact us reaches the support inbox.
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
  return { id: created.body.id, tokens, people };
}
const chat = async (g: Group, who = 0): Promise<ChatView> => {
  const res = await s.call('GET', `/v1/groups/${g.id}/chat`, { token: g.tokens[who] });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return chatViewSchema.parse(res.body);
};
const say = async (g: Group, who: number, text: string): Promise<string> => {
  const res = await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[who], body: { kind: 'text', text } });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return chatViewSchema.parse(res.body).messages.filter((m) => m.text === text).at(-1)!.id;
};
const report = (g: Group, who: number, messageId: string) => s.call('POST', `/v1/groups/${g.id}/chat/report`, { token: g.tokens[who], body: { messageId } });
const knock = async () => {
  const secret = (await s.db.query<{ value: string }>(`select value from public.server_settings where key = 'cron_secret'`)).rows[0]?.value;
  const res = await s.call('POST', '/v1/jobs/close-days', { headers: { 'x-cron-secret': String(secret ?? '') } });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
};
const texts = (v: ChatView) => v.messages.filter((m) => m.kind === 'text' && !m.removed).map((m) => m.text);
const runs = async () => (await s.db.query<{ ok: boolean; closed: number; failed: number }>(`select ok, closed, failed from public.job_runs where name = 'report_review' order by id`)).rows;

describe('the hourly review of reports', () => {
  it('hides a reported message that breaks the rules for everyone; only the sender sees the line where it was', async () => {
    const g = await bornGroup(3);
    await say(g, 1, 'hello all');
    const bad = await say(g, 1, 'this is BAD');
    expect((await report(g, 0, bad)).status).toBe(200);
    // Before the review: gone for the reporter only.
    expect(texts(await chat(g, 0))).toEqual(['hello all']);
    expect(texts(await chat(g, 2))).toEqual(['hello all', 'this is BAD']);
    await knock();
    expect(s.reviewer.asked).toEqual([{ kind: 'text', text: 'this is BAD', pictureUrl: null, soundUrl: null }]);
    expect(texts(await chat(g, 2))).toEqual(['hello all']);
    expect((await chat(g, 2)).messages.some((m) => m.removed)).toBe(false);
    const senders = await chat(g, 1);
    const line = senders.messages.find((m) => m.removed);
    expect(line).toMatchObject({ id: bad, mine: true, text: null });
    expect(texts(senders)).toEqual(['hello all']);
    // Only hidden, never deleted by the review: the 24 hour wipe is what removes it.
    expect((await s.db.query(`select 1 from public.messages where id = $1 and hidden`, [bad])).rows).toHaveLength(1);
    expect(await runs()).toEqual([{ ok: true, closed: 1, failed: 0 }]);
  });

  it('leaves a reported message that is fine exactly where it was, and keeps it gone for the reporter', async () => {
    const g = await bornGroup(3);
    const fine = await say(g, 1, 'you smell, Sam');
    await report(g, 0, fine);
    await knock();
    expect(texts(await chat(g, 2))).toEqual(['you smell, Sam']);
    expect(texts(await chat(g, 0))).toEqual([]);
    expect((await chat(g, 1)).messages.some((m) => m.removed)).toBe(false);
    expect((await s.db.query<{ verdict: string }>(`select verdict from public.reports`)).rows).toEqual([{ verdict: 'ok' }]);
  });

  it('runs once an hour, not on every knock, and one message reported by two people is judged once', async () => {
    const g = await bornGroup(3);
    const a = await say(g, 1, 'BAD one');
    await report(g, 0, a);
    await report(g, 2, a);
    await knock();
    expect(s.reviewer.asked).toHaveLength(1);
    const b = await say(g, 1, 'BAD two');
    await report(g, 0, b);
    s.clock.advance(15 * 60_000);
    await knock();
    expect(s.reviewer.asked).toHaveLength(1);
    expect(texts(await chat(g, 2))).toEqual(['BAD two']);
    s.clock.advance(46 * 60_000);
    await knock();
    expect(s.reviewer.asked).toHaveLength(2);
    expect(texts(await chat(g, 2))).toEqual([]);
  });

  it('three violations in 30 days: no chat for 7 days, and they can still look after Sam', async () => {
    const g = await bornGroup(3);
    for (let i = 1; i <= 3; i++) {
      const m = await say(g, 1, `BAD ${i}`);
      await report(g, 0, m);
      s.clock.advance(61 * 60_000);
      await knock();
      const view = await chat(g, 1);
      expect(view.cannotSend).toBe(i < config.chat.strikesForChatBan ? null : 'muted');
    }
    const refused = await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[1], body: { kind: 'text', text: 'hi' } });
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe('muted');
    expect((await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[1] })).status).toBe(200);
    const until = new Date((await chat(g, 1)).bannedUntil!).getTime();
    expect(Math.round((until - s.clock.now().getTime()) / 86_400_000)).toBe(config.chat.chatBanDays);
    s.clock.advanceHours(24 * config.chat.chatBanDays + 1);
    expect((await chat(g, 1)).cannotSend).toBe(null);
    // Nobody else was touched.
    expect((await chat(g, 0)).cannotSend).toBe(null);
  });

  it('a serious case is blocked from chat at once and is the only thing that emails the owner about a person', async () => {
    const g = await bornGroup(3);
    await s.db.query(`update public.app_config set value = 'false' where key = 'review_digest'`);
    const fine = await say(g, 2, 'BAD but ordinary');
    await report(g, 0, fine);
    const m = await say(g, 1, 'SERIOUS threat');
    await report(g, 0, m);
    await knock();
    expect((await chat(g, 1)).cannotSend).toBe('muted');
    expect((await chat(g, 2)).cannotSend).toBe(null);
    expect(s.alerts.map((a) => a.subject)).toEqual(['Grumani: a serious report']);
    expect(s.alerts[0]!.body).toContain(g.people[1]);
  });

  it('lists every decision for the owner while the first-week switch is on', async () => {
    const g = await bornGroup(3);
    await report(g, 0, await say(g, 1, 'BAD'));
    await report(g, 0, await say(g, 2, 'fine'));
    await knock();
    const digest = s.alerts.find((a) => a.subject === 'Grumani: what the review decided this hour');
    expect(digest?.body).toContain('VIOLATION: "BAD"');
    expect(digest?.body).toContain('OK: "fine"');
  });

  it('when the AI cannot be asked the reports wait, the owner is alerted, and the next hour picks them up', async () => {
    const g = await bornGroup(3);
    await report(g, 0, await say(g, 1, 'BAD'));
    s.reviewer.down = true;
    await knock();
    expect(texts(await chat(g, 2))).toEqual(['BAD']);
    expect(s.alerts.map((a) => a.subject)).toEqual(['Grumani: the hourly message review failed']);
    expect(await runs()).toEqual([{ ok: false, closed: 0, failed: 1 }]);
    s.reviewer.down = false;
    s.clock.advance(61 * 60_000);
    await knock();
    expect(texts(await chat(g, 2))).toEqual([]);
  });

  it('a reported voice note is opened for the review and hidden when it breaks the rules; its sound is kept with the copy', async () => {
    const g = await bornGroup(3);
    const started = await s.call('POST', `/v1/groups/${g.id}/chat/voice`, { token: g.tokens[1] });
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    s.sounds.add(started.body.path);
    const sent = await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[1], body: { kind: 'voice', path: started.body.path, seconds: 4 } });
    expect(sent.status, JSON.stringify(sent.body)).toBe(200);
    const voice = chatViewSchema.parse(sent.body).messages.find((m) => m.kind === 'voice')!;
    await report(g, 0, voice.id);
    const asked = s.reviewer.asked.length;
    s.reviewer.verdictFor.set(`https://storage.test/play/${started.body.path}`, 'violation');
    await knock();
    expect(s.reviewer.asked[asked]).toMatchObject({ kind: 'voice' });
    expect((await s.db.query<{ verdict: string }>(`select verdict from public.reports`)).rows).toEqual([{ verdict: 'violation' }]);
    expect((await chat(g, 2)).messages.filter((m) => m.kind === 'voice')).toHaveLength(0);
    expect((await chat(g, 1)).messages.find((m) => m.removed)).toMatchObject({ voice: null });
    // The sound stays as long as the report copy, then goes with it.
    s.clock.advanceHours(25);
    await knock();
    expect(s.sounds.has(started.body.path)).toBe(true);
    s.clock.advanceHours(24 * config.chat.reportCopyKeepDays);
    await knock();
    expect(s.sounds.has(started.body.path)).toBe(false);
  });

  it('a person outside the group cannot report in it, and reports cannot be sent in a loop', async () => {
    const g = await bornGroup(3);
    const other = await bornGroup(2, 'Others');
    const m = await say(g, 1, 'hello');
    expect((await s.call('POST', `/v1/groups/${g.id}/chat/report`, { token: other.tokens[0], body: { messageId: m } })).status).toBe(404);
    expect((await s.call('POST', `/v1/groups/${g.id}/report-name`, { token: other.tokens[0], body: { target: 'group_name' } })).status).toBe(404);
    let last = 200;
    for (let i = 0; i <= config.chat.reportsPerMinute; i++) last = (await report(g, 0, m)).status;
    expect(last).toBe(429);
  });
});

describe("the owner's review (how the live server runs: no AI, reports go to his email)", () => {
  beforeEach(() => {
    s.reviewer.off = true;
  });
  const link = (n = 0) => s.mail.sent.at(-1)!.body.match(/https:\/\/grumani\.app\/review\/#([0-9a-f]{64})/g)![n]!.split('#')[1]!;
  const look = (token: string) => s.call('POST', '/v1/review/look', { body: { token } });
  const decide = (token: string, verdict: string) => s.call('POST', '/v1/review/decide', { body: { token, verdict } });

  it('emails each new report once with its own link, and nothing changes in the app until he chooses', async () => {
    const g = await bornGroup(3);
    const bad = await say(g, 1, 'this is BAD');
    const fine = await say(g, 2, 'a rude joke');
    await report(g, 0, bad);
    await report(g, 2, bad);
    await report(g, 0, fine);
    await knock();
    expect(s.reviewer.asked).toEqual([]);
    expect(s.mail.sent).toHaveLength(1);
    expect(s.mail.sent[0]!.subject).toBe('Grumani: 2 reports to look at');
    expect(s.mail.sent[0]!.body).toContain('A message: "this is BAD"');
    expect(s.mail.sent[0]!.body).toContain('A message: "a rude joke"');
    expect(new Set([link(0), link(1)]).size).toBe(2);
    // Not hidden yet: only gone for the people who reported it.
    expect(texts(await chat(g, 1))).toEqual(['this is BAD', 'a rude joke']);
    // The next hours do not email it again; a day later, still undecided, it is sent again with the same link.
    const first = link(0);
    s.clock.advance(61 * 60_000);
    await knock();
    expect(s.mail.sent).toHaveLength(1);
    s.clock.advance(23 * 60 * 60_000);
    await knock();
    expect(s.mail.sent).toHaveLength(2);
    expect(s.mail.sent[1]!.body).toContain(first);
  });

  it('"Remove it" hides the message for everyone and the sender sees the line; "It\'s fine" leaves it; a link is decided once', async () => {
    const g = await bornGroup(3);
    const bad = await say(g, 1, 'this is BAD');
    const fine = await say(g, 1, 'a rude joke');
    await report(g, 0, bad);
    await report(g, 0, fine);
    await knock();
    const body = s.mail.sent[0]!.body;
    const keyOf = (text: string) => body.split('\n\n').find((b) => b.includes(text))!.match(/#([0-9a-f]{64})/)![1]!;
    const seen = await look(keyOf('this is BAD'));
    expect(seen.body).toEqual({ what: 'message', kind: 'text', text: 'this is BAD', pictureUrl: null, soundUrl: null, reports: 1, decided: null });
    expect((await decide(keyOf('this is BAD'), 'violation')).status).toBe(200);
    expect((await decide(keyOf('a rude joke'), 'ok')).status).toBe(200);
    expect(texts(await chat(g, 2))).toEqual(['a rude joke']);
    expect((await chat(g, 1)).messages.find((m) => m.removed)).toMatchObject({ id: bad, mine: true });
    expect((await look(keyOf('this is BAD'))).body.decided).toBe('violation');
    expect((await decide(keyOf('this is BAD'), 'ok')).status).toBe(409);
    expect(texts(await chat(g, 2))).toEqual(['a rude joke']);
    // Decided ones are never emailed again.
    s.clock.advance(25 * 60 * 60_000);
    await knock();
    expect(s.mail.sent).toHaveLength(1);
  });

  it('"Remove it and block" also stops the sender chatting; a wrong or made-up link opens nothing', async () => {
    const g = await bornGroup(3);
    await report(g, 0, await say(g, 1, 'something SERIOUS'));
    await knock();
    expect((await look('f'.repeat(64))).status).toBe(404);
    expect((await decide('f'.repeat(64), 'serious')).status).toBe(404);
    expect((await decide(link(), 'serious')).status).toBe(200);
    expect((await s.call('POST', `/v1/groups/${g.id}/chat`, { token: g.tokens[1], body: { kind: 'text', text: 'hi' } })).status).toBe(409);
  });

  it('a reported name is emailed too, and "Remove it" resets it', async () => {
    const g = await bornGroup(3);
    expect((await s.call('POST', `/v1/groups/${g.id}/report-name`, { token: g.tokens[0], body: { target: 'nickname', userId: g.people[1] } })).status).toBe(200);
    await knock();
    expect(s.mail.sent[0]!.body).toContain(`A nickname: "${NAMES[1]}"`);
    expect((await look(link())).body).toMatchObject({ what: 'nickname', kind: 'name', text: NAMES[1] });
    expect((await decide(link(), 'violation')).status).toBe(200);
    expect((await s.db.query<{ nickname: string }>(`select nickname from public.members where group_id = $1 and user_id = $2`, [g.id, g.people[1]])).rows[0]!.nickname).toBe(config.chat.resetNickname);
  });

  it('when the email cannot be sent the reports wait, the run is marked failed, and the next hour sends them', async () => {
    const g = await bornGroup(3);
    await report(g, 0, await say(g, 1, 'this is BAD'));
    s.mail.down = true;
    await knock();
    expect(s.mail.sent).toHaveLength(0);
    expect((await runs()).at(-1)).toMatchObject({ ok: false, failed: 1 });
    s.mail.down = false;
    s.clock.advance(61 * 60_000);
    await knock();
    expect(s.mail.sent).toHaveLength(1);
  });
});

describe('reporting a name', () => {
  it('a nickname that breaks the rules is reset and that person is asked for a new one; nobody else can rename', async () => {
    const g = await bornGroup(3);
    await s.db.query(`update public.members set nickname = 'BAD name' where group_id = $1 and user_id = $2`, [g.id, g.people[1]]);
    expect((await s.call('POST', `/v1/groups/${g.id}/report-name`, { token: g.tokens[0], body: { target: 'nickname', userId: g.people[1] } })).status).toBe(200);
    expect((await s.call('POST', `/v1/groups/${g.id}/report-name`, { token: g.tokens[1], body: { target: 'nickname', userId: g.people[1] } })).status).toBe(409);
    await knock();
    expect(s.reviewer.asked.at(-1)).toEqual({ kind: 'name', text: 'BAD name', pictureUrl: null, soundUrl: null });
    const detail = await s.call('GET', `/v1/groups/${g.id}`, { token: g.tokens[0] });
    expect(detail.body.members.map((m: { nickname: string }) => m.nickname)).toContain(config.chat.resetNickname);
    const me = await s.call('GET', '/v1/me', { token: g.tokens[1] });
    expect(me.body.notices).toEqual([expect.objectContaining({ kind: 'name_reset', groupId: g.id, what: 'nickname' })]);
    // No strike for a name, and no general renaming.
    expect((await chat(g, 1)).cannotSend).toBe(null);
    expect((await s.call('POST', `/v1/groups/${g.id}/nickname`, { token: g.tokens[0], body: { nickname: 'Boss' } })).status).toBe(409);
    expect((await s.call('POST', `/v1/groups/${g.id}/nickname`, { token: g.tokens[1], body: { nickname: 'mark' } })).body.error.code).toBe('nickname_taken');
    expect((await s.call('POST', `/v1/groups/${g.id}/nickname`, { token: g.tokens[1], body: { nickname: 'Sara 2' } })).status).toBe(200);
    expect((await s.call('POST', `/v1/groups/${g.id}/nickname`, { token: g.tokens[1], body: { nickname: 'Again' } })).status).toBe(409);
  });

  it('a group name that breaks the rules is reset and the creator is asked; the Grumani name goes back to Sam', async () => {
    const g = await bornGroup(3, 'BAD group');
    await s.db.query(`update public.groups set mascot_name = 'BAD mascot' where id = $1`, [g.id]);
    await s.call('POST', `/v1/groups/${g.id}/report-name`, { token: g.tokens[1], body: { target: 'group_name' } });
    await s.call('POST', `/v1/groups/${g.id}/report-name`, { token: g.tokens[1], body: { target: 'grumani_name' } });
    await knock();
    const row = (await s.db.query<{ name: string; mascot_name: string; name_reset: boolean }>(`select name, mascot_name, name_reset from public.groups where id = $1`, [g.id])).rows[0]!;
    expect(row).toEqual({ name: config.chat.resetGroupName, mascot_name: 'Sam', name_reset: true });
    const me = await s.call('GET', '/v1/me', { token: g.tokens[0] });
    expect(me.body.notices).toEqual([expect.objectContaining({ kind: 'name_reset', what: 'group_name' })]);
    expect((await s.call('GET', '/v1/me', { token: g.tokens[1] })).body.notices).toEqual([]);
  });

  it('a name that is fine stays', async () => {
    const g = await bornGroup(3);
    await s.call('POST', `/v1/groups/${g.id}/report-name`, { token: g.tokens[1], body: { target: 'group_name' } });
    await knock();
    expect((await s.db.query<{ name: string }>(`select name from public.groups where id = $1`, [g.id])).rows[0]!.name).toBe('The Lads');
  });
});

describe('Contact us', () => {
  it('sends the message to the support inbox, with the email only if one was given, and forgets both after 30 days', async () => {
    const token = await s.person(id(90));
    expect((await s.call('POST', '/v1/account/contact', { token, body: { message: '  My item is missing  ', email: 'me@example.com' } })).status).toBe(200);
    expect((await s.call('POST', '/v1/account/contact', { token, body: { message: 'No reply needed' } })).status).toBe(200);
    expect(s.mail.sent.map((m) => m.replyTo)).toEqual(['me@example.com', null]);
    expect(s.mail.sent[0]!.body).toContain('My item is missing');
    expect((await s.db.query(`select 1 from public.contact_messages`)).rows).toHaveLength(2);
    s.clock.advanceHours(24 * config.chat.contactEmailKeepDays + 1);
    await knock();
    expect((await s.db.query(`select 1 from public.contact_messages`)).rows).toHaveLength(0);
  });

  it('refuses an empty message and a broken email, says so when mail is down, and cannot be hammered', async () => {
    const token = await s.person(id(91));
    expect((await s.call('POST', '/v1/account/contact', { token, body: { message: '   ' } })).status).toBe(400);
    expect((await s.call('POST', '/v1/account/contact', { token, body: { message: 'hi', email: 'nope' } })).status).toBe(400);
    s.mail.down = true;
    const failed = await s.call('POST', '/v1/account/contact', { token, body: { message: 'hi' } });
    expect(failed.status).toBe(503);
    expect(failed.body.error.message).toBe("We couldn't send that. Your message is still here.");
    s.mail.down = false;
    let last = 200;
    for (let i = 0; i <= config.chat.contactPerDay; i++) last = (await s.call('POST', '/v1/account/contact', { token, body: { message: 'hi' } })).status;
    expect(last).toBe(429);
    expect((await s.call('POST', '/v1/account/contact', { body: { message: 'hi' } })).status).toBe(401);
  });
});
