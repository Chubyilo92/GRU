import { ANALYTICS_EVENTS, ANALYTICS_WORD, type AnalyticsPropertyKind } from './analyticsEvents';

/**
 * Analytics adapter (PostHog, EU cloud). Version and last checked: PostHog React Native docs, 29 Dec 2026.
 * Autocapture off, session recording off, no advertising ID, never chat content (TECH-COMPLIANCE 1).
 */
export type EventProperties = Record<string, string | number | boolean>;

export interface AnalyticsAdapter {
  track(event: string, properties?: EventProperties): void;
}

const fits = (kind: AnalyticsPropertyKind, value: unknown): boolean =>
  kind === 'word' ? typeof value === 'string' && ANALYTICS_WORD.test(value) : kind === 'number' ? typeof value === 'number' && Number.isFinite(value) : typeof value === 'boolean';

/**
 * What may leave the phone: only an event on the list (ANALYTICS_EVENTS in analyticsEvents.ts), with only its listed
 * properties, each of its listed kind. An unknown event gives null; an unknown or ill-fitting property is left out.
 * So a sentence, a name or an id can never be sent, whatever a screen passes by mistake.
 */
export function listedEvent(event: string, properties?: EventProperties): { event: string; properties?: EventProperties } | null {
  if (!Object.hasOwn(ANALYTICS_EVENTS, event)) return null;
  const allowed = (ANALYTICS_EVENTS as Record<string, Record<string, AnalyticsPropertyKind>>)[event]!;
  const kept: EventProperties = {};
  for (const [name, kind] of Object.entries(allowed)) {
    const value = properties?.[name];
    if (value !== undefined && fits(kind, value)) kept[name] = value;
  }
  return Object.keys(kept).length > 0 ? { event, properties: kept } : { event };
}

/** Puts the list in front of any analytics adapter. */
export function onlyListedEvents(inner: AnalyticsAdapter): AnalyticsAdapter {
  return {
    track(event, properties) {
      const listed = listedEvent(event, properties);
      if (listed) inner.track(listed.event, listed.properties);
    },
  };
}
