import { DANCE_MOVES, type DanceMove } from '@grumani/avatar';
import { needOf, type JobKind, type Need } from '@grumani/core';

/**
 * Sam's dance after a job (M6d; owner, 29 Dec): one move for each completed job, "real movements, not just text".
 * Which move follows which job is the owner's (29 Dec): fed, the bounce and fist pump; washed, the hitchhiker thumbs;
 * the gym, the low lean and point; the quiz, the finger-guns freeze; the tidy, one of the four.
 * A game is its own screen, so the move waits here until Home shows him again (also after Day complete, or when the
 * person went to the shop or the chat first). Kept only while the app is open.
 */
const AFTER: Record<Exclude<Need, 'tidy'>, DanceMove> = { hunger: 'pump', hygiene: 'hitch', fitness: 'point', brain: 'freeze' };

export function danceFor(kind: JobKind, random: () => number = Math.random): DanceMove {
  const need = needOf(kind);
  return need === 'tidy' ? DANCE_MOVES[Math.min(DANCE_MOVES.length - 1, Math.floor(random() * DANCE_MOVES.length))]! : AFTER[need];
}

const due = new Map<string, { move: DanceMove; day: string }>();

/** This person just did this job of this Grumani (`day` is the group's day): he dances when Home shows him next. */
export function danceDue(groupId: string, day: string, kind: JobKind): void {
  due.set(groupId, { move: danceFor(kind), day });
}

/** The move waiting for this Grumani, once: none if the day has changed since. */
export function takeDance(groupId: string, day: string): DanceMove | null {
  const d = due.get(groupId);
  if (!d) return null;
  due.delete(groupId);
  return d.day === day ? d.move : null;
}

export function forgetDances(): void {
  due.clear();
}
