import { shopItem, starterOutfit, type BuiltLook, type Outfit, type RoomSpot, type Worn } from '../_shared/config.ts';
import { sameOutfit, takeOffLocked, wornKey, type RoomPlacements } from '../_shared/economy.ts';
import type { DayKey } from '../_shared/day.ts';
import type { Sql } from './ports.ts';

/**
 * What a Sam owns, wears and has in his room (M5; GRUMANI 7 "Ownership", "Keeping items", "A locked item Sam is
 * wearing"). Rules in _shared/economy.ts.
 */

export interface OwnedRow {
  id: string;
  item: string;
  colour: number;
  source: 'points' | 'group' | 'store' | 'plus';
  bought_by: string | null;
  /** Taken with Grumani+ by someone whose Grumani+ is not active now. */
  locked: boolean;
}

export async function ownedOf(db: Sql, groupId: string, now: Date): Promise<OwnedRow[]> {
  return db.query<OwnedRow>(
    `select o.id, o.item, o.colour, o.source, o.bought_by, (o.source = 'plus' and not coalesce(e.active_until > $2::timestamptz, false)) as locked
     from public.owned_items o left join public.entitlements e on e.user_id = o.bought_by
     where o.group_id = $1 and o.revoked_at is null order by o.at, o.id`,
    [groupId, now.toISOString()],
  );
}

/** The free things: the outfit the group chose, and the starter scarf (every spot's starter piece is "nothing placed"). */
export function starterItems(look: BuiltLook): Worn[] {
  const s = starterOutfit(look);
  return [s.top, s.bottom, s.shoes, ...(s.hat ? [s.hat] : []), ...s.accs, s.hair, s.hairColour];
}

/** Everything he can have on or in his room right now: his own free things and whatever is owned and not locked. */
export function usableSet(look: BuiltLook, owned: readonly OwnedRow[]): Set<string> {
  return new Set([...starterItems(look), ...owned.filter((o) => !o.locked)].map(wornKey));
}

const json = <T>(v: T | string): T => (typeof v === 'string' ? (JSON.parse(v) as T) : v);

export interface Wardrobe {
  outfit: Outfit | null;
  outfitBy: string | null;
  room: RoomPlacements;
}
export async function wardrobeOf(db: Sql, groupId: string): Promise<Wardrobe> {
  const g = (await db.query<{ outfit: Outfit | string | null; outfit_by: string | null; room: RoomPlacements | string }>('select outfit, outfit_by, room from public.groups where id = $1', [groupId]))[0];
  return { outfit: g?.outfit ? json(g.outfit) : null, outfitBy: g?.outfit_by ?? null, room: g ? json(g.room) : {} };
}

/** Something new for this Sam. Returns the row's id, or null when he already has it for good. */
export async function giveItem(tx: Sql, groupId: string, w: Worn, source: OwnedRow['source'], by: string | null, at: Date): Promise<string | null> {
  // A Grumani+ item (or a refunded one) can be bought outright or re-taken; anything else he owns stays as it was.
  const rows = await tx.query<{ id: string }>(
    `insert into public.owned_items (group_id, item, colour, source, bought_by, at) values ($1, $2, $3, $4, $5, $6)
     on conflict (group_id, item, colour) do update set source = excluded.source, bought_by = excluded.bought_by, at = excluded.at, revoked_at = null
       where public.owned_items.source = 'plus' or public.owned_items.revoked_at is not null
     returning id`,
    [groupId, w.item, w.colour, source, by, at.toISOString()],
  );
  if (!rows[0]) return null;
  // Sam posts one line naming who paid once the chat exists (M6a reads this event).
  await tx.query(`insert into public.events (name, payload) values ('ItemBought', $1)`, [JSON.stringify({ groupId, item: w.item, colour: w.colour, source, by })]);
  return rows[0].id;
}

/**
 * The 4:00am close: anything locked (or refunded) that he is wearing comes off and he goes back to what he wore in that
 * slot before, or to the outfit the group first chose; locked room pieces go back to the free starter.
 */
export async function undressLocked(tx: Sql, group: { id: string; look: BuiltLook | null }, now: Date): Promise<void> {
  if (!group.look) return;
  const { outfit, room } = await wardrobeOf(tx, group.id);
  const placed = Object.entries(room) as [RoomSpot, Worn][];
  if (!outfit && placed.length === 0) return;
  const usable = usableSet(group.look, await ownedOf(tx, group.id, now));
  const ok = (w: Worn) => usable.has(wornKey(w));
  const lost: Worn[] = [];
  if (outfit) {
    const starter = starterOutfit(group.look);
    const earlier = (await tx.query<{ outfit: Outfit | string }>('select outfit from public.outfit_changes where group_id = $1 order by id desc limit 60', [group.id])).map((r) => json<Outfit>(r.outfit));
    const off = takeOffLocked(outfit, earlier, starter, ok);
    if (off.removed.length > 0) {
      lost.push(...off.removed);
      const plain = sameOutfit(off.outfit, starter);
      await tx.query('update public.groups set outfit = $2, outfit_by = case when $3 then null else outfit_by end where id = $1', [group.id, plain ? null : JSON.stringify(off.outfit), plain]);
    }
  }
  const kept = placed.filter(([, w]) => ok(w));
  if (kept.length < placed.length) {
    lost.push(...placed.filter(([, w]) => !ok(w)).map(([, w]) => w));
    await tx.query('update public.groups set room = $2 where id = $1', [group.id, JSON.stringify(Object.fromEntries(kept))]);
  }
  if (lost.length > 0) await tx.query(`insert into public.events (name, payload) values ('ItemsLocked', $1)`, [JSON.stringify({ groupId: group.id, items: lost.map((w) => shopItem(w.item)?.name ?? w.item) })]);
}

export async function recordOutfit(tx: Sql, groupId: string, userId: string, day: DayKey, outfit: Outfit, at: Date): Promise<void> {
  await tx.query('insert into public.outfit_changes (group_id, user_id, day, outfit, at) values ($1, $2, $3, $4, $5)', [groupId, userId, day, JSON.stringify(outfit), at.toISOString()]);
  await tx.query('update public.groups set outfit = $2, outfit_by = $3 where id = $1', [groupId, JSON.stringify(outfit), userId]);
}
