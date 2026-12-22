/**
 * Purchases adapter (RevenueCat). Version and last checked: react-native-purchases 11.1.1 (Google Play Billing Library 9),
 * 22 Dec 2026. Purchases failing never touches points or Sam (ARCHITECTURE-RULES 3): this adapter only opens the store's
 * own payment sheet and says how it ended. What the person really owns comes from our server, which asks RevenueCat.
 */
export type PurchaseResult = { ok: true } | { ok: false; reason: 'cancelled' | 'pending' | 'failed' };

/** The store's own price text for this phone's country ("£1.99"); null when the store did not answer. */
export interface StorePrices {
  premiumItem: string | null;
  plusMonthly: string | null;
}

export interface PurchasesAdapter {
  /** Ties purchases to this account, before anything is bought (and again if the account changes). Never throws. */
  identify(userId: string): Promise<void>;
  prices(): Promise<StorePrices>;
  buyPremiumItem(): Promise<PurchaseResult>;
  subscribePlus(): Promise<PurchaseResult>;
  /** Restore purchases: the store hands this phone's purchases to this account. False when the store failed. */
  restore(): Promise<boolean>;
}
