import { DANCE_MOVES, type DanceMove } from '@grumani/avatar';
import { useSyncExternalStore } from 'react';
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

const due = new Map<string, { move: DanceMove; need: Need; day: string }>();
const listeners = new Set<() => void>();

/** This person just did this job of this Grumani (`day` is the group's day): he dances when Home shows him next. */
export function danceDue(groupId: string, day: string, kind: JobKind): void {
  due.set(groupId, { move: danceFor(kind), need: needOf(kind), day });
  listeners.forEach((l) => l());
}

/** The move that is waiting (Home paints its pictures while the reward plays, so he starts at once). */
export function useDanceWaiting(groupId: string): { move: DanceMove; need: Need; day: string } | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => due.get(groupId) ?? null,
    () => null,
  );
}

/** The move waiting for this Grumani and the need its job filled, once: none if the day has changed since. */
export function takeDance(groupId: string, day: string): { move: DanceMove; need: Need } | null {
  const d = due.get(groupId);
  if (!d) return null;
  due.delete(groupId);
  listeners.forEach((l) => l());
  return d.day === day ? { move: d.move, need: d.need } : null;
}

export function forgetDances(): void {
  due.clear();
  listeners.forEach((l) => l());
}
