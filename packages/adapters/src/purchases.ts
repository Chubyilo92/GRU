/**
 * Purchases adapter (RevenueCat). Version and last checked: RevenueCat Expo guide, 14 Dec 2026.
 * Purchases failing never touches points or Sam (ARCHITECTURE-RULES 3).
 */
export type PurchaseResult =
  | { ok: true; productId: string }
  | { ok: false; reason: 'cancelled' | 'unavailable' | 'error' };

export interface PurchasesAdapter {
  buy(productId: string): Promise<PurchaseResult>;
  restore(): Promise<{ restoredProductIds: string[] }>;
  isEntitled(entitlementId: string): Promise<boolean>;
}
