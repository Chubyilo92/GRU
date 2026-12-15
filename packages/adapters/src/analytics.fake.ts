import type { AnalyticsAdapter, EventProperties } from './analytics';

export function createFakeAnalytics(): AnalyticsAdapter & { events: { event: string; properties?: EventProperties }[] } {
  const events: { event: string; properties?: EventProperties }[] = [];
  return {
    events,
    track(event, properties) {
      events.push({ event, properties });
    },
  };
}
