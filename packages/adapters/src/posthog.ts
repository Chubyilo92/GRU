import { config } from '@grumani/config';
import type { AnalyticsAdapter, EventProperties } from './analytics';
import { failOpenSync } from './failOpen';

/**
 * Live PostHog analytics adapter (EU cloud). The real client is handed in by the app's wiring.
 * Autocapture and session recording stay off in that wiring. It fails open.
 * Version and last checked: posthog-react-native 5.x docs, 14 Dec 2026.
 */
export interface PostHogLike {
  capture(event: string, properties?: Record<string, string | number | boolean>): unknown;
}

export function createPostHogAnalyticsAdapter(posthog: PostHogLike, enabled: boolean = config.flags.analyticsEnabled): AnalyticsAdapter {
  return {
    track(event: string, properties?: EventProperties) {
      if (!enabled) return;
      failOpenSync(() => posthog.capture(event, properties), undefined);
    },
  };
}
