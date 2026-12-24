import { useCallback, useEffect, useState } from 'react';
import { dayKeyAt, shopIsOpen } from '@grumani/core';
import { useCachedCare } from './care';
import { useAppServices, useServices } from './services';

/**
 * The dot on the Shop tab (owner, 24 Dec): new things hang in the shop every day at 4am, and the dot says so until the
 * person has opened the Shop that day. Only for a Grumani whose shop is open. The day opened is kept on this phone.
 */
const key = (groupId: string) => `shop:seen:${groupId}`;
const seen = new Map<string, string>();
const listeners = new Set<() => void>();

/** Only for tests. */
export function forgetShopNews(): void {
  seen.clear();
}

/** Tells the dot that this person has opened the open shop today. */
export function useShopSeen(groupId: string, now: string | null): void {
  const { store, device } = useAppServices();
  const day = now ? dayKeyAt(new Date(now), device.timezone()) : null;
  useEffect(() => {
    if (!day || seen.get(groupId) === day) return;
    seen.set(groupId, day);
    for (const l of listeners) l();
    void store.setItem(key(groupId), day).catch(() => {});
  }, [groupId, day, store]);
}

export function useShopNews(groupId: string | undefined): boolean {
  // The tab bar must work whatever is missing, so nothing here is required.
  const { store, device } = useServices();
  const care = useCachedCare(groupId);
  const [loaded, setLoaded] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    listeners.add(redraw);
    return () => void listeners.delete(redraw);
  }, [redraw]);
  useEffect(() => {
    if (!groupId) return undefined;
    let alive = true;
    void store
      .getItem(key(groupId))
      .catch(() => null)
      .then((day) => {
        if (day && !seen.has(groupId)) seen.set(groupId, day);
        if (alive) setLoaded(groupId);
      });
    return () => {
      alive = false;
    };
  }, [groupId, store]);
  if (!groupId || loaded !== groupId || !care || !device || !shopIsOpen(care.sam.bestDay)) return false;
  return seen.get(groupId) !== dayKeyAt(new Date(care.now), device.timezone());
}
