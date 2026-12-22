import { config } from '@grumani/config';
import { jobsFor, needOf, type JobKind, type Need } from './care';

/**
 * The rota (M4a). GRUMANI.md section 4 "Who does what". Pure: the server calls it once at 4am for the whole day.
 *
 *   Everyone on the rota gets a real job each day: one game each (owner, 22 Dec); the caress is an extra anyone can do.
 *   (The caress-instead path and the 2 day rule below only matter if there were ever more people than jobs.)
 *   Small groups double up so all 5 jobs get done.
 *   The rota spreads job types around. Away members are skipped and their jobs go to the active ones.
 */

export interface RotaMember {
  userId: string;
  /** ISO time they joined the group (the steady order people are taken in). */
  joinedAt: string;
  /** How many days in a row, up to yesterday, they had no real job (0 = they had one yesterday or are new). */
  daysWithoutRealJob: number;
  /** The need of their most recent real job, if any, so today's can be a different kind. */
  lastNeed: Need | null;
}

export interface Rota {
  jobs: { kind: JobKind; userId: string }[];
  /** People with no real job today: they caress instead. */
  caress: string[];
}

/** The order jobs are handed round in, so the same kind of job (two meals, two showers) is never next to itself. */
const HAND_ROUND: Record<number, readonly JobKind[]> = {
  5: ['meal', 'shower', 'brain', 'gym', 'tidy'],
  6: ['meal', 'shower', 'lunch', 'brain', 'gym', 'tidy'],
  7: ['meal', 'shower', 'lunch', 'night_shower', 'brain', 'gym', 'tidy'],
  8: ['breakfast', 'morning_shower', 'lunch', 'brain', 'dinner', 'night_shower', 'gym', 'tidy'],
  9: ['breakfast', 'morning_shower', 'gym', 'lunch', 'brain', 'gym_2', 'dinner', 'night_shower', 'tidy'],
  10: ['breakfast', 'morning_shower', 'gym', 'lunch', 'tidy', 'brain', 'gym_2', 'dinner', 'night_shower', 'tidy_2'],
  11: ['breakfast', 'morning_shower', 'gym', 'brain', 'lunch', 'tidy', 'brain_2', 'gym_2', 'dinner', 'night_shower', 'tidy_2'],
  12: ['breakfast', 'morning_shower', 'gym', 'brain', 'lunch', 'shower', 'tidy', 'brain_2', 'gym_2', 'dinner', 'night_shower', 'tidy_2'],
};

const rotate = <T>(list: readonly T[], by: number): T[] => {
  if (list.length === 0) return [];
  const k = ((by % list.length) + list.length) % list.length;
  return [...list.slice(k), ...list.slice(0, k)];
};

/**
 * Today's rota for the members who are on it (active, and in the group since before today's 4am).
 * `dayNumber` is any number that goes up by one each day (days since the group was born): it turns the wheel.
 */
export function buildRota(members: readonly RotaMember[], dayNumber: number): Rota {
  if (members.length === 0) return { jobs: [], caress: [] };
  const kinds = jobsFor(members.length);
  const order = HAND_ROUND[kinds.length] ?? kinds;
  const steady = [...members].sort((a, b) => a.joinedAt.localeCompare(b.joinedAt) || a.userId.localeCompare(b.userId));

  // Small groups (fewer people than jobs): everyone works, and the extra jobs go round in turn.
  if (steady.length < order.length) {
    const turned = rotate(steady, dayNumber);
    return { jobs: order.map((kind, i) => ({ kind, userId: turned[i % turned.length]!.userId })), caress: [] };
  }

  // Who works today: whoever has waited longest for a real job first (so a caress today is a job tomorrow), then
  // the wheel, which moves one place a day so the caress goes round fairly.
  const turned = rotate(steady, dayNumber);
  const workers = [...turned].sort((a, b) => b.daysWithoutRealJob - a.daysWithoutRealJob).slice(0, order.length);
  const working = new Set(workers.map((w) => w.userId));
  const caress = turned.filter((m) => !working.has(m.userId)).map((m) => m.userId);

  // Hand the jobs round, then swap any pair where someone would repeat yesterday's kind of job and a swap fixes it.
  const jobs = order.map((kind, i) => ({ kind, userId: workers[i]!.userId }));
  const last = new Map(workers.map((w) => [w.userId, w.lastNeed]));
  const repeats = (i: number, kind: JobKind): boolean => last.get(jobs[i]!.userId) === needOf(kind);
  for (let i = 0; i < jobs.length; i++) {
    if (!repeats(i, jobs[i]!.kind)) continue;
    for (let k = 0; k < jobs.length; k++) {
      if (k === i || repeats(i, jobs[k]!.kind) || repeats(k, jobs[i]!.kind)) continue;
      const kind = jobs[i]!.kind;
      jobs[i]!.kind = jobs[k]!.kind;
      jobs[k]!.kind = kind;
      break;
    }
  }
  // Keep the list in the order the rules name the jobs.
  jobs.sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind));
  return { jobs, caress };
}

/** True when the rule "nobody goes more than 2 days without a real job" is being kept for this member. */
export function withinRealJobLimit(daysWithoutRealJob: number): boolean {
  return daysWithoutRealJob <= config.groups.maxDaysWithoutRealJob;
}

/**
 * People in several groups get at least one real job a day in total, never only caresses. The rota first fills each
 * group on its own (buildRota). Then, in this group, for anyone whose jobs today are all caresses
 * (`onlyCaressesElsewhere`), one caress becomes a real job, taken from a member of this group who already has a real
 * job somewhere else today (`realJobElsewhere`). One real job a day wins over the 2 day rule if both cannot be met.
 * People in this group only are untouched: their caress today is a real job tomorrow.
 */
export function oneRealJobADay(rota: Rota, facts: { onlyCaressesElsewhere: ReadonlySet<string>; realJobElsewhere: ReadonlySet<string> }): Rota {
  const jobs = rota.jobs.map((j) => ({ ...j }));
  const caress = [...rota.caress];
  for (const person of rota.caress) {
    if (!facts.onlyCaressesElsewhere.has(person)) continue;
    const give = jobs.find((j) => facts.realJobElsewhere.has(j.userId) && jobs.filter((x) => x.userId === j.userId).length === 1);
    if (!give) continue;
    const giver = give.userId;
    give.userId = person;
    caress.splice(caress.indexOf(person), 1, giver);
  }
  return { jobs, caress };
}
