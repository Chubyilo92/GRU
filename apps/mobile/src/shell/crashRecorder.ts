import { recordCrash, systemClock } from '@grumani/core';
import { crashHistoryStorage } from './vendors/sqliteStore';

type GlobalErrorHandler = (error: unknown, isFatal?: boolean) => void;
interface ErrorUtilsLike {
  getGlobalHandler(): GlobalErrorHandler;
  setGlobalHandler(handler: GlobalErrorHandler): void;
}

/**
 * ARCHITECTURE-RULES 9.6: remember fatal crashes (time only, no personal data) so a crash loop can be spotted at the
 * next start. Sentry already reports the crash itself; this only keeps the times.
 */
export function installCrashRecorder() {
  const utils = (globalThis as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;
  if (!utils) return;
  const previous = utils.getGlobalHandler();
  utils.setGlobalHandler((error, isFatal) => {
    if (isFatal) {
      try {
        const { history } = recordCrash(crashHistoryStorage.read(), systemClock.now().getTime());
        crashHistoryStorage.write(history);
      } catch {
        // never let the recorder cause a second crash
      }
    }
    previous(error, isFatal);
  });
}
