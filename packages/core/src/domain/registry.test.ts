import { describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import { rulesetFor } from './registry';

describe('the journey seam', () => {
  it('has exactly one journey today, and its numbers come from the config', () => {
    const r = rulesetFor('grumani');
    expect(r.journeyType).toBe('grumani');
    expect(r.steps).toBe(config.journey.steps);
    expect(r.dayResetHour).toBe(4);
    expect(r.maxMembers).toBe(12);
  });

  it('refuses a journey that does not exist', () => {
    // @ts-expect-error deliberately wrong
    expect(() => rulesetFor('youmani')).toThrow(/Unknown journey/);
  });

  it('the default journey type is grumani', () => {
    expect(config.defaultJourneyType).toBe('grumani');
  });
});
