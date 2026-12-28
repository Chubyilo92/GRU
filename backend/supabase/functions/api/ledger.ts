import { config } from '../_shared/config.ts';
import { fill, messages } from '../_shared/messages.ts';
import { capPoints, creatorBonusDue, pointsFor, potBonus, type PointsFor } from '../_shared/care.ts';
import { dayKeyAt, isTimeZone, type DayKey } from '../_shared/day.ts';
import type { Sql } from './ports.ts';

/**
 * The points ledger (M5; GRUMANI 7). Every movement is one new row; the database moves the wallet from it, refuses to
 * edit or delete a row, and never lets a wallet go below zero. This file is the only place that writes to it.
 */

export interface Wallet {
  id: string;
  points: number;
  lifetime: number;
}

type Kind = PointsFor | 'creator_bonus' | 'pot_bonus' | 'purchase' | 'chip_in' | 'chip_in_back' | 'merge' | 'dev_gift' | 'chat';
interface Entry {
  kind: Kind;
  points: number;
  lifetime?: number;
  ref: string;
  groupId?: string | null;
  groupDay?: DayKey | null;
  capDay?: DayKey | null;
  item?: string | null;
  at: Date;
}

const EMPTY = { points: 0, lifetime: 0 };

/** A person's or a pot's wallet, made when first needed and locked for the rest of the transaction. */
export async function lockWallet(tx: Sql, who: { userId: string } | { potOf: string }): Promise<Wallet> {
  const [column, kind, id] = 'userId' in who ? (['user_id', 'personal', who.userId] as const) : (['group_id', 'pot', who.potOf] as const);
  await tx.query(`insert into public.wallets (kind, ${column}) values ($1, $2) on conflict (${column}) do nothing`, [kind, id]);
  return (await tx.query<Wallet>(`select id, points, lifetime from public.wallets where ${column} = $1 for update`, [id]))[0]!;
}

/** One new row. False when this exact thing was already in the ledger (paying twice is impossible). */
export async function post(tx: Sql, walletId: string, e: Entry): Promise<boolean> {
  const rows = await tx.query(
    `insert into public.ledger (wallet_id, kind, points, lifetime, ref, group_id, group_day, cap_day, item, at) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     on conflict (wallet_id, kind, ref) do nothing returning id`,
    [walletId, e.kind, e.points, e.lifetime ?? 0, e.ref, e.groupId ?? null, e.groupDay ?? null, e.capDay ?? null, e.item ?? null, e.at.toISOString()],
  );
  return rows.length > 0;
}

/** The person's own time zone (their phone's); the group's until the phone has said. */
export async function zoneOf(db: Sql, userId: string, fallback: string): Promise<string> {
  const zone = (await db.query<{ timezone: string | null }>('select timezone from public.users where id = $1', [userId]))[0]?.timezone;
  return zone && isTimeZone(zone) ? zone : fallback;
}

async function earnedOn(db: Sql, walletId: string, capDay: DayKey): Promise<number> {
  return Number((await db.query<{ n: number | string }>('select coalesce(sum(points), 0)::int as n from public.ledger where wallet_id = $1 and cap_day = $2', [walletId, capDay]))[0]!.n);
}

/**
 * Something earned: the doer gets it up to their daily 100 (all groups together, 4am to 4am on their own phone); for a
 * job the pot gets its 30% on top, worked out on the full points; and a group's first job pays its creator 200, outside
 * the cap, if the group has 3 members.
 */
export async function award(tx: Sql, a: { userId: string; group: { id: string; creator: string; timezone: string }; what: PointsFor; ref: string; day: DayKey; at: Date }): Promise<void> {
  const wallet = await lockWallet(tx, { userId: a.userId });
  const full = pointsFor(a.what);
  const capDay = dayKeyAt(a.at, await zoneOf(tx, a.userId, a.group.timezone));
  const { toWallet } = capPoints(await earnedOn(tx, wallet.id, capDay), full);
  const base = { ref: a.ref, groupId: a.group.id, groupDay: a.day, at: a.at };
  if (toWallet > 0) await post(tx, wallet.id, { ...base, kind: a.what, points: toWallet, lifetime: toWallet, capDay });
  if (a.what !== 'job' && a.what !== 'perfect_job') return;

  const pot = await lockWallet(tx, { potOf: a.group.id });
  await post(tx, pot.id, { ...base, kind: 'pot_bonus', points: potBonus(full) });
  const done = await tx.query<{ n: number | string }>(`select count(*)::int as n from public.jobs where group_id = $1 and kind <> 'caress' and state in ('done', 'rescued')`, [a.group.id]);
  const members = await tx.query<{ n: number | string }>(`select count(*)::int as n from public.members where group_id = $1 and state in ('guest', 'installed', 'active', 'away')`, [a.group.id]);
  const bonus = creatorBonusDue({ firstJobOfGroup: Number(done[0]!.n) === 1, memberCount: Number(members[0]!.n), alreadyPaid: false });
  if (bonus > 0) {
    const creator = await lockWallet(tx, { userId: a.group.creator });
    if (await post(tx, creator.id, { kind: 'creator_bonus', points: bonus, lifetime: bonus, ref: `group:${a.group.id}`, groupId: a.group.id, at: a.at })) {
      await tx.query(`insert into public.events (name, payload) values ('CreatorBonus', $1)`, [JSON.stringify({ groupId: a.group.id, to: a.group.creator, points: bonus })]);
      // The creator bonus card in the group's chat (02 section 5): wiped after 24 hours like every message.
      const who = (await tx.query<{ nickname: string | null }>(`select nickname from public.members where group_id = $1 and user_id = $2`, [a.group.id, a.group.creator]))[0]?.nickname;
      if (who) await tx.query(`insert into public.messages (group_id, sender, kind, body, sent_at) values ($1, null, 'card', $2, $3)`, [a.group.id, fill(messages.chat.creatorCard, { who, points: bonus }), a.at.toISOString()]);
    }
  }
}

export async function walletOf(db: Sql, userId: string, at: Date, fallbackZone: string): Promise<{ points: number; lifetime: number; today: number; capReached: boolean }> {
  const w = (await db.query<Wallet>('select id, points, lifetime from public.wallets where user_id = $1', [userId]))[0];
  if (!w) return { ...EMPTY, today: 0, capReached: false };
  const today = await earnedOn(db, w.id, dayKeyAt(at, await zoneOf(db, userId, fallbackZone)));
  return { points: w.points, lifetime: w.lifetime, today, capReached: capPoints(today, 1).capped };
}

export async function potOf(db: Sql, groupId: string): Promise<number> {
  return (await db.query<{ points: number }>('select points from public.wallets where group_id = $1', [groupId]))[0]?.points ?? 0;
}

/** What this person really earned in this group today (after the cap), for the Today card. */
export async function earnedInGroup(db: Sql, userId: string, groupId: string, day: DayKey): Promise<number> {
  return Number(
    (
      await db.query<{ n: number | string }>(
        `select coalesce(sum(l.points), 0)::int as n from public.ledger l join public.wallets w on w.id = l.wallet_id
         where w.user_id = $1 and l.group_id = $2 and l.group_day = $3 and l.kind in ('job', 'perfect_job', 'caress')`,
        [userId, groupId, day],
      )
    )[0]!.n,
  );
}

/** Who leads this group's leaderboard (lifetime points; equal points keep the order they joined in), or null at the start. */
export async function leaderOf(db: Sql, groupId: string): Promise<string | null> {
  return (
    (
      await db.query<{ user_id: string }>(
        `select m.user_id from public.members m join public.wallets w on w.user_id = m.user_id
         where m.group_id = $1 and m.state in ('installed', 'active', 'away') and w.lifetime > 0 order by w.lifetime desc, m.joined_at, m.user_id limit 1`,
        [groupId],
      )
    )[0]?.user_id ?? null
  );
}

/** The last movements of a wallet, newest first (the wallet sheet). */
export async function movementsOf(db: Sql, userId: string): Promise<{ kind: string; points: number; item: string | null; job: string | null; at: string | Date }[]> {
  return db.query(
    `select l.kind, l.points, l.item, j.kind as job, l.at from public.ledger l join public.wallets w on w.id = l.wallet_id
     left join public.jobs j on j.id = (case when l.kind in ('job', 'perfect_job') and l.ref ~ '^job:[0-9]+$' then substr(l.ref, 5)::bigint end) where w.user_id = $1 order by l.id desc limit $2`,
    [userId, config.shop.walletMovements],
  );
}

/** Two accounts become one (Restore, or a web guest who got the app): the points and lifetime points come along. */
export async function mergeWallets(tx: Sql, from: string, to: string, at: Date): Promise<void> {
  const [a, b] = [await lockWallet(tx, { userId: from }), await lockWallet(tx, { userId: to })];
  if (a.points === 0 && a.lifetime === 0) return;
  const ref = `merge:${from}`;
  await post(tx, a.id, { kind: 'merge', points: -a.points, lifetime: -a.lifetime, ref, at });
  await post(tx, b.id, { kind: 'merge', points: a.points, lifetime: a.lifetime, ref, at });
}
