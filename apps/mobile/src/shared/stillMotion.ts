import { useSyncExternalStore } from 'react';

/**
 * Test builds only: "still pictures" for the Android phone check. Google's emulator tool waits for the screen to go
 * quiet before every step (up to 10 seconds each time), so Sam's breathing, blinking and flies and a game's 30 frames
 * a second made one journey take over an hour. The Android journey opens grumani://test/still (read only when the test
 * tools are on, never in a store build); from then on the loops stand still and a game's clock moves twice a second.
 * The rules, timers and scores are the same; only the drawing is calmer. The iPhone journey keeps the real motion.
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

/** The link the Android journey opens. */
export function isStillLink(link: string): boolean {
  return /^grumani:\/\/test\/still(?:[/?#]|$)/.test(link);
}
