import { config, messages } from '../_shared/config.ts';
import type { QuizAnswer, QuizBonus, QuizRound, VoteCard, VoteView } from '../_shared/api.ts';
import { decideJob, type DayJob, type JobKind } from '../_shared/care.ts';
import { dayPhase } from '../_shared/day.ts';
import { bonusMaths, bonusSeconds, checkAnswer, gameOf, makeQuiz, type QuizQuestion } from '../_shared/games.ts';
import { ballotProblem, groupGetsVote, isVoteDay, questionAt, questionOrder, tally, voteWindow } from '../_shared/vote.ts';
import { brainQuiz } from '../_shared/brainQuiz.ts';
import { voteQuestions, voteQuestionsByType } from '../_shared/voteQuestions.ts';
import { ApiFailure } from './groups.ts';
import { award } from './ledger.ts';
import { groupNow, iso, latestDay, loadJobs, mine, ON_ROTA_STATES, parse, ready, windowOf, type CareGroup, type CareMember, type DayRow } from './care.ts';
import type { ServerDeps, Sql } from './ports.ts';

/**
 * M4b on the server: the brain quiz (the answers never leave the server; each answer is checked here against the one
 * 30-second timer) and the group vote "Who is most likely to..." (every 3 days, 4 or more active members, counts only,
 * closes after 8 hours). The rules are in `_shared/games.ts` and `_shared/vote.ts` (packages/core).
 */

interface RoundRow {
  id: string;
  questions: QuizQuestion[] | string;
  started_at: string | Date;
  answers: (StoredAnswer | null)[] | string;
  finished_at: string | Date | null;
}
interface StoredAnswer {
  choice: number | null;
  correct: boolean;
  at: string;
}
/** A brain bonus question (owner, 21 Dec): asked one at a time after the three, each with its own short timer. */
interface BonusEntry {
  question: QuizQuestion;
  issuedAt: string;
  seconds: number;
  answer: StoredAnswer | null;
}
/** A bonus answer may reach the server this long after its timer (the network). */
const BONUS_GRACE_SECONDS = 2;

const random = (deps: ServerDeps) => () => deps.randomInt(1_000_000) / 1_000_000;

function roundView(round: RoundRow, at: Date): QuizRound {
  const questions = parse<QuizQuestion[]>(round.questions);
  const answers = parse<(StoredAnswer | null)[]>(round.answers);
  return {
    quizId: round.id,
    startedAt: iso(round.started_at),
    serverTime: at.toISOString(),
    seconds: config.games.brainSeconds,
    questions: questions.map((q) => ({ kind: q.kind, text: q.text, choices: q.choices, category: q.category })),
    answers: answers.map((a, i) => (a ? { choice: a.choice ?? -1, correct: a.correct, right: questions[i]!.answer } : null)),
  };
}

/**
 * Starting the brain game: the person must be able to do that job now (their own, or a rescue after 9pm). A quiz
 * already started today is picked up again: unanswered, it gets a fresh 30 seconds with the same questions (leaving
 * before the first answer never uses up the go); answered in part, it carries on with the time it has left.
 */
export async function quizStart(deps: ServerDeps, userId: string, groupId: string, kind: JobKind, now: Date): Promise<QuizRound> {
  return deps.db.transaction(async (tx) => {
    const { group, day } = await ready(tx, groupId, userId, now);
    if (gameOf(kind) !== 'brain') throw new ApiFailure(400, 'not_a_quiz', 'That job is not the brain game.');
    const at = groupNow(group, now);
    const job = (await loadJobs(tx, group.id, day.day)).find((j) => j.kind === kind);
    if (!job) throw new ApiFailure(404, 'no_such_job', "That job is not on today's list.");
    const decision = decideJob({ phase: dayPhase(at, windowOf(day)), job: { state: job.state as DayJob['state'], assignedTo: job.assigned_to }, userId });
    if (!decision.ok) {
      const text = { already_done: messages.care.alreadyDone, too_early: messages.care.tooEarly, not_yours: messages.care.notYours, day_closed: messages.care.tooLate }[decision.reason];
      throw new ApiFailure(409, decision.reason === 'day_closed' ? 'too_late' : decision.reason, text);
    }
    const existing = (await tx.query<RoundRow>(`select id, questions, started_at, answers, finished_at from public.quiz_rounds where group_id = $1 and day = $2 and user_id = $3 and kind = $4 for update`, [group.id, day.day, userId, kind]))[0];
    if (existing) {
      if (existing.finished_at) throw new ApiFailure(409, 'already_done', messages.care.alreadyDone);
      if (parse<(StoredAnswer | null)[]>(existing.answers).every((a) => a === null)) {
        await tx.query(`update public.quiz_rounds set started_at = $2 where id = $1`, [existing.id, at.toISOString()]);
        existing.started_at = at.toISOString();
      }
      return roundView(existing, at);
    }
    const seen = (await tx.query<{ question: number }>(`select question from public.quiz_seen where user_id = $1`, [userId])).map((r) => r.question);
    const usedToday = (await tx.query<{ questions: QuizQuestion[] | string }>(`select questions from public.quiz_rounds where group_id = $1 and day = $2`, [group.id, day.day]))
      .flatMap((r) => parse<QuizQuestion[]>(r.questions))
      .filter((q) => q.id !== null)
      .map((q) => q.id!);
    const { questions, restarted } = makeQuiz(brainQuiz, seen, usedToday, random(deps));
    if (restarted) await tx.query(`delete from public.quiz_seen where user_id = $1`, [userId]);
    for (const q of questions) if (q.id !== null) await tx.query(`insert into public.quiz_seen (user_id, question, seen_at) values ($1, $2, $3) on conflict do nothing`, [userId, q.id, at.toISOString()]);
    const answers = questions.map(() => null);
    const row = (
      await tx.query<RoundRow>(
        `insert into public.quiz_rounds (group_id, day, user_id, questions, started_at, answers, kind) values ($1, $2, $3, $4, $5, $6, $7) returning id, questions, started_at, answers, finished_at`,
        [group.id, day.day, userId, JSON.stringify(questions), at.toISOString(), JSON.stringify(answers), kind],
      )
    )[0]!;
    return roundView(row, at);
  });
}

/**
 * One answer, checked here: in order, once each. The three within the one 30-second timer; a bonus question (index 3
 * and on) within its own timer.
 */
export async function quizAnswer(deps: ServerDeps, userId: string, groupId: string, quizId: string, index: number, choice: number | null, now: Date): Promise<QuizAnswer> {
  return deps.db.transaction(async (tx) => {
    const { group } = await mine(tx, groupId, userId, false);
    const at = groupNow(group, now);
    const round = (await tx.query<RoundRow & { bonus: BonusEntry[] | string }>(`select id, questions, started_at, answers, finished_at, bonus from public.quiz_rounds where id = $1 and group_id = $2 and user_id = $3 for update`, [quizId, group.id, userId]))[0];
    if (!round) throw new ApiFailure(404, 'no_quiz', 'That quiz is not yours today.');
    if (round.finished_at) throw new ApiFailure(409, 'already_done', messages.care.alreadyDone);
    const questions = parse<QuizQuestion[]>(round.questions);
    const answers = parse<(StoredAnswer | null)[]>(round.answers);
    const bonus = parse<BonusEntry[]>(round.bonus ?? '[]');
    const counts = () => ({ got: answers.filter((a) => a?.correct).length + bonus.filter((b) => b.answer?.correct).length, answered: answers.filter((a) => a !== null).length + bonus.filter((b) => b.answer !== null).length });
    if (index >= questions.length) {
      const entry = bonus[index - questions.length];
      if (!entry || entry.answer || index - questions.length !== bonus.length - 1) throw new ApiFailure(409, 'out_of_order', 'That question has been answered.');
      const late = at.getTime() - new Date(entry.issuedAt).getTime() > (entry.seconds + BONUS_GRACE_SECONDS) * 1000;
      const valid = choice !== null && Number.isInteger(choice) && choice >= 0 && choice < entry.question.choices.length;
      const correct = !late && valid && choice === entry.question.answer;
      entry.answer = { choice, correct, at: at.toISOString() };
      await tx.query(`update public.quiz_rounds set bonus = $2 where id = $1`, [round.id, JSON.stringify(bonus)]);
      return { correct, late, right: entry.question.answer, ...counts() };
    }
    const next = answers.findIndex((a) => a === null);
    if (next === -1 || index !== next) throw new ApiFailure(409, 'out_of_order', 'That question has been answered.');
    const q = questions[index]!;
    const checked = checkAnswer(q, choice, new Date(iso(round.started_at)).getTime(), at.getTime());
    answers[index] = { choice, correct: checked.correct, at: at.toISOString() };
    await tx.query(`update public.quiz_rounds set answers = $2 where id = $1`, [round.id, JSON.stringify(answers)]);
    return { correct: checked.correct, late: checked.late, right: q.answer, ...counts() };
  });
}

/**
 * The next brain bonus question (owner, 21 Dec): once the three are over (all answered, or the 30 seconds gone),
 * whatever the score, one question at a time until the first wrong or late answer. Maths made here, a little harder
 * and quicker each time; the answer stays on the server.
 */
export async function quizBonus(deps: ServerDeps, userId: string, groupId: string, quizId: string, now: Date): Promise<QuizBonus> {
  return deps.db.transaction(async (tx) => {
    const { group } = await mine(tx, groupId, userId, false);
    const at = groupNow(group, now);
    const round = (await tx.query<RoundRow & { bonus: BonusEntry[] | string }>(`select id, questions, started_at, answers, finished_at, bonus from public.quiz_rounds where id = $1 and group_id = $2 and user_id = $3 for update`, [quizId, group.id, userId]))[0];
    if (!round) throw new ApiFailure(404, 'no_quiz', 'That quiz is not yours today.');
    if (round.finished_at) throw new ApiFailure(409, 'already_done', messages.care.alreadyDone);
    const questions = parse<QuizQuestion[]>(round.questions);
    const answers = parse<(StoredAnswer | null)[]>(round.answers);
    const bonus = parse<BonusEntry[]>(round.bonus ?? '[]');
    const timeUp = at.getTime() - new Date(iso(round.started_at)).getTime() > config.games.brainSeconds * 1000;
    if (!timeUp && answers.some((a) => a === null)) throw new ApiFailure(409, 'not_yet', 'Finish the three questions first.');
    const last = bonus[bonus.length - 1];
    if (last && !last.answer) {
      // Asked again (the app was reopened): the same question, its timer still running.
      return { index: questions.length + bonus.length - 1, question: { kind: last.question.kind, text: last.question.text, choices: last.question.choices, category: last.question.category }, seconds: last.seconds, serverTime: at.toISOString() };
    }
    if (last && last.answer && !last.answer.correct) throw new ApiFailure(409, 'run_over', 'The bonus run is over.');
    const n = bonus.length;
    const question = bonusMaths(n, random(deps));
    const entry: BonusEntry = { question, issuedAt: at.toISOString(), seconds: bonusSeconds(n), answer: null };
    bonus.push(entry);
    await tx.query(`update public.quiz_rounds set bonus = $2 where id = $1`, [round.id, JSON.stringify(bonus)]);
    return { index: questions.length + n, question: { kind: question.kind, text: question.text, choices: question.choices, category: question.category }, seconds: entry.seconds, serverTime: at.toISOString() };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// The group vote
// ---------------------------------------------------------------------------------------------------------------

interface VoteRow {
  id: string;
  question: string;
  candidates: string[] | string;
  opens_at: string | Date;
  closes_at: string | Date;
  created_at: string | Date;
}

/** People who can vote: members using the app who are not away (away members' votes do not count, GRUMANI 5). */
const canVote = (m: CareMember) => m.kind === 'app' && (m.state === 'installed' || m.state === 'active');

/** On a vote day, from 7am, the group's next question is sent (once), if 4 or more members are active. */
async function ensureVote(tx: Sql, group: CareGroup, day: DayRow, members: readonly CareMember[], at: Date): Promise<void> {
  if (day.state !== 'open' || !isVoteDay(day.day_number)) return;
  const window = windowOf(day);
  if (at.getTime() < new Date(window.jobsFrom).getTime()) return;
  const active = members.filter((m) => ON_ROTA_STATES.includes(m.state));
  if (!groupGetsVote(active.length)) return;
  const exists = await tx.query(`select 1 from public.votes where group_id = $1 and day = $2`, [group.id, day.day]);
  if (exists.length > 0) return;
  const typeRow = (await tx.query<{ group_type: string | null; vote_cursor: number }>(`select group_type, vote_cursor from public.groups where id = $1 for update`, [group.id]))[0]!;
  const typeLabel = typeRow.group_type ? (messages.groupTypes as Record<string, string>)[typeRow.group_type] : undefined;
  const order = questionOrder(group.id, (typeLabel && voteQuestionsByType[typeLabel]) || [], voteQuestions);
  const { opensAt, closesAt } = voteWindow(window.jobsFrom, window.closesAt);
  await tx.query(
    `insert into public.votes (group_id, day, question, candidates, opens_at, closes_at, created_at) values ($1, $2, $3, $4, $5, $6, $7) on conflict (group_id, day) do nothing`,
    [group.id, day.day, questionAt(order, typeRow.vote_cursor), JSON.stringify(active.map((m) => m.user_id)), opensAt, closesAt, at.toISOString()],
  );
  await tx.query(`update public.groups set vote_cursor = vote_cursor + 1 where id = $1`, [group.id]);
}

async function card(db: Sql, group: CareGroup, members: readonly CareMember[], userId: string, at: Date): Promise<VoteCard | null> {
  // The card is wiped with the chat 24 hours after it was sent (GRUMANI 4); the vote is always final before that.
  const since = new Date(at.getTime() - config.chat.wipeAfterHours * 3_600_000).toISOString();
  const v = (await db.query<VoteRow>(`select id, question, candidates, opens_at, closes_at, created_at from public.votes where group_id = $1 and created_at > $2 order by created_at desc limit 1`, [group.id, since]))[0];
  if (!v) return null;
  const ballots = await db.query<{ voter: string; choice: string }>(`select voter, choice from public.vote_ballots where vote_id = $1`, [v.id]);
  const nick = (id: string) => members.find((m) => m.user_id === id)?.nickname ?? '';
  // Someone who left or deleted their account fades out of the card (GRUMANI 5).
  const candidates = parse<string[]>(v.candidates).filter((id) => members.some((m) => m.user_id === id && !['left', 'removed'].includes(m.state)));
  const open = at.getTime() < new Date(iso(v.closes_at)).getTime();
  const mineB = ballots.find((b) => b.voter === userId)?.choice ?? null;
  return {
    id: v.id,
    question: v.question,
    opensAt: iso(v.opens_at),
    closesAt: iso(v.closes_at),
    open,
    candidates: candidates.map((id) => ({ userId: id, nickname: nick(id) })),
    myChoice: mineB,
    tally: mineB || !open ? tally(ballots.map((b) => ({ voter: b.voter, choice: b.choice })), candidates).map((t) => ({ userId: t.candidate, nickname: nick(t.candidate), votes: t.votes })) : null,
    voters: ballots.length,
  };
}

/** The group's vote card, if one was sent in the last 24 hours (sending today's first, on a vote day after 7am). */
export async function getVote(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<VoteView> {
  await deps.db.transaction(async (tx) => {
    const { group, members } = await mine(tx, groupId, userId, true);
    const day = await latestDay(tx, group.id);
    if (day) await ensureVote(tx, group, day, members, groupNow(group, now));
  });
  const { group, members } = await mine(deps.db, groupId, userId, false);
  return { vote: await card(deps.db, group, members, userId, groupNow(group, now)) };
}

/** A ballot: one each, for someone who can be voted for, while the vote is open. Earns 5 points (in the daily cap). */
export async function castVote(deps: ServerDeps, userId: string, groupId: string, voteId: string, choice: string, now: Date): Promise<VoteView> {
  await deps.db.transaction(async (tx) => {
    const { group, members, me } = await mine(tx, groupId, userId, true);
    if (me.kind !== 'app') throw new ApiFailure(403, 'needs_app', 'Get the app to look after him.');
    const at = groupNow(group, now);
    // Coming back from away by voting: active again at once (as with any care, M4a).
    if (me.state === 'away') {
      await tx.query(`update public.members set state = 'active', away_since = null, idle_days = 0, last_care_at = $3 where group_id = $1 and user_id = $2`, [group.id, userId, at.toISOString()]);
      me.state = 'active';
    }
    const v = (await tx.query<VoteRow>(`select id, question, candidates, opens_at, closes_at, created_at from public.votes where id = $1 and group_id = $2`, [voteId, group.id]))[0];
    if (!v) throw new ApiFailure(404, 'no_vote', 'That vote is not in this group.');
    const ballots = await tx.query<{ voter: string; choice: string }>(`select voter, choice from public.vote_ballots where vote_id = $1`, [v.id]);
    const problem = ballotProblem({
      voter: userId,
      choice,
      voters: members.filter(canVote).map((m) => m.user_id),
      candidates: parse<string[]>(v.candidates).filter((id) => members.some((m) => m.user_id === id && m.state !== 'away' && !['left', 'removed'].includes(m.state))),
      ballots,
      open: at.getTime() < new Date(iso(v.closes_at)).getTime() && at.getTime() >= new Date(iso(v.opens_at)).getTime(),
    });
    if (problem === 'already_voted') return;
    if (problem) {
      const text = { closed: 'This vote has closed.', not_in_group: 'Get the app to vote.', not_a_candidate: 'You cannot vote for them.' }[problem];
      throw new ApiFailure(409, problem, text);
    }
    await tx.query(`insert into public.vote_ballots (vote_id, voter, choice, cast_at) values ($1, $2, $3, $4) on conflict do nothing`, [v.id, userId, choice, at.toISOString()]);
    const day = await latestDay(tx, group.id);
    if (day) await award(tx, { userId, group, what: 'vote', ref: `vote:${v.id}`, day: day.day, at });
    await tx.query(`insert into public.events (name, payload) values ('Voted', $1)`, [JSON.stringify({ groupId: group.id, voteId: v.id, by: userId, at: at.toISOString() })]);
  });
  return getVote(deps, userId, groupId, now);
}

