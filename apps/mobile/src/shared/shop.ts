import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiRequestError, shopViewSchema, type ShopView } from '@grumani/api';
import { config } from '@grumani/config';
import { publishCare } from './care';
import { usePaced } from './poll';
import { useAppServices } from './services';
import { SAVED_SCREEN_PREFIX } from './useScreenData';

/**
 * A Grumani's shop (the server's shop view), shared by the Shop tab, the spending vote card and Decorate (M5). The
 * server owns the truth: every answer replaces what the phone had, and after every change Home's own view is asked for
 * again so his clothes, his room and the points match. The last answer is saved and painted first (ARCHITECTURE-RULES 9.1).
 */
// The shop changes once a day; buying, voting and coming back to the app refresh it at once (config.polling.shopMs).
const SHOP_PACE = { fastMs: config.polling.shopMs, slowMs: config.polling.shopMs };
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

  usePaced(refresh, SHOP_PACE);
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
    return () => {
      alive.current = false;
      listeners.delete(l);
      refreshers.delete(refresh);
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
