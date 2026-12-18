import { fill, messages, type CardId } from '@grumani/config';
import { pronouns } from '@grumani/core';
import type { BuildView } from '@grumani/api';

/** Fill a line with the name and he/she/they by the base (01 section 2, "Pronouns"). */
export function say(text: string, view: Pick<BuildView, 'base' | 'name'> | null, values: Record<string, string | number> = {}): string {
  // Before the creator chooses Boy, Girl or Neither: they/them (owner, 17 Dec).
  const p = pronouns(view?.base ?? null);
  return fill(text, { ...p, name: view?.name ?? messages.me.defaultName, ...values });
}

export const cardLabel = (card: CardId): string => messages.cards[card];
/** "Pick his eye colour", "Sara added his hair". */
export const cardWord = (card: CardId): string => messages.cards[card].toLocaleLowerCase();
/** The board's tiles: the twelfth says "Extra" (Grumani-onboarding-2.png). */
export const tileLabel = (card: CardId): string => (card === 'extra' ? messages.cardTiles.extra : messages.cards[card]);

/** "Jon and Luke", "Jon, Luke and Sara". */
export function people(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${messages.build.and} ${names[names.length - 1]}`;
}

/** What one of your own picks shows on its row ("deep", "afro"). */
export const optionWord = (option: string): string => option.toLocaleLowerCase();
