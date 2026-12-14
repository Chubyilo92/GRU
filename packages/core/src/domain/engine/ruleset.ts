import type { JourneyType } from '@grumani/config';

/**
 * ARCHITECTURE-RULES 8.2: the shared clock, needs and progress engine takes its numbers from a
 * journey's ruleset. A future journey adds its own ruleset; nothing here names a journey.
 */
export interface JourneyRuleset {
  journeyType: JourneyType;
  /** Steps on the path (30 for Grumani). */
  steps: number;
  /** Hour of day (local) when the day closes and a new one opens. */
  dayResetHour: number;
  /** Members allowed in one companion's group. */
  minMembers: number;
  maxMembers: number;
}
