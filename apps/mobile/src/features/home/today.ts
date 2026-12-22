import { config, fill, messages } from '@grumani/config';
import { gameOf, pronouns } from '@grumani/core';
import type { CareJob, CareView } from '@grumani/api';

/**
 * The Today card (02 section 3.1): one short row that shows only the thing that matters to this person right now.
 * Pure, so every row of the table is tested (today.test.tsx). Nudges arrive with notifications (M6a), so the
 * "You're done" card has no button yet (docs/DECISIONS.md, M4b).
 */
export type CardAction = { type: 'job'; kind: CareJob['kind']; label: string } | { type: 'caress'; label: string } | null;

export interface TodayCard {
  title: string;
  sub: string;
  action: CardAction;
  /** Which situation of the table it is (for tests and the journey). */
  situation: 'asleep' | 'job' | 'jobs' | 'done' | 'caress' | 'all_done' | 'rescue' | 'late_joiner' | 'frozen';
}

export const JOB_WORDS: Record<CareJob['kind'], string> = {
  meal: 'Feed',
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  shower: 'Shower',
  morning_shower: 'Morning shower',
  night_shower: 'Night shower',
  brain_2: 'Brain 2',
  gym_2: 'Gym 2',
  tidy_2: 'Tidy 2',
  brain: 'Brain',
  gym: 'Gym',
  tidy: 'Tidy',
};

const isDone = (j: CareJob) => j.state === 'done' || j.state === 'rescued';

export function todayCard(view: CareView): TodayCard {
  const t = messages.today;
  const p = pronouns(view.base);
  const name = view.name;
  const undone = view.jobs.filter((j) => !isDone(j));
  const mineUndone = undone.filter((j) => j.isMine);
  const caresses = view.caress.people.filter((c) => c.done).length;

  if (view.sam.frozen) {
    return { situation: 'frozen', title: fill(t.fellAsleep, { name }), sub: fill(t.fellAsleepSub, p), action: view.caress.doneByMe ? null : { type: 'caress', label: t.caress } };
  }
  if (view.day.phase === 'early') return { situation: 'asleep', title: fill(t.asleepTitle, { name }), sub: t.asleepSub, action: null };
  if (view.jobs.length > 0 && undone.length === 0) {
    const sub = caresses === 0 ? t.allDoneSubNone : caresses === 1 ? t.allDoneSubOne : t.allDoneSub;
    return { situation: 'all_done', title: t.allDone, sub: fill(sub, { points: view.me.earnedToday, done: view.jobsDone, total: view.jobsTotal, caresses }), action: null };
  }
  if (view.day.phase === 'rescue') {
    const next = mineUndone.find((j) => j.canDo) ?? undone.find((j) => j.canDo);
    return {
      situation: 'rescue',
      title: fill(t.rescueTitle, { name }),
      sub: undone.length === 1 ? t.rescueSubOne : fill(t.rescueSub, { count: undone.length }),
      action: next ? { type: 'job', kind: next.kind, label: t.rescue } : null,
    };
  }
  if (!view.me.onRota) {
    return { situation: 'late_joiner', title: t.lateJoiner, sub: t.lateJoinerSub, action: view.caress.doneByMe ? null : { type: 'caress', label: t.caress } };
  }
  if (mineUndone.length === 1) {
    const j = mineUndone[0]!;
    return { situation: 'job', title: fill(t.yourJob, { job: JOB_WORDS[j.kind] }), sub: t.byNine, action: { type: 'job', kind: j.kind, label: t.doIt } };
  }
  if (mineUndone.length > 1) {
    return {
      situation: 'jobs',
      title: fill(t.twoJobs, { count: mineUndone.length, jobs: mineUndone.map((j) => JOB_WORDS[j.kind]).join(', ') }),
      sub: t.byNineEach,
      action: { type: 'job', kind: mineUndone[0]!.kind, label: t.doNext },
    };
  }
  if (view.caress.isMyTask && !view.caress.doneByMe) {
    return { situation: 'caress', title: t.noJob, sub: fill(t.noJobSub, { name }), action: { type: 'caress', label: t.caress } };
  }
  return { situation: 'done', title: t.youreDone, sub: fill(t.youreDoneSub, { points: view.me.earnedToday, done: view.jobsDone, total: view.jobsTotal }), action: null };
}

/** One row of Today's jobs (02 section 3.1): who, the points, and the state. */
export interface JobRow {
  key: string;
  initials: string;
  what: string;
  who: string;
  mine: boolean;
  points: string;
  pointsTone: 'grey' | 'green' | 'lime';
  state: { text: string; tone: 'grey' | 'red' | 'green' } | { button: 'rescue'; kind: CareJob['kind'] };
  /** The person on this job holds the group's record for its game (a small crown; GRUMANI 4, decided 21 Dec). */
  crown?: boolean;
  /** Today's best for this game, on the first job of that game: "Today 23 · Jon". */
  bestToday?: string | null;
}

/** People in lists are a grey circle with the first letter of the nickname (CLAUDE.md "Mockups and screenshots"). */
export function initialsOf(nickname: string): string {
  return ([...nickname.trim()][0] ?? '?').toLocaleUpperCase();
}

export function jobRows(view: CareView): JobRow[] {
  const t = messages.today;
  const shown = new Set<string>();
  const rows: JobRow[] = view.jobs.map((j) => {
    const done = isDone(j);
    const who = j.isMine ? t.you : (j.nickname ?? '');
    const points = j.perfect ? fill(t.perfect, { points: 15 }) : '+10';
    let state: JobRow['state'];
    if (done) state = j.state === 'rescued' && j.doneBy ? { text: fill(t.rescuedBy, { who: j.doneBy }), tone: 'green' } : { text: t.done, tone: 'green' };
    else if (view.day.phase === 'early') state = { text: t.opensSeven, tone: 'grey' };
    else if (view.day.phase === 'rescue' && j.canDo) state = { button: 'rescue', kind: j.kind };
    else if (j.isMine) state = { text: t.byNineRow, tone: 'red' };
    else state = { text: t.toDo, tone: 'grey' };
    const game = gameOf(j.kind);
    const rec = (view.records ?? []).find((r) => r.game === game);
    const crown = !!rec && rec.best > 0 && (j.isMine ? rec.byMe : !rec.byMe && !!j.nickname && rec.by === j.nickname);
    const firstOfGame = !shown.has(game);
    shown.add(game);
    const bestToday = firstOfGame && rec && rec.today !== null && rec.today > 0 ? `${fill(messages.games.bestToday, { n: rec.today })}${rec.todayByMe ? ` · ${t.you}` : rec.todayBy ? ` · ${rec.todayBy}` : ''}` : null;
    return { key: j.kind, initials: j.isMine ? t.you : initialsOf(j.nickname ?? '?'), what: JOB_WORDS[j.kind], who, mine: j.isMine, points, pointsTone: done ? (j.perfect ? 'lime' : 'green') : 'grey', state, crown, bestToday };
  });
  for (const c of view.caress.people) {
    rows.push({
      key: `caress-${c.userId}`,
      initials: c.isMe ? t.you : initialsOf(c.nickname),
      what: t.caressRow,
      who: c.isMe ? t.you : c.nickname,
      mine: c.isMe,
      points: '+5',
      pointsTone: c.done ? 'green' : 'grey',
      state: c.done ? { text: t.done, tone: 'green' } : c.isMe ? { text: t.today, tone: 'grey' } : { text: t.toDo, tone: 'grey' },
    });
  }
  return rows;
}

/** The love meter (GRUMANI 4): it fills in about 10 seconds of stroking; `full` the moment it reaches the top. */
export function nextLove(love: number, strokedSeconds: number): { love: number; full: boolean } {
  const next = Math.min(1, love + Math.max(0, strokedSeconds) / config.caress.seconds);
  return { love: next, full: love < 1 && next >= 1 };
}
