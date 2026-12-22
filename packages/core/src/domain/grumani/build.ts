import { config, CARD_IDS, cardOptions, everydayOptions, type BuildBase, type CardId } from '@grumani/config';

/**
 * Building a Grumani together (M3): the rules. 01-WEB-AND-ONBOARDING section 2 ("The rules every flow follows").
 * Pure functions only: no clock, no network, no database. The server runs this same file (copied by
 * scripts/sync-edge-shared.mjs), so the phones, the web page and the server can never disagree.
 *
 * This file must stay self-contained (no relative imports): the copy for the server has to work on its own.
 */

export const BUILD_CARDS: readonly CardId[] = CARD_IDS;

/** How many cards one person may take: B = 12 / N rounded down; the first R = 12 mod N people to join take B + 1. */
export function allowanceAt(groupSize: number, joinIndex: number): number {
  const n = Math.max(1, Math.min(BUILD_CARDS.length, Math.floor(groupSize)));
  const base = Math.floor(BUILD_CARDS.length / n);
  const extraFor = BUILD_CARDS.length % n;
  return joinIndex < extraFor ? base + 1 : base;
}

export interface BuildMember {
  userId: string;
  joinedAt: string;
  /** Pressed Done on "Pick your parts" (or skipped it because every card was taken). */
  done: boolean;
}

export interface BuildPart {
  card: CardId;
  pickedBy: string | null;
  option: string | null;
}

/** People in the order they joined (the creator is always first); ties go by id so every machine agrees. */
export function joinOrder(members: readonly BuildMember[]): BuildMember[] {
  return [...members].sort((a, b) => a.joinedAt.localeCompare(b.joinedAt) || a.userId.localeCompare(b.userId));
}

/** A person's allowance in this group. Anyone past the N the creator chose takes the smaller share (13 Dec). */
export function allowanceFor(groupSize: number, members: readonly BuildMember[], userId: string): number {
  const i = joinOrder(members).findIndex((m) => m.userId === userId);
  return allowanceAt(groupSize, i < 0 ? members.length : i);
}

export type PickRefusal = 'not_building' | 'unknown_card' | 'unknown_option' | 'taken' | 'allowance';
export type PickDecision = { ok: true } | { ok: false; reason: PickRefusal; takenBy?: string };

/**
 * Taking a card and choosing its option, in one step. Last come, last served: the first person to choose a card
 * gets it; a later person sees "Just taken by Sara". A person may change their own card until birth (the last
 * change wins) and may hold up to their allowance.
 */
export function decidePick(f: {
  building: boolean;
  base: BuildBase;
  card: string;
  option: string;
  me: string;
  allowance: number;
  parts: readonly BuildPart[];
}): PickDecision {
  if (!f.building) return { ok: false, reason: 'not_building' };
  if (!(BUILD_CARDS as readonly string[]).includes(f.card)) return { ok: false, reason: 'unknown_card' };
  const card = f.card as CardId;
  if (!cardOptions(card, f.base).includes(f.option)) return { ok: false, reason: 'unknown_option' };
  const current = f.parts.find((p) => p.card === card);
  if (current?.pickedBy && current.pickedBy !== f.me) return { ok: false, reason: 'taken', takenBy: current.pickedBy };
  if (current?.pickedBy === f.me) return { ok: true };
  const mine = f.parts.filter((p) => p.pickedBy === f.me).length;
  if (mine >= f.allowance) return { ok: false, reason: 'allowance' };
  return { ok: true };
}

export function pickedCount(parts: readonly BuildPart[]): number {
  return parts.filter((p) => p.pickedBy !== null && p.option !== null).length;
}

/** Open cards: nobody has chosen them yet. */
export function openCards(parts: readonly BuildPart[]): CardId[] {
  return BUILD_CARDS.filter((c) => !parts.some((p) => p.card === c && p.pickedBy !== null && p.option !== null));
}

/** When the 8 hours end. The countdown starts when the creator presses Next on the group screen. */
export function buildEndsAt(startedAt: string): string {
  return new Date(new Date(startedAt).getTime() + config.build.deadlineHours * 60 * 60 * 1000).toISOString();
}

export type BirthReason = 'all_picked' | 'deadline';

/** He is born when all 12 cards are picked, or the 8 hours pass (Finish early is the creator's own action). */
export function birthDue(f: { building: boolean; parts: readonly BuildPart[]; endsAt: string; now: Date }): BirthReason | null {
  if (!f.building) return null;
  if (pickedCount(f.parts) >= BUILD_CARDS.length) return 'all_picked';
  if (f.now.getTime() >= new Date(f.endsAt).getTime()) return 'deadline';
  return null;
}

/** Someone still has to pick: they joined, have not pressed Done, and there is still a card for them to take. */
export function waitingFor(members: readonly BuildMember[], parts: readonly BuildPart[]): BuildMember[] {
  if (openCards(parts).length === 0) return [];
  return members.filter((m) => !m.done && !parts.some((p) => p.pickedBy === m.userId));
}

/** "Finish early" is the creator's, and only once everyone who opened the link has picked. */
export function canFinishEarly(f: { building: boolean; isCreator: boolean; members: readonly BuildMember[]; parts: readonly BuildPart[] }): boolean {
  return f.building && f.isCreator && waitingFor(f.members, f.parts).length === 0;
}

/** At birth, every card nobody chose gets a random option (from the same creation catalogue). */
export function randomFill(base: BuildBase, parts: readonly BuildPart[], randomInt: (n: number) => number): { card: CardId; option: string }[] {
  return openCards(parts).map((card) => {
    const options = everydayOptions(card, base);
    return { card, option: options[randomInt(options.length)]! };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Names: one suggestion and one vote each; most votes wins; a tie goes to the earliest suggestion; default Sam.
// ---------------------------------------------------------------------------------------------------------------

export const DEFAULT_NAME = 'Sam';

export interface NameSuggestion {
  id: string;
  name: string;
  createdAt: string;
  votes: number;
}

export function nameWinner(suggestions: readonly NameSuggestion[]): string {
  const best = [...suggestions].sort((a, b) => b.votes - a.votes || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))[0];
  return best ? best.name : DEFAULT_NAME;
}

export type NameCheckResult = { ok: true; value: string } | { ok: false; reason: 'empty' | 'too_long' };

export function checkMascotName(input: string): NameCheckResult {
  const value = input.trim().replace(/\s+/g, ' ');
  if (!value) return { ok: false, reason: 'empty' };
  if ([...value].length > config.build.nameMaxLength) return { ok: false, reason: 'too_long' };
  return { ok: true, value };
}

/** Two suggestions are the same name whatever the capitals. */
export function sameName(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
}

// ---------------------------------------------------------------------------------------------------------------
// The group type card (5b): creator only, once, skippable.
// ---------------------------------------------------------------------------------------------------------------

export const GROUP_TYPES = ['close_friends', 'family', 'school', 'sports', 'housemates', 'club', 'work', 'other'] as const;
export type GroupType = (typeof GROUP_TYPES)[number];

// ---------------------------------------------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------------------------------------------

/**
 * He/his/him, she/her/her or they/their/them by the base (01 section 2, "Pronouns"), with the verb forms that change
 * with them ("he's" / "they're", "arrives" / "arrive"). Before the creator chooses, they/them (owner, 17 Dec: nothing
 * gendered before the choice).
 */
export function pronouns(base: BuildBase | null | undefined): { he: string; his: string; him: string; He: string; His: string; heIs: string; HeIs: string; arrives: string } {
  if (base === 'm') return { he: 'he', his: 'his', him: 'him', He: 'He', His: 'His', heIs: "he's", HeIs: 'He is', arrives: 'arrives' };
  if (base === 'f') return { he: 'she', his: 'her', him: 'her', He: 'She', His: 'Her', heIs: "she's", HeIs: 'She is', arrives: 'arrives' };
  return { he: 'they', his: 'their', him: 'them', He: 'They', His: 'Their', heIs: "they're", HeIs: 'They are', arrives: 'arrive' };
}

/** "7h 12m" (Grumani-onboarding-2.png). Never below "0h 00m". */
export function timeLeft(endsAt: string, now: Date): string {
  const ms = Math.max(0, new Date(endsAt).getTime() - now.getTime());
  const minutes = Math.ceil(ms / 60000);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

/** The share of the 8 hours already gone, 0 to 1 (the bar under the countdown). */
export function buildProgress(endsAt: string, now: Date): number {
  const total = config.build.deadlineHours * 60 * 60 * 1000;
  const left = Math.max(0, new Date(endsAt).getTime() - now.getTime());
  return Math.min(1, Math.max(0, 1 - left / total));
}
