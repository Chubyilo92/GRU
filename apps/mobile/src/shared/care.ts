import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiRequestError, careViewSchema, type CareView, type JOB_KINDS } from '@grumani/api';
import { config } from '@grumani/config';
import { systemClock } from '@grumani/core';
import { usePaced } from './poll';
import { SAVED_SCREEN_PREFIX } from './useScreenData';
import { useAppServices } from './services';
import { addWaiting, forgetWaiting, isBeingSent, loadWaiting, removeWaiting, startSending, stopSending, waitingJobs, withWaiting, type WaitingJob } from './waiting';

/**
 * A Grumani's day (the server's care view), shared by Home and the mini-games (M4b). The server owns the truth:
 * every answer replaces what the phone had. Home asks again every few seconds while it is on screen, so a job done
 * on one phone shows on the others in seconds (docs/build/M4b.md). The last answer is saved on the phone and painted
 * first (ARCHITECTURE-RULES 9.1). A job finished with no connection is saved and sent when the phone is back online
 * (02 section 13, ARCHITECTURE-RULES 10): "Saved. Sends when you are back online." Until then it already shows as
 * finished here and cannot be played again (shared/waiting.ts; owner, 27 Dec).
 */
type Kind = (typeof JOB_KINDS)[number];

export const CARE_POLL_MS = config.polling.care.fastMs;
const key = (groupId: string) => `${SAVED_SCREEN_PREFIX}care:${groupId}`;
const cache = new Map<string, { view: CareView; seq: number }>();
const listeners = new Map<string, Set<() => void>>();
let seq = 0;

const tell = (groupId: string) => {
  for (const l of listeners.get(groupId) ?? []) l();
};

/** The server's answer; what waits on this phone is laid over it when it is shown. */
export function publishCare(view: CareView): void {
  cache.set(view.groupId, { view, seq: ++seq });
  tell(view.groupId);
}

/** Only for tests. */
export function forgetCare(): void {
  cache.clear();
  shown.clear();
  refused.clear();
  finishedAt.clear();
  sending = null;
  heard = true;
  forgetWaiting();
}

/** The day to show: the same object until the server's answer or the waiting list changes. */
const shown = new Map<string, { from: CareView; waiting: readonly WaitingJob[]; view: CareView }>();
export function cachedCare(groupId: string): CareView | null {
  const from = cache.get(groupId)?.view;
  if (!from) return null;
  const waiting = waitingJobs();
  const last = shown.get(groupId);
  if (last && last.from === from && last.waiting === waiting) return last.view;
  const view = withWaiting(from, waiting);
  shown.set(groupId, { from, waiting, view });
  return view;
}

/** What the server said to a game sent too late, kept for Home to say once ("Too late, that day closed at 4am"). */
const refused = new Map<string, string>();
export function takeRefused(groupId: string): string | null {
  const said = refused.get(groupId) ?? null;
  refused.delete(groupId);
  return said;
}

/** The server said no to this request. Anything else (no connection, or the server itself in trouble) is not a no. */
const isRefusal = (e: unknown): e is ApiRequestError => e instanceof ApiRequestError && e.status >= 400 && e.status < 500 && ![401, 408, 429].includes(e.status);

/** Longer than this without an answer, and a finished game is saved on the phone instead of holding the player up. */
const ANSWER_MS = 10_000;
/** The same when the last thing asked already got no answer: nobody waits at the end of a game with the internet off. */
const ANSWER_OFFLINE_MS = 2_000;
let heard = true;
function inTime<T>(p: Promise<T>, ms = ANSWER_MS): Promise<T> {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<never>((_ok, no) => (t = setTimeout(() => no(new Error('no answer')), ms)))]).finally(() => clearTimeout(t));
}

let sending: Promise<void> | null = null;

/**
 * The day asked for before a job was finished, answered after it, is old news: it would show the job as still to do
 * and let it be played again. Each finished job is a moment; an answer asked for before the last one is not used.
 */
let moment = 0;
const finishedAt = new Map<string, number>();

/** The day as this phone last heard it, kept up to date but never asked for (the tab bar's Shop dot). */
export function useCachedCare(groupId: string | undefined): CareView | null {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!groupId) return undefined;
    const set = listeners.get(groupId) ?? new Set();
    const l = () => setTick((t) => t + 1);
    set.add(l);
    listeners.set(groupId, set);
    l();
    return () => void set.delete(l);
  }, [groupId]);
  return groupId ? cachedCare(groupId) : null;
}

export type JobResult = { ok: true; view: CareView } | { ok: false; offline: true } | { ok: false; offline: false; code: string; message: string };

export function useCare(groupId: string, opts: { poll?: boolean } = {}) {
  const { api, store } = useAppServices();
  const [, setTick] = useState(0);
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const set = listeners.get(groupId) ?? new Set();
    const l = () => setTick((t) => t + 1);
    set.add(l);
    listeners.set(groupId, set);
    // Paint the saved copy first (nothing is ever blank), then ask the server.
    // What waits on this phone comes first, so a game already played never shows as still to do, not even for a moment.
    const waiting = loadWaiting(store);
    if (cache.has(groupId)) void waiting.then(() => tell(groupId));
    else {
      void waiting
        .then(() => store.getItem(key(groupId)))
        .then((raw) => {
          if (!raw || cache.has(groupId)) return;
          const parsed = careViewSchema.safeParse(JSON.parse(raw));
          if (parsed.success) publishCare(parsed.data);
        })
        .catch(() => {});
    }
    return () => {
      alive.current = false;
      set.delete(l);
    };
  }, [groupId, store]);

  const save = useCallback((view: CareView) => {
    publishCare(view);
    void store.setItem(key(view.groupId), JSON.stringify(view)).catch(() => {});
  }, [store]);

  /**
   * Sends what was saved while offline, oldest first, one sender at a time however many screens ask. Each leaves the
   * list only once the server has answered; a refusal ("too late") is dropped, never retried forever.
   */
  const flushPending = useCallback((): Promise<void> => {
    sending ??= (async () => {
      await loadWaiting(store);
      for (const w of [...waitingJobs()]) {
        if (isBeingSent(w)) continue;
        try {
          const view = await inTime(w.kind === 'caress' ? api.caress(w.groupId, w.doneAt) : api.doJob(w.groupId, w.kind, w.doneAt, { score: w.score, quizId: w.quizId, run: w.run }));
          finishedAt.set(w.groupId, ++moment);
          save(view);
        } catch (e) {
          if (!isRefusal(e)) return; // still no connection: the rest waits too
          if (e.code === 'too_late') refused.set(w.groupId, e.message);
        }
        await removeWaiting(store, w);
        tell(w.groupId);
      }
    })().finally(() => {
      sending = null;
    });
    return sending;
  }, [api, store, save]);

  const refresh = useCallback(async () => {
    try {
      await flushPending();
      const asked = ++moment;
      const view = await inTime(api.care(groupId));
      heard = true;
      if ((finishedAt.get(groupId) ?? 0) < asked) save(view);
      if (alive.current) {
        setFailed(false);
        setOffline(false);
      }
    } catch (e) {
      heard = e instanceof ApiRequestError;
      if (!alive.current) return;
      if (e instanceof ApiRequestError) setFailed(true);
      else setOffline(true);
    }
  }, [api, groupId, save, flushPending]);

  // Asked at once and then on a timer that slows down while nothing changes (config.polling); with `poll` off, once.
  const paced = useCallback(async () => {
    await refresh();
    const v = cache.get(groupId)?.view;
    // The server's clock moves in every answer; everything else is the news.
    return heard && v ? JSON.stringify({ ...v, now: undefined }) : undefined;
  }, [refresh, groupId]);
  usePaced(paced, config.polling.care, !!opts.poll);
  useEffect(() => {
    if (!opts.poll) void refresh();
  }, [refresh, opts.poll]);

  /** "I did the job" (or the caress). With no connection it is saved and sent later at the phone's time. */
  const submit = useCallback(
    async (what: { kind: Kind | 'caress'; score?: { got: number; of: number }; quizId?: string; run?: number }): Promise<JobResult> => {
      const doneAt = systemClock.now().toISOString();
      const day = cache.get(groupId)?.view.day.key;
      // Saved on the phone before anything is sent (owner, 27 Dec: "it allows you to play as much as you want"): from
      // this moment it is played, whatever happens to the connection or the app while it is being sent.
      const job: WaitingJob = { groupId, kind: what.kind, ...(day ? { day } : {}), doneAt, score: what.score, quizId: what.quizId, run: what.run };
      startSending(job);
      finishedAt.set(groupId, ++moment);
      await loadWaiting(store);
      await addWaiting(store, job);
      tell(groupId);
      try {
        const view = await inTime(what.kind === 'caress' ? api.caress(groupId) : api.doJob(groupId, what.kind, undefined, { score: what.score, quizId: what.quizId, run: what.run }), heard ? ANSWER_MS : ANSWER_OFFLINE_MS);
        finishedAt.set(groupId, ++moment);
        publishCare(view);
        await removeWaiting(store, job);
        save(view);
        return { ok: true, view };
      } catch (e) {
        if (isRefusal(e)) {
          await removeWaiting(store, job);
          tell(groupId);
          void refresh();
          return { ok: false, offline: false, code: e.code, message: e.message };
        }
        tell(groupId);
        return { ok: false, offline: true };
      } finally {
        stopSending(job);
      }
    },
    [api, groupId, save, store, refresh],
  );

  const entry = cache.get(groupId);
  return { view: cachedCare(groupId), seq: entry?.seq ?? 0, failed, offline, refresh, submit };
}

/**
 * One sequence at a time (GRUMANI 10): while a mini-game and its reward are on screen, Home holds its own big moments
 * (Day complete) and plays them when the game closes ("task → day complete").
 */
let playing = 0;
const playListeners = new Set<() => void>();
export function setPlaying(on: boolean): void {
  playing = Math.max(0, playing + (on ? 1 : -1));
  for (const l of playListeners) l();
}
export function usePlaying(): boolean {
  const [, setN] = useState(0);
  useEffect(() => {
    const l = () => setN((n) => n + 1);
    playListeners.add(l);
    return () => {
      playListeners.delete(l);
    };
  }, []);
  return playing > 0;
}
