import { useCallback, useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import type { ShopView } from '@grumani/api';
import type { StorePrices } from '@grumani/adapters';
import { config, messages, type Worn } from '@grumani/config';
import { Button, colour, font, Sheet } from '@grumani/ui';
import { useAppServices } from './services';

/**
 * Buying with money (M5; 02 section 7, docs/ERROR-MESSAGES.md rows 23 to 27). The store's own sheet takes the payment;
 * then our server asks RevenueCat what this person has, and only its answer gives the item or Grumani+.
 */
export type StoreProblem = 'pending' | 'failed' | 'nothing' | 'restored' | 'late';
export type StoreEnd = 'done' | 'cancelled' | StoreProblem;

/** After a payment the store can take a moment to tell RevenueCat: ask a few times before saying it is late. */
const TRIES = 4;
const WAIT_MS = 1500;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function useStore() {
  const { api, purchases } = useAppServices();

  const until = useCallback(async (there: () => Promise<boolean>): Promise<boolean> => {
    for (let i = 0; i < TRIES; i++) {
      if (await there().catch(() => false)) return true;
      if (i < TRIES - 1) await wait(WAIT_MS);
    }
    return false;
  }, []);

  /** "Buy · £1.99" for this Grumani. `onShop` hears every fresh shop view on the way. */
  const buyItem = useCallback(
    async (groupId: string, w: Worn, onShop: (v: ShopView) => void): Promise<StoreEnd> => {
      const his = (v: ShopView) => v.owned.some((o) => o.item === w.item && o.colour === w.colour && !o.locked);
      const start = await api.shopPremium(groupId, w);
      onShop(start.shop);
      if (his(start.shop) && start.result === 'granted') return 'done';
      const paid = await (purchases?.buyPremiumItem() ?? Promise.resolve({ ok: false as const, reason: 'failed' as const }));
      if (!paid.ok) return paid.reason;
      const there = await until(async () => {
        await api.storeSync();
        const v = await api.shop(groupId);
        onShop(v);
        return his(v);
      });
      return there ? 'done' : 'late';
    },
    [api, purchases, until],
  );

  const subscribe = useCallback(async (): Promise<StoreEnd> => {
    const paid = await (purchases?.subscribePlus() ?? Promise.resolve({ ok: false as const, reason: 'failed' as const }));
    if (!paid.ok) return paid.reason;
    return (await until(async () => (await api.storeSync()).plusActive)) ? 'done' : 'late';
  }, [api, purchases, until]);

  const restore = useCallback(async (): Promise<StoreEnd> => {
    if (!purchases || !(await purchases.restore())) return 'failed';
    const s = await api.storeSync().catch(() => null);
    return s === null ? 'failed' : s.found ? 'restored' : 'nothing';
  }, [api, purchases]);

  return { buyItem, subscribe, restore };
}

const uk: Required<{ [K in keyof StorePrices]: string }> = { premiumItem: `£${config.shop.premiumPriceGbp.toFixed(2)}`, plusMonthly: `£${config.shop.grumaniPlusPriceGbp.toFixed(2)}` };

/** What the store charges in this phone's country; the UK prices until it answers (nothing can be bought before it does). */
export function useStorePrices(): { premiumItem: string; plusMonthly: string } {
  const { purchases } = useAppServices();
  const [prices, setPrices] = useState<StorePrices>({ premiumItem: null, plusMonthly: null });
  useEffect(() => {
    let on = true;
    void purchases?.prices().then((p) => on && setPrices(p), () => {});
    return () => {
      on = false;
    };
  }, [purchases]);
  return { premiumItem: prices.premiumItem ?? uk.premiumItem, plusMonthly: prices.plusMonthly ?? uk.plusMonthly };
}

export const storeLinks = Platform.OS === 'android' ? { terms: config.links.termsAndroid, manage: config.links.manageAndroid } : { terms: config.links.termsIos, manage: config.links.manageIos };

/** What the store had to say, inside whichever sheet is open. */
export function StoreMessage({ what, onOk, onRetry }: { what: StoreProblem; onOk: () => void; onRetry?: () => void }) {
  const t = messages.plus;
  const text = { pending: t.pending, failed: t.failed, nothing: t.nothingFound, restored: t.restored, late: t.late }[what];
  return (
    <View testID={`store-${what}`} style={{ gap: 12 }}>
      <Text style={{ fontFamily: font.regular, fontSize: 16, lineHeight: 22, color: colour.black }}>{text}</Text>
      {what === 'failed' && onRetry ? (
        <>
          <Button testID="store-retry" label={t.tryAgain} onPress={onRetry} />
          <Button testID="store-not-now" label={t.notNow} kind="secondary" onPress={onOk} />
        </>
      ) : (
        <Button testID="store-ok" label={t.ok} onPress={onOk} />
      )}
    </View>
  );
}

export function StoreSheet({ what, onOk, onRetry }: { what: StoreProblem | null; onOk: () => void; onRetry?: () => void }) {
  // Keeps its words while it slides away.
  const [last, setLast] = useState<StoreProblem>('pending');
  useEffect(() => {
    if (what) setLast(what);
  }, [what]);
  return (
    <Sheet visible={what !== null} onDismiss={onOk} testID="store-sheet">
      <StoreMessage what={what ?? last} onOk={onOk} onRetry={onRetry} />
    </Sheet>
  );
}
