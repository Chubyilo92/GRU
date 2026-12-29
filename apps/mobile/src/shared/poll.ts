import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { config } from '@grumani/config';

export interface Pace {
  fastMs: number;
  slowMs: number;
}

/**
 * Asks the server on a timer without hammering it (config.polling). `run` is called at once and then every `fastMs`.
 * It returns a short fingerprint of what the server said; when the same fingerprint keeps coming back, the waits grow
 * up to `slowMs`. A new fingerprint, `kick()` (the person did something) or coming back to the app returns to fast.
 * A run that returns nothing (it failed, or cannot tell) counts as news, so trouble is never met with slowness.
 * Nothing is asked while the app is in the background.
 */
export function usePaced(run: () => Promise<string | void>, pace: Pace, on = true): { kick: () => void } {
  const state = useRef({ wait: pace.fastMs, same: 0, last: undefined as string | undefined, timer: null as ReturnType<typeof setTimeout> | null, live: false });
  const runRef = useRef(run);
  runRef.current = run;
  const { fastMs, slowMs } = pace;

  // `go` and `plan` call each other: the timer always calls the newest `go`.
  const goRef = useRef<() => Promise<void>>(async () => {});
  const plan = useCallback(() => {
    const s = state.current;
    if (s.timer) clearTimeout(s.timer);
    if (!s.live) return;
    s.timer = setTimeout(() => {
      s.timer = null;
      void goRef.current();
    }, s.wait);
  }, []);

  const go = useCallback(async () => {
    const s = state.current;
    let print: string | void = undefined;
    try {
      print = await runRef.current();
    } catch {
      // The screen shows its own trouble; the next ask comes as usual.
    }
    if (print !== undefined && print === s.last) {
      s.same += 1;
      if (s.same >= config.polling.calmAfter) s.wait = Math.min(slowMs, Math.round(s.wait * config.polling.grow));
    } else {
      s.same = 0;
      s.wait = fastMs;
    }
    s.last = print ?? undefined;
    plan();
  }, [fastMs, slowMs, plan]);
  goRef.current = go;

  useEffect(() => {
    const s = state.current;
    if (!on) return undefined;
    s.live = true;
    s.wait = fastMs;
    s.same = 0;
    s.last = undefined;
    void go();
    const sub = AppState.addEventListener?.('change', (now) => {
      if (now === 'active') {
        s.live = true;
        s.wait = fastMs;
        s.same = 0;
        if (s.timer) clearTimeout(s.timer);
        s.timer = null;
        void go();
      } else {
        s.live = false;
        if (s.timer) clearTimeout(s.timer);
        s.timer = null;
      }
    });
    return () => {
      s.live = false;
      if (s.timer) clearTimeout(s.timer);
      s.timer = null;
      sub?.remove();
    };
    // A new `run` (another group) starts over.
  }, [on, fastMs, slowMs, go, run]);

  const kick = useCallback(() => {
    const s = state.current;
    s.wait = fastMs;
    s.same = 0;
    if (s.live && s.timer) plan();
  }, [fastMs, plan]);
  return { kick };
}
