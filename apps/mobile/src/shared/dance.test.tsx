import { DANCE_MOVES } from '@grumani/avatar';
import { config } from '@grumani/config';
import type { JobKind } from '@grumani/core';
import { danceDue, danceFor, danceOff, dancePlan, forgetDances, takeDance } from './dance';

/** M6d (owner, 29 Dec): one dance move after each completed job. */
describe('which move follows which job', () => {
  it('fed: bounce and fist pump; washed: hitchhiker; gym: low lean and point; quiz: finger-guns freeze', () => {
    for (const kind of Object.keys(config.care.needOfJob) as JobKind[]) {
      const need = config.care.needOfJob[kind];
      if (need === 'tidy') continue;
      expect(danceFor(kind)).toBe({ hunger: 'pump', hygiene: 'hitch', fitness: 'point', brain: 'freeze' }[need]);
    }
  });
  it('the tidy: any of the four', () => {
    const got = new Set([0, 0.26, 0.51, 0.76, 0.999, 1].map((r) => danceFor('tidy', () => r)));
    expect([...got].sort()).toEqual([...DANCE_MOVES].sort());
  });
});

describe('the move waits until Home shows him', () => {
  beforeEach(forgetDances);
  it('is played once, for the Grumani whose job it was', () => {
    danceDue('g1', '2026-12-30', 'gym');
    expect(takeDance('g2', '2026-12-30')).toBeNull();
    expect(takeDance('g1', '2026-12-30')).toEqual({ move: 'point', need: 'fitness' });
    expect(takeDance('g1', '2026-12-30')).toBeNull();
  });
  it('is dropped when the day has changed since', () => {
    danceDue('g1', '2026-12-30', 'meal');
    expect(takeDance('g1', '2026-12-31')).toBeNull();
  });
  it('is chosen when the game opens, kept when the job is done, and dropped when the game is left', () => {
    dancePlan('g1', '2026-12-30', 'tidy');
    expect(takeDance('g1', '2026-12-30')).toBeNull();
    danceOff('g1');
    danceDue('g1', '2026-12-30', 'gym');
    danceOff('g1');
    expect(takeDance('g1', '2026-12-30')).toEqual({ move: 'point', need: 'fitness' });
  });
});
