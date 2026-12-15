import { useCallback, useEffect, useRef, useState } from 'react';
import { config } from '@grumani/config';
import type { KeyValueStore } from '@grumani/adapters';
import type { ScreenState } from '@grumani/ui';

/** Everything the saved-data layer keeps lives under this prefix, so the crash-loop guard can clear it (never the sign-in). */
export const SAVED_SCREEN_PREFIX = 'screen:';

export interface ScreenData<T> {
  state: ScreenState;
  data: T | null;
  /** True when the server did not answer but saved data is on screen. */
  offline: boolean;
  refresh: () => void;
}

export interface UseScreenDataOptions<T> {
  /** Unique per screen. Saved under `screen:<key>`. */
  key: string;
  store: KeyValueStore;
  fetcher: () => Promise<T | null | undefined>;
  /** Throws (or returns null) when the answer is not what the screen expects; treated as a failed request. */
  validate?: (raw: unknown) => T | null;
  isEmpty?: (data: T) => boolean;
  timeoutMs?: number;
}

function defaultIsEmpty(data: unknown): boolean {
  return data == null || (Array.isArray(data) && data.length === 0);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * ARCHITECTURE-RULES 9.1 and 9.2: paint the last saved copy at once, refresh behind it.
 * The very first open has nothing saved and shows the skeleton. Every outcome (nothing saved and the server
 * failing, hanging, answering nothing or answering rubbish) ends in one of the four states, never a blank.
 */
export function useScreenData<T>(options: UseScreenDataOptions<T>): ScreenData<T> {
  const { key, store, fetcher, validate, isEmpty = defaultIsEmpty, timeoutMs = config.resilience.startupServerWaitMs } = options;
  const [state, setState] = useState<ScreenState>('loading');
  const [data, setData] = useState<T | null>(null);
  const [offline, setOffline] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const latest = useRef({ fetcher, validate, isEmpty });
  latest.current = { fetcher, validate, isEmpty };

  useEffect(() => {
    let cancelled = false;
    const storageKey = `${SAVED_SCREEN_PREFIX}${key}`;

    async function run() {
      let saved: T | null = null;
      try {
        const raw = await store.getItem(storageKey);
        if (raw != null) {
          const parsed: unknown = JSON.parse(raw);
          saved = latest.current.validate ? latest.current.validate(parsed) : (parsed as T);
        }
      } catch {
        saved = null; // corrupt saved data is the same as none
      }
      if (cancelled) return;
      if (saved != null) {
        setData(saved);
        setState(latest.current.isEmpty(saved) ? 'empty' : 'ready');
      } else {
        setState('loading');
      }

      try {
        const answer = await withTimeout(latest.current.fetcher(), timeoutMs);
        const fresh = answer == null ? null : latest.current.validate ? latest.current.validate(answer) : answer;
        if (cancelled) return;
        if (fresh == null) {
          // The server answered nothing. Keep what we have; with nothing saved, say so.
          setOffline(false);
          if (saved == null) setState('empty');
          return;
        }
        setOffline(false);
        setData(fresh);
        setState(latest.current.isEmpty(fresh) ? 'empty' : 'ready');
        try {
          await store.setItem(storageKey, JSON.stringify(fresh));
        } catch {
          // saving is best effort
        }
      } catch {
        if (cancelled) return;
        if (saved != null) setOffline(true);
        else setState('error');
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [key, store, timeoutMs, attempt]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, data, offline, refresh };
}
