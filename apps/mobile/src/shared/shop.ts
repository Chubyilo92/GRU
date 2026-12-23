import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { ApiRequestError, shopViewSchema, type ShopView } from '@grumani/api';
import { config } from '@grumani/config';
import { publishCare } from './care';
import { useAppServices } from './services';
import { SAVED_SCREEN_PREFIX } from './useScreenData';

/**
 * A Grumani's shop (the server's shop view), shared by the Shop tab, the spending vote card and Decorate (M5). The
 * server owns the truth: every answer replaces what the phone had, and after every change Home's own view is asked for
 * again so his clothes, his room and the points match. The last answer is saved and painted first (ARCHITECTURE-RULES 9.1).
 */
const POLL_MS = 5000;
const key = (groupId: string) => `${SAVED_SCREEN_PREFIX}shop:${groupId}`;
const cache = new Map<string, ShopView>();
const listeners = new Set<() => void>();
const refreshers = new Set<() => Promise<void>>();

export function publishShop(view: ShopView): void {
  cache.set(view.groupId, view);
  for (const l of listeners) l();
}
/** Something outside the shop changed it (Grumani+ just started): whatever shows a shop asks again now. */
export function refreshShops(): void {
  for (const r of refreshers) void r();
}
/** Only for tests. */
export function forgetShop(): void {
  cache.clear();
}

export type ShopResult = { ok: true; view: ShopView } | { ok: false; code: string; message: string };

export function useShop(groupId: string) {
  const { api, store } = useAppServices();
  const [, setTick] = useState(0);
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);

  const save = useCallback(
    (view: ShopView) => {
      publishShop(view);
      void store.setItem(key(view.groupId), JSON.stringify(view)).catch(() => {});
    },
    [store],
  );
  const refresh = useCallback(async () => {
    try {
      save(await api.shop(groupId));
      if (alive.current) setFailed(false);
    } catch {
      if (alive.current) setFailed(true);
    }
  }, [api, groupId, save]);

  useEffect(() => {
    alive.current = true;
    const l = () => setTick((t) => t + 1);
    listeners.add(l);
    refreshers.add(refresh);
    if (!cache.has(groupId)) {
      void store
        .getItem(key(groupId))
        .then((raw) => {
          const saved = raw && !cache.has(groupId) ? shopViewSchema.safeParse(JSON.parse(raw)) : null;
          if (saved?.success) publishShop(saved.data);
        })
        .catch(() => {});
    }
    void refresh();
    let t = setInterval(() => void refresh(), POLL_MS);
    const sub = AppState.addEventListener?.('change', (s) => {
      clearInterval(t);
      if (s !== 'active') return;
      void refresh();
      t = setInterval(() => void refresh(), POLL_MS);
    });
    return () => {
      alive.current = false;
      listeners.delete(l);
      refreshers.delete(refresh);
      clearInterval(t);
      sub?.remove();
    };
  }, [groupId, store, refresh]);

  /** Anything that changes the shop. A refusal comes back in the server's own words; no connection, in ours. */
  const run = useCallback(
    async (action: () => Promise<ShopView>): Promise<ShopResult> => {
      try {
        const view = await action();
        save(view);
        void api.care(groupId).then(publishCare, () => {});
        return { ok: true, view };
      } catch (e) {
        if (e instanceof ApiRequestError) {
          void refresh();
          return { ok: false, code: e.code, message: e.message };
        }
        return { ok: false, code: 'offline', message: config.resilience.offlineBar };
      }
    },
    [api, groupId, save, refresh],
  );

  return { view: cache.get(groupId) ?? null, failed, refresh, run };
}
