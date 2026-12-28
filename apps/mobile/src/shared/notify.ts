import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { config } from '@grumani/config';
import { systemClock } from '@grumani/core';
import { useServices, type NotifyStatus } from './services';

/**
 * Whether this phone lets Grumani send pushes (M6a), shared by the Home banner and the Settings row. Looked up when a
 * screen opens and every time the app comes back to the front (the person may have changed it in the phone's
 * settings). Null until known, and for good where the phone has no pushes.
 */
let known: NotifyStatus | null = null;
/** The person said no in the phone's own box during this visit (error message 10 instead of 9). */
let refusedNow = false;
const listeners = new Set<() => void>();
const tell = () => {
  for (const l of listeners) l();
};

/** Only for tests. */
export function forgetNotify(): void {
  known = null;
  refusedNow = false;
}

export const HIDDEN_KEY = 'home:notify-banner-hidden';

export function useNotify() {
  const { device, store } = useServices();
  const notify = device?.notify;
  const [, setTick] = useState(0);
  const [hiddenUntil, setHiddenUntil] = useState<number | null | undefined>(undefined);

  const look = useCallback(async () => {
    if (!notify) return;
    const s = await notify.status().catch(() => null);
    if (s && s !== known) {
      known = s;
      if (s === 'granted') refusedNow = false;
      tell();
    }
  }, [notify]);

  useEffect(() => {
    const l = () => setTick((t) => t + 1);
    listeners.add(l);
    void look();
    const sub = AppState.addEventListener?.('change', (s) => s === 'active' && void look());
    let alive = true;
    void store
      .getItem(HIDDEN_KEY)
      .catch(() => null)
      .then((raw) => alive && setHiddenUntil(raw ? Number(raw) || null : null));
    return () => {
      alive = false;
      listeners.delete(l);
      sub?.remove();
    };
  }, [look, store]);

  /** "Turn on": the phone's own box the first time; after a no, only the phone's settings can change it. */
  const turnOn = useCallback(async () => {
    if (!notify) return;
    if (known === 'undetermined') {
      const s = await notify.ask().catch(() => null);
      if (s) {
        known = s;
        refusedNow = s === 'denied';
        tell();
      }
      return;
    }
    await notify.openSettings();
  }, [notify]);

  /** The banner's cross: hidden for 7 days (02 section 9). */
  const hide = useCallback(() => {
    const until = systemClock.now().getTime() + config.notifications.bannerHideDays * 24 * 3600 * 1000;
    setHiddenUntil(until);
    void store.setItem(HIDDEN_KEY, String(until)).catch(() => {});
  }, [store]);

  const off = known === 'denied' || known === 'undetermined';
  return {
    status: notify ? known : null,
    /** No was said in the box just now: "You said no to notifications. You can change that any time." */
    refusedNow,
    /** The Home banner shows: pushes are off, and its cross was not pressed in the last 7 days. */
    banner: !!notify && off && hiddenUntil !== undefined && (hiddenUntil === null || hiddenUntil < systemClock.now().getTime()),
    turnOn,
    hide,
    look,
  };
}
