import { useSyncExternalStore } from 'react';

/**
 * Test builds only: "still pictures" for the phone check. The phone test tools (Android's and the iPhone's) wait for
 * the screen to go quiet before every step (up to 10 seconds each time), so Sam's breathing, blinking and flies and a
 * game's 30 frames a second made one journey take over an hour. The journeys open grumani://test/still (read only when
 * the test tools are on, never in a store build); from then on the loops stand still and a game's clock moves twice a
 * second. The rules, timers and scores are the same; only the drawing is calmer.
 */
let still = false;
const listeners = new Set<() => void>();

export function setStillMotion(on: boolean): void {
  if (still === on) return;
  still = on;
  listeners.forEach((l) => l());
}

export function isStillMotion(): boolean {
  return still;
}

export function useStillMotion(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => still,
    () => still,
  );
}

/** The link the journeys open. */
export function isStillLink(link: string): boolean {
  return /^grumani:\/\/test\/still(?:[/?#]|$)/.test(link);
}

/** The link the gym's play test opens to set everything moving again, as on a real phone (26 Dec). */
export function isMovingLink(link: string): boolean {
  return /^grumani:\/\/test\/moving(?:[/?#]|$)/.test(link);
}
