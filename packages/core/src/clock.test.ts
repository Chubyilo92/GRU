import { describe, expect, it } from 'vitest';
import { createMockClock, systemClock } from './clock';

describe('the mocked clock', () => {
  it('starts where it is told and only moves when asked', () => {
    const clock = createMockClock('2026-03-01T04:00:00.000Z');
    expect(clock.now().toISOString()).toBe('2026-03-01T04:00:00.000Z');
    expect(clock.now().toISOString()).toBe('2026-03-01T04:00:00.000Z');
  });

  it('plays a whole day in one call', () => {
    const clock = createMockClock('2026-03-01T04:00:00.000Z');
    clock.advanceHours(17);
    expect(clock.now().toISOString()).toBe('2026-03-01T21:00:00.000Z');
    clock.advanceDays(30);
    expect(clock.now().toISOString()).toBe('2026-03-31T21:00:00.000Z');
  });

  it('can jump to a given time and refuses nonsense', () => {
    const clock = createMockClock();
    clock.set('2026-12-14T21:30:00.000Z');
    expect(clock.now().toISOString()).toBe('2026-12-14T21:30:00.000Z');
    expect(() => clock.set('not a date')).toThrow();
    expect(() => createMockClock('nope')).toThrow();
  });

  it('the system clock is real time', () => {
    const before = Date.now();
    const t = systemClock.now().getTime();
    expect(t).toBeGreaterThanOrEqual(before);
  });
});
