import type { PurchaseResult, PurchasesAdapter } from './purchases';

export function createFakePurchases(): PurchasesAdapter & { bought: string[] } {
  const bought: string[] = [];
  return {
    bought,
    async buy(productId): Promise<PurchaseResult> {
      bought.push(productId);
      return { ok: true, productId };
    },
    async restore() {
      return { restoredProductIds: [...bought] };
    },
    async isEntitled() {
      return false;
    },
  };
}
