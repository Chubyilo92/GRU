import { describe, expect, it, vi } from 'vitest';
import { createNoPurchases, createRevenueCatPurchases, type RevenueCatLike } from './index';

/** M5: RevenueCat behind the adapter, with a pretend SDK: who is buying, what each ending means, and failing open. */
function sdk() {
  const s = {
    configure: vi.fn(),
    logIn: vi.fn(async () => ({})),
    getItems: vi.fn(async () => [{ identifier: 'item', priceString: '£1.99' }]),
    getSubscriptions: vi.fn(async () => [{ identifier: 'plus', priceString: '£3.99' }]),
    purchase: vi.fn(async (_p: { identifier: string }): Promise<unknown> => ({})),
    restore: vi.fn(async (): Promise<unknown> => ({})),
    codes: { cancelled: '1', pending: '20' },
  };
  return s satisfies RevenueCatLike;
}
const make = (s = sdk()) => ({ s, p: createRevenueCatPurchases(s, { apiKey: 'appl_x', premiumItem: 'item', plusMonthly: 'plus' }) });

describe('RevenueCat adapter', () => {
  it('never configures or buys before the account is known', async () => {
    const { s, p } = make();
    expect(await p.buyPremiumItem()).toEqual({ ok: false, reason: 'failed' });
    expect(await p.prices()).toEqual({ premiumItem: null, plusMonthly: null });
    expect(s.configure).not.toHaveBeenCalled();
    expect(s.purchase).not.toHaveBeenCalled();
  });

  it('configures once with the account, and signs in again only when the account changes', async () => {
    const { s, p } = make();
    await p.identify('u1');
    await p.identify('u1');
    await p.identify('u2');
    expect(s.configure.mock.calls).toEqual([[{ apiKey: 'appl_x', appUserID: 'u1' }]]);
    expect(s.logIn.mock.calls).toEqual([['u2']]);
    expect(await p.prices()).toEqual({ premiumItem: '£1.99', plusMonthly: '£3.99' });
  });

  it('if the new account cannot be signed in, nothing can be bought as the old one', async () => {
    const { s, p } = make();
    await p.identify('u1');
    s.logIn.mockRejectedValueOnce(new Error('offline'));
    await p.identify('u2');
    expect((await p.subscribePlus()).ok).toBe(false);
    expect(s.purchase).not.toHaveBeenCalled();
    await p.identify('u2');
    expect(await p.subscribePlus()).toEqual({ ok: true });
  });

  it('says how a payment ended: cancelled, waiting for approval, or failed', async () => {
    const { s, p } = make();
    await p.identify('u1');
    s.purchase.mockRejectedValueOnce({ code: '1' }).mockRejectedValueOnce({ code: '2', userCancelled: true }).mockRejectedValueOnce({ code: 20 }).mockRejectedValueOnce({ code: '2' });
    const ends = [];
    for (let i = 0; i < 4; i++) ends.push(await p.buyPremiumItem());
    expect(ends.map((e) => (e.ok ? 'ok' : e.reason))).toEqual(['cancelled', 'cancelled', 'pending', 'failed']);
    s.getItems.mockResolvedValueOnce([]);
    expect(await p.buyPremiumItem()).toEqual({ ok: false, reason: 'failed' });
  });

  it('restore says whether the store answered; without a key everything fails quietly', async () => {
    const { s, p } = make();
    await p.identify('u1');
    expect(await p.restore()).toBe(true);
    s.restore.mockRejectedValueOnce(new Error('store down'));
    expect(await p.restore()).toBe(false);
    const none = createNoPurchases();
    await none.identify('u1');
    expect([await none.restore(), (await none.buyPremiumItem()).ok, (await none.prices()).plusMonthly]).toEqual([false, false, null]);
  });
});
