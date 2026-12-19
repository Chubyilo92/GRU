import { config, fill, type SamLines, type SamMood } from '@grumani/config';
import { jobIsDone, needOf, type DayJob } from './care';
import { pronouns } from './build';

/**
 * What Sam says: moods and lines (M4a). GRUMANI.md section 8. Pure functions; the lines themselves are in
 * content/sam-lines.json (about 20 per mood).
 *
 *   8 moods, one at a time. Priority: Angry, Sad, Starving, Disgusted, Sleepy, Confused, Smug, Happy.
 *   Happy: all jobs done. Smug: perfect score or 5-day streak. Starving: not fed. Disgusted: not washed or room not
 *   tidied. Sleepy: brain or gym not done. Angry: a job missed the 9pm deadline. Sad: slipped back.
 *   Confused: wrong quiz answer (a few seconds).
 *   Doing a job switches the mood at once.
 */

export type Mood = SamMood;

export interface MoodFacts {
  /** Where the day is: Angry needs 9pm to have passed. */
  phase: 'early' | 'jobs' | 'rescue' | 'closed';
  jobs: readonly Pick<DayJob, 'kind' | 'state'>[];
  /** The last day close moved him back (Slipped back or nothing done). */
  slippedBack: boolean;
  /** Someone got a perfect score today. */
  perfectToday: boolean;
  /** Days in a row every job got done. */
  groupStreak: number;
  /** A wrong quiz answer a moment ago (the phone shows it for a few seconds). */
  wrongAnswer?: boolean;
}

/** The one mood Sam is in. With nobody on the rota (everyone away) he is asleep: Sleepy. */
export function moodFor(f: MoodFacts): Mood {
  if (f.jobs.length === 0) return 'sleepy';
  const undone = f.jobs.filter((j) => !jobIsDone(j));
  const open = (needs: readonly string[]): boolean => undone.some((j) => needs.includes(needOf(j.kind)));
  const is: Record<Mood, boolean> = {
    angry: f.phase === 'rescue' && undone.length > 0,
    // Sad until the group does something about it: the first job of the day switches the mood.
    sad: f.slippedBack && undone.length === f.jobs.length,
    starving: open(['hunger']),
    disgusted: open(['hygiene', 'tidy']),
    sleepy: open(['brain', 'fitness']),
    confused: f.wrongAnswer === true,
    smug: f.perfectToday || f.groupStreak >= config.moods.smugStreakDays,
    happy: undone.length === 0,
  };
  return config.moods.priority.find((m) => is[m]) ?? 'happy';
}

/**
 * Who Sam names after 9pm: everyone on the rota whose job is still undone, each once, in the order of the jobs.
 * Away members are never named, and nobody is named just for skipping a caress (caresses are not jobs).
 */
export function missedBy(jobs: readonly DayJob[], members: readonly { userId: string; nickname: string; away: boolean }[]): string[] {
  const seen: string[] = [];
  const names: string[] = [];
  for (const job of jobs) {
    if (jobIsDone(job) || !job.assignedTo || seen.includes(job.assignedTo)) continue;
    const person = members.find((m) => m.userId === job.assignedTo);
    if (!person || person.away) continue;
    seen.push(person.userId);
    names.push(person.nickname);
  }
  return names;
}

export interface SamLine {
  /** Names the line so "never the same line twice in a row" can be checked: `happy:3`, `blame:4,11`, `ghosted`. */
  key: string;
  text: string;
}

export interface LineRequest {
  mood: Mood;
  lines: SamLines;
  /** The key of the line this group saw last. */
  lastKey: string | null;
  /** Nicknames from `missedBy`. Used only when the mood is Angry (before 9pm lines nudge rather than blame). */
  missed?: readonly string[];
  /** Sam's base (he, she or they) and name, for the few lines that use them. */
  base?: 'm' | 'f' | 'n' | null;
  name?: string | null;
  /** A whole number from 0 to n-1. */
  randomInt: (n: number) => number;
}

/** One index from 0 to size-1 that is not `not` (when there is a choice). */
function another(size: number, not: number | null, randomInt: (n: number) => number): number {
  if (size <= 1 || not === null || not < 0 || not >= size) return randomInt(size);
  const i = randomInt(size - 1);
  return i >= not ? i + 1 : i;
}

const firstIndex = (key: string | null, prefix: string): number | null => {
  if (!key || !key.startsWith(`${prefix}:`)) return null;
  const n = Number(key.slice(prefix.length + 1).split(',')[0]);
  return Number.isInteger(n) ? n : null;
};

/**
 * The line Sam says now.
 * - Angry, with people to name: the line names everyone who missed, with a different joke each, up to 3 names;
 *   with more it is "4 of you ghosted me today".
 * - Otherwise a line from the mood's pool. The same line never shows twice in a row in a group.
 * - {name} and {he}/{him}/{his} follow Sam's name and base (Boy he, Girl she, Neither they).
 */
export function pickLine(r: LineRequest): SamLine {
  const say = (text: string, values: Record<string, string | number> = {}): string => fill(text, { ...pronouns(r.base ?? null), name: r.name ?? '', ...values });
  const missed = r.mood === 'angry' ? [...(r.missed ?? [])] : [];

  if (missed.length > config.moods.maxNamesInLine) return { key: 'ghosted', text: say(r.lines.ghosted, { count: missed.length }) };

  if (missed.length > 0) {
    const pool = r.lines.blame;
    const used: number[] = [];
    for (let i = 0; i < missed.length; i++) {
      let pick = i === 0 ? another(pool.length, firstIndex(r.lastKey, 'blame'), r.randomInt) : r.randomInt(pool.length);
      // A different joke for each name.
      for (let tries = 0; used.includes(pick) && tries < pool.length; tries++) pick = (pick + 1) % pool.length;
      used.push(pick);
    }
    return { key: `blame:${used.join(',')}`, text: used.map((joke, i) => say(pool[joke]!, { who: missed[i]! })).join(' ') };
  }

  const pool = r.lines.moods[r.mood];
  const pick = another(pool.length, firstIndex(r.lastKey, r.mood), r.randomInt);
  return { key: `${r.mood}:${pick}`, text: say(pool[pick]!) };
}
