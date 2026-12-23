import { config } from '@grumani/config';
import type { StorePort, Subscriber } from '../supabase/functions/api/ports';

/**
 * The App Store, Google Play and RevenueCat, pretend (M5): what people paid for, answered the way RevenueCat's
 * GET /subscribers does. Used by the server tests and by the Phone check's test backend, never by the live server.
 */
export interface FakeStore {
  port: StorePort;
  /** £1.99 paid. Returns the store's transaction number. */
  payItem(userId: string): string;
  /** Grumani+ paid for this many days from now. */
  subscribe(userId: string, days?: number): void;
  cancel(userId: string): void;
  /** Restore purchases on another account: everything the store can restore moves there. */
  transfer(from: string, to: string): void;
  /** RevenueCat does not answer while this is true. */
  down: boolean;
}

export const FAKE_WEBHOOK_SECRET = 'Bearer pretend-revenuecat';

export function createFakeStore(now: () => Date): FakeStore {
  const people = new Map<string, Subscriber>();
  const of = (id: string): Subscriber => {
    if (!people.has(id)) people.set(id, { subscriptions: [], purchases: [] });
    return people.get(id)!;
  };
  let n = 0;
  const fake: FakeStore = {
    down: false,
    port: {
      webhookSecret: FAKE_WEBHOOK_SECRET,
      async subscriber(userId) {
        return fake.down ? null : structuredClone(of(userId));
      },
    },
    payItem(userId) {
      const transactionId = `pretend-${++n}`;
      of(userId).purchases.push({ product: config.shop.products.premiumItem, transactionId, purchasedAt: now().toISOString(), store: 'app_store', sandbox: true });
      return transactionId;
    },
    subscribe(userId, days = 30) {
      of(userId).subscriptions = [{ product: config.shop.products.plusMonthly, activeUntil: new Date(now().getTime() + days * 86_400_000).toISOString(), willRenew: true, store: 'app_store', sandbox: true }];
    },
    cancel(userId) {
      for (const s of of(userId).subscriptions) s.willRenew = false;
    },
    transfer(from, to) {
      const a = of(from);
      of(to).subscriptions = a.subscriptions;
      a.subscriptions = [];
    },
  };
  return fake;
}
