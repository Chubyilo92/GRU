import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { ApiRequestError, careViewSchema, type CareView, type JOB_KINDS } from '@grumani/api';
import { systemClock } from '@grumani/core';
import { SAVED_SCREEN_PREFIX } from './useScreenData';
import { useAppServices } from './services';

/**
 * A Grumani's day (the server's care view), shared by Home and the mini-games (M4b). The server owns the truth:
 * every answer replaces what the phone had. Home asks again every few seconds while it is on screen, so a job done
 * on one phone shows on the others in seconds (docs/build/M4b.md). The last answer is saved on the phone and painted
 * first (ARCHITECTURE-RULES 9.1). A job finished with no connection is saved and sent when the phone is back online
 * (02 section 13, ARCHITECTURE-RULES 10): "Saved. Sends when you are back online."
 */
type Kind = (typeof JOB_KINDS)[number];

export const CARE_POLL_MS = 4000;
const key = (groupId: string) => `${SAVED_SCREEN_PREFIX}care:${groupId}`;
const PENDING = `${SAVED_SCREEN_PREFIX}care:pending`;

export interface PendingJob {
  groupId: string;
  kind: Kind | 'caress';
  doneAt: string;
  score?: { got: number; of: number };
  quizId?: string;
  /** The bonus run's whole score, when it went on past the round. */
  run?: number;
}

const cache = new Map<string, { view: CareView; seq: number }>();
const listeners = new Map<string, Set<() => void>>();
let seq = 0;

export function publishCare(view: CareView): void {
  cache.set(view.groupId, { view, seq: ++seq });
  for (const l of listeners.get(view.groupId) ?? []) l();
}

/** Only for tests. */
export function forgetCare(): void {
  cache.clear();
}

export function cachedCare(groupId: string): CareView | null {
  return cache.get(groupId)?.view ?? null;
}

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
    if (!cache.has(groupId)) {
      void store
        .getItem(key(groupId))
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

  /** Sends whatever was saved while offline, oldest first; a refusal ("too late") is dropped, never retried forever. */
  const flushPending = useCallback(async () => {
    let pending: PendingJob[];
    try {
      pending = JSON.parse((await store.getItem(PENDING)) ?? '[]') as PendingJob[];
    } catch {
      pending = [];
    }
    if (pending.length === 0) return;
    const left: PendingJob[] = [];
    for (const p of pending) {
      try {
        const view = p.kind === 'caress' ? await api.caress(p.groupId, p.doneAt) : await api.doJob(p.groupId, p.kind, p.doneAt, { score: p.score, quizId: p.quizId, run: p.run });
        save(view);
      } catch (e) {
        if (!(e instanceof ApiRequestError)) left.push(p);
      }
    }
    await store.setItem(PENDING, JSON.stringify(left)).catch(() => {});
  }, [api, store, save]);

  const refresh = useCallback(async () => {
    try {
      await flushPending();
      save(await api.care(groupId));
      if (alive.current) {
        setFailed(false);
        setOffline(false);
      }
    } catch (e) {
      if (!alive.current) return;
      if (e instanceof ApiRequestError) setFailed(true);
      else setOffline(true);
    }
  }, [api, groupId, save, flushPending]);

  useEffect(() => {
    void refresh();
    if (!opts.poll) return undefined;
    let t = setInterval(() => void refresh(), CARE_POLL_MS);
    // Coming back to the app refreshes at once; in the background nothing is asked.
    const sub = AppState.addEventListener?.('change', (s) => {
      clearInterval(t);
      if (s === 'active') {
        void refresh();
        t = setInterval(() => void refresh(), CARE_POLL_MS);
      }
    });
    return () => {
      clearInterval(t);
      sub?.remove();
    };
  }, [refresh, opts.poll]);

  /** "I did the job" (or the caress). With no connection it is saved and sent later at the phone's time. */
  const submit = useCallback(
    async (what: { kind: Kind | 'caress'; score?: { got: number; of: number }; quizId?: string; run?: number }): Promise<JobResult> => {
      const doneAt = systemClock.now().toISOString();
      try {
        const view = what.kind === 'caress' ? await api.caress(groupId) : await api.doJob(groupId, what.kind, undefined, { score: what.score, quizId: what.quizId, run: what.run });
        save(view);
        return { ok: true, view };
      } catch (e) {
        if (e instanceof ApiRequestError) {
          void refresh();
          return { ok: false, offline: false, code: e.code, message: e.message };
        }
        let pending: PendingJob[];
        try {
          pending = JSON.parse((await store.getItem(PENDING)) ?? '[]') as PendingJob[];
        } catch {
          pending = [];
        }
        pending.push({ groupId, kind: what.kind, doneAt, score: what.score, quizId: what.quizId, run: what.run });
        await store.setItem(PENDING, JSON.stringify(pending)).catch(() => {});
        return { ok: false, offline: true };
      }
    },
    [api, groupId, save, store, refresh],
  );

  const entry = cache.get(groupId);
  return { view: entry?.view ?? null, seq: entry?.seq ?? 0, failed, offline, refresh, submit };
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
