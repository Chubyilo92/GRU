import * as Sentry from '@sentry/react-native';
import { createSentryCrashAdapter } from '@grumani/adapters';
import type { CrashAdapter } from '@grumani/adapters';

/**
 * Sentry wiring. The DSN comes from an EAS environment variable (EXPO_PUBLIC_SENTRY_DSN); with no DSN it stays off.
 * sendDefaultPii false, no session replay, no screenshots, no user, no request data, no chat text
 * (docs/TECH-COMPLIANCE.md section 1). It fails open: the app runs the same without it.
 */
export function createCrashAdapter(): CrashAdapter {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  try {
    Sentry.init({
      dsn,
      enabled: Boolean(dsn),
      sendDefaultPii: false,
      attachScreenshot: false,
      attachViewHierarchy: false,
      tracesSampleRate: 0,
      beforeSend(event) {
        delete event.user;
        delete event.request;
        return event;
      },
    });
  } catch {
    // fail open
  }
  return createSentryCrashAdapter(Sentry);
}
