import { useCallback, useEffect, useState } from 'react';
import { dayKeyAt, shopIsOpen } from '@grumani/core';
import { useCachedCare } from './care';
import { useServices } from './services';

/**
 * The dot on the Shop tab (owner, 24 Dec): new things hang in the shop every day at 4am, and the dot says so until the
 * person has opened the Shop that day. Only for a Grumani whose shop is open. The day opened is kept on this phone.
 */
type Place = 'shop' | 'chat' | 'shop-after-caress';
const key = (place: Place, groupId: string) => `${place}:seen:${groupId}`;
/** The day each place was last opened, by its key. */
const seen = new Map<string, string>();
const listeners = new Set<() => void>();

/** Only for tests. */
export function forgetShopNews(): void {
  seen.clear();
}

/** Remembers that this person opened this place of this Grumani today. */
function useMarkSeen(place: Place, groupId: string | undefined, now: string | null): void {
  const { store, device } = useServices();
  const day = now && device ? dayKeyAt(new Date(now), device.timezone()) : null;
  useEffect(() => {
    if (!groupId || !day || seen.get(key(place, groupId)) === day) return;
    seen.set(key(place, groupId), day);
    for (const l of listeners) l();
    void store.setItem(key(place, groupId), day).catch(() => {});
  }, [place, groupId, day, store]);
}

/** Whether this person opened this place today; null until the phone has looked it up. */
function useSeenToday(place: Place, groupId: string | undefined): boolean | null {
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
    const k = key(place, groupId);
    void store
      .getItem(k)
      .catch(() => null)
      .then((day) => {
        if (day && !seen.has(k)) seen.set(k, day);
        if (alive) setLoaded(groupId);
      });
    return () => {
      alive = false;
    };
  }, [place, groupId, store]);
  if (!groupId || loaded !== groupId || !care || !device) return null;
  return seen.get(key(place, groupId)) === dayKeyAt(new Date(care.now), device.timezone());
}

/** Tells the dot that this person has opened the open shop today; `caressed` says the caress was already done then. */
export const useShopSeen = (groupId: string, now: string | null, caressed = false): void => {
  useMarkSeen('shop', groupId, now);
  useMarkSeen('shop-after-caress', groupId, caressed ? now : null);
};

/**
 * The shop is the step after the caress (owner, 29 Dec: "after caress send them to shop not chat"): whenever his shop
 * is open, until the person has opened it today after caressing. A look earlier in the day does not skip it.
 */
export function useShopDue(groupId: string | undefined): boolean {
  const care = useCachedCare(groupId);
  return useSeenToday('shop-after-caress', groupId) === false && !!care && shopIsOpen(care.sam.bestDay);
}

export function useShopNews(groupId: string | undefined): boolean {
  const care = useCachedCare(groupId);
  return useSeenToday('shop', groupId) === false && !!care && shopIsOpen(care.sam.bestDay);
}

/** The Chat tab was opened today (the last of the next steps, nextStep.ts). */
export const useChatSeen = (groupId: string | undefined, now: string | null): void => useMarkSeen('chat', groupId, now);
export const useChatOpened = (groupId: string | undefined): boolean => useSeenToday('chat', groupId) === true;
