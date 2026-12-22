import type { StorePort, Subscriber } from './ports.ts';

/**
 * RevenueCat's REST API (v1 GET /subscribers, the call its webhook docs recommend after any event). Version and last
 * checked: 22 Dec 2026. Needs REVENUECAT_SECRET_KEY (a v1 secret key) and REVENUECAT_WEBHOOK_SECRET.
 */
interface RcSubscription {
  expires_date: string | null;
  grace_period_expires_date?: string | null;
  refunded_at?: string | null;
  unsubscribe_detected_at?: string | null;
  store: string;
  is_sandbox: boolean;
}
interface RcPurchase {
  id: string;
  store_transaction_id?: string | null;
  purchase_date: string;
  store: string;
  is_sandbox: boolean;
}

const later = (a: string | null | undefined, b: string | null | undefined): string | null => (!a ? (b ?? null) : !b ? a : new Date(a) > new Date(b) ? a : b);

export function readSubscriber(raw: unknown): Subscriber {
  const s = (raw as { subscriber?: { subscriptions?: Record<string, RcSubscription>; non_subscriptions?: Record<string, RcPurchase[]> } }).subscriber ?? {};
  return {
    subscriptions: Object.entries(s.subscriptions ?? {}).map(([product, x]) => ({
      product,
      activeUntil: x.refunded_at ? null : later(x.expires_date, x.grace_period_expires_date),
      willRenew: !x.unsubscribe_detected_at && !x.refunded_at,
      store: x.store,
      sandbox: x.is_sandbox,
    })),
    purchases: Object.entries(s.non_subscriptions ?? {}).flatMap(([product, list]) =>
      // The store's own transaction number: the one the refund event names.
      list.map((p) => ({ product, transactionId: p.store_transaction_id || p.id, purchasedAt: p.purchase_date, store: p.store, sandbox: p.is_sandbox })),
    ),
  };
}

export function createRevenueCat(o: { secretKey: string; webhookSecret: string; fetch?: typeof fetch }): StorePort {
  const get = o.fetch ?? fetch;
  return {
    webhookSecret: o.webhookSecret || null,
    async subscriber(userId) {
      if (!o.secretKey) return null;
      try {
        const res = await get(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, { headers: { authorization: `Bearer ${o.secretKey}` }, signal: AbortSignal.timeout(8000) });
        if (!res.ok) {
          console.error('revenuecat answered', res.status);
          return null;
        }
        return readSubscriber(await res.json());
      } catch (e) {
        console.error('revenuecat did not answer', e instanceof Error ? e.message : e);
        return null;
      }
    },
  };
}
