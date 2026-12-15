import { config } from '@grumani/config';

/**
 * ARCHITECTURE-RULES 9.5: the native splash stays until the first screen is ready. If the server has
 * not answered after 8 seconds, show the last known Home with the "Grumani is taking a break" card,
 * and retry every 30 seconds by itself.
 */
export type StartupPhase = 'waiting' | 'show-saved-home';

export function startupPhase(
  elapsedMs: number,
  serverAnswered: boolean,
  rules: { startupServerWaitMs: number } = config.resilience,
): StartupPhase {
  if (serverAnswered) return 'waiting';
  return elapsedMs >= rules.startupServerWaitMs ? 'show-saved-home' : 'waiting';
}

export function shouldRetryNow(
  msSinceLastTry: number,
  rules: { startupRetryEveryMs: number } = config.resilience,
): boolean {
  return msSinceLastTry >= rules.startupRetryEveryMs;
}
