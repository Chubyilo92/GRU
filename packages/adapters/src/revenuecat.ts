import type { PurchaseResult, PurchasesAdapter, StorePrices } from './purchases';

/**
 * RevenueCat behind the purchases adapter. The SDK itself is handed in by apps/mobile/src/shell/vendors (never imported
 * here). It is configured only once the account is known, so no purchase is ever tied to an anonymous RevenueCat id.
 */
interface Product {
  identifier: string;
  priceString: string;
}
export interface RevenueCatLike<P extends Product = Product> {
  configure(o: { apiKey: string; appUserID: string }): void;
  logIn(appUserID: string): Promise<unknown>;
  getItems(ids: string[]): Promise<P[]>;
  getSubscriptions(ids: string[]): Promise<P[]>;
  purchase(product: P): Promise<unknown>;
  restore(): Promise<unknown>;
  /** RevenueCat's error codes for "the person closed the sheet" and "waiting for approval". */
  codes: { cancelled: string; pending: string };
}

export function createRevenueCatPurchases<P extends Product>(sdk: RevenueCatLike<P>, o: { apiKey: string; premiumItem: string; plusMonthly: string }): PurchasesAdapter {
  let configured = false;
  let as: string | null = null;
  let signingIn: Promise<void> = Promise.resolve();

  const run = async (action: () => Promise<unknown>): Promise<PurchaseResult> => {
    try {
      await signingIn;
      if (!as) return { ok: false, reason: 'failed' };
      await action();
      return { ok: true };
    } catch (e) {
      const { code, userCancelled } = (e ?? {}) as { code?: string | number; userCancelled?: boolean | null };
      if (userCancelled || String(code) === sdk.codes.cancelled) return { ok: false, reason: 'cancelled' };
      return { ok: false, reason: String(code) === sdk.codes.pending ? 'pending' : 'failed' };
    }
  };
  const one = async (get: () => Promise<P[]>): Promise<P | null> => (await get())[0] ?? null;
  const buy = (get: () => Promise<P[]>) =>
    run(async () => {
      const product = await one(get);
      if (!product) throw new Error('the store does not have this product');
      await sdk.purchase(product);
    });
  const item = () => sdk.getItems([o.premiumItem]);
  const plus = () => sdk.getSubscriptions([o.plusMonthly]);

  return {
    identify(userId) {
      signingIn = signingIn.then(async () => {
        if (as === userId) return;
        // Until the new account is signed in, nothing can be bought: never as the wrong person.
        as = null;
        try {
          if (configured) await sdk.logIn(userId);
          else sdk.configure({ apiKey: o.apiKey, appUserID: userId });
          configured = true;
          as = userId;
        } catch {
          // Purchases stay off; everything else in the app works.
        }
      });
      return signingIn;
    },
    async prices(): Promise<StorePrices> {
      await signingIn;
      if (!as) return { premiumItem: null, plusMonthly: null };
      const price = (get: () => Promise<P[]>) => one(get).then((p) => p?.priceString ?? null, () => null);
      const [premiumItem, plusMonthly] = await Promise.all([price(item), price(plus)]);
      return { premiumItem, plusMonthly };
    },
    buyPremiumItem: () => buy(item),
    subscribePlus: () => buy(plus),
    restore: async () => (await run(() => sdk.restore())).ok,
  };
}

/** No key (before RevenueCat is set up): the shop works for points, and buying with money says it did not go through. */
export function createNoPurchases(): PurchasesAdapter {
  const failed: PurchaseResult = { ok: false, reason: 'failed' };
  return {
    identify: async () => {},
    prices: async () => ({ premiumItem: null, plusMonthly: null }),
    buyPremiumItem: async () => failed,
    subscribePlus: async () => failed,
    restore: async () => false,
  };
}
