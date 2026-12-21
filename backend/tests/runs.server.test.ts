import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { careViewSchema, quizBonusSchema, quizRoundSchema, type CareView, type QuizRound } from '@grumani/api';
import { brainQuiz } from '../supabase/functions/_shared/brainQuiz';
import { createTestServer, type TestServer } from './server';

/**
 * Bonus runs and group records on the server (owner, 21 Dec; GRUMANI 4): the server times each game, keeps a whole
 * score only if it fits that time, asks the brain's bonus questions one at a time with their own timers, and builds
 * each group's records (best ever, who set it, today's best).
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const NAMES = ['Mark', 'Sara', 'Jon', 'Luke', 'Ana'];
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
  const created = await s.call('POST', '/v1/groups', { token: tokens[0], body: { nickname: NAMES[0], groupName: 'The Lads', groupSize: size, timezone: 'Europe/London' } });
  for (let i = 1; i < size; i++) {
    s.clock.advance(1000);
    await s.call('POST', '/v1/codes/redeem', { token: tokens[i], body: { code: created.body.inviteCode, nickname: NAMES[i] } });
  }
  s.clock.advanceHours(8);
  s.clock.advance(60_000);
  await s.call('GET', '/v1/me', { token: tokens[0] });
  return { id: created.body.id, tokens };
}
const care = async (g: Group, who = 0): Promise<CareView> => careViewSchema.parse((await s.call('GET', `/v1/groups/${g.id}/care`, { token: g.tokens[who] })).body);
const whoHas = async (g: Group, kind: string): Promise<number> => {
  const job = (await care(g)).jobs.find((j) => j.kind === kind)!;
  return g.tokens.findIndex((t) => t === `user:${job.assignedTo}`);
};
const play = (g: Group, who: number, kind: string) => s.call('POST', `/v1/groups/${g.id}/care/play`, { token: g.tokens[who], body: { kind } });
const doJob = (g: Group, who: number, body: Record<string, unknown>) => s.call('POST', `/v1/groups/${g.id}/care/job`, { token: g.tokens[who], body });
const rightChoice = (q: QuizRound['questions'][number]): number => {
  if (q.kind === 'maths') {
    const m = /^(\d+) ([×+−]) (\d+)(?: \+ (\d+))?$/.exec(q.text)!;
    const a = Number(m[1]);
    const b = Number(m[3]);
    let want = m[2] === '×' ? a * b : m[2] === '+' ? a + b : a - b;
    if (m[4]) want += Number(m[4]);
    return q.choices.indexOf(String(want));
  }
  return q.choices.indexOf(brainQuiz.find((e) => e.q === q.text)!.answer);
};

describe('bonus runs: the server times the game and keeps a whole score only if it fits', () => {
  it('a run that fits the time becomes the record; Beat it next time', async () => {
    const g = await bornGroup(5);
    const feeder = await whoHas(g, 'meal');
    expect((await play(g, feeder, 'meal')).status).toBe(200);
    s.clock.advance(55_000);
    expect((await doJob(g, feeder, { kind: 'meal', score: { got: 22, of: 25 }, run: 52 })).status).toBe(200);
    const v = await care(g, feeder);
    expect(v.jobs.find((j) => j.kind === 'meal')!.run).toBe(52);
    expect(v.records).toEqual([{ game: 'feed', best: 52, by: NAMES[feeder], byMe: true, today: 52, todayBy: NAMES[feeder], todayByMe: true }]);
    const other = (feeder + 1) % 5;
    expect((await care(g, other)).records[0]).toMatchObject({ best: 52, byMe: false });
    // Each person's own best is kept for good (owner, 21 Dec); nobody else's shows as theirs.
    expect(v.myBests).toEqual([{ game: 'feed', best: 52 }]);
    expect((await care(g, other)).myBests).toEqual([]);
  });

  it("a person's best is only ever raised, never lowered", async () => {
    const g = await bornGroup(5);
    const feeder = await whoHas(g, 'meal');
    const uid = g.tokens[feeder]!.replace('user:', '');
    await s.db.query(`insert into public.personal_bests (user_id, game, best, set_at) values ($1, 'feed', 60, now())`, [uid]);
    await play(g, feeder, 'meal');
    s.clock.advance(55_000);
    expect((await doJob(g, feeder, { kind: 'meal', score: { got: 22, of: 25 }, run: 52 })).status).toBe(200);
    expect((await care(g, feeder)).myBests).toEqual([{ game: 'feed', best: 60 }]);
  });

  it('a made-up record is not kept (too many for the time, or never opened); the job still counts', async () => {
    const g = await bornGroup(5);
    const feeder = await whoHas(g, 'meal');
    await play(g, feeder, 'meal');
    s.clock.advance(10_000);
    expect((await doJob(g, feeder, { kind: 'meal', score: { got: 22, of: 25 }, run: 5000 })).status).toBe(200);
    const v = await care(g);
    expect(v.jobs.find((j) => j.kind === 'meal')).toMatchObject({ state: 'done', run: null });
    expect(v.records).toEqual([]);
    const gymmer = await whoHas(g, 'gym');
    expect((await doJob(g, gymmer, { kind: 'gym', score: { got: 8, of: 8 }, run: 12 })).status).toBe(200);
    expect((await care(g)).jobs.find((j) => j.kind === 'gym')!.run).toBeNull();
  });

  it('a whole score is never below the round', async () => {
    const g = await bornGroup(5);
    const w = await whoHas(g, 'shower');
    await play(g, w, 'shower');
    s.clock.advance(20_000);
    await doJob(g, w, { kind: 'shower', score: { got: 6, of: 6 }, run: 2 });
    expect((await care(g)).jobs.find((j) => j.kind === 'shower')!.run).toBeNull();
  });

  it('records: the best ever stays with whoever set it first; today shows the best of the day', async () => {
    const g = await bornGroup(5);
    const w = await whoHas(g, 'tidy');
    await play(g, w, 'tidy');
    s.clock.advance(60_000);
    await doJob(g, w, { kind: 'tidy', score: { got: 7, of: 7 }, run: 20 });
    // Next day, someone else ties it: the record stays with the first.
    s.clock.advanceHours(24);
    const w2 = await whoHas(g, 'tidy');
    await play(g, w2, 'tidy');
    s.clock.advance(60_000);
    await doJob(g, w2, { kind: 'tidy', score: { got: 7, of: 7 }, run: 20 });
    const r = (await care(g)).records.find((x) => x.game === 'tidy')!;
    expect(r).toMatchObject({ best: 20, by: NAMES[w], today: 20, todayBy: NAMES[w2] });
  });
});

describe('the brain bonus run: one question at a time, checked here, until the first wrong or late answer', () => {
  it('whatever the three scored, bonus questions follow; right ones count; a wrong one ends it', async () => {
    const g = await bornGroup(5);
    const who = await whoHas(g, 'brain');
    const round = quizRoundSchema.parse((await s.call('POST', `/v1/groups/${g.id}/care/quiz`, { token: g.tokens[who], body: { kind: 'brain' } })).body);
    // Not before the three are over.
    expect((await s.call('POST', `/v1/groups/${g.id}/care/quiz/bonus`, { token: g.tokens[who], body: { quizId: round.quizId } })).status).toBe(409);
    // One wrong among the three: the bonus run still comes.
    for (let i = 0; i < 3; i++) {
      const c = i === 1 ? (rightChoice(round.questions[i]!) + 1) % 4 : rightChoice(round.questions[i]!);
      await s.call('POST', `/v1/groups/${g.id}/care/quiz/answer`, { token: g.tokens[who], body: { quizId: round.quizId, index: i, choice: c } });
    }
    for (let n = 0; n < 4; n++) {
      const res = await s.call('POST', `/v1/groups/${g.id}/care/quiz/bonus`, { token: g.tokens[who], body: { quizId: round.quizId } });
      expect(res.status, JSON.stringify(res.body)).toBe(200);
      const b = quizBonusSchema.parse(res.body);
      expect(b.index).toBe(3 + n);
      expect(JSON.stringify(b)).not.toMatch(/"answer"|"right"/);
      expect(b.seconds).toBeLessThanOrEqual(8);
      s.clock.advance(2000);
      const choice = n < 3 ? rightChoice(b.question as QuizRound['questions'][number]) : (rightChoice(b.question as QuizRound['questions'][number]) + 1) % 4;
      const a = (await s.call('POST', `/v1/groups/${g.id}/care/quiz/answer`, { token: g.tokens[who], body: { quizId: round.quizId, index: b.index, choice } })).body;
      expect(a.correct).toBe(n < 3);
    }
    // Over: no more questions.
    expect(JSON.stringify((await s.call('POST', `/v1/groups/${g.id}/care/quiz/bonus`, { token: g.tokens[who], body: { quizId: round.quizId } })).body)).toContain('run_over');
    expect((await doJob(g, who, { kind: 'brain', quizId: round.quizId })).status).toBe(200);
    const job = (await care(g)).jobs.find((j) => j.kind === 'brain')!;
    expect(job.score).toEqual({ got: 2, of: 3 });
    expect(job.run).toBe(5);
    expect((await care(g)).records.find((r) => r.game === 'brain')!.best).toBe(5);
  });

  it('a late bonus answer is wrong, and each question gets a little less time', async () => {
    const g = await bornGroup(5);
    const who = await whoHas(g, 'brain');
    const round = quizRoundSchema.parse((await s.call('POST', `/v1/groups/${g.id}/care/quiz`, { token: g.tokens[who], body: { kind: 'brain' } })).body);
    s.clock.advance(31_000);
    const b0 = quizBonusSchema.parse((await s.call('POST', `/v1/groups/${g.id}/care/quiz/bonus`, { token: g.tokens[who], body: { quizId: round.quizId } })).body);
    s.clock.advance(1000);
    await s.call('POST', `/v1/groups/${g.id}/care/quiz/answer`, { token: g.tokens[who], body: { quizId: round.quizId, index: b0.index, choice: rightChoice(b0.question as QuizRound['questions'][number]) } });
    const b1 = quizBonusSchema.parse((await s.call('POST', `/v1/groups/${g.id}/care/quiz/bonus`, { token: g.tokens[who], body: { quizId: round.quizId } })).body);
    expect(b1.seconds).toBeLessThan(b0.seconds);
    s.clock.advance((b1.seconds + 3) * 1000);
    const late = (await s.call('POST', `/v1/groups/${g.id}/care/quiz/answer`, { token: g.tokens[who], body: { quizId: round.quizId, index: b1.index, choice: rightChoice(b1.question as QuizRound['questions'][number]) } })).body;
    expect(late).toMatchObject({ correct: false, late: true });
  });
});
