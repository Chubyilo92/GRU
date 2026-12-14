/**
 * The mocked clock (CLAUDE.md: time must be testable so a day, a neglect and a recovery run in seconds).
 * Nothing in the rules reads `Date.now()` directly; everything receives a Clock.
 * The server's real clock is `systemClock`; tests and the dev menu use `createMockClock`.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

export interface MockClock extends Clock {
  set(to: Date | string | number): void;
  advance(ms: number): void;
  advanceHours(hours: number): void;
  advanceDays(days: number): void;
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export function createMockClock(start: Date | string | number = '2026-01-05T04:00:00.000Z'): MockClock {
  let current = new Date(start).getTime();
  if (Number.isNaN(current)) throw new Error('createMockClock: invalid start time');
  return {
    now: () => new Date(current),
    set(to) {
      const next = new Date(to).getTime();
      if (Number.isNaN(next)) throw new Error('MockClock.set: invalid time');
      current = next;
    },
    advance(ms) {
      current += ms;
    },
    advanceHours(hours) {
      current += hours * HOUR_MS;
    },
    advanceDays(days) {
      current += days * DAY_MS;
    },
  };
}
