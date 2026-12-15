import { config } from '@grumani/config';
import type { JourneyRuleset } from '../engine';

/** The Grumani journey's numbers, all read from packages/config. */
export const grumaniRuleset: JourneyRuleset = {
  journeyType: 'grumani',
  steps: config.journey.steps,
  dayResetHour: config.day.resetHour,
  minMembers: config.groups.minMembers,
  maxMembers: config.groups.maxMembers,
};
