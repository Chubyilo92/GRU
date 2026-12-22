import { config } from '../_shared/config.ts';
import type { StoreSync } from '../_shared/api.ts';
import { plusIsActive } from '../_shared/economy.ts';
import { ApiFailure } from './groups.ts';
import { handOut } from './shop.ts';
import type { ServerDeps, Subscriber } from './ports.ts';

/**
 * Real money (M5; TECH-COMPLIANCE "Purchases"). RevenueCat is the only witness: a phone saying "I paid" is never
 * believed. RevenueCat's webhook is treated as a knock, as its own docs advise: whoever it names is looked up again and
 * what RevenueCat then says is saved. So events arriving twice, late or out of order change nothing.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Saves what RevenueCat says about one person, then hands out anything paid for. */
export async function saveSubscriber(deps: ServerDeps, userId: string, s: Subscriber, now: Date): Promise<StoreSync> {
  return deps.db.transaction(async (tx) => {
    if ((await tx.query('select 1 from public.users where id = $1 for update', [userId])).length === 0) return { plusActive: false, found: false, waiting: 0 };
    const plus = s.subscriptions.find((x) => sameProduct(x.product, config.shop.products.plusMonthly)) ?? null;
    if (plus) {
      await tx.query(
        `insert into public.entitlements (user_id, active_until, will_renew, store, sandbox, updated_at) values ($1, $2, $3, $4, $5, $6)
         on conflict (user_id) do update set active_until = excluded.active_until, will_renew = excluded.will_renew, store = excluded.store, sandbox = excluded.sandbox, updated_at = excluded.updated_at`,
        [userId, plus.activeUntil, plus.willRenew, plus.store, plus.sandbox, now.toISOString()],
      );
    } else {
      // Moved to another account by Restore purchases, or never had one.
      await tx.query('update public.entitlements set active_until = null, will_renew = false, updated_at = $2 where user_id = $1', [userId, now.toISOString()]);
    }
    for (const p of s.purchases) {
      if (!sameProduct(p.product, config.shop.products.premiumItem)) continue;
      await tx.query(
        `insert into public.purchases (transaction_id, user_id, product, store, sandbox, purchased_at) values ($1, $2, $3, $4, $5, $6) on conflict (transaction_id) do nothing`,
        [p.transactionId, userId, p.product, p.store, p.sandbox, p.purchasedAt],
      );
    }
    await handOut(tx, userId, now);
    const waiting = Number((await tx.query<{ n: number | string }>('select count(*)::int as n from public.purchases where user_id = $1 and fulfilled_at is null and refunded_at is null', [userId]))[0]!.n);
    return { plusActive: plusIsActive(plus?.activeUntil ?? null, now), found: s.purchases.length > 0 || plusIsActive(plus?.activeUntil ?? null, now), waiting };
  });
}

/** Google adds the base plan to a subscription's id ("grumani_plus_monthly:monthly"). */
const sameProduct = (id: string, ours: string): boolean => id === ours || id.startsWith(`${ours}:`);

/** The phone, right after paying or on Restore purchases: look me up now rather than waiting for the webhook. */
export async function syncStore(deps: ServerDeps, userId: string, now: Date): Promise<StoreSync> {
  const since = new Date(now.getTime() - 10 * 60_000).toISOString();
  const n = Number((await deps.db.query<{ n: number | string }>(`select count(*)::int as n from public.rate_events where actor = $1 and action = 'store_sync' and at > $2`, [userId, since]))[0]!.n);
  if (n >= config.identity.storeSyncsPerTenMinutes) throw new ApiFailure(429, 'slow_down', 'Slow down a little. Try again in a minute.');
  await deps.db.query(`insert into public.rate_events (actor, action, ok, at) values ($1, 'store_sync', true, $2)`, [userId, now.toISOString()]);
  const s = await deps.store.subscriber(userId);
  if (!s) throw new ApiFailure(503, 'store_unavailable', "The store isn't answering. Try again later.");
  return saveSubscriber(deps, userId, s, now);
}

interface StoreEvent {
  type?: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  transferred_from?: string[];
  transferred_to?: string[];
  product_id?: string;
  transaction_id?: string;
}

function sameSecret(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length);
  return diff === 0;
}

/** RevenueCat's webhook. An error answer makes RevenueCat try again later, so nothing is lost while we are down. */
export async function storeWebhook(deps: ServerDeps, authorization: string | null, body: string, now: Date): Promise<{ ok: true }> {
  const secret = deps.store.webhookSecret;
  if (!secret || !authorization || !sameSecret(authorization, secret)) throw new ApiFailure(401, 'not_allowed', 'Not allowed.');
  let event: StoreEvent | undefined;
  try {
    event = (JSON.parse(body) as { event?: StoreEvent }).event;
  } catch {
    throw new ApiFailure(400, 'bad_request', 'The request could not be read.');
  }
  if (!event) throw new ApiFailure(400, 'bad_request', 'The request could not be read.');

  const named = [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? []), ...(event.transferred_from ?? []), ...(event.transferred_to ?? [])];
  const people = [...new Set(named.filter((id): id is string => !!id && UUID.test(id)).map((id) => id.toLowerCase()))].sort();
  for (const userId of people) {
    if ((await deps.db.query('select 1 from public.users where id = $1', [userId])).length === 0) continue;
    const s = await deps.store.subscriber(userId);
    if (!s) throw new ApiFailure(503, 'store_unavailable', "The store isn't answering. Try again later.");
    await saveSubscriber(deps, userId, s, now);
  }

  // A £1.99 item refunded by the store (a subscription's refund simply ends it, above), or that refund undone.
  if (event.transaction_id && event.product_id && sameProduct(event.product_id, config.shop.products.premiumItem) && (event.type === 'CANCELLATION' || event.type === 'REFUND_REVERSED')) {
    const refunded = event.type === 'CANCELLATION' ? now.toISOString() : null;
    await deps.db.transaction(async (tx) => {
      const p = (await tx.query<{ owned_item: string | null }>('update public.purchases set refunded_at = $2 where transaction_id = $1 returning owned_item', [event.transaction_id, refunded]))[0];
      if (p?.owned_item) await tx.query('update public.owned_items set revoked_at = $2 where id = $1', [p.owned_item, refunded]);
    });
  }
  return { ok: true };
}
