import { config, messages, nameOf, shopItem, starterOutfit, PLAIN_LOOK, type BuiltLook, type Outfit, type RoomSpot, type ShopItem, type Worn } from '../_shared/config.ts';
import type { Leaderboard, OwnedItem, ShopView, SpendVote, WalletView } from '../_shared/api.ts';
import { chipInNeeded, colourIsOut, outfitLockedUntil, outfitProblem, placeProblem, plusIsActive, plusLeft, plusWeek, potAvailable, potShare, priceOf, rankByLifetime, sameOutfit, shopIsOpen, spendVoters, wornKey } from '../_shared/economy.ts';
import { ApiFailure } from './groups.ts';
import { dayKeyAt } from '../_shared/day.ts';
import { groupNow, iso, latestDay, mine, parse, ready, type CareGroup, type CareMember } from './care.ts';
import { leaderOf, lockWallet, movementsOf, post, potOf, walletOf, zoneOf } from './ledger.ts';
import { ballotsOf, chipsOf, endSpend, openSpend, outcomeNow, potOnHold, settleSpend, SPEND_COLUMNS, totalOf, votersOf, type SpendRow } from './spend.ts';
import { giveItem, ownedOf, recordOutfit, starterItems, usableSet, wardrobeOf } from './wardrobe.ts';
import type { Db, ServerDeps, Sql } from './ports.ts';

/**
 * The shop, the wardrobe, spending votes, his room, the wallet sheet and the leaderboard (M5; GRUMANI 7, Doc 2 sections
 * 4b and 7). Every decision comes from _shared/economy.ts; this file only loads, checks who may, and saves.
 */

const t = messages.shop;
const refuse = (code: string, text: string, status = 409): ApiFailure => new ApiFailure(status, code, text);

const lookOf = (g: CareGroup): BuiltLook => (g.look ? parse<BuiltLook>(g.look) : PLAIN_LOOK[g.base === 'f' ? 'f' : 'm']);

async function plusUntil(db: Sql, userId: string): Promise<string | null> {
  const until = (await db.query<{ active_until: string | Date | null }>('select active_until from public.entitlements where user_id = $1', [userId]))[0]?.active_until;
  return until ? iso(until) : null;
}
/** This person's Grumani+ now, and how many of the week's 2 they have left, counted across all their Grumanis. */
async function plusNow(db: Sql, userId: string, now: Date, zone: string): Promise<{ active: boolean; left: number; week: string }> {
  const week = plusWeek(now, await zoneOf(db, userId, zone));
  const taken = Number((await db.query<{ n: number | string }>('select count(*)::int as n from public.plus_takes where user_id = $1 and week = $2', [userId, week]))[0]!.n);
  return { active: plusIsActive(await plusUntil(db, userId), now), left: plusLeft(taken), week };
}

// ---------------------------------------------------------------------------------------------------------------
// The view
// ---------------------------------------------------------------------------------------------------------------

async function voteCard(db: Sql, group: CareGroup, members: readonly CareMember[], userId: string, at: Date): Promise<SpendVote | null> {
  // The card lives in the chat, so it goes with the chat's 24-hour wipe.
  const since = new Date(at.getTime() - config.chat.wipeAfterHours * 3_600_000).toISOString();
  const v = (await db.query<SpendRow>(`select ${SPEND_COLUMNS} from public.spend_votes where group_id = $1 and (state = 'open' or opens_at > $2) order by opens_at desc, id desc limit 1`, [group.id, since]))[0];
  if (!v) return null;
  const nick = (id: string | null) => members.find((m) => m.user_id === id)?.nickname ?? messages.care.someone;
  const ballots = await ballotsOf(db, v.id);
  const chips = await chipsOf(db, v.id);
  const voters = votersOf(v).filter((id) => members.some((m) => m.user_id === id && !['left', 'removed'].includes(m.state)));
  const counted = ballots.filter((b) => voters.includes(b.voter));
  const each = new Map<string, number>();
  for (const c of chips) each.set(nick(c.user_id), (each.get(nick(c.user_id)) ?? 0) + c.points);
  const potPays = potShare(v.price, totalOf(chips));
  return {
    id: v.id,
    item: v.item,
    colour: v.colour,
    price: v.price,
    askedBy: nick(v.asked_by),
    state: v.state,
    closesAt: iso(v.closes_at),
    yes: counted.filter((b) => b.yes).length,
    no: counted.filter((b) => !b.yes).length,
    voters: voters.length,
    myVote: ballots.find((b) => b.voter === userId)?.yes ?? null,
    canVote: voters.includes(userId),
    potPays,
    chipIns: [...each].map(([nickname, points]) => ({ nickname, points })),
    myChipIn: totalOf(chips.filter((c) => c.user_id === userId)),
    stillNeeded: v.state === 'open' ? potPays : 0,
  };
}

async function shopView(db: Sql, groupId: string, userId: string, now: Date): Promise<ShopView> {
  const { group, members } = await mine(db, groupId, userId, false);
  const at = groupNow(group, now);
  const look = lookOf(group);
  const nick = (id: string | null) => (id ? (members.find((m) => m.user_id === id)?.nickname ?? null) : null);
  const owned: OwnedItem[] = starterItems(look).map((w) => ({ ...w, by: 'starter' as const, nickname: null, locked: false }));
  const starters = new Set(owned.map(wornKey));
  for (const o of await ownedOf(db, group.id, now)) {
    if (starters.has(wornKey(o))) continue;
    owned.push({ item: o.item, colour: o.colour, by: o.source === 'group' ? 'group' : 'member', nickname: nick(o.bought_by), locked: o.locked });
  }
  const w = await wardrobeOf(db, group.id);
  const day = await latestDay(db, group.id);
  const last = (await db.query<{ at: string | Date; user_id: string | null }>('select at, user_id from public.outfit_changes where group_id = $1 order by id desc limit 1', [group.id]))[0];
  const until = outfitLockedUntil(last ? iso(last.at) : null, at);
  const changedToday = day ? (await db.query('select 1 from public.outfit_changes where group_id = $1 and user_id = $2 and day = $3 limit 1', [group.id, userId, day.day])).length > 0 : false;
  const plus = await plusNow(db, userId, now, group.timezone);
  return {
    groupId: group.id,
    name: group.mascot_name ?? messages.me.defaultName,
    base: group.base ?? 'm',
    look,
    samDay: group.sam_day,
    open: shopIsOpen(group.best_day),
    now: at.toISOString(),
    rack: { person: userId, day: dayKeyAt(at, await zoneOf(db, userId, group.timezone)) },
    points: (await walletOf(db, userId, at, group.timezone)).points,
    pot: { points: await potOf(db, group.id), onHold: await potOnHold(db, group.id) },
    owned,
    outfit: w.outfit ?? starterOutfit(look),
    outfitBy: w.outfit ? nick(w.outfitBy) : null,
    lock: until ? { until, by: nick(last!.user_id) } : null,
    changedToday,
    room: w.room,
    vote: await voteCard(db, group, members, userId, at),
    plus: { active: plus.active, left: plus.left, perWeek: config.shop.grumaniPlusItemsPerWeek },
  };
}

/** The shop as this person sees it; a vote whose result is certain, or whose 8 hours are up, is closed on the way. */
export async function getShop(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<ShopView> {
  const { group } = await mine(deps.db, groupId, userId, false);
  const v = await openSpend(deps.db, group.id);
  if (v && (await outcomeNow(deps.db, v, groupNow(group, now))) !== 'open') {
    await deps.db.transaction(async (tx) => {
      const locked = await mine(tx, groupId, userId, true);
      await settleSpend(tx, locked.group.id, groupNow(locked.group, now));
    });
  }
  return shopView(deps.db, groupId, userId, now);
}

// ---------------------------------------------------------------------------------------------------------------
// Buying
// ---------------------------------------------------------------------------------------------------------------

interface Counter {
  tx: Sql;
  group: CareGroup;
  members: CareMember[];
  at: Date;
  day: string;
}

/** Every write: the group locked and up to date, the person in it with the app, the shop open. */
async function atCounter<T>(deps: ServerDeps, userId: string, groupId: string, now: Date, fn: (c: Counter) => Promise<T>): Promise<T> {
  return deps.db.transaction(async (tx) => {
    const { group, me, day } = await ready(tx, groupId, userId, now);
    if (me.kind !== 'app') throw refuse('needs_app', 'Get the app to look after him.', 403);
    if (!shopIsOpen(group.best_day)) throw refuse('shop_closed', t.opensOn);
    const at = groupNow(group, now);
    await settleSpend(tx, group.id, at);
    const { members } = await mine(tx, groupId, userId, false);
    return fn({ tx, group, members, at, day: day.day });
  });
}

/** The item and what he already has of it; refuses something he owns for good in this colour. */
async function wanted(c: Counter, w: Worn, now: Date): Promise<{ item: ShopItem; hasOther: boolean; plusOnly: boolean }> {
  const item = shopItem(w.item);
  if (!item || !item.colours[w.colour]) throw refuse('unknown_item', 'That item is not in the shop.', 404);
  const owned = await ownedOf(c.tx, c.group.id, now);
  const his = [...starterItems(lookOf(c.group)).map((s) => ({ ...s, source: 'starter' })), ...owned].filter((o) => o.item === w.item);
  const this_ = his.find((o) => o.colour === w.colour);
  if (this_ && this_.source !== 'plus') throw refuse('already_his', t.alreadyHis);
  return { item, hasOther: his.length > 0, plusOnly: this_?.source === 'plus' };
}

/** Refuses a colour this person's shop does not have today. Asked before any payment starts, never after one. */
async function mustBeOut(c: Counter, userId: string, item: ShopItem, colour: number): Promise<void> {
  if (!colourIsOut(item, colour, userId, dayKeyAt(c.at, await zoneOf(c.tx, userId, c.group.timezone)))) throw refuse('not_today', t.notToday);
}

/** The price in points, for a colour that is out today. */
async function pointsPrice(c: Counter, userId: string, item: ShopItem, colour: number, hasOther: boolean): Promise<number> {
  const price = priceOf(item, hasOther);
  if (price === null) throw refuse('premium', 'That one is Premium.');
  await mustBeOut(c, userId, item, colour);
  return price;
}

/** "Buy with my points": personal points buy for any Sam in any of your groups, at once, with no vote. */
export async function buy(deps: ServerDeps, userId: string, groupId: string, w: Worn, now: Date): Promise<ShopView> {
  await atCounter(deps, userId, groupId, now, async (c) => {
    const { item, hasOther } = await wanted(c, w, now);
    const price = await pointsPrice(c, userId, item, w.colour, hasOther);
    const wallet = await lockWallet(c.tx, { userId });
    if (wallet.points < price) throw refuse('not_enough', t.needMore.replace('{n}', String(price - wallet.points)));
    const id = await giveItem(c.tx, c.group.id, w, 'points', userId, c.at);
    if (!id) throw refuse('already_his', t.alreadyHis);
    await post(c.tx, wallet.id, { kind: 'purchase', points: -price, ref: `item:${id}`, groupId: c.group.id, item: wornKey(w), at: c.at });
    // The group was voting on this very thing: there is nothing left to vote on, and the chip-ins go back.
    const v = await openSpend(c.tx, c.group.id);
    if (v && v.item === w.item && v.colour === w.colour) await endSpend(c.tx, v, 'cancelled', c.at);
  });
  return shopView(deps.db, groupId, userId, now);
}

/** "Ask the group": opens the spending vote, holds the price, and puts in the asker's own chip-in if the pot is short. */
export async function ask(deps: ServerDeps, userId: string, groupId: string, w: Worn, chipIn: number, now: Date): Promise<ShopView> {
  await atCounter(deps, userId, groupId, now, async (c) => {
    if (await openSpend(c.tx, c.group.id)) throw refuse('vote_running', t.voteRunningShort);
    const { item, hasOther } = await wanted(c, w, now);
    const price = await pointsPrice(c, userId, item, w.colour, hasOther);
    const pot = await lockWallet(c.tx, { potOf: c.group.id });
    const least = chipInNeeded(price, potAvailable(pot.points, 0));
    if (chipIn < least) throw refuse('pot_short', t.needMore.replace('{n}', String(least - chipIn)));
    if (chipIn > price) throw refuse('too_much', t.chipTooMuch);
    const voters = spendVoters(
      c.members.filter((m) => !['left', 'removed'].includes(m.state)).map((m) => ({ userId: m.user_id, app: m.kind === 'app', away: m.state === 'away', lastActive: iso(m.last_seen) })),
      userId,
      c.at,
    );
    const closes = new Date(c.at.getTime() + config.votes.closeAfterHours * 3_600_000).toISOString();
    const v = (
      await c.tx.query<SpendRow>(
        `insert into public.spend_votes (group_id, item, colour, price, asked_by, voters, opens_at, closes_at) values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${SPEND_COLUMNS}`,
        [c.group.id, w.item, w.colour, price, userId, JSON.stringify(voters), c.at.toISOString(), closes],
      )
    )[0]!;
    // The person asking counts as one yes (GRUMANI 16.12).
    await c.tx.query('insert into public.spend_ballots (vote_id, voter, yes, cast_at) values ($1, $2, true, $3)', [v.id, userId, c.at.toISOString()]);
    await c.tx.query(`insert into public.events (name, payload) values ('SpendVoteOpened', $1)`, [JSON.stringify({ groupId: c.group.id, voteId: v.id, by: userId, item: w.item, colour: w.colour, price })]);
    if (chipIn > 0) await holdChip(c, v, userId, chipIn);
    await settleSpend(c.tx, c.group.id, c.at);
  });
  return shopView(deps.db, groupId, userId, now);
}

async function holdChip(c: Counter, v: SpendRow, userId: string, points: number): Promise<void> {
  const wallet = await lockWallet(c.tx, { userId });
  if (wallet.points < points) throw refuse('not_enough', t.needMore.replace('{n}', String(points - wallet.points)));
  const chip = (await c.tx.query<{ id: string }>('insert into public.chip_ins (vote_id, wallet_id, user_id, points, at) values ($1, $2, $3, $4, $5) returning id', [v.id, wallet.id, userId, points, c.at.toISOString()]))[0]!;
  await post(c.tx, wallet.id, { kind: 'chip_in', points: -points, ref: `chip:${chip.id}`, groupId: c.group.id, item: wornKey(v), at: c.at });
}

async function theVote(c: Counter, voteId: string): Promise<SpendRow> {
  const v = await openSpend(c.tx, c.group.id);
  if (!v || v.id !== voteId) throw refuse('vote_closed', t.voteClosed);
  return v;
}

/** Yes or No, once each, by the members who had a say when it opened. */
export async function ballot(deps: ServerDeps, userId: string, groupId: string, voteId: string, yes: boolean, now: Date): Promise<ShopView> {
  await atCounter(deps, userId, groupId, now, async (c) => {
    const v = await theVote(c, voteId);
    if (!votersOf(v).includes(userId)) throw refuse('not_a_voter', t.notAVoter);
    await c.tx.query('insert into public.spend_ballots (vote_id, voter, yes, cast_at) values ($1, $2, $3, $4) on conflict do nothing', [v.id, userId, yes, c.at.toISOString()]);
    await settleSpend(c.tx, c.group.id, c.at);
  });
  return shopView(deps.db, groupId, userId, now);
}

/** Any member can put their own points towards the open vote's item, up to what the pot would still pay. */
export async function chipIn(deps: ServerDeps, userId: string, groupId: string, voteId: string, points: number, now: Date): Promise<ShopView> {
  await atCounter(deps, userId, groupId, now, async (c) => {
    const v = await theVote(c, voteId);
    if (points > potShare(v.price, totalOf(await chipsOf(c.tx, v.id)))) throw refuse('too_much', t.chipTooMuch);
    await holdChip(c, v, userId, points);
  });
  return shopView(deps.db, groupId, userId, now);
}

// ---------------------------------------------------------------------------------------------------------------
// Premium: £1.99, or one of Grumani+'s 2 a week
// ---------------------------------------------------------------------------------------------------------------

/**
 * "Buy · £1.99", before the store's payment sheet: remembers which item, colour and Grumani the payment is for (the
 * store only knows "one Premium item"). A payment already waiting (approved late, or its item was bought meanwhile)
 * is used first, so nobody pays twice.
 */
export async function startPremium(deps: ServerDeps, userId: string, groupId: string, w: Worn, now: Date): Promise<{ result: 'pay' | 'granted'; shop: ShopView }> {
  const result = await atCounter(deps, userId, groupId, now, async (c) => {
    const { item } = await wanted(c, w, now);
    if (item.price !== null) throw refuse('not_premium', 'That one is bought with points.');
    await mustBeOut(c, userId, item, w.colour);
    await c.tx.query('insert into public.premium_intents (user_id, group_id, item, colour, created_at) values ($1, $2, $3, $4, $5)', [userId, c.group.id, w.item, w.colour, now.toISOString()]);
    return (await handOut(c.tx, userId, now)) > 0 ? ('granted' as const) : ('pay' as const);
  });
  return { result, shop: await shopView(deps.db, groupId, userId, now) };
}

/** Turns each waiting payment into the item it was for: the last thing this person asked to buy that he does not have yet. */
export async function handOut(tx: Sql, userId: string, now: Date): Promise<number> {
  const paid = await tx.query<{ transaction_id: string }>('select transaction_id from public.purchases where user_id = $1 and fulfilled_at is null and refunded_at is null order by purchased_at, transaction_id for update', [userId]);
  let given = 0;
  for (const p of paid) {
    for (;;) {
      const want = (
        await tx.query<{ id: string; group_id: string; item: string; colour: number }>(
          `select i.id, i.group_id, i.item, i.colour from public.premium_intents i join public.groups g on g.id = i.group_id
           where i.user_id = $1 and i.fulfilled_at is null and g.state <> 'archived' order by i.created_at desc, i.id desc limit 1 for update of i`,
          [userId],
        )
      )[0];
      if (!want) return given;
      await tx.query('update public.premium_intents set fulfilled_at = $2 where user_id = $1 and group_id = $3 and item = $4 and colour = $5 and fulfilled_at is null', [userId, now.toISOString(), want.group_id, want.item, want.colour]);
      const id = await giveItem(tx, want.group_id, want, 'store', userId, now);
      if (!id) continue; // Someone else bought it for him first: the payment goes to the next thing asked for, or waits.
      await tx.query('update public.purchases set owned_item = $2, fulfilled_at = $3 where transaction_id = $1', [p.transaction_id, id, now.toISOString()]);
      given++;
      break;
    }
  }
  return given;
}

/** "Take it with Grumani+": one of this week's 2, for any Grumani; also how a locked item is brought back. */
export async function takeWithPlus(deps: ServerDeps, userId: string, groupId: string, w: Worn, now: Date): Promise<ShopView> {
  await atCounter(deps, userId, groupId, now, async (c) => {
    const { item, plusOnly } = await wanted(c, w, now);
    if (item.price !== null) throw refuse('not_premium', 'That one is bought with points.');
    if (plusOnly && (await ownedOf(c.tx, c.group.id, now)).some((o) => o.item === w.item && o.colour === w.colour && !o.locked)) throw refuse('already_his', t.alreadyHis);
    await mustBeOut(c, userId, item, w.colour);
    // One at a time per person, even from two phones or two Grumanis at once.
    await c.tx.query('select 1 from public.users where id = $1 for update', [userId]);
    const plus = await plusNow(c.tx, userId, now, c.group.timezone);
    if (!plus.active) throw refuse('no_plus', t.noPlus);
    if (plus.left <= 0) throw refuse('none_left', t.backMonday);
    await giveItem(c.tx, c.group.id, w, 'plus', userId, now);
    await c.tx.query('insert into public.plus_takes (user_id, week, group_id, item, colour, at) values ($1, $2, $3, $4, $5, $6)', [userId, plus.week, c.group.id, w.item, w.colour, now.toISOString()]);
  });
  return shopView(deps.db, groupId, userId, now);
}

// ---------------------------------------------------------------------------------------------------------------
// Dressing him, and his room
// ---------------------------------------------------------------------------------------------------------------

/** "Wear now": once a day per member, no vote, then locked for 2 hours. */
export async function wear(deps: ServerDeps, userId: string, groupId: string, outfit: Outfit, now: Date): Promise<ShopView> {
  await atCounter(deps, userId, groupId, now, async (c) => {
    const last = (await c.tx.query<{ at: string | Date }>('select at from public.outfit_changes where group_id = $1 order by id desc limit 1', [c.group.id]))[0];
    if (outfitLockedUntil(last ? iso(last.at) : null, c.at)) throw refuse('locked', t.lockedNow);
    const used = await c.tx.query('select 1 from public.outfit_changes where group_id = $1 and user_id = $2 and day = $3 limit 1', [c.group.id, userId, c.day]);
    if (used.length > 0) throw refuse('changed_today', t.changedToday);
    const look = lookOf(c.group);
    const usable = usableSet(look, await ownedOf(c.tx, c.group.id, now));
    const problem = outfitProblem(outfit, (w) => usable.has(wornKey(w)));
    if (problem) throw refuse(problem, problem === 'clash' ? t.clashShort : t.notHis);
    if (sameOutfit(outfit, (await wardrobeOf(c.tx, c.group.id)).outfit ?? starterOutfit(look))) return;
    await recordOutfit(c.tx, c.group.id, userId, c.day, outfit, c.at);
  });
  return shopView(deps.db, groupId, userId, now);
}

/** Decorate: any member, any time, no lock; an empty spot goes back to its free starter piece. */
export async function place(deps: ServerDeps, userId: string, groupId: string, spot: RoomSpot, piece: Worn | null, now: Date): Promise<ShopView> {
  await atCounter(deps, userId, groupId, now, async (c) => {
    const usable = usableSet(lookOf(c.group), await ownedOf(c.tx, c.group.id, now));
    if (placeProblem(spot, piece, (w) => usable.has(wornKey(w)))) throw refuse('not_owned', t.notHis);
    const room = { ...(await wardrobeOf(c.tx, c.group.id)).room };
    if (piece) room[spot] = { item: piece.item, colour: piece.colour };
    else delete room[spot];
    await c.tx.query('update public.groups set room = $2 where id = $1', [c.group.id, JSON.stringify(room)]);
  });
  return shopView(deps.db, groupId, userId, now);
}

// ---------------------------------------------------------------------------------------------------------------
// The wallet sheet and the leaderboard
// ---------------------------------------------------------------------------------------------------------------

/** "hoodie:2" (or "hoodie", from before colours were kept in the ledger) to its name in that colour. */
const movedItem = (key: string): string | null => {
  const [item, colour] = key.split(':');
  return nameOf({ item: item!, colour: Number(colour ?? 0) }) || null;
};

export async function getWallet(db: Db, userId: string, groupId: string, now: Date): Promise<WalletView> {
  const { group } = await mine(db, groupId, userId, false);
  const w = await walletOf(db, userId, groupNow(group, now), group.timezone);
  return {
    points: w.points,
    lifetime: w.lifetime,
    today: w.today,
    dailyMax: config.points.dailyCapPerPerson,
    pot: { points: await potOf(db, group.id), onHold: await potOnHold(db, group.id) },
    movements: (await movementsOf(db, userId)).map((m) => ({ kind: m.kind as WalletView['movements'][number]['kind'], points: m.points, item: m.item ? movedItem(m.item) : null, job: m.job as WalletView['movements'][number]['job'], at: iso(m.at) })),
  };
}

/** Members by lifetime points. Opening it clears the trophy's dot. */
export async function openLeaderboard(db: Db, userId: string, groupId: string): Promise<Leaderboard> {
  const { group, members } = await mine(db, groupId, userId, false);
  await db.query('update public.members set leader_seen = $3 where group_id = $1 and user_id = $2', [group.id, userId, await leaderOf(db, group.id)]);
  const lifetimes = new Map((await db.query<{ user_id: string; lifetime: number }>('select w.user_id, w.lifetime from public.wallets w join public.members m on m.user_id = w.user_id where m.group_id = $1', [group.id])).map((r) => [r.user_id, r.lifetime]));
  const rows = members
    .filter((m) => m.kind === 'app' && ['installed', 'active', 'away'].includes(m.state))
    .map((m) => ({ userId: m.user_id, nickname: m.nickname ?? '', lifetime: lifetimes.get(m.user_id) ?? 0, isMe: m.user_id === userId, joinedAt: iso(m.joined_at) }));
  return { groupName: group.name ?? '', rows: rankByLifetime(rows).map(({ joinedAt: _joined, ...r }) => r) };
}

// ---------------------------------------------------------------------------------------------------------------
// The scheduler, and dev tools
// ---------------------------------------------------------------------------------------------------------------

/** With the 15-minute knock: votes whose 8 hours are up close even if nobody is looking, so held points come back on time. */
export async function closeDueSpends(deps: ServerDeps, now: Date): Promise<void> {
  const due = await deps.db.query<{ group_id: string }>(
    `select v.group_id from public.spend_votes v join public.groups g on g.id = v.group_id
     where v.state = 'open' and v.closes_at <= $1::timestamptz + make_interval(secs => (g.clock_offset_ms / 1000.0)::double precision) order by v.closes_at limit 500`,
    [now.toISOString()],
  );
  for (const d of due) {
    try {
      await deps.db.transaction(async (tx) => {
        const g = (await tx.query<{ clock_offset_ms: number | string }>('select clock_offset_ms from public.groups where id = $1 for update', [d.group_id]))[0];
        if (g) await settleSpend(tx, d.group_id, new Date(now.getTime() + Number(g.clock_offset_ms)));
      });
    } catch (e) {
      // The next knock, or the next person to look, closes it.
      console.error('spending vote could not be closed', e instanceof Error ? e.message : e);
    }
  }
}

/** Dev tools: the test group's Sam on day 10 with the shop open, and points for this person and the pot to try it with. */
export async function devShop(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<void> {
  const on = (await deps.db.query<{ value: unknown }>(`select value from public.app_config where key = 'dev_tools'`))[0]?.value;
  if (on !== true && on !== 'true') throw new ApiFailure(404, 'not_found', 'Group not found.');
  await deps.db.transaction(async (tx) => {
    const { group } = await mine(tx, groupId, userId, true);
    if (!group.dev_seed) throw new ApiFailure(404, 'not_found', 'Group not found.');
    await tx.query('update public.groups set sam_day = greatest(sam_day, 10), best_day = greatest(best_day, 10) where id = $1', [group.id]);
    const ref = `gift:${group.id}:${now.toISOString()}`;
    for (const who of [{ userId }, { potOf: group.id }]) await post(tx, (await lockWallet(tx, who)).id, { kind: 'dev_gift', points: 1000, ref, groupId: group.id, at: now });
  });
}
