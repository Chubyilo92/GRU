import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cardOptions, CARD_IDS } from '@grumani/config';
import { buildViewSchema, invitePreviewSchema, meSchema } from '@grumani/api';
import { createTestServer, type TestServer } from './server';

/**
 * M3 "Done when": the four flows on the server, the 8 hour timer on the mocked clock, Finish early, the name vote,
 * the reveal and the promise. Every route runs against the real migrations in an in-memory Postgres.
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

let s: TestServer;
beforeEach(async () => {
  s = await createTestServer('2026-12-17T10:00:00.000Z');
});
afterEach(async () => {
  await s.db.close();
});

async function create(token: string, groupSize = 5) {
  const res = await s.call('POST', '/v1/groups', { token, body: { nickname: 'Mark', groupName: 'The Lads', groupSize, timezone: 'Europe/London' } });
  expect(res.status).toBe(200);
  return res.body as { id: string; inviteCode: string };
}
const build = async (token: string, g: string) => buildViewSchema.parse((await s.call('GET', `/v1/groups/${g}/build`, { token })).body);
const pick = (token: string, g: string, card: string, option: string) => s.call('POST', `/v1/groups/${g}/build/pick`, { token, body: { card, option } });
const post = (token: string, g: string, path: string, body: unknown = {}) => s.call('POST', `/v1/groups/${g}/${path}`, { token, body });
const join = (token: string, code: string, nickname: string) => s.call('POST', '/v1/codes/redeem', { token, body: { code, nickname } });

describe('Flow 2 and 4: creator and invited person in the app', () => {
  it('create, choose the base, pick parts, invite, a friend picks, the vote, Finish early, reveal, promise', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));
    const g = await create(mark, 5);

    // The 8 hours started when the creator pressed Next.
    let v = await build(mark, g.id);
    expect(v.endsAt).toBe('2026-12-17T18:00:00.000Z');
    expect(v.allowance).toBe(3);
    expect(v.state).toBe('building');
    expect(v.name).toBe('Sam');

    expect((await post(mark, g.id, 'build/base', { base: 'f' })).status).toBe(200);
    expect((await pick(mark, g.id, 'hair', 'Long waves')).status).toBe(200);
    expect((await pick(mark, g.id, 'face', 'Deep')).status).toBe(200);
    // Changing your own pick is fine; the last change wins.
    v = buildViewSchema.parse((await pick(mark, g.id, 'face', 'Tan')).body);
    expect(v.cards.find((c) => c.card === 'face')).toMatchObject({ myOption: 'Tan', pickedBy: { nickname: 'Mark', isMe: true } });
    expect(v.myPicks).toBe(2);
    v = buildViewSchema.parse((await post(mark, g.id, 'build/group-type', { type: 'close_friends' })).body);
    expect(v.groupTypeAsked).toBe(true);
    v = buildViewSchema.parse((await post(mark, g.id, 'build/done')).body);
    expect(v.myDone).toBe(true);
    expect((await post(mark, g.id, 'build/suggest', { name: 'Gary' })).status).toBe(200);

    // The invite page, before joining: public, says only what the page shows.
    const preview = invitePreviewSchema.parse((await s.call('GET', `/v1/invites/${g.inviteCode.toLowerCase()}`)).body);
    expect(preview).toMatchObject({ result: 'open', creatorNickname: 'Mark', pickedCount: 2, groupSize: 5, memberCount: 1, base: 'f' });

    expect((await join(sara, g.inviteCode, 'Sara')).body).toMatchObject({ result: 'joined' });
    v = await build(sara, g.id);
    expect(v.allowance).toBe(3);
    // Sara sees who picked, never what.
    expect(v.cards.find((c) => c.card === 'face')).toMatchObject({ myOption: null, pickedBy: { nickname: 'Mark', isMe: false } });
    expect(v.waitingFor).toEqual(['Sara']);
    // Mark cannot finish early while Sara has not picked.
    expect((await build(mark, g.id)).canFinishEarly).toBe(false);
    expect((await post(mark, g.id, 'build/finish')).status).toBe(409);

    // Last come, last served.
    const taken = await pick(sara, g.id, 'hair', 'Bob');
    expect(taken.status).toBe(409);
    expect(taken.body.error.message).toBe('Just taken by Mark');
    s.clock.advance(1000);
    expect((await pick(sara, g.id, 'shoes', 'Boots')).status).toBe(200);
    expect((await build(mark, g.id)).recent[0]).toEqual({ nickname: 'Sara', card: 'shoes' });

    // Names: one vote each; voting again moves it.
    const names = (await build(sara, g.id)).names;
    v = buildViewSchema.parse((await post(sara, g.id, 'build/vote', { suggestionId: names[0]!.id })).body);
    expect(v.names[0]).toMatchObject({ name: 'Gary', votes: 1 });
    expect(v.name).toBe('Gary');

    expect((await build(mark, g.id)).canFinishEarly).toBe(true);
    s.clock.advance(60 * 60 * 1000);
    v = buildViewSchema.parse((await post(mark, g.id, 'build/finish')).body);
    expect(v.state).toBe('born');
    expect(v.name).toBe('Gary');
    expect(v.birth).toMatchObject({ revealSeen: false, promised: false });
    expect(v.birth!.filled).toHaveLength(9);
    expect(v.birth!.look).toMatchObject({ base: 'f', style: 'Long waves', tone: 4, shoes: 'Boots' });
    // Nothing can be picked once he is born.
    expect((await pick(sara, g.id, 'top', 'Hoodie')).status).toBe(409);

    // Reveal, then the promise, once per person.
    v = buildViewSchema.parse((await post(sara, g.id, 'reveal-seen')).body);
    expect(v.birth!.revealSeen).toBe(true);
    v = buildViewSchema.parse((await post(sara, g.id, 'promise')).body);
    expect(v.birth!.promised).toBe(true);
    expect((await build(mark, g.id)).birth!.promised).toBe(false);

    const me = meSchema.parse((await s.call('GET', '/v1/me', { token: mark })).body);
    expect(me.groups[0]!.state).toBe('born');
  });

  it('the allowance is never exceeded and is shared by join order', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 5);
    for (const [card, option] of [['face', 'Deep'], ['eyes', 'Round'], ['nose', 'Wide']] as const) expect((await pick(mark, g.id, card, option)).status).toBe(200);
    const over = await pick(mark, g.id, 'mouth', 'Thin');
    expect(over.status).toBe(409);
    expect(over.body.error.code).toBe('allowance');
    // Joiners: the second also gets 3, the third and later 2 (5 people: the first 2 take up to 3).
    const tokens = [];
    for (let i = 2; i <= 4; i++) {
      const t = await s.person(id(i));
      await join(t, g.inviteCode, `P${i}`);
      tokens.push(t);
    }
    expect((await build(tokens[0]!, g.id)).allowance).toBe(3);
    expect((await build(tokens[1]!, g.id)).allowance).toBe(2);
  });

  it('only options from the catalogue, and only the creator chooses the base', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));
    const g = await create(mark);
    await join(sara, g.inviteCode, 'Sara');
    expect((await pick(mark, g.id, 'top', 'Satin bomber jacket')).status).toBe(400);
    expect((await post(sara, g.id, 'build/base', { base: 'm' })).status).toBe(403);
    expect((await post(sara, g.id, 'build/group-type', { type: 'work' })).status).toBe(403);
  });

  it('the Grumani you just used comes first on Home', async () => {
    const mark = await s.person(id(1));
    const first = await create(mark, 1);
    s.clock.advance(1000);
    const second = await create(mark, 1);
    s.clock.advance(1000);
    await pick(mark, first.id, 'hair', 'Afro');
    const me = meSchema.parse((await s.call('GET', '/v1/me', { token: mark })).body);
    expect(me.groups.map((g) => g.id)).toEqual([first.id, second.id]);
  });

  it('a stranger cannot read or touch the build', async () => {
    const g = await create(await s.person(id(1)));
    const stranger = await s.person(id(9));
    expect((await s.call('GET', `/v1/groups/${g.id}/build`, { token: stranger })).status).toBe(404);
    expect((await pick(stranger, g.id, 'face', 'Deep')).status).toBe(404);
  });
});

describe('the 8 hour timer on the mocked clock', () => {
  it('nothing happens a minute before; at 8 hours he is born and every unpicked card is randomised', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 3);
    await pick(mark, g.id, 'hair', 'Afro');
    await post(mark, g.id, 'build/suggest', { name: 'Big Tony' });

    s.clock.advance(8 * 60 * 60 * 1000 - 60 * 1000);
    expect((await build(mark, g.id)).state).toBe('building');
    s.clock.advance(60 * 1000);
    const v = await build(mark, g.id);
    expect(v.state).toBe('born');
    expect(v.name).toBe('Big Tony');
    expect(v.birth!.filled.map((f) => f.card)).toEqual(CARD_IDS.filter((c) => c !== 'hair'));
    for (const f of v.birth!.filled) expect(cardOptions(f.card, 'm')).toContain(f.option);
    expect(v.birth!.look.style).toBe('Afro');

    // Idempotent: looking again changes nothing.
    const again = await build(mark, g.id);
    expect(again.birth).toEqual(v.birth);
    const born = await s.db.query<{ n: number }>(`select count(*)::int as n from public.events where name = 'Born'`);
    expect(born.rows[0]!.n).toBe(1);
  });

  it('Home (GET /me) settles a group whose 8 hours ran out, even if nobody opened it', async () => {
    const mark = await s.person(id(1));
    await create(mark, 2);
    s.clock.advance(9 * 60 * 60 * 1000);
    const me = meSchema.parse((await s.call('GET', '/v1/me', { token: mark })).body);
    expect(me.groups[0]!.state).toBe('born');
  });

  it('he is born the moment all 12 cards are picked', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 1);
    let v;
    for (const card of CARD_IDS) v = buildViewSchema.parse((await pick(mark, g.id, card, cardOptions(card, 'm')[1]!)).body);
    expect(v!.state).toBe('born');
    expect(v!.birth!.filled).toEqual([]);
    expect(v!.name).toBe('Sam');
  });
});

describe('Flow 1 and 3: on the web', () => {
  it('a web guest joins as a guest, picks, and the seat moves to the app with the personal code', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 2);
    const web = await s.person(id(5));
    const guest = await s.call('POST', '/v1/web/guest', { token: web, body: { botToken: 'human' } });
    expect(guest.status).toBe(200);
    expect((await join(web, g.inviteCode, 'Jon')).body).toMatchObject({ result: 'joined' });
    const state = await s.db.query<{ state: string }>('select state from public.members where user_id = $1', [id(5)]);
    expect(state.rows[0]!.state).toBe('guest');
    expect((await pick(web, g.id, 'nose', 'Wide')).status).toBe(200);

    const phone = await s.person(id(6));
    const merged = await s.call('POST', '/v1/codes/redeem', { token: phone, body: { code: guest.body.personalCode } });
    expect(merged.body).toMatchObject({ result: 'merged', groupIds: [g.id] });
    // The part they built on the web is theirs in the app.
    expect((await build(phone, g.id)).cards.find((c) => c.card === 'nose')).toMatchObject({ myOption: 'Wide', pickedBy: { isMe: true } });
  });

  it('a web creator starts a group as a guest', async () => {
    const web = await s.person(id(5));
    await s.call('POST', '/v1/web/guest', { token: web, body: { botToken: 'human' } });
    const g = await create(web, 4);
    const state = await s.db.query<{ state: string; role: string }>('select state, role from public.members where group_id = $1', [g.id]);
    expect(state.rows[0]).toEqual({ state: 'guest', role: 'creator' });
  });

  it('the invite page knows a born, full, changed or unknown link', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 12);
    expect((await s.call('GET', '/v1/invites/ZZZZZZZZ')).body.result).toBe('not_found');
    expect((await s.call('GET', '/v1/invites/nonsense')).body.result).toBe('not_found');
    s.clock.advance(8 * 60 * 60 * 1000);
    const born = invitePreviewSchema.parse((await s.call('GET', `/v1/invites/${g.inviteCode}`)).body);
    expect(born).toMatchObject({ result: 'born', name: 'Sam', groupName: 'The Lads' });
    await s.call('POST', `/v1/groups/${g.id}/reset-invite`, { token: mark });
    expect((await s.call('GET', `/v1/invites/${g.inviteCode}`)).body.result).toBe('link_changed');
  });

  it('a full group says so on the invite page', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 12);
    for (let i = 2; i <= 12; i++) await join(await s.person(id(i)), g.inviteCode, `P${i}`);
    expect((await s.call('GET', `/v1/invites/${g.inviteCode}`)).body).toMatchObject({ result: 'full', memberCount: 12 });
  });
});

describe('names', () => {
  it('one suggestion each (a second replaces the first); the same name twice is refused; a tie goes to the earliest', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));
    const g = await create(mark);
    await join(sara, g.inviteCode, 'Sara');
    await post(mark, g.id, 'build/suggest', { name: 'Steve' });
    s.clock.advance(1000);
    const dup = await post(sara, g.id, 'build/suggest', { name: 'steve' });
    expect(dup.status).toBe(409);
    await post(sara, g.id, 'build/suggest', { name: 'Gary' });
    await post(sara, g.id, 'build/suggest', { name: 'Big Tony' });
    let v = await build(mark, g.id);
    expect(v.names.map((n) => n.name)).toEqual(['Steve', 'Big Tony']);
    const [steve, tony] = v.names;
    await post(mark, g.id, 'build/vote', { suggestionId: tony!.id });
    await post(sara, g.id, 'build/vote', { suggestionId: steve!.id });
    v = await build(mark, g.id);
    expect(v.name).toBe('Steve');
    expect((await post(mark, g.id, 'build/suggest', { name: 'x'.repeat(21) })).status).toBe(400);
  });
});

describe('the web page may call the API from the browser (CORS)', () => {
  it('answers the preflight for grumani.app only, and marks answers for it', async () => {
    const { handle } = await import('../supabase/functions/api/handler');
    const pre = await handle(new Request('https://x.supabase.co/api/v1/invites/ABCDEFGH', { method: 'OPTIONS', headers: { origin: 'https://grumani.app' } }), () => s.clock.now(), s.deps);
    expect(pre.status).toBe(204);
    expect(pre.headers.get('access-control-allow-origin')).toBe('https://grumani.app');
    const evil = await handle(new Request('https://x.supabase.co/api/v1/invites/ABCDEFGH', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } }), () => s.clock.now(), s.deps);
    expect(evil.status).toBe(403);
    const get = await handle(new Request('https://x.supabase.co/api/v1/invites/ABCDEFGH', { headers: { origin: 'https://grumani.app' } }), () => s.clock.now(), s.deps);
    expect(get.headers.get('access-control-allow-origin')).toBe('https://grumani.app');
  });
});

describe('edge cases (owner, 18 Dec): the same thing twice, at once, too late or too soon', () => {
  const noPronoun = (m: string) => expect(m).not.toMatch(/\b(he|his|him|she|her)\b/i);

  it('the same pick sent twice counts once; Done twice keeps the first time', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 5);
    expect((await pick(mark, g.id, 'hair', 'Afro')).status).toBe(200);
    const again = buildViewSchema.parse((await pick(mark, g.id, 'hair', 'Afro')).body);
    expect(again.myPicks).toBe(1);
    expect(again.pickedCount).toBe(1);
    await post(mark, g.id, 'build/done');
    const first = (await s.db.query<{ t: string }>('select build_done_at::text as t from public.members where user_id = $1', [id(1)])).rows[0]!.t;
    s.clock.advance(60_000);
    expect((await post(mark, g.id, 'build/done')).status).toBe(200);
    const second = (await s.db.query<{ t: string }>('select build_done_at::text as t from public.members where user_id = $1', [id(1)])).rows[0]!.t;
    expect(second).toBe(first);
  });

  it('two people tap the same part at the same moment: one gets it, the other is told who did', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));
    const g = await create(mark, 5);
    await join(sara, g.inviteCode, 'Sara');
    const [a, b] = await Promise.all([pick(mark, g.id, 'top', 'Hoodie'), pick(sara, g.id, 'top', 'White tee')]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const loser = a.status === 409 ? a : b;
    expect(loser.body.error.message).toMatch(/^Just taken by (Mark|Sara)$/);
    const v = await build(mark, g.id);
    expect(v.pickedCount).toBe(1);
  });

  it('Finish early pressed twice (or on two phones) makes one birth', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 1);
    await pick(mark, g.id, 'hair', 'Afro');
    await post(mark, g.id, 'build/done');
    const [a, b] = await Promise.all([post(mark, g.id, 'build/finish'), post(mark, g.id, 'build/finish')]);
    expect([a.status, b.status]).toEqual([200, 200]);
    const born = await s.db.query<{ n: number }>(`select count(*)::int as n from public.events where name = 'Born'`);
    expect(born.rows[0]!.n).toBe(1);
    expect(buildViewSchema.parse(a.body).birth).toEqual(buildViewSchema.parse(b.body).birth);
  });

  it('only the creator can finish early or set the group type', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));
    const g = await create(mark, 2);
    await join(sara, g.inviteCode, 'Sara');
    await pick(mark, g.id, 'hair', 'Afro');
    await pick(sara, g.id, 'top', 'Hoodie');
    await post(mark, g.id, 'build/done');
    await post(sara, g.id, 'build/done');
    expect((await post(sara, g.id, 'build/finish')).status).toBe(409);
    expect((await post(sara, g.id, 'build/group-type', { type: 'work' })).status).toBe(403);
    expect((await build(mark, g.id)).state).toBe('building');
  });

  it('too late: a pick, a name, a vote or a new body after birth are refused, in words with no he or she', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 3);
    await post(mark, g.id, 'build/suggest', { name: 'Gary' });
    const gary = (await build(mark, g.id)).names[0]!;
    // The 8 hours end while the person is still on a part: the very next tap is too late.
    s.clock.advance(8 * 60 * 60 * 1000);
    for (const res of [
      await pick(mark, g.id, 'hair', 'Afro'),
      await post(mark, g.id, 'build/suggest', { name: 'Tony' }),
      await post(mark, g.id, 'build/vote', { suggestionId: gary.id }),
      await post(mark, g.id, 'build/base', { base: 'f' }),
    ]) {
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('born');
      noPronoun(res.body.error.message);
    }
    const v = await build(mark, g.id);
    expect(v.state).toBe('born');
    expect(v.name).toBe('Gary');
    expect(v.base).toBe('m');
  });

  it('too soon: the promise before birth is refused (no he or she); the reveal before birth changes nothing', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 3);
    const p = await post(mark, g.id, 'promise');
    expect(p.status).toBe(409);
    noPronoun(p.body.error.message);
    const r = buildViewSchema.parse((await post(mark, g.id, 'reveal-seen')).body);
    expect(r.state).toBe('building');
    expect(r.birth).toBeNull();
  });

  it('the reveal and the promise sent twice keep the first time', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 1);
    await pick(mark, g.id, 'hair', 'Afro');
    await post(mark, g.id, 'build/done');
    await post(mark, g.id, 'build/finish');
    await post(mark, g.id, 'promise');
    const first = (await s.db.query<{ t: string }>('select promised_at::text as t from public.members where user_id = $1', [id(1)])).rows[0]!.t;
    s.clock.advance(60_000);
    expect((await post(mark, g.id, 'promise')).status).toBe(200);
    expect((await post(mark, g.id, 'reveal-seen')).status).toBe(200);
    const second = (await s.db.query<{ t: string }>('select promised_at::text as t from public.members where user_id = $1', [id(1)])).rows[0]!.t;
    expect(second).toBe(first);
  });

  it('a vote for a name that does not exist, or belongs to another group, is refused', async () => {
    const mark = await s.person(id(1));
    const tom = await s.person(id(3));
    const g = await create(mark, 3);
    const other = await create(tom, 3);
    await post(tom, other.id, 'build/suggest', { name: 'Tony' });
    const tony = (await build(tom, other.id)).names[0]!;
    expect((await post(mark, g.id, 'build/vote', { suggestionId: tony.id })).status).toBe(404);
    expect((await post(mark, g.id, 'build/vote', { suggestionId: '999999' })).status).toBe(404);
    expect((await post(mark, g.id, 'build/vote', { suggestionId: 'abc' })).status).toBe(404);
  });

  it('a name that is only spaces, or too long, is refused; the same name in different capitals is the same name', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));
    const g = await create(mark, 3);
    await join(sara, g.inviteCode, 'Sara');
    expect((await post(mark, g.id, 'build/suggest', { name: '   ' })).status).toBe(400);
    expect((await post(mark, g.id, 'build/suggest', { name: 'x'.repeat(40) })).status).toBe(400);
    expect((await post(mark, g.id, 'build/suggest', { name: 'Gary' })).status).toBe(200);
    expect((await post(sara, g.id, 'build/suggest', { name: 'GARY' })).status).toBe(409);
  });

  it('a part from the other body list is refused after the creator changes the body, and a hairstyle that no longer fits goes back to the pile', async () => {
    const mark = await s.person(id(1));
    const g = await create(mark, 3);
    await post(mark, g.id, 'build/base', { base: 'm' });
    const boyOnly = cardOptions('hair', 'm').find((h) => !cardOptions('hair', 'f').includes(h))!;
    await pick(mark, g.id, 'hair', boyOnly);
    const v = buildViewSchema.parse((await post(mark, g.id, 'build/base', { base: 'f' })).body);
    expect(v.cards.find((c) => c.card === 'hair')!.pickedBy).toBeNull();
    expect((await pick(mark, g.id, 'hair', boyOnly)).status).toBe(400);
  });
});

describe('groups made before M3 (owner, 18 Dec: "it just built it")', () => {
  it('the one-off fix gives a pre-M3 group, already born by itself, a fresh build with 8 new hours; groups with a timer are untouched', async () => {
    const { readFileSync } = await import('node:fs');
    const mark = await s.person(id(1));
    const old = await create(mark, 3);
    const fresh = await create(mark, 3);
    await pick(mark, fresh.id, 'hair', 'Afro');
    // As it was live: made yesterday with no timer, then born at once by the first look after the deploy.
    await s.db.query(`update public.groups set build_ends_at = null, created_at = '2026-12-16T10:00:00Z' where id = $1`, [old.id]);
    let v = await build(mark, old.id);
    expect(v.state).toBe('born');
    await post(mark, old.id, 'promise');

    await s.db.exec(readFileSync('backend/supabase/migrations/20261218000001_rebuild_pre_m3_groups.sql', 'utf8'));

    v = await build(mark, old.id);
    expect(v.state).toBe('building');
    expect(v.base).toBeNull();
    expect(v.pickedCount).toBe(0);
    expect(v.myDone).toBe(false);
    expect(v.birth).toBeNull();
    expect(new Date(v.endsAt).getTime()).toBeGreaterThan(Date.now() + 7 * 60 * 60 * 1000);
    const me = meSchema.parse((await s.call('GET', '/v1/me', { token: mark })).body);
    expect(me.groups.find((g) => g.id === old.id)).toMatchObject({ state: 'building' });
    expect(me.groups.find((g) => g.id === old.id)!.pendingReveal).toBeFalsy();
    // A group made since M3 keeps its pick.
    expect((await build(mark, fresh.id)).pickedCount).toBe(1);
  });
});
