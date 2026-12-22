import type { PurchaseResult, PurchasesAdapter, StorePrices } from './purchases';

/** A pretend store for tests: every payment ends the way `next` says, and `on` hears about each one that works. */
export function createFakePurchases(
  opts: { prices?: StorePrices; on?: (what: 'item' | 'plus' | 'restore', userId: string) => Promise<void> | void } = {},
): PurchasesAdapter & { next: PurchaseResult; restoreWorks: boolean; log: string[] } {
  let as = '';
  const fake = {
    log: [] as string[],
    next: { ok: true } as PurchaseResult,
    restoreWorks: true,
    async identify(userId: string) {
      as = userId;
      fake.log.push(`identify:${userId}`);
    },
    async prices() {
      return opts.prices ?? { premiumItem: '£1.99', plusMonthly: '£3.99' };
    },
    async buyPremiumItem() {
      fake.log.push('item');
      if (fake.next.ok) await opts.on?.('item', as);
      return fake.next;
    },
    async subscribePlus() {
      fake.log.push('plus');
      if (fake.next.ok) await opts.on?.('plus', as);
      return fake.next;
    },
    async restore() {
      fake.log.push('restore');
      if (fake.restoreWorks) await opts.on?.('restore', as);
      return fake.restoreWorks;
    },
  };
  return fake;
}
