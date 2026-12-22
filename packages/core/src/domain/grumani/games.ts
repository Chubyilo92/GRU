import { config } from '@grumani/config';

/**
 * The mini-games' rules (M4b). GRUMANI.md section 4 "Mini-games and scores". Pure functions; the server runs the
 * same code (scripts/sync-edge-shared.mjs). The brain quiz is checked on the server: the phone never holds an answer.
 *
 *   Any score completes a job. A perfect score earns +50% points and a sparkle on Sam for the rest of the day.
 *   Perfect means no mistakes in that job's mini-game.
 *   Brain: 3 questions, one 30-second timer for all three: 1 maths question made by the app, then 2 trivia questions
 *   from content/brain-quiz.json, from two different categories picked at random. A person never sees the same
 *   trivia question twice until they have seen all of them. A question can come back on a later day but never twice
 *   on the same day in one group.
 */

export type Game = 'feed' | 'wash' | 'brain' | 'gym' | 'tidy';

/** Which mini-game a job plays (every meal is Feed, every shower is Wash). */
export function gameOf(kind: string): Game {
  if (kind === 'meal' || kind === 'breakfast' || kind === 'lunch' || kind === 'dinner') return 'feed';
  if (kind === 'shower' || kind === 'morning_shower' || kind === 'night_shower') return 'wash';
  if (kind === 'brain' || kind === 'gym' || kind === 'tidy') return kind;
  if (kind === 'brain_2' || kind === 'gym_2' || kind === 'tidy_2') return kind.slice(0, -2) as Game;
  throw new Error(`No game for job "${kind}"`);
}

/** A score: how many went right out of how many there were (caught 31 of 36, spots 6 of 6, reps in the green 8 of 8). */
export interface Score {
  got: number;
  of: number;
}

/** Perfect means no mistakes: every one of them. A game with nothing to get (never happens) is not perfect. */
export function isPerfect(score: Score): boolean {
  return score.of > 0 && score.got >= score.of;
}

/** A score the phone sends is believed only if it makes sense for that game (the server checks this). */
export function scoreFits(game: Exclude<Game, 'brain'>, score: Score): boolean {
  const g = config.games;
  const of = { feed: g.feedPieces, wash: g.washSpots, gym: g.gymReps, tidy: g.tidyPieces }[game];
  const accepted = score.of === of || (game === 'feed' && (g.feedPiecesBefore as readonly number[]).includes(score.of));
  return Number.isInteger(score.got) && Number.isInteger(score.of) && accepted && score.got >= 0 && score.got <= score.of;
}

// ---------------------------------------------------------------------------------------------------------------
// The brain quiz
// ---------------------------------------------------------------------------------------------------------------

/** One question as the server keeps it (with its answer) and as the phone sees it (without). */
export interface QuizQuestion {
  kind: 'maths' | 'trivia';
  /** Trivia: its number in the bank. Maths: none. */
  id: number | null;
  text: string;
  choices: string[];
  /** The right choice's place in `choices`. Never sent to the phone. */
  answer: number;
  category: string | null;
}

export interface TriviaEntry {
  q: string;
  answer: string;
  wrong: readonly string[];
  category: string;
}

/** Shuffle a copy (Fisher-Yates) with the given random numbers in [0, 1). */
export function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * The maths question "made by the app": maths for any age (13+ at launch): a times table up to 12 x 12, or adding or
 * taking away two-digit numbers. Four choices: the answer and three near misses, all different and above zero.
 */
export function makeMaths(rand: () => number): QuizQuestion {
  const pick = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const type = pick(0, 2);
  let a: number;
  let b: number;
  let sum: number;
  let text: string;
  if (type === 0) {
    a = pick(3, 12);
    b = pick(3, 12);
    sum = a * b;
    text = `${a} × ${b}`;
  } else if (type === 1) {
    a = pick(12, 89);
    b = pick(11, 59);
    sum = a + b;
    text = `${a} + ${b}`;
  } else {
    a = pick(30, 99);
    b = pick(11, a - 5);
    sum = a - b;
    text = `${a} − ${b}`;
  }
  const near = type === 0 ? [a, b, -a, -b, 2, -2, 10, -10] : [10, -10, 1, -1, 2, -2, 9, -9, 11, -11];
  const wrong = new Set<number>();
  for (const d of shuffled(near, rand)) {
    const v = sum + d;
    if (v > 0 && v !== sum) wrong.add(v);
    if (wrong.size === 3) break;
  }
  const choices = shuffled([sum, ...wrong], rand);
  return { kind: 'maths', id: null, text, choices: choices.map(String), answer: choices.indexOf(sum), category: null };
}

/**
 * Two trivia questions from two different categories picked at random. `seen` is what this person has seen (they see
 * nothing twice until they have seen the whole bank: then their list starts again); `usedToday` is what anyone in
 * this group has had today (never twice on the same day in one group). Returns the picks and whether `seen` restarted.
 */
export function pickTrivia(bank: readonly TriviaEntry[], seen: readonly number[], usedToday: readonly number[], rand: () => number): { picks: QuizQuestion[]; restarted: boolean } {
  const count = config.games.brainTrivia;
  const today = new Set(usedToday);
  const choose = (skip: Set<number>): QuizQuestion[] => {
    const free = bank.map((_, i) => i).filter((i) => !skip.has(i) && !today.has(i));
    const categories = shuffled([...new Set(free.map((i) => bank[i]!.category))], rand).slice(0, count);
    if (categories.length < count) return [];
    return categories.map((cat) => {
      const options = free.filter((i) => bank[i]!.category === cat);
      const i = options[Math.floor(rand() * options.length)]!;
      const e = bank[i]!;
      const choices = shuffled([e.answer, ...e.wrong], rand);
      return { kind: 'trivia' as const, id: i, text: e.q, choices, answer: choices.indexOf(e.answer), category: e.category };
    });
  };
  const first = choose(new Set(seen));
  if (first.length === count) return { picks: first, restarted: false };
  // Seen them all (or not enough left in two categories): the person's list starts again.
  return { picks: choose(new Set()), restarted: true };
}

/** The three questions in their order: the maths first, then the two trivia. */
export function makeQuiz(bank: readonly TriviaEntry[], seen: readonly number[], usedToday: readonly number[], rand: () => number): { questions: QuizQuestion[]; restarted: boolean } {
  const maths = Array.from({ length: config.games.brainMaths }, () => makeMaths(rand));
  const { picks, restarted } = pickTrivia(bank, seen, usedToday, rand);
  return { questions: [...maths, ...picks], restarted };
}

/**
 * Checking one answer on the server. Time left over from a quick answer carries to the next, so the only limit is the
 * one 30-second timer from the start (plus a few seconds for the network). An answer after that is wrong.
 */
export function checkAnswer(q: Pick<QuizQuestion, 'answer' | 'choices'>, choice: number | null, startedAt: number, answeredAt: number): { correct: boolean; late: boolean } {
  const late = answeredAt - startedAt > (config.games.brainSeconds + config.games.brainGraceSeconds) * 1000;
  const valid = choice !== null && Number.isInteger(choice) && choice >= 0 && choice < q.choices.length;
  return { correct: !late && valid && choice === q.answer, late };
}

/** The quiz's score: right answers out of the questions. Perfect is 3/3. */
export function quizScore(answers: readonly ({ correct: boolean } | null)[], total: number): Score {
  return { got: answers.filter((a) => a?.correct === true).length, of: total };
}

// ---------------------------------------------------------------------------------------------------------------
// The bonus run and group records (owner, 21 Dec; GRUMANI 4 "Bonus run and group records")
// ---------------------------------------------------------------------------------------------------------------

/**
 * Whether a game's whole score (round plus bonus run) could have been made in the time the server saw the game open.
 * Generous: well above anyone's real best, it only stops made-up records.
 */
export function runFits(game: Game, run: number, elapsedSeconds: number): boolean {
  const g = config.games;
  if (!Number.isInteger(run) || run < 0) return false;
  const round = { feed: g.feedPieces, wash: g.washSpots, gym: g.gymReps, tidy: g.tidyPieces, brain: g.brainMaths + g.brainTrivia }[game];
  return run <= round + Math.ceil(Math.max(0, elapsedSeconds) * g.runMaxPerSecond[game]);
}

/** Brain bonus question n (0 for the first): its seconds, a little shorter each time. */
export function bonusSeconds(n: number): number {
  const g = config.games;
  return Math.max(g.brainBonusMin, g.brainBonusSeconds - g.brainBonusStep * n);
}

/**
 * Brain bonus question n: maths made here, so the bank never runs out and nothing can be looked up. Each comes a
 * little harder: bigger numbers, then times tables past 12, then two steps.
 */
export function bonusMaths(n: number, rand: () => number): QuizQuestion {
  const pick = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const level = Math.min(4, Math.floor(n / 3));
  const type = pick(0, 2);
  let sum: number;
  let text: string;
  if (level >= 3 && rand() < 0.5) {
    const a = pick(3, 9);
    const b = pick(3, 9);
    const c = pick(5, 25 + level * 5);
    sum = a * b + c;
    text = `${a} × ${b} + ${c}`;
  } else if (type === 0) {
    const a = pick(3 + level, 9 + level * 2);
    const b = pick(3 + level, 9 + level * 2);
    sum = a * b;
    text = `${a} × ${b}`;
  } else if (type === 1) {
    const a = pick(12 + level * 20, 89 + level * 40);
    const b = pick(11 + level * 10, 59 + level * 30);
    sum = a + b;
    text = `${a} + ${b}`;
  } else {
    const a = pick(30 + level * 30, 99 + level * 50);
    const b = pick(11, a - 5);
    sum = a - b;
    text = `${a} − ${b}`;
  }
  const near = [10, -10, 1, -1, 2, -2, 9, -9, 11, -11, 20, -20];
  const wrong = new Set<number>();
  for (const d of shuffled(near, rand)) {
    const v = sum + d;
    if (v > 0 && v !== sum) wrong.add(v);
    if (wrong.size === 3) break;
  }
  const choices = shuffled([sum, ...wrong], rand);
  return { kind: 'maths', id: null, text, choices: choices.map(String), answer: choices.indexOf(sum), category: null };
}
