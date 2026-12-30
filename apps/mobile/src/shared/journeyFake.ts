import { PLAIN_LOOK } from '@grumani/config';
import type { Journey } from '@grumani/api';

/** Test fixture for M6c: a Grumani's Journey as the server sends it (day 6 of The Lads, as drawn). */
export function journeyView(over: Partial<Journey> = {}): Journey {
  return {
    groupId: 'g1',
    groupName: 'The Lads',
    name: 'Sam',
    base: 'm',
    look: PLAIN_LOOK.m,
    outfit: null,
    sam: { day: 6, bestDay: 6, goalWarning: false, daysToNormal: 4, tomorrow: 'Teeth return' },
    jobsTotal: 5,
    groupStreak: 4,
    myStreak: 6,
    week: [
      { day: '2026-12-11', mark: 'full', samDay: 2 },
      { day: '2026-12-12', mark: 'so_close', samDay: 2 },
      { day: '2026-12-13', mark: 'full', samDay: 3 },
      { day: '2026-12-14', mark: 'full', samDay: 4 },
      { day: '2026-12-15', mark: 'full', samDay: 5 },
      { day: '2026-12-16', mark: 'full', samDay: 6 },
    ],
    totals: { days: 6, jobsDone: 87, fliesGone: 10 },
    badges: [
      { badge: 'first_full_day', earned: true },
      { badge: 'seven_day_streak', earned: false },
      { badge: 'back_to_normal', earned: false },
      { badge: 'goal_reached', earned: false },
      { badge: 'perfect_scores', earned: true },
    ],
    ...over,
  };
}
