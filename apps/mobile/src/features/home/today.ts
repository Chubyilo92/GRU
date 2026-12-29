import { config, fill, jobWords, messages } from '@grumani/config';
import { gameOf, pronouns } from '@grumani/core';
import type { CareJob, CareView } from '@grumani/api';
import { isWaiting } from '../../shared/waiting';
import { nextStep, type NextStep } from '../../shared/nextStep';

/**
 * The Today card (02 section 3.1): one short row that shows only the thing that matters to this person right now.
 * Pure, so every row of the table is tested (today.test.tsx). Once there is
 * nothing left for you to do, it shows the next step (shared/nextStep.ts), never a goodbye (owner, 25 Dec).
 */
export type CardAction = { type: 'job'; kind: CareJob['kind']; label: string } | { type: NextStep['type']; label: string } | null;

export interface TodayCard {
  title: string;
  sub: string;
  action: CardAction;
  /** Which situation of the table it is (for tests and the journey). */
  situation: 'asleep' | 'job' | 'jobs' | 'next' | 'rescue' | 'late_joiner' | 'frozen' | 'welcome_back';
}

const isDone = (j: CareJob) => j.state === 'done' || j.state === 'rescued';

export function todayCard(view: CareView, step: NextStep = nextStep(view)): TodayCard {
  const t = messages.today;
  const p = pronouns(view.base);
  const name = view.name;
  const undone = view.jobs.filter((j) => !isDone(j));
  const mineUndone = undone.filter((j) => j.isMine);
  const next: TodayCard = { situation: 'next', title: step.title, sub: step.sub, action: { type: step.type, label: step.label } };

  if (view.sam.frozen) {
    // Everyone was away, so today has no jobs. A caress wakes him (it brings this person back; jobs from tomorrow),
    // and after it there is still one next step, never a dead end (owner, 29 Dec).
    if (!view.caress.doneByMe) return { situation: 'frozen', title: fill(t.fellAsleep, { name }), sub: fill(t.fellAsleepSub, p), action: { type: 'caress', label: t.caress } };
    return { situation: 'frozen', title: fill(t.wakingUp, { name }), sub: t.wakingUpSub, action: step.type === 'caress' ? null : { type: step.type, label: step.label } };
  }
  if (view.day.phase === 'early') return { situation: 'asleep', title: fill(t.asleepTitle, { name }), sub: t.asleepSub, action: null };
  if (view.jobs.length > 0 && undone.length === 0) return next;
  if (view.day.phase === 'rescue') {
    const open = mineUndone.find((j) => j.canDo) ?? undone.find((j) => j.canDo);
    return {
      situation: 'rescue',
      title: fill(t.rescueTitle, { name }),
      sub: undone.length === 1 ? t.rescueSubOne : fill(t.rescueSub, { count: undone.length }),
      action: open ? { type: 'job', kind: open.kind, label: t.rescue } : null,
    };
  }
  // Marked away and back in the app (owner, 28 Dec): the card says what happened and what to do. After 9pm the
  // rescue card above comes first, because rescuing a job brings them back too.
  if (view.me.away) return { situation: 'welcome_back', title: t.welcomeBack, sub: fill(t.welcomeBackSub, { name }), action: { type: 'caress', label: t.caress } };
  if (!view.me.onRota && !view.caress.doneByMe) {
    return { situation: 'late_joiner', title: t.lateJoiner, sub: t.lateJoinerSub, action: { type: 'caress', label: t.caress } };
  }
  if (mineUndone.length === 1) {
    const j = mineUndone[0]!;
    return { situation: 'job', title: fill(t.yourJob, { job: jobWords[j.kind] }), sub: t.byNine, action: { type: 'job', kind: j.kind, label: t.doIt } };
  }
  if (mineUndone.length > 1) {
    return {
      situation: 'jobs',
      title: fill(t.twoJobs, { count: mineUndone.length, jobs: mineUndone.map((j) => jobWords[j.kind]).join(', ') }),
      sub: t.byNineEach,
      action: { type: 'job', kind: mineUndone[0]!.kind, label: t.doNext },
    };
  }
  return next;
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
  state: { text: string; tone: 'grey' | 'red' | 'green' } | { button: 'rescue'; kind: CareJob['kind'] } | { button: 'nudge'; userId: string };
  /** The person on this job holds the group's record for its game (a small crown; GRUMANI 4, decided 21 Dec). */
  crown?: boolean;
  /** Today's best for this game, on the first job of that game: "Today 23 · Jon". */
  bestToday?: string | null;
}

/** People in lists are a grey circle with the first letter of the nickname (CLAUDE.md "Mockups and screenshots"). */
export function initialsOf(nickname: string): string {
  return ([...nickname.trim()][0] ?? '?').toLocaleUpperCase();
}

/**
 * Nudge (02 section 3.1; GRUMANI 16.7): once your own jobs are done, every undone job of someone else shows a Nudge
 * button, from 7am to 9pm (after 9pm it is Rescue). One nudge per person per day: `nudged` are the people this phone
 * already nudged today (or the server said had one).
 */
export function jobRows(view: CareView, nudged: ReadonlySet<string> = new Set()): JobRow[] {
  const t = messages.today;
  const mineDone = !view.me.away && !view.jobs.some((j) => j.isMine && !isDone(j));
  const shown = new Set<string>();
  const rows: JobRow[] = view.jobs.map((j) => {
    const done = isDone(j);
    const who = j.isMine ? t.you : (j.nickname ?? '');
    const points = j.perfect ? fill(t.perfect, { points: 15 }) : '+10';
    let state: JobRow['state'];
    if (isWaiting(j)) state = { text: t.savedRow, tone: 'grey' };
    else if (done) state = j.state === 'rescued' && j.doneBy ? { text: fill(t.rescuedBy, { who: j.doneBy }), tone: 'green' } : { text: t.done, tone: 'green' };
    else if (view.day.phase === 'early') state = { text: t.opensSeven, tone: 'grey' };
    else if (view.day.phase === 'rescue' && j.canDo) state = { button: 'rescue', kind: j.kind };
    else if (j.isMine) state = { text: t.byNineRow, tone: 'red' };
    else if (view.day.phase === 'jobs' && mineDone && j.assignedTo && nudged.has(j.assignedTo)) state = { text: messages.notify.nudged, tone: 'grey' };
    else if (view.day.phase === 'jobs' && mineDone && j.assignedTo) state = { button: 'nudge', userId: j.assignedTo };
    else state = { text: t.toDo, tone: 'grey' };
    const game = gameOf(j.kind);
    const rec = (view.records ?? []).find((r) => r.game === game);
    const crown = !!rec && rec.best > 0 && (j.isMine ? rec.byMe : !rec.byMe && !!j.nickname && rec.by === j.nickname);
    const firstOfGame = !shown.has(game);
    shown.add(game);
    const bestToday = firstOfGame && rec && rec.today !== null && rec.today > 0 ? `${fill(messages.games.bestToday, { n: rec.today })}${rec.todayByMe ? ` · ${t.you}` : rec.todayBy ? ` · ${rec.todayBy}` : ''}` : null;
    return { key: j.kind, initials: j.isMine ? t.you : initialsOf(j.nickname ?? '?'), what: jobWords[j.kind], who, mine: j.isMine, points, pointsTone: done && !isWaiting(j) ? (j.perfect ? 'lime' : 'green') : 'grey', state, crown, bestToday };
  });
  for (const c of view.caress.people) {
    rows.push({
      key: `caress-${c.userId}`,
      initials: c.isMe ? t.you : initialsOf(c.nickname),
      what: t.caressRow,
      who: c.isMe ? t.you : c.nickname,
      mine: c.isMe,
      points: '+5',
      pointsTone: c.done && !isWaiting(c) ? 'green' : 'grey',
      state: isWaiting(c) ? { text: t.savedRow, tone: 'grey' } : c.done ? { text: t.done, tone: 'green' } : c.isMe ? { text: t.today, tone: 'grey' } : { text: t.toDo, tone: 'grey' },
    });
  }
  return rows;
}

/** The love meter (GRUMANI 4): it fills in about 10 seconds of stroking; `full` the moment it reaches the top. */
export function nextLove(love: number, strokedSeconds: number): { love: number; full: boolean } {
  const next = Math.min(1, love + Math.max(0, strokedSeconds) / config.caress.seconds);
  return { love: next, full: love < 1 && next >= 1 };
}
