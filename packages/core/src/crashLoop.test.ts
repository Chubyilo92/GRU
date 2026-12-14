import { describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import { crashLoopDetected, recordCrash } from './crashLoop';

const MIN = 60 * 1000;

describe('crash loop guard (three crashes within five minutes)', () => {
  it('one or two crashes do nothing', () => {
    const first = recordCrash([], 0);
    expect(first.clearSavedScreenData).toBe(false);
    const second = recordCrash(first.history, 1 * MIN);
    expect(second.clearSavedScreenData).toBe(false);
  });

  it('the third crash within five minutes clears the saved screen data', () => {
    let h = recordCrash([], 0).history;
    h = recordCrash(h, 2 * MIN).history;
    const third = recordCrash(h, 4 * MIN);
    expect(third.clearSavedScreenData).toBe(true);
  });

  it('crashes spread over more than five minutes never add up', () => {
    let h = recordCrash([], 0).history;
    h = recordCrash(h, 3 * MIN).history;
    const third = recordCrash(h, 6 * MIN);
    expect(third.clearSavedScreenData).toBe(false);
    expect(third.history).toEqual([3 * MIN, 6 * MIN]);
  });

  it('reads its numbers from the config', () => {
    expect(config.resilience.crashLoopCrashes).toBe(3);
    expect(config.resilience.crashLoopWindowMs).toBe(5 * MIN);
  });

  it('at startup, three crashes inside the window mean: clear the saved screen data first', () => {
    expect(crashLoopDetected([0, 1 * MIN, 2 * MIN], 3 * MIN)).toBe(true);
    expect(crashLoopDetected([0, 1 * MIN, 2 * MIN], 10 * MIN)).toBe(false);
    expect(crashLoopDetected([], 0)).toBe(false);
  });
});
