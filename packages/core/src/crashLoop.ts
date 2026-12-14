import { config } from '@grumani/config';

/**
 * ARCHITECTURE-RULES 9.6: three crashes within five minutes clears the saved screen data
 * (never the sign-in or the account) and reopens on a fresh load.
 * Pure: the app stores `history` (epoch milliseconds) and asks what to do.
 */
export interface CrashLoopResult {
  /** Crash times still inside the window, newest last. */
  history: number[];
  /** True when the saved screen data must be cleared before the next start. */
  clearSavedScreenData: boolean;
}

export function recordCrash(
  history: readonly number[],
  nowMs: number,
  rules: { crashLoopCrashes: number; crashLoopWindowMs: number } = config.resilience,
): CrashLoopResult {
  const recent = [...history, nowMs].filter((t) => nowMs - t <= rules.crashLoopWindowMs && t <= nowMs);
  return { history: recent, clearSavedScreenData: recent.length >= rules.crashLoopCrashes };
}

/** After the clear, the history starts again so the next crash does not clear twice. */
export function resetCrashHistory(): number[] {
  return [];
}

/** At startup: were there already three crashes inside the window? Then clear the saved screen data first. */
export function crashLoopDetected(
  history: readonly number[],
  nowMs: number,
  rules: { crashLoopCrashes: number; crashLoopWindowMs: number } = config.resilience,
): boolean {
  return history.filter((t) => nowMs - t <= rules.crashLoopWindowMs && t <= nowMs).length >= rules.crashLoopCrashes;
}
