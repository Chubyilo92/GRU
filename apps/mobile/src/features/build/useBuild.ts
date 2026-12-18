import { useCallback, useEffect, useRef, useState } from 'react';
import { systemClock } from '@grumani/core';
import { ApiRequestError, type BuildView } from '@grumani/api';
import { useAppServices } from '../../shared/services';

/**
 * The build of one group, shared by every build screen (so moving from the list to a card and back is instant).
 * The server owns the truth: every answer replaces what we had. The live board asks again every few seconds while
 * he is being built (DECISIONS M3: asking again, not a live connection, keeps the backend simple).
 */
const cache = new Map<string, { view: BuildView; offsetMs: number; seq: number }>();
let seq = 0;
const listeners = new Map<string, Set<() => void>>();

export const POLL_MS = 4000;

function publish(groupId: string, view: BuildView) {
  cache.set(groupId, { view, offsetMs: new Date(view.serverTime).getTime() - systemClock.now().getTime(), seq: ++seq });
  for (const l of listeners.get(groupId) ?? []) l();
}

/** Only for tests: forget every group. */
export function forgetBuilds() {
  cache.clear();
}

export function useBuild(groupId: string, opts: { poll?: boolean } = {}) {
  const { api } = useAppServices();
  const [, setTick] = useState(0);
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const set = listeners.get(groupId) ?? new Set();
    const l = () => setTick((t) => t + 1);
    set.add(l);
    listeners.set(groupId, set);
    return () => {
      alive.current = false;
      set.delete(l);
    };
  }, [groupId]);

  const refresh = useCallback(async () => {
    try {
      publish(groupId, await api.build(groupId));
      if (alive.current) setFailed(false);
    } catch {
      if (alive.current) setFailed(true);
    }
  }, [api, groupId]);

  useEffect(() => {
    void refresh();
    if (!opts.poll) return;
    const t = setInterval(() => void refresh(), POLL_MS);
    return () => clearInterval(t);
  }, [refresh, opts.poll]);

  /** Send an action; the answer is the new build. Errors come back as the server's own message. */
  const run = useCallback(
    async (fn: () => Promise<BuildView>): Promise<{ ok: true } | { ok: false; code: string; message: string }> => {
      try {
        publish(groupId, await fn());
        return { ok: true };
      } catch (e) {
        if (e instanceof ApiRequestError) {
          void refresh();
          return { ok: false, code: e.code, message: e.message };
        }
        return { ok: false, code: 'network', message: "Something went wrong. That's on us." };
      }
    },
    [groupId, refresh],
  );

  const entry = cache.get(groupId);
  return {
    view: entry?.view ?? null,
    /** Goes up with every answer from the server (a screen that decides where to go waits for a fresh one). */
    seq: entry?.seq ?? 0,
    /** The server's clock now (the countdown never trusts the phone's clock). */
    serverNow: () => new Date(systemClock.now().getTime() + (entry?.offsetMs ?? 0)),
    failed,
    refresh,
    run,
  };
}

/**
 * One press at a time: a second tap while the first is still on its way is ignored (a double tap on "Choose this" must
 * not close two pages). Returns a wrapper; `locked()` tells a screen to ignore other buttons meanwhile.
 */
export function useOnce() {
  const busy = useRef(false);
  const once = useCallback(
    (fn: () => Promise<boolean | void>) => async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        // A step that moves on keeps the lock (the page is leaving); anything else frees it for another try.
        const leaving = await fn();
        if (!leaving) busy.current = false;
      } catch {
        busy.current = false;
      }
    },
    [],
  );
  return { once, locked: () => busy.current };
}

/** A clock that ticks every `ms` (the countdown). */
export function useTick(ms = 30000) {
  const [, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
}
