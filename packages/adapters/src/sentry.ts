import { config } from '@grumani/config';
import type { CrashAdapter, CrashContext } from './crash';
import { failOpenSync } from './failOpen';

/**
 * Live Sentry crash adapter. The real `@sentry/react-native` is handed in by the app's wiring
 * (apps/mobile/src/shell/vendors), so this package imports no vendor SDK. It fails open.
 * Version and last checked: @sentry/react-native 8.x, Expo plugin guide, 14 Dec 2026.
 */
export interface SentryLike {
  captureException(error: unknown, hint?: { tags?: Record<string, string> }): unknown;
}

export function createSentryCrashAdapter(sentry: SentryLike, enabled: boolean = config.flags.crashReportingEnabled): CrashAdapter {
  return {
    report(error: unknown, context?: CrashContext) {
      if (!enabled) return;
      // Only the screen name is ever attached: no user, no chat text.
      const tags = context?.screen ? { screen: context.screen } : undefined;
      failOpenSync(() => sentry.captureException(error, tags ? { tags } : undefined), undefined);
    },
  };
}
