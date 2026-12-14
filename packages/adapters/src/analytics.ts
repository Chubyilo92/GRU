/**
 * Analytics adapter (PostHog, EU cloud). Version and last checked: PostHog React Native docs, 14 Dec 2026.
 * Autocapture off, session recording off, no advertising ID, never chat content (TECH-COMPLIANCE 1).
 */
export type EventProperties = Record<string, string | number | boolean>;

export interface AnalyticsAdapter {
  track(event: string, properties?: EventProperties): void;
}
