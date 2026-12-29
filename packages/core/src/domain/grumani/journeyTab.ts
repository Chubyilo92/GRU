import { config } from '@grumani/config';

/**
 * The Journey tab's own rules (M6c; 02 section 6, GRUMANI 3 "Kept when slipping: badges"). Pure functions only.
 * This file must stay self-contained (no relative imports): the copy for the server has to work on its own.
 */

/** The five badges of 02 section 6. The first four are the group's; "perfect scores" is each person's own. */
export const BADGES = ['first_full_day', 'seven_day_streak', 'back_to_normal', 'goal_reached', 'perfect_scores'] as const;
export type Badge = (typeof BADGES)[number];
export const GROUP_BADGES: readonly Badge[] = ['first_full_day', 'seven_day_streak', 'back_to_normal', 'goal_reached'];
export const PERSON_BADGES: readonly Badge[] = ['perfect_scores'];

export interface BadgeFacts {
  /** Days the group closed with every job done, ever. */
  fullDays: number;
  /** The longest the group's streak has ever been. */
  bestGroupStreak: number;
  /** The highest day Sam has ever reached. */
  bestDay: number;
  /** Perfect scores this person has had in this group, ever. */
  myPerfectScores: number;
}

/**
 * Which badges these facts earn. Every fact only ever grows (a best, or a count of things that happened), so a
 * badge once earned is earned for good: slipping back takes nothing away.
 *   first full day: the first day every job got done.   7-day streak: the group's streak reached 7.
 *   back to normal: Sam reached day 10.                 goal reached: Sam reached day 30.
 *   perfect scores: you got a perfect score in one of his games.
 */
export function badgesEarned(f: BadgeFacts): Badge[] {
  const t = config.journeyTab;
  const out: Badge[] = [];
  if (f.fullDays >= 1) out.push('first_full_day');
  if (f.bestGroupStreak >= t.streakBadgeDays) out.push('seven_day_streak');
  if (f.bestDay >= config.journey.recoveryDays) out.push('back_to_normal');
  if (f.bestDay >= config.journey.goalDay) out.push('goal_reached');
  if (f.myPerfectScores >= t.perfectScoresForBadge) out.push('perfect_scores');
  return out;
}

/** What "This week" shows for a closed day: full, so close, slipped, or nothing (Sam was asleep: everyone away). */
export type WeekMark = 'full' | 'so_close' | 'slipped' | 'asleep';

/**
 * full -> full. 60% or more -> so close. Under 60% or nothing done -> slipped. At the goal the first bad day is a
 * warning with no step lost: it shows as so close (he stayed where he was). Everyone away -> asleep.
 */
export function weekMark(outcome: 'full' | 'so_close' | 'slipped' | 'nothing' | 'warning' | 'frozen'): WeekMark {
  if (outcome === 'full') return 'full';
  if (outcome === 'so_close' || outcome === 'warning') return 'so_close';
  if (outcome === 'frozen') return 'asleep';
  return 'slipped';
}

/** Flies gone since rock bottom, as the before and after shows it: 0 on day 0, 6 on day 3 ... all 10 from day 6. */
export function fliesGone(samDay: number): number {
  const flies = config.path.fliesByDay;
  const d = Math.max(0, Math.min(Math.round(samDay), flies.length - 1));
  return flies[0] - flies[d]!;
}

/** A step Sam has reached can be opened (today's too: yesterday next to today); day 0 cannot, nothing came before it. */
export function stepOpens(step: number, samDay: number): boolean {
  return Number.isInteger(step) && step >= 1 && step <= samDay;
}
