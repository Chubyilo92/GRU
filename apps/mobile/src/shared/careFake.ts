import { PLAIN_LOOK } from '@grumani/config';
import type { CareJob, CareView, QuizRound } from '@grumani/api';

/**
 * Test fixtures for M4b: a Grumani's day as the server sends it (careViewSchema), and a small pretend server that
 * plays it by the same rules (doing a job, the caress, the quiz checked on the "server", the day's phases).
 */
const KINDS = ['meal', 'shower', 'brain', 'gym', 'tidy'] as const;
const PEOPLE = ['Mark', 'Sara', 'Jon', 'Dan', 'Tom'];

export function careView(over: Partial<CareView> = {}, jobs?: Partial<CareJob>[]): CareView {
  const base: CareView = {
    groupId: 'g1',
    groupName: 'The Lads',
    name: 'Sam',
    base: 'm',
    look: PLAIN_LOOK.m,
    timezone: 'Europe/London',
    now: '2026-12-19T12:00:00.000Z',
    day: { key: '2026-12-19', number: 2, phase: 'jobs', opensAt: '2026-12-19T04:00:00.000Z', jobsFrom: '2026-12-19T07:00:00.000Z', rescueFrom: '2026-12-19T21:00:00.000Z', closesAt: '2026-12-20T04:00:00.000Z' },
    sam: { day: 2, bestDay: 2, goalWarning: false, groupStreak: 2, stage: 'recovery', daysToGoal: 28, daysToNormal: 8, flies: 5, smellLines: 4, tomorrow: 'Acne half gone', frozen: false },
    needs: { hunger: 0, hygiene: 0, brain: 0, fitness: 0, tidy: 0 },
    mood: 'starving',
    line: 'Is it food time? It feels like food time.',
    jobs: KINDS.map((kind, i) => ({
      kind,
      need: (['hunger', 'hygiene', 'brain', 'fitness', 'tidy'] as const)[i]!,
      state: 'assigned',
      assignedTo: `u${i + 1}`,
      nickname: PEOPLE[i]!,
      isMine: i === 0,
      doneBy: null,
      canDo: i === 0,
      as: i === 0 ? 'done' : null,
      perfect: false,
      score: null,
      run: null,
      ...(jobs?.[i] ?? {}),
    })),
    jobsDone: 0,
    jobsTotal: 5,
    caress: { isMyTask: false, doneByMe: false, people: [] },
    me: { away: false, onRota: true, streak: 2, bestStreak: 2, earnedToday: 0 },
    lastClose: null,
    devSeed: false,
    sparkle: false,
    wallet: { points: 620, today: 0, capReached: false },
    records: [],
    myBests: [],
    pot: 0,
    outfit: null,
    room: {},
    newLeader: false,
  };
  const v = { ...base, ...over };
  v.jobsDone = v.jobs.filter((j) => j.state === 'done' || j.state === 'rescued').length;
  return v;
}

/** A pretend server for one group: jobs, the caress, the quiz (answers checked here, never sent ahead). */
export function fakeCare(start: CareView = careView()) {
  let view = start;
  const answers = [1, 2, 0];
  const quiz: QuizRound = {
    quizId: '00000000-0000-4000-8000-000000000001',
    startedAt: '2026-12-19T12:00:00.000Z',
    serverTime: '2026-12-19T12:00:00.000Z',
    seconds: 30,
    questions: [
      { kind: 'maths', text: '7 × 8', choices: ['54', '56', '48', '64'], category: null },
      { kind: 'trivia', text: 'Which planet is closest to the Sun?', choices: ['Venus', 'Mars', 'Mercury', 'Earth'], category: 'Science' },
      { kind: 'trivia', text: 'How many legs does a spider have?', choices: ['8', '6', '10', '12'], category: 'Animals' },
    ],
    answers: [null, null, null],
  };
  const given: (boolean | null)[] = [null, null, null];
  const finish = (kind: string, perfect: boolean, score: { got: number; of: number } | null) => {
    const points = perfect ? 15 : 10;
    view = careView({
      ...view,
      jobs: view.jobs.map((j) => (j.kind === kind ? { ...j, state: 'done', doneBy: j.nickname, canDo: false, as: null, perfect, score } : j)),
      me: { ...view.me, earnedToday: view.me.earnedToday + points },
      wallet: { ...view.wallet, points: view.wallet.points + points, today: view.wallet.today + points },
      needs: kind === 'shower' ? { ...view.needs, hygiene: 1 } : view.needs,
      sparkle: view.sparkle || perfect,
      mood: 'disgusted',
    });
    return view;
  };
  return {
    get view() {
      return view;
    },
    set(v: CareView) {
      view = v;
    },
    care: jest.fn(async (_id: string) => view),
    doJob: jest.fn(async (_id: string, kind: string, _doneAt?: string, extra: { score?: { got: number; of: number }; quizId?: string; run?: number } = {}) => {
      if (extra.quizId) {
        const got = given.filter((g) => g === true).length;
        return finish(kind, got === 3, { got, of: 3 });
      }
      const s = extra.score ?? null;
      return finish(kind, !!s && s.got === s.of, s);
    }),
    caress: jest.fn(async (_id: string) => {
      view = careView({ ...view, caress: { ...view.caress, doneByMe: true, people: view.caress.people.map((p) => (p.isMe ? { ...p, done: true } : p)) }, wallet: { ...view.wallet, points: view.wallet.points + 5 }, me: { ...view.me, earnedToday: view.me.earnedToday + 5 } });
      return view;
    }),
    quizStart: jest.fn(async (_id: string, _kind: string) => quiz),
    quizAnswer: jest.fn(async (_id: string, _quizId: string, index: number, choice: number | null) => {
      given[index] = choice === answers[index];
      return { correct: given[index]!, late: false, right: answers[index]!, got: given.filter(Boolean).length, answered: given.filter((g) => g !== null).length };
    }),
    // The bonus run's next question: none in these tests (the run ends there, as with no connection).
    quizBonus: jest.fn(async (_id: string, _quizId: string): Promise<never> => {
      throw new Error('no bonus in tests');
    }),
    playStart: jest.fn(async (_id: string, _kind: string) => ({ serverTime: '2026-12-21T10:00:00.000Z' })),
    vote: jest.fn(async (_id: string) => ({ vote: null })),
  };
}
