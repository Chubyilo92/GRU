import { spendOutcome, potShare, wornKey, type SpendOutcome } from '../_shared/economy.ts';
import { lockWallet, post } from './ledger.ts';
import { giveItem } from './wardrobe.ts';
import type { Sql } from './ports.ts';

/**
 * Spending the group pot (M5; GRUMANI 7 "Only spending them is voted on", "Chipping in"). While a vote is open its price
 * is held: chip-ins have already left their owners' wallets, and the pot promises the rest. A vote that passes buys the
 * item; any other ending sends every chip-in back.
 */

export interface SpendRow {
  id: string;
  group_id: string;
  item: string;
  colour: number;
  price: number;
  asked_by: string | null;
  voters: string[] | string;
  opens_at: string | Date;
  closes_at: string | Date;
  state: 'open' | 'passed' | 'tie' | 'failed' | 'cancelled';
}
export interface ChipRow {
  id: string;
  wallet_id: string;
  user_id: string | null;
  points: number;
}

export const SPEND_COLUMNS = 'id, group_id, item, colour, price, asked_by, voters, opens_at, closes_at, state';
export const votersOf = (v: SpendRow): string[] => (typeof v.voters === 'string' ? (JSON.parse(v.voters) as string[]) : v.voters);

export async function openSpend(db: Sql, groupId: string): Promise<SpendRow | null> {
  return (await db.query<SpendRow>(`select ${SPEND_COLUMNS} from public.spend_votes where group_id = $1 and state = 'open'`, [groupId]))[0] ?? null;
}
export const chipsOf = (db: Sql, voteId: string): Promise<ChipRow[]> => db.query<ChipRow>('select id, wallet_id, user_id, points from public.chip_ins where vote_id = $1 order by at, id', [voteId]);
export const ballotsOf = (db: Sql, voteId: string): Promise<{ voter: string; yes: boolean }[]> => db.query('select voter, yes from public.spend_ballots where vote_id = $1', [voteId]);
export const totalOf = (chips: readonly { points: number }[]): number => chips.reduce((n, c) => n + c.points, 0);

/** What an open vote holds of the pot ("820 · 400 on hold"). */
export async function potOnHold(db: Sql, groupId: string): Promise<number> {
  const v = await openSpend(db, groupId);
  return v ? potShare(v.price, totalOf(await chipsOf(db, v.id))) : 0;
}

/** How the open vote stands now: people who left the group no longer count. */
export async function outcomeNow(db: Sql, v: SpendRow, at: Date): Promise<SpendOutcome> {
  const inGroup = new Set((await db.query<{ user_id: string }>(`select user_id from public.members where group_id = $1 and state in ('guest', 'installed', 'active', 'away')`, [v.group_id])).map((m) => m.user_id));
  return spendOutcome({ voters: votersOf(v).filter((id) => inGroup.has(id)), ballots: await ballotsOf(db, v.id), timeUp: at.getTime() >= new Date(v.closes_at).getTime() });
}

/** Ends a vote (the caller holds the group's lock). */
export async function endSpend(tx: Sql, v: SpendRow, how: Exclude<SpendRow['state'], 'open'>, at: Date): Promise<void> {
  const chips = await chipsOf(tx, v.id);
  if (how === 'passed') {
    const pays = potShare(v.price, totalOf(chips));
    const pot = await lockWallet(tx, { potOf: v.group_id });
    if (pays > 0) await post(tx, pot.id, { kind: 'purchase', points: -pays, ref: `vote:${v.id}`, groupId: v.group_id, item: wornKey(v), at });
    await giveItem(tx, v.group_id, { item: v.item, colour: v.colour }, 'group', null, at);
  } else {
    // Straight back to the wallet they came from, in a fixed order so two endings can never wait for each other.
    for (const c of [...chips].sort((a, b) => a.wallet_id.localeCompare(b.wallet_id) || a.id.localeCompare(b.id))) {
      await post(tx, c.wallet_id, { kind: 'chip_in_back', points: c.points, ref: `chip:${c.id}`, groupId: v.group_id, item: wornKey(v), at });
    }
    await tx.query('update public.chip_ins set returned_at = $2 where vote_id = $1', [v.id, at.toISOString()]);
  }
  await tx.query(`update public.spend_votes set state = $2, closed_at = $3 where id = $1 and state = 'open'`, [v.id, how, at.toISOString()]);
  await tx.query(`insert into public.events (name, payload) values ('SpendVoteClosed', $1)`, [JSON.stringify({ groupId: v.group_id, voteId: v.id, item: v.item, colour: v.colour, how, chippedIn: [...new Set(chips.map((c) => c.user_id).filter(Boolean))] })]);
}

/** Closes the group's open vote if its result is certain or its 8 hours are up. */
export async function settleSpend(tx: Sql, groupId: string, at: Date): Promise<void> {
  const v = await openSpend(tx, groupId);
  if (!v) return;
  const how = await outcomeNow(tx, v, at);
  if (how !== 'open') await endSpend(tx, v, how, at);
}

/** The group is being deleted: nobody loses the points they had chipped in. */
export async function cancelSpend(tx: Sql, groupId: string, at: Date): Promise<void> {
  const v = await openSpend(tx, groupId);
  if (v) await endSpend(tx, v, 'cancelled', at);
}
