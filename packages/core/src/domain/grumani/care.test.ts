import { describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import { capPoints, creatorBonusDue, decideJob, goesAway, jobCounts, jobsFor, needLevels, needOf, NEWBORN, nextStreak, pathStep, pointsFor, potBonus, scoreDay, type DayJob, type JobKind, type SamProgress } from './care';

const jobs = (kinds: readonly JobKind[], done: readonly JobKind[] = []): DayJob[] => kinds.map((kind) => ({ kind, state: done.includes(kind) ? 'done' : 'assigned', assignedTo: 'someone' }));
const sam = (day: number, over: Partial<SamProgress> = {}): SamProgress => ({ day, bestDay: day, goalWarning: false, groupStreak: 0, ...over });
const close = (before: SamProgress, done: number, total = 5) => scoreDay(before, { jobsTotal: total, jobsDone: done, anyoneActive: true });

describe('GRUMANI 4 "How many jobs": they grow with the group', () => {
  it('1 to 5 members: 5 jobs (meal, shower, brain, gym, tidy)', () => {
    for (const n of [1, 2, 3, 4, 5]) expect(jobsFor(n)).toEqual(['meal', 'shower', 'brain', 'gym', 'tidy']);
  });
  it('6 members: + lunch (6 jobs)', () => {
    expect(jobsFor(6)).toEqual(['meal', 'lunch', 'shower', 'brain', 'gym', 'tidy']);
  });
  it('7 members: + night shower (7 jobs)', () => {
    expect(jobsFor(7)).toEqual(['meal', 'lunch', 'shower', 'night_shower', 'brain', 'gym', 'tidy']);
  });
  it('8 to 12 members: 8 jobs (breakfast, lunch, dinner, morning shower, night shower, brain, gym, tidy)', () => {
    expect(jobsFor(8)).toEqual(['breakfast', 'lunch', 'dinner', 'morning_shower', 'night_shower', 'brain', 'gym', 'tidy']);
    // One game for every member (owner, 22 Dec): 9 to 12 jobs for 9 to 12 people.
    for (const n of [9, 10, 11, 12]) expect(jobsFor(n)).toHaveLength(n);
    expect(jobsFor(12)).toEqual(['breakfast', 'lunch', 'dinner', 'morning_shower', 'shower', 'night_shower', 'brain', 'brain_2', 'gym', 'gym_2', 'tidy', 'tidy_2']);
    expect(jobsFor(13)).toHaveLength(12);
    expect(jobsFor(12)).toHaveLength(config.groups.maxJobsPerDayInBigGroup);
  });
  it('every job feeds one need: hunger, hygiene, brain, fitness or the room', () => {
    expect(['breakfast', 'lunch', 'dinner', 'meal'].map((k) => needOf(k as JobKind))).toEqual(['hunger', 'hunger', 'hunger', 'hunger']);
    expect(['shower', 'morning_shower', 'night_shower'].map((k) => needOf(k as JobKind))).toEqual(['hygiene', 'hygiene', 'hygiene']);
    expect([needOf('brain'), needOf('gym'), needOf('tidy')]).toEqual(['brain', 'fitness', 'tidy']);
  });
});

describe('GRUMANI 4 "Timing": who can do a job, and when', () => {
  const mine = { state: 'assigned', assignedTo: 'me' } as const;
  const theirs = { state: 'assigned', assignedTo: 'sara' } as const;

  it('no time windows: your job can be done any time from 7am to 9pm', () => {
    expect(decideJob({ phase: 'jobs', job: mine, userId: 'me' })).toEqual({ ok: true, as: 'done' });
  });
  it('before 7am nothing can be done yet', () => {
    expect(decideJob({ phase: 'early', job: mine, userId: 'me' })).toEqual({ ok: false, reason: 'too_early' });
  });
  it('before 9pm nobody else can do your job', () => {
    expect(decideJob({ phase: 'jobs', job: theirs, userId: 'me' })).toEqual({ ok: false, reason: 'not_yours' });
  });
  it('after 9pm anyone can rescue an undone job, right up to 3:59am', () => {
    expect(decideJob({ phase: 'rescue', job: theirs, userId: 'me' })).toEqual({ ok: true, as: 'rescued' });
    // The person it belonged to can still do it too.
    expect(decideJob({ phase: 'rescue', job: mine, userId: 'me' })).toEqual({ ok: true, as: 'done' });
  });
  it('someone leaving mid-day leaves their undone job open for anyone to rescue at once', () => {
    expect(decideJob({ phase: 'jobs', job: { state: 'assigned', assignedTo: null }, userId: 'me' })).toEqual({ ok: true, as: 'rescued' });
  });
  it('one attempt per job per day', () => {
    expect(config.care.attemptsPerJobPerDay).toBe(1);
    expect(decideJob({ phase: 'jobs', job: { state: 'done', assignedTo: 'me' }, userId: 'me' })).toEqual({ ok: false, reason: 'already_done' });
    expect(decideJob({ phase: 'rescue', job: { state: 'rescued', assignedTo: 'sara' }, userId: 'me' })).toEqual({ ok: false, reason: 'already_done' });
  });
  it('at 4:00am the day closes; nothing can be changed after that', () => {
    expect(decideJob({ phase: 'closed', job: mine, userId: 'me' })).toEqual({ ok: false, reason: 'day_closed' });
    expect(decideJob({ phase: 'jobs', job: { state: 'missed', assignedTo: 'me' }, userId: 'me' })).toEqual({ ok: false, reason: 'day_closed' });
  });
});

describe('GRUMANI 3 "Instant vs overnight": each job fixes its surface problem immediately', () => {
  it('a job\'s problem shows until that job is done; in small groups the single meal or shower clears it all', () => {
    expect(needLevels(jobs(jobsFor(5)))).toEqual({ hunger: 0, hygiene: 0, brain: 0, fitness: 0, tidy: 0 });
    expect(needLevels(jobs(jobsFor(5), ['meal', 'shower']))).toEqual({ hunger: 1, hygiene: 1, brain: 0, fitness: 0, tidy: 0 });
  });
  it('with 3 meals each meal clears a third of the hunger look; with 2 showers each clears half the dirt', () => {
    const big = jobsFor(8);
    expect(needLevels(jobs(big, ['breakfast'])).hunger).toBeCloseTo(1 / 3);
    expect(needLevels(jobs(big, ['breakfast', 'lunch'])).hunger).toBeCloseTo(2 / 3);
    expect(needLevels(jobs(big, ['breakfast', 'lunch', 'dinner'])).hunger).toBe(1);
    expect(needLevels(jobs(big, ['morning_shower'])).hygiene).toBe(0.5);
    expect(needLevels(jobs(big, ['morning_shower', 'night_shower'])).hygiene).toBe(1);
  });
  it('a rescued job clears its problem just the same', () => {
    expect(needLevels([{ kind: 'tidy', state: 'rescued' }]).tidy).toBe(1);
  });
  it('every need starts from nothing again when the day opens (the daily cycle)', () => {
    expect(Object.values(needLevels(jobs(jobsFor(8)))).every((v) => v === 0)).toBe(true);
  });
});

describe('GRUMANI 3 "Progress rules"', () => {
  it('the numbers are the ones in the rules', () => {
    expect(config.journey).toMatchObject({ steps: 30, goalDay: 30, stayThreshold: 0.6, fullDayStep: 1, catchUpExtraStep: 1, underThresholdStep: -1, nothingDoneStep: -2, recoveryDays: 10 });
  });

  it('progress counts only real jobs (never caresses)', () => {
    expect(jobCounts(jobs(jobsFor(5), ['meal', 'gym']))).toEqual({ total: 5, done: 2 });
  });

  it('all jobs done: +1 step', () => {
    expect(close(sam(3), 5)).toMatchObject({ outcome: 'full', step: 1, after: { day: 4, bestDay: 4 } });
  });

  it('60% or more: stays where he is ("So close")', () => {
    expect(close(sam(3), 3)).toMatchObject({ outcome: 'so_close', step: 0, after: { day: 3 } });
    expect(close(sam(3), 4)).toMatchObject({ outcome: 'so_close', step: 0, after: { day: 3 } });
  });

  it('under 60%: -1 step ("Slipped back")', () => {
    expect(close(sam(3), 2)).toMatchObject({ outcome: 'slipped', step: -1, after: { day: 2, bestDay: 3 } });
    expect(close(sam(3), 1)).toMatchObject({ outcome: 'slipped', step: -1, after: { day: 2 } });
  });

  it('nothing done at all: -2 steps', () => {
    expect(close(sam(5), 0)).toMatchObject({ outcome: 'nothing', step: -2, after: { day: 3, bestDay: 5 } });
  });

  it('for a group of 5 this is: 5 done = +1, 3 or 4 = stays, 1 or 2 = -1 (and none at all = -2)', () => {
    expect([5, 4, 3, 2, 1, 0].map((done) => close(sam(10, { bestDay: 10 }), done).step)).toEqual([1, 0, 0, -1, -1, -2]);
  });

  it('60% is counted on the day\'s real jobs: 8 jobs need 5 done to stay, 7 need 5, 6 need 4', () => {
    expect(close(sam(4), 5, 8).outcome).toBe('so_close');
    expect(close(sam(4), 4, 8).outcome).toBe('slipped');
    expect(close(sam(4), 5, 7).outcome).toBe('so_close');
    expect(close(sam(4), 4, 7).outcome).toBe('slipped');
    expect(close(sam(4), 4, 6).outcome).toBe('so_close');
    expect(close(sam(4), 3, 6).outcome).toBe('slipped');
  });

  it('catch-up bonus: +2 per full day while he is below his best day', () => {
    expect(close(sam(4, { bestDay: 8 }), 5)).toMatchObject({ outcome: 'full', step: 2, after: { day: 6, bestDay: 8 } });
    // Back at his best day: +1 again.
    expect(close(sam(8, { bestDay: 8 }), 5).step).toBe(1);
    expect(config.journey.neglectUndoneDaysPerFullCareDay).toBe(config.journey.fullDayStep + config.journey.catchUpExtraStep);
  });

  it('floor: never below day 0', () => {
    expect(close(sam(0), 0)).toMatchObject({ outcome: 'nothing', step: 0, after: { day: 0 } });
    expect(close(sam(1, { bestDay: 4 }), 0)).toMatchObject({ step: -1, after: { day: 0 } });
    expect(close(sam(0), 2).after.day).toBe(0);
  });

  it('never above day 30, even with the catch-up bonus', () => {
    expect(close(sam(29, { bestDay: 30 }), 5)).toMatchObject({ step: 1, after: { day: 30 } });
  });

  it('a newborn Sam is at day 0 with no streak', () => {
    expect(NEWBORN).toEqual({ day: 0, bestDay: 0, goalWarning: false, groupStreak: 0 });
  });

  it('the group streak = days in a row every job got done; slipping resets it', () => {
    const a = close(sam(2, { groupStreak: 4 }), 5);
    expect(a.after.groupStreak).toBe(5);
    expect(close(a.after, 4).after.groupStreak).toBe(0);
    expect(close(a.after, 1).after.groupStreak).toBe(0);
  });

  it('your streak = days in a row you did your job or caress in that group', () => {
    expect(nextStreak(6, true)).toBe(7);
    expect(nextStreak(6, false)).toBe(0);
  });

  it('everyone away: Sam freezes. He never dies; the group picks up where it stopped', () => {
    const before = sam(12, { bestDay: 15, groupStreak: 3 });
    expect(scoreDay(before, { jobsTotal: 5, jobsDone: 0, anyoneActive: false })).toEqual({ outcome: 'frozen', step: 0, after: before });
  });
});

describe('GRUMANI 5 "Away": 2 days with no job and no caress', () => {
  it('missed jobs are named for the first 2 days, then the person is marked away', () => {
    expect(config.groups.awayAfterDaysWithoutJob).toBe(2);
    expect([0, 1, 2, 3].map(goesAway)).toEqual([false, false, true, true]);
  });
});

describe('GRUMANI 2: after day 30 he stays at the goal', () => {
  const goal = sam(30);

  it('a full day at the goal keeps him there', () => {
    expect(close(goal, 5)).toMatchObject({ outcome: 'full', step: 0, after: { day: 30, goalWarning: false } });
  });

  it('one day under 60% is only a warning ("One more and he slips")', () => {
    expect(close(goal, 2)).toMatchObject({ outcome: 'warning', step: 0, after: { day: 30, goalWarning: true } });
    expect(close(goal, 0)).toMatchObject({ outcome: 'warning', step: 0, after: { day: 30, goalWarning: true } });
  });

  it('a second under-60% day in a row slips him back one step (to day 29)', () => {
    const warned = close(goal, 1).after;
    expect(close(warned, 0)).toMatchObject({ outcome: 'slipped', step: -1, after: { day: 29, bestDay: 30, goalWarning: false } });
    expect(config.journey.goalBadDaysBeforeSlip).toBe(2);
  });

  it('a day at 60% or more clears the warning', () => {
    const warned = close(goal, 1).after;
    expect(close(warned, 3)).toMatchObject({ outcome: 'so_close', after: { day: 30, goalWarning: false } });
    expect(close(warned, 5).after.goalWarning).toBe(false);
    // So the next bad day is a first warning again, not a slip.
    expect(close(close(warned, 3).after, 0).outcome).toBe('warning');
  });

  it('from day 29 the normal rules apply until he is back at day 30', () => {
    const at29 = close(close(goal, 1).after, 1).after;
    expect(close(at29, 0)).toMatchObject({ outcome: 'nothing', after: { day: 27 } });
    expect(close(at29, 5)).toMatchObject({ outcome: 'full', after: { day: 30 } });
  });
});

describe('GRUMANI 2: the journey, one path of 30 steps', () => {
  it('day 0: born at rock bottom. Day 10: back to normal. Day 30: the look the group built', () => {
    expect(pathStep(0).stage).toBe('rock_bottom');
    expect(pathStep(5).stage).toBe('recovery');
    expect(pathStep(10).stage).toBe('normal');
    expect(pathStep(20).stage).toBe('glow_up');
    expect(pathStep(30).stage).toBe('goal');
  });

  it('"days to go" counts from Sam\'s day', () => {
    expect(pathStep(0)).toMatchObject({ daysToGoal: 30, daysToNormal: 10 });
    expect(pathStep(4)).toMatchObject({ daysToGoal: 26, daysToNormal: 6 });
    expect(pathStep(12)).toMatchObject({ daysToGoal: 18, daysToNormal: 0 });
    expect(pathStep(30).daysToGoal).toBe(0);
  });

  it('rock bottom: 10 flies, smell lines, yellow teeth with 2 missing', () => {
    expect(pathStep(0)).toMatchObject({ flies: 10, smellLines: 6, missingTeeth: 2, yellowTeeth: true });
  });

  it('recovery, one visible change per day', () => {
    expect([1, 2, 3, 4, 5].map((d) => pathStep(d).change)).toEqual(['Smell fading, 3 flies fewer', 'Fitter, standing straighter', 'Acne half gone', 'Hair growing back on top', 'Double chin gone']);
    expect(pathStep(7).change).toBe('Teeth return');
    expect(pathStep(9).change).toBe('Yellow fades');
    expect(pathStep(10).change).toBe('Back to normal');
    for (let d = 1; d <= 10; d++) expect(pathStep(d).change, `day ${d}`).not.toBeNull();
    expect(pathStep(0).change).toBeNull();
    expect(pathStep(11).change).toBeNull();
  });

  it('smell lines 6, 5, 4, 3, 2, 1, then none from day 6; flies 10, 7, 5, 3, 2, 1, 0', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((d) => pathStep(d).smellLines)).toEqual([6, 5, 4, 3, 2, 1, 0, 0]);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((d) => pathStep(d).flies)).toEqual([10, 7, 5, 3, 2, 1, 0, 0]);
    expect(pathStep(1).flies).toBe(pathStep(0).flies - 3);
  });

  it('teeth return on day 7 and the yellow fades on day 9', () => {
    expect([6, 7].map((d) => pathStep(d).missingTeeth)).toEqual([2, 0]);
    expect([8, 9].map((d) => pathStep(d).yellowTeeth)).toEqual([true, false]);
  });

  it('neglect marks only ever go down on the way back', () => {
    for (let d = 1; d <= 30; d++) {
      expect(pathStep(d).flies).toBeLessThanOrEqual(pathStep(d - 1).flies);
      expect(pathStep(d).smellLines).toBeLessThanOrEqual(pathStep(d - 1).smellLines);
      expect(pathStep(d).missingTeeth).toBeLessThanOrEqual(pathStep(d - 1).missingTeeth);
    }
    expect(pathStep(10)).toMatchObject({ flies: 0, smellLines: 0, missingTeeth: 0, yellowTeeth: false });
  });

  it('a day outside the path is held at its ends', () => {
    expect(pathStep(-3).day).toBe(0);
    expect(pathStep(45).day).toBe(30);
  });
});

describe('GRUMANI 7 "Numbers": points and the daily cap', () => {
  it('a job earns 10 points, a perfect score 15, a caress 5, the group vote 5', () => {
    expect([pointsFor('job'), pointsFor('perfect_job'), pointsFor('caress'), pointsFor('vote')]).toEqual([10, 15, 5, 5]);
  });

  it('a perfect score earns +50% points', () => {
    expect(pointsFor('perfect_job')).toBe(pointsFor('job') * (1 + config.points.perfectBonusRate));
  });

  it('the doer gets the full points and the group pot gets an extra 30% on top (a job: 10 to the doer, 3 to the pot)', () => {
    expect(potBonus(pointsFor('job'))).toBe(3);
    expect(config.points.potBonusRate).toBe(0.3);
  });

  it('each person earns at most 100 points a day in total across all their groups', () => {
    expect(config.points.dailyCapPerPerson).toBe(100);
    expect(capPoints(0, 10)).toEqual({ toWallet: 10, capped: false });
    expect(capPoints(90, 10)).toEqual({ toWallet: 10, capped: false });
    expect(capPoints(95, 10)).toEqual({ toWallet: 5, capped: true });
    expect(capPoints(100, 15)).toEqual({ toWallet: 0, capped: true });
  });

  it('the daily cap counts only the doer\'s own points: the pot still gets its 30% when the doer is capped', () => {
    expect(capPoints(100, pointsFor('job')).toWallet).toBe(0);
    expect(potBonus(pointsFor('job'))).toBe(3);
  });

  it('the cap\'s day runs 4am to 4am', () => {
    expect(config.points.capResetHour).toBe(config.day.resetHour);
  });

  it('creator bonus: 200 extra points once, when the group\'s first job is completed, only with at least 3 members', () => {
    expect(creatorBonusDue({ firstJobOfGroup: true, memberCount: 3, alreadyPaid: false })).toBe(200);
    expect(creatorBonusDue({ firstJobOfGroup: true, memberCount: 2, alreadyPaid: false })).toBe(0);
    expect(creatorBonusDue({ firstJobOfGroup: true, memberCount: 5, alreadyPaid: true })).toBe(0);
    expect(creatorBonusDue({ firstJobOfGroup: false, memberCount: 5, alreadyPaid: false })).toBe(0);
  });

  it('the creator bonus is outside the daily cap (twice a full day of play)', () => {
    expect(creatorBonusDue({ firstJobOfGroup: true, memberCount: 3, alreadyPaid: false })).toBe(2 * config.points.dailyCapPerPerson);
  });
});
