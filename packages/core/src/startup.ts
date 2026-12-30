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

/**
 * M7, the forced update: true when this app is older than the oldest version the server still works with. Anything
 * that is not a plain version number (1, 1.2, 1.2.3) never holds anyone back: a wrong setting must not lock people out.
 */
export function mustUpdate(appVersion: string, minAppVersion: string | null | undefined): boolean {
  const parts = (v: string) => (/^\d+(\.\d+){0,2}$/.test(v.trim()) ? v.trim().split('.').map(Number) : null);
  const app = parts(appVersion);
  const min = minAppVersion ? parts(minAppVersion) : null;
  if (!app || !min) return false;
  for (let i = 0; i < 3; i++) {
    const [a, m] = [app[i] ?? 0, min[i] ?? 0];
    if (a !== m) return a < m;
  }
  return false;
}
