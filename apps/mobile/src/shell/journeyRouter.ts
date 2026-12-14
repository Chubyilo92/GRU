import { config, type JourneyType } from '@grumani/config';

/**
 * ARCHITECTURE-RULES 8.3: the app shell has a tiny journey router that today has exactly one entry
 * and shows no extra UI. A future `features/youmani-*` would add a line here, never edit a Grumani feature.
 */
const entries: readonly JourneyType[] = ['grumani'];

export const journeyRouter = {
  entries,
  current(): JourneyType {
    return config.defaultJourneyType;
  },
};
