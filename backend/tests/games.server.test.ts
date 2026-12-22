import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { careViewSchema, quizRoundSchema, voteViewSchema, type CareView, type QuizRound } from '@grumani/api';
import { brainQuiz } from '../supabase/functions/_shared/brainQuiz';
import { voteQuestions, voteQuestionsByType } from '../supabase/functions/_shared/voteQuestions';
import { createTestServer, type TestServer } from './server';

/**
 * M4b "Done when" on the server: the quiz answers are checked on the server (the phone never gets an answer before it
 * has answered), game scores and perfect, the points each person earned, and the group vote. Real server code against
 * the real migrations (in-memory Postgres), on the mocked clock.
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const NAMES = ['Mark', 'Sara', 'Jon', 'Luke', 'Ana', 'Ben', 'Cat', 'Dan', 'Eve', 'Fay', 'Gus', 'Hal'];

let s: TestServer;
let nextPerson = 1;
beforeEach(async () => {
  s = await createTestServer('2026-12-17T08:00:00.000Z');
  nextPerson = 1;
});
afterEach(async () => {
  await s.db.close();
});

interface Group {
  id: string;
  tokens: string[];
}

async function bornGroup(size: number): Promise<Group> {
  const tokens: string[] = [];
  for (let i = 0; i < size; i++) tokens.push(await s.person(id(nextPerson++)));
  const created = await s.call('POST', '/v1/groups', { token: tokens[0], body: { nickname: NAMES[0], groupName: 'The Lads', groupSize: Math.min(size, 12), timezone: 'Europe/London' } });
  expect(created.status).toBe(200);
  for (let i = 1; i < size; i++) {
    s.clock.advance(1000);
    expect((await s.call('POST', '/v1/codes/redeem', { token: tokens[i], body: { code: created.body.inviteCode, nickname: NAMES[i] } })).body).toMatchObject({ result: 'joined' });
  }
  s.clock.advanceHours(8);
  s.clock.advance(60_000);
  expect((await s.call('GET', '/v1/me', { token: tokens[0] })).status).toBe(200);
  return { id: created.body.id, tokens };
}

const care = async (g: Group, who = 0): Promise<CareView> => {
  const res = await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[who] });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return careViewSchema.parse(res.body);
};
const whoHas = async (g: Group, kind: string): Promise<number> => {
  const v = await care(g);
  const job = v.jobs.find((j) => j.kind === kind)!;
  return g.tokens.findIndex((t) => t === `user:${job.assignedTo}`);
};
const doJob = (g: Group, who: number, body: Record<string, unknown>) => s.call('POST', `/v1/groups/${g.id}/care/job`, { token: g.tokens[who], body });
const quizStart = (g: Group, who: number) => s.call('POST', `/v1/groups/${g.id}/care/quiz`, { token: g.tokens[who], body: { kind: 'brain' } });
const answer = (g: Group, who: number, quizId: string, index: number, choice: number | null) => s.call('POST', `/v1/groups/${g.id}/care/quiz/answer`, { token: g.tokens[who], body: { quizId, index, choice } });

/** The right choice for a question the phone was shown, worked out the way only a test can: from the bank itself. */
function rightChoice(q: QuizRound['questions'][number]): number {
  if (q.kind === 'maths') {
    const [a, op, b] = q.text.split(' ');
    const want = op === '×' ? Number(a) * Number(b) : op === '+' ? Number(a) + Number(b) : Number(a) - Number(b);
    return q.choices.indexOf(String(want));
  }
  const entry = brainQuiz.find((e) => e.q === q.text)!;
  return q.choices.indexOf(entry.answer);
}

describe('the brain quiz is checked on the server', () => {
  it('Brain and Brain 2 (groups of 11 and 12): one person rescuing both at night plays two quizzes, and one quiz can never score the other job (22 Dec)', async () => {
    const g = await bornGroup(12);
    // 9pm: anyone may rescue any job.
    s.clock.set('2026-12-17T21:30:00.000Z');
    const one = s.call('POST', `/v1/groups/${g.id}/care/quiz`, { token: g.tokens[0], body: { kind: 'brain' } });
    const r1 = quizRoundSchema.parse((await one).body);
    const r2res = await s.call('POST', `/v1/groups/${g.id}/care/quiz`, { token: g.tokens[0], body: { kind: 'brain_2' } });
    expect(r2res.status, JSON.stringify(r2res.body)).toBe(200);
    const r2 = quizRoundSchema.parse(r2res.body);
    expect(r2.quizId).not.toBe(r1.quizId);
    // Brain's quiz cannot be handed in for Brain 2.
    for (let i = 0; i < 3; i++) await answer(g, 0, r1.quizId, i, rightChoice(r1.questions[i]!));
    expect((await doJob(g, 0, { kind: 'brain_2', quizId: r1.quizId })).status).toBe(409);
    expect((await doJob(g, 0, { kind: 'brain', quizId: r1.quizId })).status).toBe(200);
    // A quiz handed in once cannot be handed in again.
    expect((await doJob(g, 0, { kind: 'brain', quizId: r1.quizId })).status).toBe(409);
    for (let i = 0; i < 3; i++) await answer(g, 0, r2.quizId, i, rightChoice(r2.questions[i]!));
    expect((await doJob(g, 0, { kind: 'brain_2', quizId: r2.quizId })).status).toBe(200);
    const v = await care(g);
    expect(v.jobs.filter((j) => j.kind.startsWith('brain')).every((j) => j.state === 'rescued' && j.perfect)).toBe(true);
  });

  it('the phone gets 3 questions (maths, then two trivia from different categories) and never an answer', async () => {
    const g = await bornGroup(5);
    const who = await whoHas(g, 'brain');
    const res = await quizStart(g, who);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const round = quizRoundSchema.parse(res.body);
    expect(round.questions.map((q) => q.kind)).toEqual(['maths', 'trivia', 'trivia']);
    expect(round.questions[1]!.category).not.toBe(round.questions[2]!.category);
    expect(round.seconds).toBe(30);
    expect(round.answers).toEqual([null, null, null]);
    expect(JSON.stringify(res.body)).not.toMatch(/"answer"|"right"/);
  });

  it('3 out of 3 in time is perfect: +15, the sparkle, and Sam is smug', async () => {
    const g = await bornGroup(5);
    const who = await whoHas(g, 'brain');
    const round = quizRoundSchema.parse((await quizStart(g, who)).body);
    for (let i = 0; i < 3; i++) {
      s.clock.advance(4000);
      const a = await answer(g, who, round.quizId, i, rightChoice(round.questions[i]!));
      expect(a.body).toMatchObject({ correct: true, late: false, got: i + 1, answered: i + 1 });
    }
    const done = await doJob(g, who, { kind: 'brain', quizId: round.quizId });
    expect(done.status, JSON.stringify(done.body)).toBe(200);
    const v = careViewSchema.parse(done.body);
    expect(v.jobs.find((j) => j.kind === 'brain')).toMatchObject({ state: 'done', perfect: true, score: { got: 3, of: 3 } });
    expect(v.sparkle).toBe(true);
    const mine = careViewSchema.parse((await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[who] })).body);
    expect(mine.wallet).toMatchObject({ points: 15, today: 15 });
  });

  it('a wrong answer is wrong, the right one is shown after, and the job still counts (any score completes it)', async () => {
    const g = await bornGroup(5);
    const who = await whoHas(g, 'brain');
    const round = quizRoundSchema.parse((await quizStart(g, who)).body);
    const right = rightChoice(round.questions[0]!);
    const a = await answer(g, who, round.quizId, 0, (right + 1) % 4);
    expect(a.body).toMatchObject({ correct: false, right });
    await answer(g, who, round.quizId, 1, rightChoice(round.questions[1]!));
    await answer(g, who, round.quizId, 2, rightChoice(round.questions[2]!));
    const v = careViewSchema.parse((await doJob(g, who, { kind: 'brain', quizId: round.quizId })).body);
    expect(v.jobs.find((j) => j.kind === 'brain')).toMatchObject({ state: 'done', perfect: false, score: { got: 2, of: 3 } });
    expect(v.sparkle).toBe(false);
  });

  it('one 30-second timer for all three: an answer after it is wrong even if it is the right one', async () => {
    const g = await bornGroup(5);
    const who = await whoHas(g, 'brain');
    const round = quizRoundSchema.parse((await quizStart(g, who)).body);
    s.clock.advance(20_000);
    expect((await answer(g, who, round.quizId, 0, rightChoice(round.questions[0]!))).body.correct).toBe(true);
    s.clock.advance(20_000);
    expect((await answer(g, who, round.quizId, 1, rightChoice(round.questions[1]!))).body).toMatchObject({ correct: false, late: true });
  });

  it('answers go in order and once each; nobody else can answer your quiz', async () => {
    const g = await bornGroup(5);
    const who = await whoHas(g, 'brain');
    const other = (who + 1) % 5;
    const round = quizRoundSchema.parse((await quizStart(g, who)).body);
    expect((await answer(g, who, round.quizId, 1, 0)).status).toBe(409);
    expect((await answer(g, other, round.quizId, 0, 0)).status).toBe(404);
    expect((await answer(g, who, round.quizId, 0, 0)).status).toBe(200);
    expect((await answer(g, who, round.quizId, 0, 1)).status).toBe(409);
    // Someone else cannot start the brain game before 9pm (it is not theirs).
    expect((await quizStart(g, other)).status).toBe(409);
  });

  it('leaving before the first answer never uses the go: starting again gives the same questions and a fresh 30 seconds', async () => {
    const g = await bornGroup(5);
    const who = await whoHas(g, 'brain');
    const first = quizRoundSchema.parse((await quizStart(g, who)).body);
    s.clock.advance(60_000);
    const again = quizRoundSchema.parse((await quizStart(g, who)).body);
    expect(again.quizId).toBe(first.quizId);
    expect(again.questions).toEqual(first.questions);
    expect(again.startedAt).toBe(again.serverTime);
    expect((await answer(g, who, again.quizId, 0, rightChoice(again.questions[0]!))).body.correct).toBe(true);
    // After an answer, picking it up again carries on: the answer is kept and the timer is not reset.
    s.clock.advance(5000);
    const resumed = quizRoundSchema.parse((await quizStart(g, who)).body);
    expect(resumed.startedAt).toBe(again.startedAt);
    expect(resumed.answers[0]).toMatchObject({ correct: true });
  });

  it('once handed in, the quiz cannot be started or answered again (one attempt a day)', async () => {
    const g = await bornGroup(5);
    const who = await whoHas(g, 'brain');
    const round = quizRoundSchema.parse((await quizStart(g, who)).body);
    await answer(g, who, round.quizId, 0, 0);
    expect((await doJob(g, who, { kind: 'brain', quizId: round.quizId })).status).toBe(200);
    expect((await quizStart(g, who)).status).toBe(409);
    expect((await answer(g, who, round.quizId, 1, 0)).status).toBe(409);
  });

  it('a person sees no trivia question twice (their seen list is kept across days and groups)', async () => {
    const g = await bornGroup(1);
    const seen = new Set<string>();
    for (let day = 0; day < 6; day++) {
      if (day > 0) {
        s.clock.set(`2026-12-${String(17 + day).padStart(2, '0')}T08:00:00.000Z`);
        await care(g);
      }
      const round = quizRoundSchema.parse((await quizStart(g, 0)).body);
      for (const q of round.questions.filter((q) => q.kind === 'trivia')) {
        expect(seen.has(q.text)).toBe(false);
        seen.add(q.text);
      }
      // Hand it in, so the player stays active (two days with nothing done would mark them away).
      expect((await doJob(g, 0, { kind: 'brain', quizId: round.quizId })).status).toBe(200);
    }
  });
});

describe('the other games send their score; the server believes it only if it fits', () => {
  it('feed 25 of 25 is perfect (+15); 20 of 25 earns the usual 10', async () => {
    const g = await bornGroup(5);
    const feeder = await whoHas(g, 'meal');
    const gymmer = await whoHas(g, 'gym');
    expect((await doJob(g, feeder, { kind: 'meal', score: { got: 25, of: 25 } })).status).toBe(200);
    const v = careViewSchema.parse((await doJob(g, gymmer, { kind: 'gym', score: { got: 5, of: 8 } })).body);
    expect(v.jobs.find((j) => j.kind === 'meal')).toMatchObject({ perfect: true, score: { got: 25, of: 25 } });
    expect(v.jobs.find((j) => j.kind === 'gym')).toMatchObject({ perfect: false, score: { got: 5, of: 8 } });
    expect(v.wallet.points).toBe(10);
    // Today's earnings, not the total: whoever started the group also has the +200 (M5).
    expect((await care(g, feeder)).wallet.today).toBe(15);
  });

  it('a score that does not fit the game is refused and nothing is saved', async () => {
    const g = await bornGroup(5);
    const feeder = await whoHas(g, 'meal');
    expect((await doJob(g, feeder, { kind: 'meal', score: { got: 40, of: 25 } })).status).toBe(400);
    expect((await doJob(g, feeder, { kind: 'meal', score: { got: 3, of: 3 } })).status).toBe(400);
    expect((await care(g)).jobs.find((j) => j.kind === 'meal')!.state).toBe('assigned');
  });
});

describe('the points each person earned (from the ledger since M5)', () => {
  it('a job 10, a caress 5, a perfect job 15', async () => {
    const g = await bornGroup(1);
    // A solo player does all 5 jobs: 5 x 10, plus a caress 5.
    for (const kind of ['meal', 'shower', 'brain', 'gym', 'tidy']) expect((await doJob(g, 0, { kind })).status).toBe(200);
    await s.call('POST', `/v1/groups/${g.id}/care/caress`, { token: g.tokens[0], body: {} });
    expect((await care(g)).wallet).toEqual({ points: 55, today: 55, capReached: false });
  });

  it('never more than 100 a day, across all of a person\'s groups; the total keeps growing day after day', async () => {
    const me = await s.person(id(nextPerson++));
    const ids: string[] = [];
    for (const name of ['Football', 'Family']) {
      const made = await s.call('POST', '/v1/groups', { token: me, body: { nickname: 'Mark', groupName: name, groupSize: 1, timezone: 'Europe/London' } });
      ids.push(made.body.id);
    }
    s.clock.advanceHours(8);
    s.clock.advance(60_000);
    await s.call('GET', '/v1/me', { token: me });
    const full = { meal: 25, shower: 6, gym: 8, tidy: 7 } as Record<string, number>;
    const playDay = async () => {
      for (const gid of ids) {
        for (const kind of Object.keys(full)) expect((await s.call('POST', `/v1/groups/${gid}/care/job`, { token: me, body: { kind, score: { got: full[kind], of: full[kind] } } })).status).toBe(200);
        await s.call('POST', `/v1/groups/${gid}/care/job`, { token: me, body: { kind: 'brain' } });
      }
    };
    s.clock.set('2026-12-18T08:00:00.000Z');
    await playDay();
    const day1 = careViewSchema.parse((await s.call('GET', `/v1/groups/${ids[0]}/care`, { token: me })).body).wallet;
    expect(day1).toEqual({ points: 100, today: 100, capReached: true });
    s.clock.set('2026-12-19T08:00:00.000Z');
    await playDay();
    expect(careViewSchema.parse((await s.call('GET', `/v1/groups/${ids[1]}/care`, { token: me })).body).wallet.points).toBe(200);
  });
});

describe('the group vote: "Who is most likely to..." every 3 days, 4 or more active members', () => {
  const vote = (g: Group, who: number) => s.call('GET', `/v1/groups/${g.id}/vote`, { token: g.tokens[who] });
  const cast = (g: Group, who: number, voteId: string, choice: string) => s.call('POST', `/v1/groups/${g.id}/vote`, { token: g.tokens[who], body: { voteId, choice } });
  /** Moves the clock to `iso`, with everyone giving Sam a caress each day on the way (so nobody is marked away). */
  const to = async (g: Group | Group[], iso: string) => {
    const groups = Array.isArray(g) ? g : [g];
    const target = new Date(iso).getTime();
    for (;;) {
      let next = 0;
      for (const grp of groups) {
        const v = await care(grp);
        for (let who = 0; who < grp.tokens.length; who++) await s.call('POST', `/v1/groups/${grp.id}/care/caress`, { token: grp.tokens[who], body: {} });
        next = new Date(v.day.closesAt).getTime() + 4 * 3_600_000;
      }
      if (next > target) break;
      s.clock.set(new Date(next).toISOString());
    }
    s.clock.set(iso);
    for (const grp of groups) await care(grp);
  };

  it('nothing on days 0 to 2; on day 3 from 7am a question from the bank, used exactly as written', async () => {
    const g = await bornGroup(5);
    for (const iso of ['2026-12-17T18:00:00.000Z', '2026-12-18T10:00:00.000Z', '2026-12-19T10:00:00.000Z', '2026-12-20T06:00:00.000Z']) {
      await to(g, iso);
      expect((await vote(g, 0)).body).toEqual({ vote: null });
    }
    await to(g, '2026-12-20T07:30:00.000Z');
    const v = voteViewSchema.parse((await vote(g, 0)).body).vote!;
    expect(voteQuestions).toContain(v.question);
    expect(v).toMatchObject({ open: true, opensAt: '2026-12-20T07:00:00.000Z', closesAt: '2026-12-20T15:00:00.000Z', myChoice: null, tally: null, voters: 0 });
    expect(v.candidates.map((c) => c.nickname).sort()).toEqual(NAMES.slice(0, 5).sort());
  });

  it('results are hidden until you vote, then the live tally shows counts only; one vote each', async () => {
    const g = await bornGroup(5);
    await to(g, '2026-12-20T09:00:00.000Z');
    const before = (await care(g, 0)).wallet.points;
    const v = voteViewSchema.parse((await vote(g, 0)).body).vote!;
    const sara = v.candidates.find((c) => c.nickname === 'Sara')!.userId;
    const jon = v.candidates.find((c) => c.nickname === 'Jon')!.userId;
    const after = voteViewSchema.parse((await cast(g, 0, v.id, sara)).body).vote!;
    expect(after.myChoice).toBe(sara);
    expect(after.tally![0]).toEqual({ userId: sara, nickname: 'Sara', votes: 1 });
    expect(JSON.stringify(after)).not.toContain(g.tokens[0]!.split(':')[1]!.slice(-6) + '"voter');
    await cast(g, 1, v.id, sara);
    await cast(g, 2, v.id, jon);
    // Someone who has not voted still sees no results.
    expect(voteViewSchema.parse((await vote(g, 3)).body).vote!.tally).toBeNull();
    // Voting twice changes nothing.
    const again = voteViewSchema.parse((await cast(g, 0, v.id, jon)).body).vote!;
    expect(again.myChoice).toBe(sara);
    expect(again.tally!.map((t) => [t.nickname, t.votes]).slice(0, 2)).toEqual([
      ['Sara', 2],
      ['Jon', 1],
    ]);
    expect(again.voters).toBe(3);
    // Voting earns 5 points.
    expect((await care(g, 0)).wallet.points).toBe(before + 5);
  });

  it('closes after 8 hours with the final tally for everyone; gone from the chat 24 hours after it was sent', async () => {
    const g = await bornGroup(5);
    await to(g, '2026-12-20T09:00:00.000Z');
    const v = voteViewSchema.parse((await vote(g, 0)).body).vote!;
    await to(g, '2026-12-20T15:00:01.000Z');
    expect((await cast(g, 1, v.id, v.candidates[0]!.userId)).status).toBe(409);
    const closed = voteViewSchema.parse((await vote(g, 3)).body).vote!;
    expect(closed.open).toBe(false);
    expect(closed.tally).not.toBeNull();
    await to(g, '2026-12-21T09:31:00.000Z');
    expect((await vote(g, 0)).body).toEqual({ vote: null });
  });

  it('groups of 2 or 3 never get a vote; the next question comes on day 6 and is a different one', async () => {
    const small = await bornGroup(3);
    const g = await bornGroup(4);
    await to([small, g], '2026-12-20T09:00:00.000Z');
    expect((await vote(small, 0)).body).toEqual({ vote: null });
    const first = voteViewSchema.parse((await vote(g, 0)).body).vote!;
    await to(g, '2026-12-23T09:00:00.000Z');
    const second = voteViewSchema.parse((await vote(g, 0)).body).vote!;
    expect(second.id).not.toBe(first.id);
    expect(second.question).not.toBe(first.question);
  });

  it('a group with a type gets its own list first', async () => {
    const g = await bornGroup(4);
    await s.db.query(`update public.groups set group_type = 'family' where id = $1`, [g.id]);
    await to(g, '2026-12-20T09:00:00.000Z');
    expect(voteQuestionsByType.Family).toContain(voteViewSchema.parse((await vote(g, 0)).body).vote!.question);
  });

  it('cannot vote for someone outside the group, and strangers cannot see or vote', async () => {
    const g = await bornGroup(4);
    await to(g, '2026-12-20T09:00:00.000Z');
    const v = voteViewSchema.parse((await vote(g, 0)).body).vote!;
    expect((await cast(g, 0, v.id, id(999))).status).toBe(409);
    const stranger = await s.person(id(500));
    expect((await s.call('GET', `/v1/groups/${g.id}/vote`, { token: stranger })).status).toBe(404);
    expect((await s.call('POST', `/v1/groups/${g.id}/vote`, { token: stranger, body: { voteId: v.id, choice: v.candidates[0]!.userId } })).status).toBe(404);
  });
});

describe('the server owns the truth: phones cannot read the quiz answers or the ballots directly', () => {
  it('quiz rounds, what a person has seen, votes and ballots are closed to every phone', async () => {
    const { asPerson } = await import('./harness');
    const g = await bornGroup(1);
    await quizStart(g, 0);
    const user = g.tokens[0]!.replace('user:', '');
    for (const table of ['quiz_rounds', 'quiz_seen', 'votes', 'vote_ballots']) {
      await expect(asPerson(s.db, user, () => s.db.query(`select * from public.${table}`)), table).rejects.toThrow(/permission denied/);
    }
  });
});
