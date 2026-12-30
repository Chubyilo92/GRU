import { describe, expect, it } from 'vitest';
import { NEWBORN, scoreDay, type SamProgress } from './care';
import { badgesEarned, fliesGone, stepOpens, weekMark } from './journeyTab';

const none = { fullDays: 0, bestGroupStreak: 0, bestDay: 0, myPerfectScores: 0 };

describe('badges (02 section 6)', () => {
  it('nothing is earned at rock bottom', () => expect(badgesEarned(none)).toEqual([]));
  it('first full day: the first day every job got done', () => expect(badgesEarned({ ...none, fullDays: 1 })).toEqual(['first_full_day']));
  it('7-day streak: at 7, not at 6', () => {
    expect(badgesEarned({ ...none, bestGroupStreak: 6 })).toEqual([]);
    expect(badgesEarned({ ...none, bestGroupStreak: 7 })).toEqual(['seven_day_streak']);
  });
  it('back to normal at day 10, goal reached at day 30', () => {
    expect(badgesEarned({ ...none, bestDay: 9 })).toEqual([]);
    expect(badgesEarned({ ...none, bestDay: 10 })).toEqual(['back_to_normal']);
    expect(badgesEarned({ ...none, bestDay: 30 })).toEqual(['back_to_normal', 'goal_reached']);
  });
  it('perfect scores is your own', () => expect(badgesEarned({ ...none, myPerfectScores: 1 })).toEqual(['perfect_scores']));

  it('a whole journey with one slip: badges only ever add up (kept when slipping)', () => {
    let p: SamProgress = NEWBORN;
    let fullDays = 0;
    let bestStreak = 0;
    let earned: string[] = [];
    const days = [...Array(8).fill(5), 1, ...Array(40).fill(5)]; // 8 full days, one bad day, then full days to the goal
    for (const done of days) {
      const r = scoreDay(p, { jobsTotal: 5, jobsDone: done, anyoneActive: true });
      p = r.after;
      if (r.outcome === 'full') fullDays += 1;
      bestStreak = Math.max(bestStreak, p.groupStreak);
      const now = badgesEarned({ fullDays, bestGroupStreak: bestStreak, bestDay: p.bestDay, myPerfectScores: 0 });
      for (const b of earned) expect(now).toContain(b);
      earned = now;
      if (done === 1) {
        expect(p.day).toBe(7); // slipped from 8 to 7
        expect(p.groupStreak).toBe(0); // the streak resets
        expect(now).toEqual(['first_full_day', 'seven_day_streak']); // the badges stay
      }
    }
    expect(p.day).toBe(30);
    expect(earned).toEqual(['first_full_day', 'seven_day_streak', 'back_to_normal', 'goal_reached']);
  });
});

describe('this week', () => {
  it('each day is full, so close or slipped', () => {
    expect(weekMark('full')).toBe('full');
    expect(weekMark('so_close')).toBe('so_close');
    expect(weekMark('slipped')).toBe('slipped');
    expect(weekMark('nothing')).toBe('slipped');
  });
  it('a warning day at the goal lost no step; a day with everyone away is asleep', () => {
    expect(weekMark('warning')).toBe('so_close');
    expect(weekMark('frozen')).toBe('asleep');
  });
});

describe('before and after', () => {
  it('flies gone since day 0', () => {
    expect(fliesGone(0)).toBe(0);
    expect(fliesGone(1)).toBe(3);
    expect(fliesGone(6)).toBe(10);
    expect(fliesGone(30)).toBe(10);
  });
  it('a passed step opens; day 0 and steps ahead do not', () => {
    expect(stepOpens(0, 6)).toBe(false);
    expect(stepOpens(1, 6)).toBe(true);
    expect(stepOpens(6, 6)).toBe(true);
    expect(stepOpens(7, 6)).toBe(false);
  });
});
