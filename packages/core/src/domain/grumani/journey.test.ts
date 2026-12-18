import { describe, expect, it } from 'vitest';
import { createMockClock } from '../../clock';
import { jobCounts, NEWBORN, needLevels, needOf, pathStep, scoreDay, type DayJob, type Need, type SamProgress } from './care';
import { addDays, dayKeyAt, dayPhase, dayWindow } from './day';
import { moodFor } from './mood';
import { buildRota, type RotaMember } from './rota';

/**
 * A whole journey on the mocked clock, with the rules only (no server): a group of five is born at rock bottom,
 * recovers, slips back once, catches up, reaches the goal on day 30, gets the warning, slips to 29 and comes back.
 * The same journey is played through the real server in backend/tests/care.server.test.ts.
 */
describe('a whole 30 day path on the mocked clock, including a slip back', () => {
  const ZONE = 'Europe/London';
  const people = ['ana', 'ben', 'cat', 'dan', 'eve'];

  it('born at day 0, back to normal on day 10, the goal on day 30; a bad day costs a step and a full day wins 2 back', () => {
    const clock = createMockClock('2026-12-18T04:00:00Z');
    let sam: SamProgress = NEWBORN;
    const lastNeed = new Map<string, Need | null>();
    const log: { calendarDay: number; samDay: number; outcome: string }[] = [];
    let slippedBack = false;

    /** Plays one calendar day: `done` jobs out of the five get done between 7am and 9pm, then 4am comes. */
    const playDay = (calendarDay: number, done: number) => {
      const key = dayKeyAt(clock.now(), ZONE);
      const window = dayWindow(key, ZONE);
      expect(dayPhase(clock.now(), window)).toBe('early');
      const members: RotaMember[] = people.map((userId, i) => ({ userId, joinedAt: `2026-12-17T10:00:0${i}Z`, daysWithoutRealJob: 0, lastNeed: lastNeed.get(userId) ?? null }));
      const jobs: DayJob[] = buildRota(members, calendarDay).jobs.map((j) => ({ kind: j.kind, state: 'assigned', assignedTo: j.userId }));
      expect(moodFor({ phase: 'early', jobs, slippedBack, perfectToday: false, groupStreak: sam.groupStreak })).toBe(slippedBack ? 'sad' : 'starving');

      clock.advanceHours(8); // midday
      expect(dayPhase(clock.now(), window)).toBe('jobs');
      for (const job of jobs.slice(0, done)) {
        job.state = 'done';
        lastNeed.set(job.assignedTo!, needOf(job.kind));
      }
      if (done === jobs.length) expect(Object.values(needLevels(jobs)).every((v) => v === 1)).toBe(true);

      clock.advanceHours(10); // 10pm: rescue time
      expect(dayPhase(clock.now(), window)).toBe('rescue');
      expect(moodFor({ phase: 'rescue', jobs, slippedBack, perfectToday: false, groupStreak: sam.groupStreak })).toBe(done < jobs.length ? 'angry' : sam.groupStreak >= 5 ? 'smug' : 'happy');

      clock.set(window.closesAt); // 4:00am: the day closes and is scored once
      expect(dayPhase(clock.now(), window)).toBe('closed');
      expect(dayKeyAt(clock.now(), ZONE)).toBe(addDays(key, 1));
      const counts = jobCounts(jobs);
      const result = scoreDay(sam, { jobsTotal: counts.total, jobsDone: counts.done, anyoneActive: true });
      // Scoring is repeatable: the same day gives the same answer.
      expect(scoreDay(sam, { jobsTotal: counts.total, jobsDone: counts.done, anyoneActive: true })).toEqual(result);
      sam = result.after;
      slippedBack = result.step < 0;
      log.push({ calendarDay, samDay: sam.day, outcome: result.outcome });
      return result;
    };

    let calendarDay = 0;
    // Six full days: day 0 to day 6, one visible change a day.
    for (let i = 0; i < 6; i++) expect(playDay(calendarDay++, 5).step).toBe(1);
    expect(sam.day).toBe(6);
    expect(pathStep(sam.day)).toMatchObject({ flies: 0, smellLines: 0, missingTeeth: 2 });

    // A bad day (2 of 5 done): he slips back to day 5. "Day" is Sam's day, not the calendar day.
    expect(playDay(calendarDay++, 2)).toMatchObject({ outcome: 'slipped', step: -1 });
    expect(sam).toMatchObject({ day: 5, bestDay: 6, groupStreak: 0 });
    expect(calendarDay).toBe(7);
    expect(pathStep(sam.day).flies).toBe(1);

    // A so-close day (3 of 5): he stays.
    expect(playDay(calendarDay++, 3)).toMatchObject({ outcome: 'so_close', step: 0 });
    // A full day while below his best day: the catch-up bonus, +2.
    expect(playDay(calendarDay++, 5)).toMatchObject({ outcome: 'full', step: 2 });
    expect(sam.day).toBe(7);
    expect(pathStep(sam.day).missingTeeth).toBe(0);

    // Full days to day 10: back to normal.
    while (sam.day < 10) playDay(calendarDay++, 5);
    expect(pathStep(sam.day)).toMatchObject({ stage: 'normal', change: 'Back to normal', daysToGoal: 20 });

    // Nothing done at all: -2. One full day wins both back (he is below his best day, so +2).
    expect(playDay(calendarDay++, 0)).toMatchObject({ outcome: 'nothing', step: -2 });
    expect(sam.day).toBe(8);
    expect(playDay(calendarDay++, 5).step).toBe(2);
    expect(sam.day).toBe(10);

    // The glow-up: full days to the goal.
    while (sam.day < 30) expect(playDay(calendarDay++, 5).step).toBe(1);
    expect(pathStep(sam.day)).toMatchObject({ stage: 'goal', daysToGoal: 0 });
    expect(sam.groupStreak).toBe(21);

    // At the goal: a full day keeps him there; one bad day warns; a second in a row slips him to day 29.
    expect(playDay(calendarDay++, 5)).toMatchObject({ outcome: 'full', step: 0 });
    expect(playDay(calendarDay++, 1)).toMatchObject({ outcome: 'warning', step: 0 });
    expect(sam).toMatchObject({ day: 30, goalWarning: true });
    expect(playDay(calendarDay++, 1)).toMatchObject({ outcome: 'slipped', step: -1 });
    expect(sam.day).toBe(29);
    // Back to the goal with one full day.
    expect(playDay(calendarDay++, 5).after.day).toBe(30);

    // The whole thing took more calendar days than Sam's 30 steps, and he never left the path.
    expect(calendarDay).toBeGreaterThan(30);
    expect(log.every((d) => d.samDay >= 0 && d.samDay <= 30)).toBe(true);
    expect(log.filter((d) => d.outcome === 'slipped')).toHaveLength(2);
  });
});
