import type { JourneyType } from '@grumani/config';
import type { JourneyRuleset } from './engine';
import { grumaniRuleset } from './grumani';

/**
 * The journey seam (ARCHITECTURE-RULES 8): one place that knows which journeys exist.
 * Today there is exactly one entry. A Youmani would add `domain/youmani/` and one line here.
 */
const rulesets: Record<JourneyType, JourneyRuleset> = {
  grumani: grumaniRuleset,
};

export function rulesetFor(journeyType: JourneyType): JourneyRuleset {
  const found = rulesets[journeyType];
  if (!found) throw new Error(`Unknown journey type: ${String(journeyType)}`);
  return found;
}
