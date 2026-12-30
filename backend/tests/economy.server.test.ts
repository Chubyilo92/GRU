import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { careViewSchema, shopViewSchema, walletViewSchema, type CareView, type ShopView, type WalletView } from '@grumani/api';
import type { Outfit, Worn } from '@grumani/config';
import { readSubscriber } from '../supabase/functions/api/revenuecat';
import { FAKE_WEBHOOK_SECRET } from './fakeStore';
import { shopItem } from '@grumani/config';
import { todaysColours } from '@grumani/core';
import type * as Economy from '../supabase/functions/_shared/economy.ts';
import { asPerson, migrationsDir } from './harness';
import { createTestServer, type TestServer } from './server';

/**
 * M5 "Done when" on the server: the ledger cannot be edited, the caps and splits match GRUMANI section 7, and buying,
 * voting, chipping in, dressing him, decorating, Grumani+ and the £1.99 items work against a pretend store. Real server
 * code against the real migrations (in-memory Postgres), on the mocked clock.
 */
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
// Most tests here buy a given colour on any day; only the "one colour a day" tests look at which one is out.
const rules = vi.hoisted(() => ({ anyColour: true }));
vi.mock('../supabase/functions/_shared/economy.ts', async (load) => {
  const real = await load<typeof Economy>();
  return { ...real, colourIsOut: (...a: Parameters<typeof real.colourIsOut>) => rules.anyColour || real.colourIsOut(...a) };
});
const NAMES = ['Mark', 'Sara', 'Jon', 'Luke', 'Ana', 'Ben'];
const w = (item: string, colour = 0): Worn => ({ item, colour });

let s: TestServer;
let next = 1;
beforeEach(async () => {
  rules.anyColour = true;
  s = await createTestServer('2026-12-16T08:00:00.000Z'); // a Wednesday
  next = 1;
});
afterEach(async () => {
  await s.db.close();
});

interface Group {
  id: string;
  tokens: string[];
  people: string[];
}
async function bornGroup(size: number, by?: string): Promise<Group> {
  const people = Array.from({ length: size }, (_, i) => (i === 0 && by ? by : id(next++)));
  const tokens: string[] = [];
  for (const p of people) tokens.push(await s.person(p));
  const created = await s.call('POST', '/v1/groups', { token: tokens[0], body: { nickname: NAMES[0], groupName: 'The Lads', groupSize: size, timezone: 'Europe/London' } });
  expect(created.status).toBe(200);
  for (let i = 1; i < size; i++) {
    s.clock.advance(1000);
    expect((await s.call('POST', '/v1/codes/redeem', { token: tokens[i], body: { code: created.body.inviteCode, nickname: NAMES[i] } })).body.result).toBe('joined');
  }
  s.clock.advanceHours(8);
  s.clock.advance(60_000);
  // The first look after the 8 hours is his birth.
  expect((await s.call('GET', '/v1/me', { token: tokens[0] })).status).toBe(200);
  const g = { id: created.body.id, tokens, people };
  await care(g);
  return g;
}
async function care(g: Group, who = 0): Promise<CareView> {
  const r = await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[who] });
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  return careViewSchema.parse(r.body);
}
async function shop(g: Group, who = 0): Promise<ShopView> {
  const r = await s.call('GET', `/v1/groups/${g.id}/shop`, { token: g.tokens[who] });
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  return shopViewSchema.parse(r.body);
}
const post = (g: Group, who: number, path: string, body?: unknown) => s.call('POST', `/v1/groups/${g.id}/shop/${path}`, { token: g.tokens[who], body });
const wallet = async (g: Group, who = 0): Promise<WalletView> => walletViewSchema.parse((await s.call('GET', `/v1/groups/${g.id}/wallet`, { token: g.tokens[who] })).body);
const points = async (g: Group, who = 0) => (await wallet(g, who)).points;

/** Day 7 reached: the shop is open. Points are put in through the ledger, the only way there is. */
async function openShop(g: Group, give: Record<number, number> = {}, pot = 0): Promise<void> {
  await s.db.query('update public.groups set sam_day = 7, best_day = 7 where id = $1', [g.id]);
  let n = 0;
  const gift = async (column: string, key: string, amount: number) => {
    await s.db.query(`insert into public.wallets (kind, ${column}) values ($1, $2) on conflict (${column}) do nothing`, [column === 'user_id' ? 'personal' : 'pot', key]);
    await s.db.query(`insert into public.ledger (wallet_id, kind, points, ref, at) select id, 'dev_gift', $2, $3, now() from public.wallets where ${column} = $1`, [key, amount, `t${++n}${key}`]);
  };
  for (const [who, amount] of Object.entries(give)) await gift('user_id', g.people[Number(who)]!, amount);
  if (pot) await gift('group_id', g.id, pot);
}
/** Every wallet is exactly the sum of its ledger rows, whatever has happened. */
async function booksBalance(): Promise<void> {
  const off = await s.db.query(`select w.id from public.wallets w left join public.ledger l on l.wallet_id = w.id group by w.id having w.points <> coalesce(sum(l.points), 0) or w.lifetime <> coalesce(sum(l.lifetime), 0)`);
  expect(off.rows).toEqual([]);
}
const webhook = (event: Record<string, unknown>, auth = FAKE_WEBHOOK_SECRET) => s.call('POST', '/v1/store/revenuecat', { body: { api_version: '1.0', event }, headers: { authorization: auth } });
const sync = (g: Group, who = 0) => s.call('POST', '/v1/account/store-sync', { token: g.tokens[who] });
const has = (v: ShopView, item: string, colour = 0) => v.owned.find((o) => o.item === item && o.colour === colour);
const doOwnJob = async (g: Group, who: number) => {
  const mine = (await care(g, who)).jobs.find((j) => j.isMine && j.state === 'assigned')!;
  const r = await s.call('POST', `/v1/groups/${g.id}/care/job`, { token: g.tokens[who], body: { kind: mine.kind } });
  expect(r.status, JSON.stringify(r.body)).toBe(200);
};

describe('the ledger cannot be edited', () => {
  it('no row can be changed, deleted or emptied, not even by the server itself', async () => {
    const g = await bornGroup(3);
    await openShop(g, { 0: 100 });
    for (const sql of ['update public.ledger set points = 9999', 'delete from public.ledger', 'truncate public.ledger cascade']) await expect(s.db.query(sql), sql).rejects.toThrow(/append only/);
    expect(await points(g)).toBe(100);
  });

  it('a wallet only moves through the ledger, starts empty and never goes below zero', async () => {
    const g = await bornGroup(3);
    await openShop(g, { 0: 100 });
    await expect(s.db.query('update public.wallets set points = 5000')).rejects.toThrow(/through the ledger/);
    await expect(s.db.query('update public.wallets set lifetime = 5000')).rejects.toThrow(/through the ledger/);
    await expect(s.db.query(`insert into public.wallets (kind, points) values ('personal', 50)`)).rejects.toThrow(/starts empty/);
    await expect(s.db.query(`insert into public.ledger (wallet_id, kind, points, ref, at) select id, 'purchase', -101, 'x', now() from public.wallets where user_id = $1`, [g.people[0]])).rejects.toThrow();
    expect(await points(g)).toBe(100);
    await booksBalance();
  });

  it('phones can neither read nor write any of the economy\'s tables', async () => {
    const g = await bornGroup(1);
    for (const table of ['wallets', 'ledger', 'owned_items', 'outfit_changes', 'spend_votes', 'spend_ballots', 'chip_ins', 'premium_intents', 'purchases', 'entitlements', 'plus_takes'])
      await expect(asPerson(s.db, g.people[0]!, () => s.db.query(`select * from public.${table}`)), table).rejects.toThrow(/permission denied/);
  });
});

describe('caps and splits (GRUMANI 7)', () => {
  it('a job: 10 to the doer and 3 on top to the pot; a perfect one 15 and 5; a caress 5 and nothing to the pot', async () => {
    const g = await bornGroup(5);
    await doOwnJob(g, 1);
    expect((await wallet(g, 1)).today).toBe(10);
    expect((await care(g)).pot).toBe(3);
    const v = await care(g);
    const gym = v.jobs.find((j) => j.kind === 'gym')!;
    if (gym.state === 'assigned') {
      const who = g.people.indexOf(gym.assignedTo!);
      await s.call('POST', `/v1/groups/${g.id}/care/job`, { token: g.tokens[who], body: { kind: 'gym', score: { got: 8, of: 8 } } });
      expect((await wallet(g, who)).today).toBe(15);
      expect((await care(g)).pot).toBe(8);
    }
    const before = (await care(g)).pot;
    await s.call('POST', `/v1/groups/${g.id}/care/caress`, { token: g.tokens[1] });
    expect((await wallet(g, 1)).today).toBe(15);
    expect((await care(g)).pot).toBe(before);
    await booksBalance();
    // The wallet sheet says which job each line was for; a caress has none.
    const lines = (await Promise.all(g.people.map((_, who) => wallet(g, who)))).flatMap((w) => w.movements);
    for (const m of lines) expect(m.job === null, JSON.stringify(m)).toBe(!['job', 'perfect_job'].includes(m.kind));
    expect(lines.some((m) => m.kind === 'perfect_job') && lines.some((m) => m.kind === 'caress')).toBe(true);
  });

  it('the first job of a group of 3 pays its creator 200, once, outside the daily cap; a group of 2 never does', async () => {
    const three = await bornGroup(3);
    await doOwnJob(three, 1);
    expect(await wallet(three, 0)).toMatchObject({ points: 200, lifetime: 200, today: 0 });
    await doOwnJob(three, 2);
    expect(await points(three, 0)).toBe(200);
    const two = await bornGroup(2);
    await doOwnJob(two, 1);
    expect(await points(two, 0)).toBe(0);
    await booksBalance();
  });

  it('at most 100 a day in the person\'s own time zone; the pot still gets its share after that', async () => {
    const g = await bornGroup(5);
    await openShop(g);
    // 95 already earned today.
    await s.db.query(`insert into public.wallets (kind, user_id) values ('personal', $1) on conflict do nothing`, [g.people[1]]);
    await s.db.query(`insert into public.ledger (wallet_id, kind, points, lifetime, ref, cap_day, at) select id, 'job', 95, 95, 'earlier', '2026-12-16', now() from public.wallets where user_id = $1`, [g.people[1]]);
    await doOwnJob(g, 1);
    expect(await wallet(g, 1)).toMatchObject({ points: 100, today: 100, dailyMax: 100 });
    expect((await care(g, 1)).wallet.capReached).toBe(true);
    expect((await care(g, 1)).me.earnedToday).toBe(5);
    expect((await care(g)).pot).toBe(3);
    await s.call('POST', `/v1/groups/${g.id}/care/caress`, { token: g.tokens[1] });
    expect(await points(g, 1)).toBe(100);
    // Their phone is in Tokyo: a new day has already begun there (it is past 4am on the 17th).
    s.clock.set(new Date('2026-12-16T20:30:00Z').getTime());
    await s.call('GET', '/v1/me', { token: g.tokens[1], headers: { 'x-timezone': 'Asia/Tokyo' } });
    expect((await wallet(g, 1)).today).toBe(0);
  });

  it('points earned in one group are spent in another', async () => {
    const a = await bornGroup(3);
    const b = await bornGroup(1, a.people[0]);
    await openShop(a, { 0: 60 });
    await openShop(b);
    const r = await post(b, 0, 'buy', w('cap'));
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(has(r.body, 'cap')).toBeTruthy();
    expect(has(await shop(a), 'cap')).toBeUndefined();
    expect(await points(a)).toBe(10);
  });
});

describe('the shop', () => {
  it('opens on day 7 and stays open if he slips back; before that nothing can be bought or changed', async () => {
    const g = await bornGroup(3);
    expect((await shop(g)).open).toBe(false);
    for (const [path, body] of [['buy', w('cap')], ['ask', w('cap')], ['premium', w('gold-crown')], ['take', w('gold-crown')], ['place', { spot: 'corner', piece: null }]] as const)
      expect((await post(g, 0, path, body)).body.error?.code, path).toBe('shop_closed');
    await openShop(g, { 0: 100 });
    await s.db.query('update public.groups set sam_day = 5 where id = $1', [g.id]);
    expect((await shop(g)).open).toBe(true);
    expect((await post(g, 0, 'buy', w('cap'))).status).toBe(200);
  });

  it('buying takes the price, names the buyer, never dresses him; a second colour costs 30%', async () => {
    const g = await bornGroup(3);
    await openShop(g, { 1: 200 });
    const v = shopViewSchema.parse((await post(g, 1, 'buy', w('hoodie'))).body);
    expect(v.points).toBe(50);
    expect(has(v, 'hoodie')).toEqual({ item: 'hoodie', colour: 0, by: 'member', nickname: 'Sara', locked: false });
    expect(v.outfit.top.item).not.toBe('hoodie');
    expect((await post(g, 1, 'buy', w('hoodie', 1))).body.points).toBe(5);
    expect((await post(g, 1, 'buy', w('hoodie', 1))).body.error.code).toBe('already_his');
    expect((await post(g, 1, 'buy', w('cap'))).body.error).toMatchObject({ code: 'not_enough', message: 'Need 45 more' });
    expect(await wallet(g, 1)).toMatchObject({ points: 5, movements: [{ kind: 'purchase', points: -45, item: 'Hoodie' }, { kind: 'purchase', points: -150, item: 'Hoodie' }, { kind: 'dev_gift' }] });
    await booksBalance();
  });

  it('spending never lowers lifetime points, so it never costs a place on the leaderboard', async () => {
    const g = await bornGroup(3);
    await doOwnJob(g, 1);
    await openShop(g);
    const before = (await s.call('POST', `/v1/groups/${g.id}/leaderboard`, { token: g.tokens[1] })).body;
    expect(before.rows.map((r: { nickname: string; lifetime: number }) => [r.nickname, r.lifetime])).toEqual([['Mark', 200], ['Sara', 10], ['Jon', 0]]);
    await post(g, 0, 'buy', w('cap'));
    expect((await s.call('POST', `/v1/groups/${g.id}/leaderboard`, { token: g.tokens[1] })).body).toEqual(before);
    expect(await wallet(g, 0)).toMatchObject({ points: 150, lifetime: 200 });
  });

  it('the leaderboard says who is away (owner, 29 and 30 Dec)', async () => {
    const g = await bornGroup(3);
    await s.db.query(`update public.members set state = 'away' where group_id = $1 and user_id = $2`, [g.id, g.people[2]]);
    const rows = ((await s.call('POST', `/v1/groups/${g.id}/leaderboard`, { token: g.tokens[1] })).body as { rows: { userId: string; away: boolean }[] }).rows;
    expect(rows.map((r) => [r.userId === g.people[2], r.away])).toEqual(rows.map((r) => [r.userId === g.people[2], r.userId === g.people[2]]));
    expect(rows.filter((r) => r.away)).toHaveLength(1);
  });

  it('the trophy gets a dot when #1 changes, until it is opened', async () => {
    const g = await bornGroup(3);
    await doOwnJob(g, 1);
    await s.call('POST', `/v1/groups/${g.id}/leaderboard`, { token: g.tokens[1] });
    expect((await care(g, 1)).newLeader).toBe(false);
    await s.db.query(`insert into public.ledger (wallet_id, kind, points, lifetime, ref, at) select id, 'job', 500, 500, 'big', now() from public.wallets where user_id = $1`, [g.people[1]]);
    expect((await care(g, 1)).newLeader).toBe(true);
    await s.call('POST', `/v1/groups/${g.id}/leaderboard`, { token: g.tokens[1] });
    expect((await care(g, 1)).newLeader).toBe(false);
  });

  it('items stay with Sam when the buyer leaves, and when they delete their account (their name goes)', async () => {
    const g = await bornGroup(3);
    await openShop(g, { 1: 50, 2: 50 });
    await post(g, 1, 'buy', w('cap'));
    await post(g, 2, 'buy', w('beanie'));
    await s.call('POST', `/v1/groups/${g.id}/leave`, { token: g.tokens[1] });
    expect((await s.call('POST', '/v1/account/delete', { token: g.tokens[2] })).status).toBe(200);
    const v = await shop(g);
    expect(has(v, 'cap')).toMatchObject({ by: 'member', nickname: 'Sara', locked: false });
    expect(has(v, 'beanie')).toMatchObject({ by: 'member', nickname: null, locked: false });
    await booksBalance();
  });

  it('nonsense and strangers are refused, never a crash', async () => {
    const g = await bornGroup(2);
    await openShop(g, { 0: 500 });
    expect((await post(g, 0, 'buy', w('spaceship'))).status).toBe(404);
    expect((await post(g, 0, 'buy', w('cap', 9))).status).toBe(404);
    expect((await post(g, 0, 'buy', { item: 'cap', colour: -1 })).status).toBe(400);
    expect((await post(g, 0, 'buy', w('gold-crown'))).body.error.code).toBe('premium');
    expect((await post(g, 0, 'premium', w('cap'))).body.error.code).toBe('not_premium');
    const stranger = await s.person(id(900));
    for (const path of ['shop', 'wallet']) expect((await s.call('GET', `/v1/groups/${g.id}/${path}`, { token: stranger })).status).toBe(404);
    expect((await s.call('POST', `/v1/groups/${g.id}/shop/buy`, { token: stranger, body: w('cap') })).status).toBe(404);
    expect((await s.call('POST', `/v1/groups/${g.id}/leaderboard`, { token: stranger })).status).toBe(404);
  });

  it('the same buy pressed five times at once is paid for once', async () => {
    const g = await bornGroup(2);
    await openShop(g, { 0: 500 });
    const all = await Promise.all(Array.from({ length: 5 }, () => post(g, 0, 'buy', w('cap'))));
    expect(all.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await points(g)).toBe(450);
  });
});

describe('asking the group (spending votes) and chipping in', () => {
  it('asking is one yes and holds the price; the majority buys it from the pot, "Bought by the group"', async () => {
    const g = await bornGroup(5);
    await openShop(g, { 0: 1000 }, 820);
    const asked = shopViewSchema.parse((await post(g, 0, 'ask', w('denim-jacket'))).body);
    expect(asked.pot).toEqual({ points: 820, onHold: 400 });
    expect(asked.vote).toMatchObject({ state: 'open', price: 400, yes: 1, no: 0, voters: 5, myVote: true, askedBy: 'Mark', potPays: 400 });
    expect(asked.points).toBe(1000);
    const voteId = asked.vote!.id;
    expect((await post(g, 1, 'vote', { voteId, yes: true })).body.vote.state).toBe('open');
    // One vote each: Sara's second press changes nothing.
    expect((await post(g, 1, 'vote', { voteId, yes: false })).body.vote).toMatchObject({ yes: 2, no: 0 });
    const done = shopViewSchema.parse((await post(g, 2, 'vote', { voteId, yes: true })).body);
    expect(done.vote!.state).toBe('passed');
    expect(done.pot).toEqual({ points: 420, onHold: 0 });
    expect(has(done, 'denim-jacket')).toEqual({ item: 'denim-jacket', colour: 0, by: 'group', nickname: null, locked: false });
    expect((await post(g, 3, 'vote', { voteId, yes: true })).body.error.code).toBe('vote_closed');
    await booksBalance();
  });

  it('one open vote per group; a different Grumani has its own', async () => {
    const g = await bornGroup(3);
    await openShop(g, {}, 800);
    expect((await post(g, 0, 'ask', w('cap'))).status).toBe(200);
    expect((await post(g, 1, 'ask', w('beanie'))).body.error.code).toBe('vote_running');
    expect((await post(g, 0, 'ask', w('gold-crown'))).body.error.code).toBe('vote_running');
  });

  it('a tie means no buy and the hold is released', async () => {
    const g = await bornGroup(4);
    await openShop(g, {}, 100);
    const voteId = (await post(g, 0, 'ask', w('cap'))).body.vote.id;
    await post(g, 1, 'vote', { voteId, yes: true });
    await post(g, 2, 'vote', { voteId, yes: false });
    const v = (await post(g, 3, 'vote', { voteId, yes: false })).body;
    expect(v.vote.state).toBe('tie');
    expect(v.pot).toEqual({ points: 100, onHold: 0 });
    expect(has(v, 'cap')).toBeUndefined();
  });

  it('closes after 8 hours by itself, even with nobody looking, and gone from the chat after 24', async () => {
    const g = await bornGroup(5);
    await openShop(g, { 0: 40 }, 20);
    const asked = (await post(g, 0, 'ask', { ...w('cap'), chipIn: 30 })).body;
    expect(asked.points).toBe(10);
    s.clock.advanceHours(8);
    s.clock.advance(-1000);
    expect((await shop(g)).vote!.state).toBe('open');
    s.clock.advance(1000);
    const secret = (await s.db.query<{ value: string }>(`select value from public.server_settings where key = 'cron_secret'`)).rows[0]!.value;
    expect((await s.call('POST', '/v1/jobs/close-days', { headers: { 'x-cron-secret': secret } })).status).toBe(200);
    expect((await s.db.query<{ state: string }>('select state from public.spend_votes')).rows).toEqual([{ state: 'failed' }]);
    expect(await points(g)).toBe(40);
    expect((await shop(g)).vote).toMatchObject({ state: 'failed', myChipIn: 30 });
    s.clock.advanceHours(16);
    expect((await shop(g)).vote).toBeNull();
    await booksBalance();
  });

  it('a short pot: the asker chips in at least the difference; others add theirs and the pot pays less', async () => {
    const g = await bornGroup(3);
    await openShop(g, { 0: 200, 1: 60 }, 280);
    expect((await post(g, 0, 'ask', w('denim-jacket'))).body.error).toMatchObject({ code: 'pot_short', message: 'Need 120 more' });
    const asked = (await post(g, 0, 'ask', { ...w('denim-jacket'), chipIn: 120 })).body;
    expect(asked).toMatchObject({ points: 80, pot: { points: 280, onHold: 280 }, vote: { potPays: 280, stillNeeded: 280, chipIns: [{ nickname: 'Mark', points: 120 }] } });
    const voteId = asked.vote.id;
    expect((await post(g, 1, 'chip-in', { voteId, points: 100 })).body.error.code).toBe('not_enough');
    const more = (await post(g, 1, 'chip-in', { voteId, points: 50 })).body;
    expect(more).toMatchObject({ points: 10, pot: { onHold: 230 }, vote: { potPays: 230, chipIns: [{ nickname: 'Mark', points: 120 }, { nickname: 'Sara', points: 50 }] } });
    expect((await post(g, 0, 'chip-in', { voteId, points: 80 })).body.vote.chipIns[0]).toEqual({ nickname: 'Mark', points: 200 });
    const won = (await post(g, 2, 'vote', { voteId, yes: true })).body;
    expect(won).toMatchObject({ pot: { points: 130, onHold: 0 }, vote: { state: 'passed' } });
    expect(has(won, 'denim-jacket')!.by).toBe('group');
    expect([await points(g, 0), await points(g, 1)]).toEqual([0, 10]);
    await booksBalance();
  });

  it('a failed vote sends every chip-in back to its owner; chipping in never touches the cap or lifetime points', async () => {
    const g = await bornGroup(3);
    await openShop(g, { 0: 100, 1: 100 }, 10);
    const voteId = (await post(g, 0, 'ask', { ...w('cap'), chipIn: 40 })).body.vote.id;
    await post(g, 1, 'chip-in', { voteId, points: 10 });
    expect((await post(g, 1, 'chip-in', { voteId, points: 1 })).body.error.code).toBe('too_much');
    await post(g, 1, 'vote', { voteId, yes: false });
    await post(g, 2, 'vote', { voteId, yes: false });
    expect(await wallet(g, 0)).toMatchObject({ points: 100, lifetime: 0, today: 0, pot: { points: 10, onHold: 0 } });
    expect(await points(g, 1)).toBe(100);
    await booksBalance();
  });

  it('someone buys the same thing with their own points meanwhile: the vote ends and chip-ins go back', async () => {
    const g = await bornGroup(3);
    await openShop(g, { 0: 100, 1: 100 }, 20);
    await post(g, 0, 'ask', { ...w('cap'), chipIn: 30 });
    const v = (await post(g, 1, 'buy', w('cap'))).body;
    expect(v.vote.state).toBe('cancelled');
    expect(has(v, 'cap')!.nickname).toBe('Sara');
    expect([await points(g, 0), await points(g, 1)]).toEqual([100, 50]);
  });

  it('the group is deleted while a vote is open: nobody loses what they chipped in', async () => {
    const g = await bornGroup(3);
    const other = await bornGroup(1, g.people[1]);
    await openShop(g, { 0: 100, 1: 100 }, 0);
    const voteId = (await post(g, 0, 'ask', { ...w('hoodie'), chipIn: 0 })).body.error;
    expect(voteId.code).toBe('pot_short');
    const ok = (await post(g, 0, 'ask', { ...w('cap'), chipIn: 50 })).body.vote;
    expect(ok.state).toBe('open');
    expect((await s.call('POST', `/v1/groups/${g.id}/delete`, { token: g.tokens[0], body: { confirmName: 'The Lads' } })).status).toBe(200);
    expect((await s.call('GET', '/v1/me', { token: g.tokens[0] })).body.wallet.points).toBe(100);
    expect(await points(other)).toBe(100);
    await booksBalance();
  });

  it('only members active in the last 7 days have a say; someone away or quiet for longer is not counted', async () => {
    const g = await bornGroup(3);
    await openShop(g, {}, 100);
    await s.db.query(`update public.members set state = 'away' where group_id = $1 and user_id = $2`, [g.id, g.people[1]]);
    await s.db.query(`update public.members set last_active = '2026-12-01', last_care_at = null where group_id = $1 and user_id = $2`, [g.id, g.people[2]]);
    const v = (await post(g, 0, 'ask', w('cap'))).body;
    expect(v.vote).toMatchObject({ voters: 1, state: 'passed' });
  });
});

describe('the wardrobe', () => {
  async function dressed(size = 3) {
    const g = await bornGroup(size);
    await openShop(g, { 0: 1000 });
    for (const i of ['hoodie', 'cap', 'headphones', 'glasses', 'watch']) expect((await post(g, 0, 'buy', w(i))).status).toBe(200);
    return { g, outfit: (await shop(g)).outfit };
  }

  it('Wear now changes him, says whose outfit it is, locks him 2 hours for the others, and has no limit a day', async () => {
    const { g, outfit } = await dressed();
    const o: Outfit = { ...outfit, top: w('hoodie'), hat: w('cap'), accs: [w('glasses'), w('watch')] };
    const v = shopViewSchema.parse((await post(g, 1, 'wear', { outfit: o })).body);
    expect(v).toMatchObject({ outfit: o, outfitBy: 'Sara', lock: null });
    expect((await care(g, 2)).outfit).toEqual(o);
    expect((await shop(g, 2)).lock).toMatchObject({ by: 'Sara' });
    expect((await post(g, 2, 'wear', { outfit })).body.error.code).toBe('locked');
    // Sara changes her mind as often as she likes, which does not keep the others waiting longer (owner, 24 Dec).
    s.clock.advanceHours(1);
    for (const next of [outfit, o, outfit, o]) expect((await post(g, 1, 'wear', { outfit: next })).body).toMatchObject({ outfit: next, lock: null });
    expect((await post(g, 2, 'wear', { outfit })).body.error.code).toBe('locked');
    s.clock.advanceHours(1);
    expect((await shop(g, 2)).lock).toBeNull();
    expect((await post(g, 2, 'wear', { outfit })).body).toMatchObject({ outfitBy: 'Jon' });
    expect((await post(g, 1, 'wear', { outfit: o })).body.error.code).toBe('locked');
  });

  it('only what he has, and no clash (no headphones with a cap)', async () => {
    const { g, outfit } = await dressed();
    expect((await post(g, 0, 'wear', { outfit: { ...outfit, top: w('denim-jacket') } })).body.error.code).toBe('not_owned');
    expect((await post(g, 0, 'wear', { outfit: { ...outfit, top: w('hoodie', 1) } })).body.error.code).toBe('not_owned');
    expect((await post(g, 0, 'wear', { outfit: { ...outfit, hat: w('cap'), accs: [w('headphones')] } })).body.error.code).toBe('clash');
    expect((await post(g, 0, 'wear', { outfit: { ...outfit, top: w('cap') } })).body.error.code).toBe('unknown_item');
    // Nothing refused, and nothing he already wears, keeps the others waiting.
    expect((await post(g, 0, 'wear', { outfit })).body).toMatchObject({ lock: null });
    expect((await shop(g, 1)).lock).toBeNull();
  });
});

describe('decorating his room', () => {
  it('any member, any time, no lock; an owned piece in its own spot; an empty spot is the free starter again', async () => {
    const g = await bornGroup(3);
    await openShop(g, { 0: 1000 });
    await post(g, 0, 'buy', w('lava-lamp', 1));
    await post(g, 0, 'buy', w('red-and-white-scarf'));
    const v = (await post(g, 1, 'place', { spot: 'corner', piece: w('lava-lamp', 1) })).body;
    expect(v.room).toEqual({ corner: w('lava-lamp', 1) });
    await post(g, 2, 'place', { spot: 'mark', piece: w('red-and-white-scarf') });
    expect((await care(g)).room).toEqual({ corner: w('lava-lamp', 1), mark: w('red-and-white-scarf') });
    expect((await post(g, 1, 'place', { spot: 'corner', piece: w('lava-lamp') })).body.error.code).toBe('not_owned');
    expect((await post(g, 1, 'place', { spot: 'bed', piece: w('lava-lamp', 1) })).status).toBe(409);
    expect((await post(g, 1, 'place', { spot: 'corner', piece: null })).body.room).toEqual({ mark: w('red-and-white-scarf') });
    expect((await shop(g, 1)).lock).toBeNull();
  });
});

describe('Premium items for £1.99 (a pretend store)', () => {
  it('nothing is handed out until RevenueCat says it was paid; then it is kept forever, for that one Grumani', async () => {
    const g = await bornGroup(3);
    const other = await bornGroup(1, g.people[0]);
    await openShop(g);
    await openShop(other);
    expect((await post(g, 0, 'premium', w('gold-crown', 1))).body.result).toBe('pay');
    // The phone says "paid", RevenueCat does not: nothing.
    expect((await sync(g)).body).toEqual({ plusActive: false, found: false, waiting: 0 });
    expect(has(await shop(g), 'gold-crown', 1)).toBeUndefined();
    const tx = s.store.payItem(g.people[0]!);
    expect((await webhook({ type: 'NON_RENEWING_PURCHASE', app_user_id: g.people[0], product_id: 'grumani_premium_item', transaction_id: tx })).status).toBe(200);
    expect(has(await shop(g), 'gold-crown', 1)).toEqual({ item: 'gold-crown', colour: 1, by: 'member', nickname: 'Mark', locked: false });
    expect(has(await shop(other), 'gold-crown', 1)).toBeUndefined();
    // Each colour is its own £1.99 (16.15), and the same item can be bought for the other Grumani.
    expect((await post(g, 0, 'premium', w('gold-crown'))).body.result).toBe('pay');
    expect((await post(g, 0, 'premium', w('gold-crown', 1))).body.error.code).toBe('already_his');
  });

  it('the phone\'s own check after paying works without waiting for the webhook, and both together give one item', async () => {
    const g = await bornGroup(1);
    await openShop(g);
    await post(g, 0, 'premium', w('beret'));
    const tx = s.store.payItem(g.people[0]!);
    expect((await sync(g)).body).toEqual({ plusActive: false, found: true, waiting: 0 });
    for (let i = 0; i < 3; i++) await webhook({ type: 'NON_RENEWING_PURCHASE', app_user_id: g.people[0], product_id: 'grumani_premium_item', transaction_id: tx });
    expect((await s.db.query('select 1 from public.owned_items')).rows).toHaveLength(1);
    // The next one has to be paid for again.
    expect((await post(g, 0, 'premium', w('bandana'))).body.result).toBe('pay');
  });

  it('a cancelled purchase leaves nothing behind: the payment that comes is for the last thing asked', async () => {
    const g = await bornGroup(1);
    await openShop(g);
    await post(g, 0, 'premium', w('beret'));
    s.clock.advance(60_000);
    await post(g, 0, 'premium', w('bandana'));
    s.store.payItem(g.people[0]!);
    await sync(g);
    const v = await shop(g);
    expect(has(v, 'bandana')).toBeTruthy();
    expect(has(v, 'beret')).toBeUndefined();
  });

  it('two people pay for the same item: the second payment waits and buys their next item without paying again', async () => {
    const g = await bornGroup(2);
    await openShop(g);
    await post(g, 0, 'premium', w('beret'));
    await post(g, 1, 'premium', w('beret'));
    s.store.payItem(g.people[0]!);
    s.store.payItem(g.people[1]!);
    await sync(g, 0);
    expect((await sync(g, 1)).body).toMatchObject({ found: true, waiting: 1 });
    const r = (await post(g, 1, 'premium', w('bandana', 2))).body;
    expect(r.result).toBe('granted');
    expect(has(r.shop, 'bandana', 2)!.nickname).toBe('Sara');
  });

  it('a refund takes the item back at the next 4am close, and a refund undone returns it', async () => {
    const g = await bornGroup(1);
    await openShop(g);
    await post(g, 0, 'premium', w('beret'));
    const tx = s.store.payItem(g.people[0]!);
    await sync(g);
    const start = (await shop(g)).outfit;
    await post(g, 0, 'wear', { outfit: { ...start, hat: w('beret') } });
    const event = { app_user_id: g.people[0], product_id: 'grumani_premium_item', transaction_id: tx };
    await webhook({ ...event, type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT' });
    expect(has(await shop(g), 'beret')).toBeUndefined();
    expect((await care(g)).outfit!.hat).toEqual(w('beret'));
    s.clock.advanceHours(24);
    expect((await care(g)).outfit).toBeNull();
    await webhook({ ...event, type: 'REFUND_REVERSED' });
    expect(has(await shop(g), 'beret')).toBeTruthy();
  });

  it('the webhook needs its secret; if RevenueCat cannot be asked it answers an error, so it is sent again', async () => {
    const g = await bornGroup(1);
    const event = { type: 'INITIAL_PURCHASE', app_user_id: g.people[0], product_id: 'grumani_plus_monthly' };
    for (const auth of ['', 'Bearer wrong', `${FAKE_WEBHOOK_SECRET}x`]) expect((await webhook(event, auth)).status).toBe(401);
    s.store.down = true;
    expect((await webhook(event)).status).toBe(503);
    expect((await sync(g)).status).toBe(503);
    s.store.down = false;
    expect((await webhook(event)).status).toBe(200);
    // RevenueCat's own test button, an anonymous id and someone we do not know: fine, nothing happens.
    for (const app_user_id of ['$RCAnonymousID:abc', id(999), undefined]) expect((await webhook({ type: 'TEST', app_user_id })).status).toBe(200);
  });
});

describe('Grumani+ (a pretend store)', () => {
  it('2 a week, one colour each, counted across all of a person\'s Grumanis; back on Monday at 4:00am, none carried over', async () => {
    const g = await bornGroup(2);
    const other = await bornGroup(1, g.people[0]);
    await openShop(g);
    await openShop(other);
    expect((await post(g, 0, 'take', w('beret'))).body.error.code).toBe('no_plus');
    s.store.subscribe(g.people[0]!);
    expect((await sync(g)).body.plusActive).toBe(true);
    expect((await post(g, 0, 'take', w('beret'))).body.plus).toEqual({ active: true, left: 1, perWeek: 2 });
    expect((await post(other, 0, 'take', w('beret', 1))).body.plus.left).toBe(0);
    expect((await post(g, 0, 'take', w('bandana'))).body.error).toMatchObject({ code: 'none_left', message: 'Back Monday' });
    // Another member's Grumani+ is their own.
    expect((await shop(g, 1)).plus).toEqual({ active: false, left: 2, perWeek: 2 });
    s.clock.set(new Date('2026-12-21T03:59:00Z').getTime());
    expect((await shop(g)).plus.left).toBe(0);
    s.clock.set(new Date('2026-12-21T04:00:00Z').getTime());
    expect((await shop(g)).plus.left).toBe(2);
    s.clock.set(new Date('2026-12-28T04:00:00Z').getTime());
    expect((await shop(g)).plus.left).toBe(2);
  });

  it('two takes pressed at the same moment for two Grumanis never go over 2', async () => {
    const g = await bornGroup(1);
    const other = await bornGroup(1, g.people[0]);
    await openShop(g);
    await openShop(other);
    s.store.subscribe(g.people[0]!);
    await sync(g);
    const all = await Promise.all([post(g, 0, 'take', w('beret')), post(other, 0, 'take', w('beret')), post(g, 0, 'take', w('bandana')), post(other, 0, 'take', w('gold-crown'))]);
    expect(all.filter((r) => r.status === 200)).toHaveLength(2);
  });

  it('when it ends, what that person took locks for everyone, comes off at the next 4am, and £1.99 items stay', async () => {
    const g = await bornGroup(2);
    await openShop(g, { 0: 200 });
    s.store.subscribe(g.people[0]!, 1);
    await sync(g);
    await post(g, 0, 'buy', w('cap'));
    await post(g, 0, 'premium', w('bandana'));
    s.store.payItem(g.people[0]!);
    await sync(g);
    const start = (await shop(g)).outfit;
    await post(g, 0, 'wear', { outfit: { ...start, hat: w('cap') } });
    s.clock.advanceHours(2);
    await post(g, 0, 'take', w('puffer-jacket'));
    await post(g, 0, 'take', w('gold-speaker'));
    await post(g, 1, 'place', { spot: 'corner', piece: w('gold-speaker') });
    expect((await post(g, 1, 'wear', { outfit: { ...start, hat: w('cap'), top: w('puffer-jacket') } })).status).toBe(200);
    // The paid day runs out in the evening: locked at once, but he keeps it on until 4am.
    s.clock.set(new Date('2026-12-17T21:30:00Z').getTime());
    const locked = await shop(g, 1);
    expect(has(locked, 'puffer-jacket')).toMatchObject({ locked: true, nickname: 'Mark' });
    expect(has(locked, 'bandana')).toMatchObject({ locked: false });
    s.clock.set(new Date('2026-12-18T05:00:00Z').getTime());
    const v = await care(g, 1);
    expect(v.outfit).toEqual({ ...start, hat: w('cap') });
    expect(v.room).toEqual({});
    // Subscribing again unlocks it.
    s.store.subscribe(g.people[0]!);
    await webhook({ type: 'RENEWAL', app_user_id: g.people[0], product_id: 'grumani_plus_monthly' });
    expect(has(await shop(g, 1), 'puffer-jacket')!.locked).toBe(false);
  });

  it('another member\'s Grumani+ does not unlock it by itself; re-taking it uses one of theirs', async () => {
    const g = await bornGroup(2);
    await openShop(g);
    s.store.subscribe(g.people[0]!, 1);
    s.store.subscribe(g.people[1]!, 30);
    await sync(g, 0);
    await sync(g, 1);
    await post(g, 0, 'take', w('beret'));
    expect((await post(g, 1, 'take', w('beret'))).body.error.code).toBe('already_his');
    s.clock.advanceHours(30);
    expect(has(await shop(g, 1), 'beret')!.locked).toBe(true);
    const v = (await post(g, 1, 'take', w('beret'))).body;
    expect(has(v, 'beret')).toMatchObject({ locked: false, nickname: 'Sara' });
    expect(v.plus.left).toBe(1);
  });

  it('an item taken with Grumani+ can be bought for good', async () => {
    const g = await bornGroup(1);
    await openShop(g);
    s.store.subscribe(g.people[0]!, 1);
    await sync(g);
    await post(g, 0, 'take', w('beret'));
    expect((await post(g, 0, 'premium', w('beret'))).body.result).toBe('pay');
    s.store.payItem(g.people[0]!);
    await sync(g);
    s.clock.advanceHours(48);
    expect(has(await shop(g), 'beret')!.locked).toBe(false);
  });

  it('cancelling keeps it until the paid month ends; Restore purchases on a new account moves it there', async () => {
    const g = await bornGroup(2);
    await openShop(g);
    s.store.subscribe(g.people[0]!);
    s.store.cancel(g.people[0]!);
    await webhook({ type: 'CANCELLATION', app_user_id: g.people[0], product_id: 'grumani_plus_monthly' });
    expect((await s.call('GET', '/v1/me', { token: g.tokens[0] })).body.plus).toMatchObject({ active: true, willRenew: false });
    s.store.transfer(g.people[0]!, g.people[1]!);
    await webhook({ type: 'TRANSFER', transferred_from: [g.people[0]], transferred_to: [g.people[1]] });
    expect((await shop(g, 0)).plus.active).toBe(false);
    expect((await shop(g, 1)).plus.active).toBe(true);
  });

  it('asking the store is limited, so nobody can hammer it', async () => {
    const g = await bornGroup(1);
    let last = 200;
    for (let i = 0; i < 31; i++) last = (await sync(g)).status;
    expect(last).toBe(429);
  });
});

describe('one person, two accounts', () => {
  it('Restore brings the points, lifetime points, bought items, a held chip-in and Grumani+ along', async () => {
    const g = await bornGroup(3);
    await openShop(g, { 1: 150 }, 20);
    await doOwnJob(g, 1);
    await post(g, 1, 'buy', w('cap'));
    await post(g, 1, 'ask', { ...w('beanie'), chipIn: 30 });
    s.store.subscribe(g.people[1]!);
    await sync(g, 1);
    const backup = id(800);
    await s.person(backup);
    await s.call('GET', '/v1/me', { token: `user:${backup}:apple` });
    const ticket = (await s.call('POST', '/v1/account/merge-ticket', { token: g.tokens[1] })).body.ticket;
    expect((await s.call('POST', '/v1/account/merge', { token: `user:${backup}:apple`, body: { ticket } })).status).toBe(200);
    const moved = { ...g, tokens: [g.tokens[0]!, `user:${backup}:apple`, g.tokens[2]!] };
    const v = await shop(moved, 1);
    expect(v).toMatchObject({ points: 80, plus: { active: true }, vote: { myVote: true, myChipIn: 30, canVote: true, askedBy: 'Sara' } });
    expect(has(v, 'cap')!.nickname).toBe('Sara');
    expect((await s.call('GET', '/v1/me', { token: moved.tokens[1] })).body.wallet).toMatchObject({ points: 80, lifetime: 10 });
    for (const who of [0, 2]) await post(moved, who, 'vote', { voteId: v.vote!.id, yes: false });
    expect((await shop(moved, 1)).points).toBe(110);
    await booksBalance();
  });
});

describe('points from before the ledger (M4) are carried over', () => {
  it('the same numbers as before: 100 a day at most, the pot\'s share, and the creator\'s 200', async () => {
    const g = await bornGroup(3);
    // As if everything so far had happened before M5: 3 done jobs, one perfect, and a caress; the ledger is new.
    await s.db.query(`update public.jobs set state = 'done', done_by = $2, done_at = '2026-12-16T17:00:00Z', perfect = (kind = 'gym') where group_id = $1 and kind in ('meal', 'gym', 'tidy')`, [g.id, g.people[1]]);
    const sql = readFileSync(resolve(migrationsDir, '20261223000001_economy.sql'), 'utf8');
    const backfill = sql.slice(sql.indexOf('insert into public.ledger (wallet_id, kind, points, lifetime, ref, group_id, group_day, cap_day, at)'));
    await s.db.exec(`insert into public.wallets (kind, user_id) select 'personal', id from public.users on conflict do nothing; insert into public.wallets (kind, group_id) select 'pot', id from public.groups on conflict do nothing; ${backfill}`);
    expect(await wallet(g, 1)).toMatchObject({ points: 35, lifetime: 35, today: 35, pot: { points: 11 } });
    expect(await points(g, 0)).toBe(200);
    // Playing on: the same job is never paid twice.
    await doOwnJob(g, 2).catch(() => undefined);
    await booksBalance();
  });
});

describe('RevenueCat\'s own answer is read correctly', () => {
  it('GET /v1/subscribers: the subscription (with a grace period), its refund, and the paid items', () => {
    const sub = { expires_date: '2027-01-22T10:00:00Z', grace_period_expires_date: null, refunded_at: null, unsubscribe_detected_at: null, store: 'app_store', is_sandbox: true };
    const raw = (over: object) => ({ request_date: '2026-12-22T10:00:00Z', subscriber: { original_app_user_id: 'x', entitlements: {}, subscriptions: { grumani_plus_monthly: { ...sub, ...over } }, non_subscriptions: { grumani_premium_item: [{ id: 'rc1', store_transaction_id: '2000001', is_sandbox: true, purchase_date: '2026-12-22T09:00:00Z', store: 'app_store' }, { id: 'rc2', is_sandbox: false, purchase_date: '2026-12-22T09:30:00Z', store: 'play_store' }] } } });
    expect(readSubscriber(raw({}))).toEqual({
      subscriptions: [{ product: 'grumani_plus_monthly', activeUntil: '2027-01-22T10:00:00Z', willRenew: true, store: 'app_store', sandbox: true }],
      purchases: [
        { product: 'grumani_premium_item', transactionId: '2000001', purchasedAt: '2026-12-22T09:00:00Z', store: 'app_store', sandbox: true },
        { product: 'grumani_premium_item', transactionId: 'rc2', purchasedAt: '2026-12-22T09:30:00Z', store: 'play_store', sandbox: false },
      ],
    });
    expect(readSubscriber(raw({ grace_period_expires_date: '2027-01-29T10:00:00Z' })).subscriptions[0]!.activeUntil).toBe('2027-01-29T10:00:00Z');
    expect(readSubscriber(raw({ refunded_at: '2026-12-23T00:00:00Z' })).subscriptions[0]).toMatchObject({ activeUntil: null, willRenew: false });
    expect(readSubscriber({})).toEqual({ subscriptions: [], purchases: [] });
  });
});

describe('other items every day (owner, 24 Dec)', () => {
  /** Waits until this item hangs in the first person's shop; returns that day's view. */
  async function until(g: Awaited<ReturnType<typeof bornGroup>>, id: string) {
    for (let k = 0; k < 8; k++) {
      const v = await shop(g, 0);
      if (todaysColours(shopItem(id)!, g.people[0]!, v.rack!.day).length > 0) return v;
      s.clock.advanceHours(24);
    }
    throw new Error(`${id} never hangs`);
  }

  it('each person can buy and ask for only the colours their own shop has today; they change at 4am', async () => {
    rules.anyColour = false;
    const g = await bornGroup(3);
    await openShop(g, { 0: 1000, 1: 1000 }, 1000);
    const hoodie = shopItem('hoodie')!;
    expect((await shop(g, 0)).rack).toEqual({ person: g.people[0], day: '2026-12-16' });
    const v = await until(g, 'hoodie');
    const out = todaysColours(hoodie, g.people[0]!, v.rack!.day);
    const today = out[0]!;
    const notOut = hoodie.colours.findIndex((_, c) => !out.includes(c));
    for (const path of ['buy', 'ask']) {
      const no = await post(g, 0, path, { ...w('hoodie', notOut), chipIn: 0 });
      expect(no.body.error.code, path).toBe('not_today');
    }
    expect(await points(g, 0)).toBe(1000);
    const bought = (await post(g, 0, 'buy', w('hoodie', today))).body;
    expect(has(bought, 'hoodie', today)).toBeTruthy();
    expect((await wallet(g, 0)).movements[0]).toMatchObject({ item: 'Hoodie', points: -150 });

    // Tomorrow no hoodie hangs at all; the day after it is back in its next colours.
    s.clock.advanceHours(24);
    for (let c = 0; c < hoodie.colours.length; c++) if (c !== today) expect((await post(g, 0, 'buy', w('hoodie', c))).body.error.code).toBe('not_today');
    s.clock.advanceHours(24);
    const tomorrow = todaysColours(hoodie, g.people[0]!, (await shop(g, 0)).rack!.day)[0]!;
    expect(out).not.toContain(tomorrow);
    // An extra colour of something he has: 45, not 150.
    expect((await post(g, 0, 'buy', w('hoodie', tomorrow))).body.points).toBe(1000 - 150 - 45);
  });

  it('a vote keeps its colour when the shop has moved on, and anyone can still chip in and vote', async () => {
    rules.anyColour = false;
    const g = await bornGroup(3);
    await openShop(g, { 0: 100, 1: 100 }, 100);
    s.clock.advanceHours(8); // late evening, so the 8 hours run past 4am
    const item = 'white-tee';
    const v0 = await until(g, item);
    const c = todaysColours(shopItem(item)!, g.people[0]!, v0.rack!.day).find((x) => x > 0)!; // the white one is already his
    const vote = (await post(g, 0, 'ask', { ...w(item, c), chipIn: 0 })).body.vote;
    expect(vote).toMatchObject({ item, colour: c, state: 'open' });
    s.clock.advanceHours(5);
    expect((await shop(g, 1)).rack!.day).not.toBe(v0.rack!.day);
    expect((await post(g, 1, 'chip-in', { voteId: vote.id, points: 10 })).status).toBe(200);
    const won = (await post(g, 1, 'vote', { voteId: vote.id, yes: true })).body;
    expect(won.vote.state).toBe('passed');
    expect(has(won, item, c)).toBeTruthy();
  });

  it('Premium the same: another colour is refused before any payment; what was started before 4am is still given after it', async () => {
    rules.anyColour = false;
    const g = await bornGroup(2);
    await openShop(g);
    const out = todaysColours(shopItem('varsity-jacket')!, g.people[0]!, (await until(g, 'varsity-jacket')).rack!.day)[0]!;
    for (const path of ['premium', 'take']) expect((await post(g, 0, path, w('varsity-jacket', (out + 1) % 3))).body.error.code, path).toBe('not_today');
    expect((await post(g, 0, 'premium', w('varsity-jacket', out))).body.result).toBe('pay');
    s.clock.advanceHours(24);
    expect(todaysColours(shopItem('varsity-jacket')!, g.people[0]!, (await shop(g, 0)).rack!.day)).toEqual([]);
    s.store.payItem(g.people[0]!);
    await sync(g);
    expect(has(await shop(g, 0), 'varsity-jacket', out)).toBeTruthy();
  });
});
