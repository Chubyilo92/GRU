import { useCallback, useEffect, useRef, useState } from 'react';
import { journeySchema, type Journey } from '@grumani/api';
import { config } from '@grumani/config';
import { usePaced } from '../../shared/poll';
import { useAppServices } from '../../shared/services';
import { SAVED_SCREEN_PREFIX } from '../../shared/useScreenData';

/**
 * A Grumani's Journey, from one server call (M6c). The last answer is saved on the phone and painted first, then
 * refreshed behind it (ARCHITECTURE-RULES 9.1); with no connection the saved copy stays and `offline` says so.
 */
const PACE = { fastMs: config.polling.journeyMs, slowMs: config.polling.journeyMs };
const key = (groupId: string) => `${SAVED_SCREEN_PREFIX}journey:${groupId}`;
const cache = new Map<string, Journey>();

/** Only for tests. */
export function forgetJourney(): void {
  cache.clear();
}

export function useJourney(groupId: string): { journey: Journey | null; failed: boolean; refresh: () => Promise<void> } {
  const { api, store } = useAppServices();
  const [journey, setJourney] = useState<Journey | null>(cache.get(groupId) ?? null);
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const fresh = await api.journey(groupId);
      cache.set(groupId, fresh);
      void store.setItem(key(groupId), JSON.stringify(fresh)).catch(() => {});
      if (alive.current) {
        setJourney(fresh);
        setFailed(false);
      }
    } catch {
      if (alive.current) setFailed(true);
    }
  }, [api, groupId, store]);

  useEffect(() => {
    alive.current = true;
    if (!cache.has(groupId)) {
      void store
        .getItem(key(groupId))
        .then((raw) => {
          const saved = raw && !cache.has(groupId) ? journeySchema.safeParse(JSON.parse(raw)) : null;
          if (saved?.success && alive.current) {
            cache.set(groupId, saved.data);
            setJourney((now) => now ?? saved.data);
          }
        })
        .catch(() => {});
    }
    return () => {
      alive.current = false;
    };
  }, [groupId, store]);
  usePaced(refresh, PACE);

  return { journey, failed, refresh };
}
