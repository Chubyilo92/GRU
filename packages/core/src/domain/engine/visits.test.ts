import { describe, expect, it } from 'vitest';
import { JOURNEY_TYPES } from '@grumani/config';
import { mayVisit } from './visits';

describe('who may visit whom (ARCHITECTURE-RULES 8b.4)', () => {
  it('is empty today: nobody visits anybody, whatever the journeys, not even a companion its own room', () => {
    for (const a of JOURNEY_TYPES)
      for (const b of JOURNEY_TYPES) {
        expect(mayVisit({ companionId: 'one', journeyType: a }, { companionId: 'two', journeyType: b })).toBe(false);
        expect(mayVisit({ companionId: 'one', journeyType: a }, { companionId: 'one', journeyType: b })).toBe(false);
      }
  });
});
