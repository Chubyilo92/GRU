import type { CareJob, CareView, JOB_KINDS } from '@grumani/api';
import type { KeyValueStore } from '@grumani/adapters';
import { needLevels } from '@grumani/core';

/**
 * Games finished with no connection (owner, 27 Dec: "an interim status that operates offline as well"). They wait here,
 * saved on the phone, until the server has them. Every screen that shows the day shows them as finished at once
 * (`withWaiting`), also after the app was closed, so a game is played once, never again and again. What only the
 * server can give (points, records, Day complete) comes when it is sent.
 */
export interface WaitingJob {
  groupId: string;
  kind: (typeof JOB_KINDS)[number] | 'caress';
  /** The Grumani's day it was done on (`view.day.key`); missing on those saved before 27 Dec. */
  day?: string;
  doneAt: string;
  score?: { got: number; of: number };
  quizId?: string;
  /** The bonus run's whole score, when it went on past the round. */
  run?: number;
}

// Not under "screen:": that part of the phone's memory is thrown away after repeated crashes; a finished game never is.
const KEY = 'care:waiting';
const OLD_KEY = 'screen:care:pending';

let list: WaitingJob[] = [];
let loading: Promise<void> | null = null;

const read = async (store: KeyValueStore, key: string): Promise<WaitingJob[]> => {
  try {
    const saved: unknown = JSON.parse((await store.getItem(key)) ?? '[]');
    return Array.isArray(saved) ? (saved as WaitingJob[]) : [];
  } catch {
    return [];
  }
};
const write = (store: KeyValueStore) => store.setItem(KEY, JSON.stringify(list)).catch(() => {});

/** Reads the saved list, once. */
export function loadWaiting(store: KeyValueStore): Promise<void> {
  loading ??= (async () => {
    const old = await read(store, OLD_KEY);
    const saved = [...old, ...(await read(store, KEY))];
    // Before 27 Dec the same game could be played, and saved, several times: the first one is the one that counts.
    const all: WaitingJob[] = [];
    for (const w of [...saved, ...list]) if (!all.some((x) => same(x, w))) all.push(w);
    list = all;
    if (old.length > 0) {
      await write(store);
      await store.removeItem(OLD_KEY).catch(() => {});
    }
  })();
  return loading;
}

const same = (a: WaitingJob, b: WaitingJob) => a.groupId === b.groupId && a.kind === b.kind && (a.day ?? a.doneAt.slice(0, 10)) === (b.day ?? b.doneAt.slice(0, 10));

/** Being sent by the game's own screen right now: the sender in the background leaves it alone. */
const beingSent = new Set<WaitingJob>();
export const startSending = (job: WaitingJob): void => void beingSent.add(job);
export const stopSending = (job: WaitingJob): void => void beingSent.delete(job);
export const isBeingSent = (job: WaitingJob): boolean => beingSent.has(job);

export const waitingJobs = (): readonly WaitingJob[] => list;

export async function addWaiting(store: KeyValueStore, job: WaitingJob): Promise<void> {
  if (!list.some((w) => same(w, job))) list = [...list, job];
  await write(store);
}

export async function removeWaiting(store: KeyValueStore, job: WaitingJob): Promise<void> {
  list = list.filter((w) => w !== job);
  await write(store);
}

/** The account was deleted (or a test starts again): nothing is waiting any more. */
export function forgetWaiting(): void {
  list = [];
  loading = null;
  beingSent.clear();
}

type Marked<T> = T & { waiting?: boolean };
/** Finished on this phone, not with the server yet. */
export const isWaiting = (x: object): boolean => (x as Marked<object>).waiting === true;
const markWaiting = <T extends object>(x: T): T => ({ ...x, waiting: true });
/** Something this person did today is still only on this phone. */
export const anyWaiting = (view: CareView): boolean => isWaiting(view.caress) || view.jobs.some(isWaiting);
/** Jobs the server itself counts as done: what Day complete goes by. */
export const countedJobs = (view: CareView): number => view.jobsDone - view.jobs.filter(isWaiting).length;

const finished = (j: CareJob) => j.state === 'done' || j.state === 'rescued';

/** The day with what waits on this phone shown as finished. Pure, tested. */
export function withWaiting(view: CareView, waiting: readonly WaitingJob[]): CareView {
  const here = waiting.filter((w) => w.groupId === view.groupId && (w.day ? w.day === view.day.key : w.doneAt >= view.day.opensAt && w.doneAt < view.day.closesAt));
  if (here.length === 0) return view;
  const has = (kind: WaitingJob['kind']) => here.some((w) => w.kind === kind);
  const myName = view.jobs.find((j) => j.isMine)?.nickname ?? view.caress.people.find((p) => p.isMe)?.nickname ?? null;
  const jobs = view.jobs.map((j): Marked<CareJob> => (finished(j) || !has(j.kind) ? j : { ...j, state: j.isMine ? 'done' : 'rescued', doneBy: myName, canDo: false, as: null, waiting: true }));
  const caress = has('caress') && !view.caress.doneByMe;
  return {
    ...view,
    jobs,
    jobsDone: jobs.filter(finished).length,
    needs: jobs.some(isWaiting) ? needLevels(jobs) : view.needs,
    caress: caress ? markWaiting({ ...view.caress, doneByMe: true, people: view.caress.people.map((p) => (p.isMe ? { ...p, done: true, waiting: true } : p)) }) : view.caress,
  };
}
