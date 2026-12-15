import PostHog from 'posthog-react-native';
import { createPostHogAnalyticsAdapter } from '@grumani/adapters';
import type { AnalyticsAdapter } from '@grumani/adapters';
import { posthogStorage } from './sqliteStore';

/**
 * PostHog wiring (EU cloud). Key from an EAS environment variable (EXPO_PUBLIC_POSTHOG_KEY); with no key it stays off.
 * Autocapture off (no PostHogProvider is used), session recording off, lifecycle capture off, no advertising ID,
 * never chat content (docs/TECH-COMPLIANCE.md section 1). It fails open.
 */
export function createAnalyticsAdapter(): AnalyticsAdapter {
  const key = process.env.EXPO_PUBLIC_POSTHOG_KEY;
  const host = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://eu.i.posthog.com';
  if (!key) return { track() {} };
  try {
    const client = new PostHog(key, {
      host,
      captureAppLifecycleEvents: false,
      enableSessionReplay: false,
      customStorage: posthogStorage,
    });
    return createPostHogAnalyticsAdapter(client);
  } catch {
    return { track() {} };
  }
}
