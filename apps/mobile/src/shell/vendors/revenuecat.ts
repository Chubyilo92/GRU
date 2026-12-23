import { Platform } from 'react-native';
import Purchases, { PRODUCT_CATEGORY, PURCHASES_ERROR_CODE, type PurchasesStoreProduct } from 'react-native-purchases';
import { config } from '@grumani/config';
import { createFakePurchases, createNoPurchases, createRevenueCatPurchases, type PurchasesAdapter } from '@grumani/adapters';

/**
 * RevenueCat (the only place its SDK is imported; ARCHITECTURE-RULES 1). Version and last checked:
 * react-native-purchases 11.1.1, 22 Dec 2026. The keys are RevenueCat's public app keys ("appl_...", "goog_..."), made
 * to be shipped inside an app; without one, buying with money is off and everything else works.
 */
const apiKey = (Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY) ?? '';

/** The Phone check only (a test build talking to the test backend on the same machine): a pretend App Store. */
const testBackend = process.env.EXPO_PUBLIC_TEST_TOOLS === 'true' && (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').startsWith('http://127.0.0.1') ? process.env.EXPO_PUBLIC_SUPABASE_URL! : null;

export function createPurchases(): PurchasesAdapter {
  if (testBackend) {
    return createFakePurchases({
      on: async (what, userId) => {
        await fetch(`${testBackend}/dev/store?what=${what}&user=${encodeURIComponent(userId)}`, { method: 'POST' });
      },
    });
  }
  if (!apiKey) return createNoPurchases();
  return createRevenueCatPurchases<PurchasesStoreProduct>(
    {
      configure: (o) => Purchases.configure(o),
      logIn: (id) => Purchases.logIn(id),
      getItems: (ids) => Purchases.getProducts(ids, PRODUCT_CATEGORY.NON_SUBSCRIPTION),
      getSubscriptions: (ids) => Purchases.getProducts(ids, PRODUCT_CATEGORY.SUBSCRIPTION),
      purchase: (product) => Purchases.purchaseStoreProduct(product),
      restore: () => Purchases.restorePurchases(),
      codes: { cancelled: PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR, pending: PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR },
    },
    { apiKey, premiumItem: config.shop.products.premiumItem, plusMonthly: config.shop.products.plusMonthly },
  );
}
