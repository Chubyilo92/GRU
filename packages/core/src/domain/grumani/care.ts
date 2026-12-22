import { config } from '@grumani/config';

/**
 * The care loop: jobs, needs, progress, the 30 day path and points (M4a). GRUMANI.md sections 2, 3, 4 and 7.
 * Pure functions only: no clock, no network, no database. The server runs this same file (copied by
 * scripts/sync-edge-shared.mjs); phones only show the results.
 *
 * This file must stay self-contained (no relative imports): the copy for the server has to work on its own.
 */

// ---------------------------------------------------------------------------------------------------------------
// Jobs (GRUMANI 4 "How many jobs")
// ---------------------------------------------------------------------------------------------------------------

export type JobKind = keyof typeof config.care.needOfJob;
export type Need = (typeof config.care.needOfJob)[JobKind];

export const NEEDS: readonly Need[] = ['hunger', 'hygiene', 'brain', 'fitness', 'tidy'];

export function needOf(kind: JobKind): Need {
  return config.care.needOfJob[kind];
}

/**
 * The day's real jobs for a group with this many members on the rota:
 * 1 to 5 members: 5 (meal, shower, brain, gym, tidy); 6: + lunch; 7: + night shower;
 * 8: 8 (breakfast, lunch, dinner, morning shower, night shower, brain, gym, tidy); from 9 one game for every member
 * (owner, 22 Dec): 9: + a second gym; 10: + a second tidy; 11: + a second brain; 12: + a third shower.
 */
export function jobsFor(membersOnRota: number): readonly JobKind[] {
  const sizes = config.care.jobsBySize;
  if (membersOnRota >= 12) return sizes[12];
  if (membersOnRota >= 9) return sizes[membersOnRota as 9 | 10 | 11];
  if (membersOnRota === 8) return sizes[8];
  if (membersOnRota === 7) return sizes[7];
  if (membersOnRota === 6) return sizes[6];
  return sizes[5];
}

/** BLUEPRINT 6, Job: assigned -> done | missed | rescued. (A caress is its own thing and never a job here.) */
export type JobState = 'assigned' | 'done' | 'rescued' | 'missed';

export interface DayJob {
  kind: JobKind;
  state: JobState;
  /** Whose job it is; null when that person left the group mid-day (anyone may rescue it at once). */
  assignedTo: string | null;
}

export const jobIsDone = (job: Pick<DayJob, 'state'>): boolean => job.state === 'done' || job.state === 'rescued';

/** Progress counts only real jobs, never caresses (GRUMANI 3). */
export function jobCounts(jobs: readonly Pick<DayJob, 'state'>[]): { total: number; done: number } {
  return { total: jobs.length, done: jobs.filter(jobIsDone).length };
}

// ---------------------------------------------------------------------------------------------------------------
// Who may do a job, and when (GRUMANI 4 "Timing")
// ---------------------------------------------------------------------------------------------------------------

export type JobRefusal =
  | 'already_done' // one attempt per job per day
  | 'too_early' // jobs start at 7am
  | 'not_yours' // before 9pm only the person on the rota does it
  | 'day_closed'; // 4:00am has passed

export type JobDecision = { ok: true; as: 'done' | 'rescued' } | { ok: false; reason: JobRefusal };

/**
 * - 7am to 9pm: only the person whose job it is. A job whose person left the group is open to anyone at once.
 * - 9pm to 3:59am: anyone can rescue an undone job (the person it belonged to included).
 * - Before 7am nothing can be done; from 4:00am the next morning the day is closed.
 * - One attempt: a job that is done cannot be done again.
 */
export function decideJob(f: { phase: 'early' | 'jobs' | 'rescue' | 'closed'; job: Pick<DayJob, 'state' | 'assignedTo'>; userId: string }): JobDecision {
  if (f.phase === 'closed') return { ok: false, reason: 'day_closed' };
  if (jobIsDone(f.job) || f.job.state === 'missed') return { ok: false, reason: f.job.state === 'missed' ? 'day_closed' : 'already_done' };
  if (f.phase === 'early') return { ok: false, reason: 'too_early' };
  const mine = f.job.assignedTo === f.userId;
  if (mine) return { ok: true, as: 'done' };
  if (f.phase === 'rescue' || f.job.assignedTo === null) return { ok: true, as: 'rescued' };
  return { ok: false, reason: 'not_yours' };
}

// ---------------------------------------------------------------------------------------------------------------
// Needs (GRUMANI 3 "Instant vs overnight")
// ---------------------------------------------------------------------------------------------------------------

/**
 * How far each need has been met today, from 0 (nothing) to 1 (all of it). Each job clears its share at once:
 * with 3 meals each clears a third of the hunger, with 2 showers each clears half the dirt, and in small groups the
 * single meal or shower clears it all. Every need starts again from 0 when the day opens (the daily cycle).
 * A need with no job today (never the case with the lists above) counts as met.
 */
export function needLevels(jobs: readonly Pick<DayJob, 'kind' | 'state'>[]): Record<Need, number> {
  const out = {} as Record<Need, number>;
  for (const need of NEEDS) {
    const mine = jobs.filter((j) => needOf(j.kind) === need);
    out[need] = mine.length === 0 ? 1 : mine.filter(jobIsDone).length / mine.length;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Progress (GRUMANI 3, and section 2 for the goal)
// ---------------------------------------------------------------------------------------------------------------

export interface SamProgress {
  /** Sam's day: his step on the path, 0 (rock bottom) to 30 (the goal). */
  day: number;
  /** The highest day he has reached. */
  bestDay: number;
  /** At the goal: yesterday was under 60% ("One more and he slips"). */
  goalWarning: boolean;
  /** Days in a row every job got done. */
  groupStreak: number;
}

export const NEWBORN: SamProgress = { day: 0, bestDay: 0, goalWarning: false, groupStreak: 0 };

/**
 * full: all jobs done. so_close: 60% or more. slipped: under 60%. nothing: no job done at all.
 * warning: at the goal, the first under-60% day (no step lost). frozen: everyone away, nothing changes.
 */
export type DayOutcome = 'full' | 'so_close' | 'slipped' | 'nothing' | 'warning' | 'frozen';

export interface DayResult {
  outcome: DayOutcome;
  /** How many steps Sam moved (after the floor at day 0 and the top at day 30). */
  step: number;
  after: SamProgress;
}

const clampDay = (day: number): number => Math.max(0, Math.min(config.journey.goalDay, day));

/**
 * Scores one closed day. Pure and repeatable: the same day always gives the same result.
 *
 * Below day 30:
 *   all jobs done   -> +1 step, and +1 more while he is below his best day (the catch-up bonus: +2 in all)
 *   60% or more     -> stays where he is ("So close")
 *   under 60%       -> -1 step ("Slipped back")
 *   nothing done    -> -2 steps
 *   never below day 0, never above day 30.
 * At day 30: he stays. One day under 60% is only a warning; a second in a row slips him one step (to day 29).
 *   A day at 60% or more clears the warning.
 * Everyone away: Sam freezes; nothing changes.
 * The group streak counts days in a row every job got done; any other scored day resets it.
 */
export function scoreDay(before: SamProgress, day: { jobsTotal: number; jobsDone: number; anyoneActive: boolean }): DayResult {
  const j = config.journey;
  if (!day.anyoneActive || day.jobsTotal === 0) return { outcome: 'frozen', step: 0, after: { ...before } };

  const full = day.jobsDone >= day.jobsTotal;
  const share = day.jobsDone / day.jobsTotal;
  const atGoal = before.day >= j.goalDay;

  let outcome: DayOutcome;
  let move = 0;
  let goalWarning = false;

  if (full) {
    outcome = 'full';
    move = atGoal ? 0 : j.fullDayStep + (before.day < before.bestDay ? j.catchUpExtraStep : 0);
  } else if (share >= j.stayThreshold) {
    outcome = 'so_close';
  } else if (atGoal) {
    // goalBadDaysBeforeSlip is 2: the first bad day warns, the next one in a row slips.
    if (before.goalWarning) {
      outcome = 'slipped';
      move = j.goalSlipStep;
    } else {
      outcome = 'warning';
      goalWarning = true;
    }
  } else if (day.jobsDone === 0) {
    outcome = 'nothing';
    move = j.nothingDoneStep;
  } else {
    outcome = 'slipped';
    move = j.underThresholdStep;
  }

  const next = clampDay(before.day + move);
  return {
    outcome,
    step: next - before.day,
    after: {
      day: next,
      bestDay: Math.max(before.bestDay, next),
      goalWarning,
      groupStreak: full ? before.groupStreak + 1 : 0,
    },
  };
}

/** Your streak: days in a row you did your job or caress in that group. Away members' streaks reset. */
export function nextStreak(streak: number, didJobOrCaress: boolean): number {
  return didJobOrCaress ? streak + 1 : 0;
}

/**
 * GRUMANI 5 "Away": 2 days with no job and no caress -> marked away. Counted at each 4am close: a member who did
 * neither on two closed days in a row goes away at the second close (their missed jobs are named for those 2 days).
 */
export function goesAway(daysInARowWithNoJobOrCaress: number): boolean {
  return daysInARowWithNoJobOrCaress >= config.groups.awayAfterDaysWithoutJob;
}

// ---------------------------------------------------------------------------------------------------------------
// The 30 day path (GRUMANI 2)
// ---------------------------------------------------------------------------------------------------------------

export type PathStage = 'rock_bottom' | 'recovery' | 'normal' | 'glow_up' | 'goal';

export interface PathStep {
  day: number;
  stage: PathStage;
  /** Cartoon smell lines over him: 6, 5, 4, 3, 2, 1, then none from day 6. */
  smellLines: number;
  /** Flies around him: 10, 7, 5, 3, 2, 1, then none from day 6. */
  flies: number;
  /** Teeth missing: 2 until they return on day 7. */
  missingTeeth: number;
  /** Yellow teeth, until the yellow fades on day 9. */
  yellowTeeth: boolean;
  /** "Days to go" counts from Sam's day. */
  daysToGoal: number;
  /** Days until he is back to normal (day 10); 0 from day 10 on. */
  daysToNormal: number;
  /** The visible change of reaching this day ("Acne half gone"); null from day 11 on and at day 0. */
  change: string | null;
}

const at = (list: readonly number[], day: number): number => list[Math.min(day, list.length - 1)]!;

/** Everything the rules say about one step of the path. Day 0 rock bottom, 10 back to normal, 30 the goal. */
export function pathStep(samDay: number): PathStep {
  const day = clampDay(Math.round(samDay));
  const j = config.journey;
  const p = config.path;
  const stage: PathStage = day === 0 ? 'rock_bottom' : day < j.recoveryDays ? 'recovery' : day === j.recoveryDays ? 'normal' : day < j.goalDay ? 'glow_up' : 'goal';
  return {
    day,
    stage,
    smellLines: at(p.smellLinesByDay, day),
    flies: at(p.fliesByDay, day),
    missingTeeth: day < p.teethReturnOnDay ? p.missingTeethAtRockBottom : 0,
    yellowTeeth: day < p.yellowFadesOnDay,
    daysToGoal: j.goalDay - day,
    daysToNormal: Math.max(0, j.recoveryDays - day),
    change: p.changeByDay[day] ?? null,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Points (GRUMANI 7 "Numbers"): what is earned, the pot's extra and the daily cap
// ---------------------------------------------------------------------------------------------------------------

export type PointsFor = 'job' | 'perfect_job' | 'caress' | 'vote';

/** A job earns 10, a perfect score 15 (+50%), a caress 5, the group vote 5. */
export function pointsFor(what: PointsFor): number {
  const p = config.points;
  switch (what) {
    case 'job':
      return p.job;
    case 'perfect_job':
      return p.perfectJob;
    case 'caress':
      return p.caress;
    case 'vote':
      return p.vote;
  }
}

/**
 * The group pot gets an extra 30% on top of a job's full points (a job: 10 to the doer, 3 to the pot). It is worked
 * out on the full points, before the doer's cap, because the cap counts only the doer's own points.
 */
export function potBonus(jobPoints: number): number {
  return Math.round(jobPoints * config.points.potBonusRate);
}

/**
 * Each person earns at most 100 points a day in total across all their groups (their own wallet only; the day runs
 * 4am to 4am in their own phone's time zone). Returns what actually reaches the wallet.
 */
export function capPoints(earnedToday: number, points: number): { toWallet: number; capped: boolean } {
  const room = Math.max(0, config.points.dailyCapPerPerson - earnedToday);
  const toWallet = Math.min(points, room);
  return { toWallet, capped: toWallet < points };
}

/**
 * The creator bonus: when a group's first job is completed its creator gets 200 extra points, once for that group,
 * outside the daily cap, but only if the group has at least 3 members at that moment.
 */
export function creatorBonusDue(f: { firstJobOfGroup: boolean; memberCount: number; alreadyPaid: boolean }): number {
  const p = config.points;
  return f.firstJobOfGroup && !f.alreadyPaid && f.memberCount >= p.creatorBonusMinMembers ? p.creatorBonus : 0;
}
