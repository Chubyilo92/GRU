import { coloursADay, config, ITEM_CLASHES, shopItem, shopItems, type Outfit, type RoomSpot, type ShopItem, type Worn } from '@grumani/config';
import { addDays, dayKeyAt, type DayKey } from './day';

/**
 * The economy's rules (M5): prices, spending votes and chipping in, the wardrobe's lock, Grumani+'s week and what
 * happens to its items. GRUMANI.md section 7 and section 16 (12, 15). What is earned (points, the pot's 30%, the daily
 * cap, the creator bonus) lives in care.ts. Pure functions; the server runs the same code.
 */

// ---------------------------------------------------------------------------------------------------------------
// The shop
// ---------------------------------------------------------------------------------------------------------------

/** "The shop opens on day 7. Once open, it stays open, even if Sam slips back": his best day decides. */
export const shopIsOpen = (bestDay: number): boolean => bestDay >= config.shop.opensOnDay;

/** A steady, well mixed number from a text, the same on every phone and on the server (FNV-1a, then murmur's last mix). */
function numberFrom(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

const dayNumber = (day: DayKey): number => Math.round(new Date(`${day}T00:00:00Z`).getTime() / 86_400_000);

/** What hangs together and takes turns: a section (or a spot of the room), things to wear and hair colours apart, points and Premium apart. */
const rackOf = (i: ShopItem): string => `${i.section}/${i.spot ?? ''}`;
const RACKS = new Map<string, { points: ShopItem[][]; premium: ShopItem[] }>();
for (const i of shopItems) {
  const rack = RACKS.get(rackOf(i)) ?? { points: [], premium: [] };
  RACKS.set(rackOf(i), rack);
  if (i.price === null) rack.premium.push(i);
  else {
    const peers = rack.points.find((p) => p[0]!.slot === i.slot);
    if (peers) peers.push(i);
    else rack.points.push([i]);
  }
}

/** Points items hang every second day: one half today, the other half tomorrow. */
const POINTS_CYCLE = 2;
type Turns = Map<string, { place: number; cycle: number }>;
const turnsOf = new Map<string, Turns>();

/** This person's turns: who hangs with whom is dealt once for each person, so two people see different things on a day. */
function turns(person: string): Turns {
  const known = turnsOf.get(person);
  if (known) return known;
  const dealt = (items: readonly ShopItem[]) => items.map((item) => ({ item, at: numberFrom(`${person}/${item.id}`) })).sort((a, b) => a.at - b.at).map((x) => x.item);
  const out: Turns = new Map();
  for (const { points, premium } of RACKS.values()) {
    const tiles = Array.from({ length: POINTS_CYCLE }, () => 0);
    for (const peers of points)
      dealt(peers).forEach((item, place) => {
        out.set(item.id, { place, cycle: POINTS_CYCLE });
        tiles[place % POINTS_CYCLE]! += coloursADay(item);
      });
    // Never more than one Premium thing to four for points, also on the day with fewer of those.
    const atMost = Math.max(1, Math.floor(Math.min(...tiles) / 4));
    const cycle = Math.max(POINTS_CYCLE, Math.ceil(premium.length / atMost));
    dealt(premium).forEach((item, place) => out.set(item.id, { place, cycle }));
  }
  if (turnsOf.size > 200) turnsOf.clear();
  turnsOf.set(person, out);
  return out;
}

/** How many times this item has hung in this person's shop by today, or null when it is not out today. */
function showing(item: ShopItem, person: string, day: DayKey): number | null {
  const turn = turns(person).get(item.id);
  if (!turn) return null;
  const n = dayNumber(day) + turn.place;
  return n % turn.cycle === 0 ? n / turn.cycle : null;
}

/**
 * The colours of an item in this person's shop today; none when the item itself is not out (owner, 24 Dec: "I see some
 * items. Tomorrow I'll see different items. Another user will see what I saw today"). Nothing that hangs today hangs
 * tomorrow. A Premium item comes in one colour, going round all of them in an order drawn again every round; a points
 * item in `coloursADay`, dealt like a pack of cards shuffled for this person: the next time it brings the next ones.
 */
export function todaysColours(item: ShopItem, person: string, day: DayKey): number[] {
  const time = showing(item, person, day);
  if (time === null) return [];
  const n = item.colours.length;
  const out = coloursADay(item);
  if (out >= n) return item.colours.map((_, c) => c);
  if (out === 1) {
    const start = numberFrom(`${person}:${item.id}`);
    const turn = time + (Math.floor(start / n) % n);
    const backwards = numberFrom(`${item.id}:${Math.floor(turn / n)}:${person}`) % 2 === 1;
    const step = turn % n;
    return [((start % n) + (backwards ? n - step : step)) % n];
  }
  const pack = item.colours.map((_, c) => ({ c, at: numberFrom(`${person}:${item.id}:${c}`) })).sort((a, b) => a.at - b.at);
  return Array.from({ length: out }, (_, k) => pack[(time * out + k) % n]!.c);
}

/**
 * The shop's rail today, this person's own order: the colours of one item are spread out, not side by side, hairstyles
 * come before hair colours, and one Premium thing hangs after every four for points, so 80 / 20 is what you see as you
 * scroll.
 */
export function todaysRail(items: readonly ShopItem[], person: string, day: DayKey): Worn[] {
  const tiles = items.flatMap((item) =>
    todaysColours(item, person, day).map((colour, turn) => ({ item, colour, at: numberFrom(`${day}:${item.id}:${person}`), turn: (item.slot === 'hairColour' ? 100 : 0) + turn })),
  );
  const hang = (premium: boolean): Worn[] =>
    tiles
      .filter((t) => (t.item.price === null) === premium)
      .sort((a, b) => a.turn - b.turn || a.at - b.at)
      .map((t) => ({ item: t.item.id, colour: t.colour }));
  const [points, premium] = [hang(false), hang(true)];
  const rail: Worn[] = [];
  for (let k = 0; k < points.length || premium.length > 0; k += 4) rail.push(...points.slice(k, k + 4), ...premium.splice(0, 1));
  return rail;
}

/** Can this person buy this colour today? */
export const colourIsOut = (item: ShopItem, colour: number, person: string, day: DayKey): boolean => todaysColours(item, person, day).includes(colour);

/** An extra colour of an owned item costs 30% of its full price: 15, 45 or 120 points. */
export const extraColourPrice = (price: number): number => Math.round(price * config.shop.extraColourRate);

/** What this colour costs in points: the full price, or the extra-colour price once he owns the item. Null = Premium. */
export function priceOf(item: ShopItem, ownsAnotherColour: boolean): number | null {
  if (item.price === null) return null;
  return ownsAnotherColour ? extraColourPrice(item.price) : item.price;
}

// ---------------------------------------------------------------------------------------------------------------
// The spending vote and chipping in
// ---------------------------------------------------------------------------------------------------------------

/** What the pot can still promise: its points minus what an open vote is holding. */
export const potAvailable = (pot: number, onHold: number): number => Math.max(0, pot - onHold);

/** The pot pays whatever the chip-ins do not. */
export const potShare = (price: number, chippedIn: number): number => Math.max(0, price - chippedIn);

/** The least the person who asks must chip in so the pot and the chip-ins together cover the price. */
export const chipInNeeded = (price: number, available: number): number => Math.max(0, price - available);

/** The amounts the Chip in sheet offers: 10, 25, 50 and the rest, up to what is still needed and what the person has. */
export function chipInAmounts(stillNeeded: number, wallet: number): number[] {
  const most = Math.min(stillNeeded, wallet);
  if (most <= 0) return [];
  return [...new Set([...config.votes.chipInAmounts.filter((a) => a < most), most])];
}

export type SpendOutcome = 'open' | 'passed' | 'tie' | 'failed';

/**
 * "Majority of members active in the last 7 days, vote closes after 8h, a tie means no buy"; the person asking counts
 * as one yes. It ends the moment the result is certain (ballots are final), and at 8 hours at the latest.
 */
export function spendOutcome(v: { voters: readonly string[]; ballots: readonly { voter: string; yes: boolean }[]; timeUp: boolean }): SpendOutcome {
  const counted = v.ballots.filter((b) => v.voters.includes(b.voter));
  const yes = counted.filter((b) => b.yes).length;
  const no = counted.length - yes;
  const n = v.voters.length;
  if (yes * 2 > n) return 'passed';
  // Even if everyone left says yes there is no majority any more.
  if ((n - no) * 2 <= n) return yes === no ? 'tie' : 'failed';
  if (!v.timeUp) return 'open';
  return yes === no ? 'tie' : 'failed';
}

/** Who has a say: members using the app, not away, who were active in the last 7 days; the person asking always. */
export function spendVoters(members: readonly { userId: string; app: boolean; away: boolean; lastActive: string }[], asker: string, now: Date): string[] {
  const since = now.getTime() - config.votes.spendingMajorityActiveWithinDays * 86_400_000;
  return members.filter((m) => m.userId === asker || (m.app && !m.away && new Date(m.lastActive).getTime() >= since)).map((m) => m.userId);
}

// ---------------------------------------------------------------------------------------------------------------
// Grumani+: 2 Premium items a week
// ---------------------------------------------------------------------------------------------------------------

/** The Grumani+ week a moment falls in, named by its Monday: it turns over on Monday at 4:00am in the person's own time zone. */
export function plusWeek(now: Date, timezone: string): DayKey {
  const day = dayKeyAt(now, timezone);
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

/** How many of the week's 2 are left. Unused ones never carry over (each week counts only its own). */
export const plusLeft = (takenThisWeek: number): number => Math.max(0, config.shop.grumaniPlusItemsPerWeek - takenThisWeek);

/** Active until the paid period (or the store's grace period) runs out; cancelling does not end it early. */
export const plusIsActive = (activeUntil: string | null, now: Date): boolean => activeUntil !== null && new Date(activeUntil).getTime() > now.getTime();

// ---------------------------------------------------------------------------------------------------------------
// The wardrobe
// ---------------------------------------------------------------------------------------------------------------

/**
 * Who dressed him keeps him 2 hours: nobody else can change him until then. That person can go on changing him as often
 * as they like (owner, 24 Dec: no limit on changes a day), which does not make the 2 hours longer. `changes` are the
 * last day's, oldest first. Null when anyone can dress him.
 */
export function outfitLock(changes: readonly { by: string | null; at: string }[], now: Date): { by: string | null; until: string } | null {
  let lock: { by: string | null; until: number } | null = null;
  for (const c of changes) {
    const at = new Date(c.at).getTime();
    if (lock && at < lock.until && lock.by === c.by) continue;
    lock = { by: c.by, until: at + config.shop.outfitLockHours * 3_600_000 };
  }
  return lock && lock.until > now.getTime() ? { by: lock.by, until: new Date(lock.until).toISOString() } : null;
}

const same = (a: Worn, b: Worn): boolean => a.item === b.item && a.colour === b.colour;
export const wornKey = (w: Worn): string => `${w.item}:${w.colour}`;

/** The clash that stops an accessory being worn with a hat ("No headphones with a cap"), or null. */
export function clashOf(hat: Worn | null, acc: Worn): { hat: string; acc: string } | null {
  const h = hat ? shopItem(hat.item)?.name : undefined;
  const a = shopItem(acc.item)?.name;
  return h && a && ITEM_CLASHES.some(([x, y]) => x === h && y === a) ? { hat: h, acc: a } : null;
}

export type OutfitProblem = 'unknown_item' | 'not_owned' | 'clash' | 'too_many';

/** Can he wear this? Every item in its own slot, owned and not locked, at most 2 accessories, and no clash. */
export function outfitProblem(o: Outfit, usable: (w: Worn) => boolean): OutfitProblem | null {
  const slots = [['top', o.top], ['bottom', o.bottom], ['shoes', o.shoes], ['hat', o.hat], ['hair', o.hair], ['hairColour', o.hairColour], ...o.accs.map((a) => ['acc', a] as const)] as const;
  for (const [slot, w] of slots) {
    if (!w) continue;
    const item = shopItem(w.item);
    if (!item || item.slot !== slot || !item.colours[w.colour]) return 'unknown_item';
  }
  if (o.accs.length > config.shop.maxAccessories || new Set(o.accs.map((a) => a.item)).size !== o.accs.length) return 'too_many';
  if (slots.some(([, w]) => w && !usable(w))) return 'not_owned';
  return o.accs.some((a) => clashOf(o.hat, a)) ? 'clash' : null;
}

export function sameOutfit(a: Outfit, b: Outfit): boolean {
  const set = (o: Outfit) => [o.top, o.bottom, o.shoes, o.hair, o.hairColour].map(wornKey).concat(o.hat ? `hat:${wornKey(o.hat)}` : '-', o.accs.map(wornKey).sort().join(','));
  return set(a).join('|') === set(b).join('|');
}

/**
 * "A locked item Sam is wearing comes off at the next 4:00am day close and he goes back to what he wore in that slot
 * before; if that is gone too, he gets the piece the group first chose." `earlier` is newest first. Returns the outfit
 * and the items that came off.
 */
export function takeOffLocked(now: Outfit, earlier: readonly Outfit[], starter: Outfit, usable: (w: Worn) => boolean): { outfit: Outfit; removed: Worn[] } {
  const removed: Worn[] = [];
  const back = <K extends 'top' | 'bottom' | 'shoes' | 'hat' | 'hair' | 'hairColour'>(k: K): Outfit[K] => {
    const w = now[k];
    if (!w || usable(w)) return w;
    removed.push(w);
    const before = earlier.map((e) => e[k]).find((e) => !e || (!same(e, w) && usable(e)));
    return before === undefined ? starter[k] : before;
  };
  const outfit: Outfit = { top: back('top'), bottom: back('bottom'), shoes: back('shoes'), hat: back('hat'), hair: back('hair'), hairColour: back('hairColour'), accs: [] };
  const kept = now.accs.filter((a) => usable(a) || (removed.push(a), false));
  if (kept.length < now.accs.length) {
    const before = earlier.find((e) => e.accs.every(usable))?.accs ?? starter.accs;
    for (const a of before) if (kept.length < now.accs.length && !kept.some((x) => x.item === a.item)) kept.push(a);
  }
  // Something coming back must never clash with what stayed on: the accessory gives way.
  outfit.accs = kept.filter((a) => !clashOf(outfit.hat, a));
  return { outfit, removed };
}

// ---------------------------------------------------------------------------------------------------------------
// The room
// ---------------------------------------------------------------------------------------------------------------

/** What is in each spot; a spot with nothing named keeps its free starter piece (the scarf, for the Grumani mark). */
export type RoomPlacements = Partial<Record<RoomSpot, Worn>>;

/** Decorate has no lock and is not an outfit change: only the right spot and an owned, unlocked piece. */
export function placeProblem(spot: RoomSpot, w: Worn | null, usable: (w: Worn) => boolean): 'unknown_item' | 'not_owned' | null {
  if (!w) return null;
  const item = shopItem(w.item);
  if (!item || item.slot !== 'room' || item.spot !== spot || !item.colours[w.colour]) return 'unknown_item';
  return usable(w) ? null : 'not_owned';
}

// ---------------------------------------------------------------------------------------------------------------
// The leaderboard
// ---------------------------------------------------------------------------------------------------------------

/** Ranked by lifetime points (spending never lowers it); equal points keep the order they joined in. */
export function rankByLifetime<T extends { lifetime: number; joinedAt: string }>(members: readonly T[]): T[] {
  return [...members].sort((a, b) => b.lifetime - a.lifetime || a.joinedAt.localeCompare(b.joinedAt));
}
