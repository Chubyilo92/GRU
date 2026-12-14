import { describe, expect, it } from 'vitest';
import {
  createFakeAnalytics,
  createFakeCrash,
  createFakeEmail,
  createFakeGifs,
  createFakePurchases,
  createFakePush,
  createMemoryStore,
  createPostHogAnalyticsAdapter,
  createSentryCrashAdapter,
} from './index';

describe('empty fakes need no internet', () => {
  it('record what they are asked', async () => {
    const analytics = createFakeAnalytics();
    analytics.track('opened');
    expect(analytics.events).toEqual([{ event: 'opened', properties: undefined }]);

    const crash = createFakeCrash();
    crash.report(new Error('x'), { screen: 'Home' });
    expect(crash.reports).toHaveLength(1);

    const email = createFakeEmail();
    await email.send({ to: 'a@b.c', subject: 's', body: 'b' });
    expect(email.sent).toHaveLength(1);

    expect(await createFakeGifs().search('cat')).toEqual([]);
    expect(await createFakePush().getToken()).toBeNull();

    const purchases = createFakePurchases();
    expect(await purchases.buy('placeholder')).toEqual({ ok: true, productId: 'placeholder' });
  });

  it('the memory store behaves like the phone store', async () => {
    const store = createMemoryStore();
    await store.setItem('screen:home', '{}');
    await store.setItem('other', '1');
    expect(await store.keys('screen:')).toEqual(['screen:home']);
    await store.removeItem('screen:home');
    expect(await store.getItem('screen:home')).toBeNull();
  });
});

describe('live adapters fail open', () => {
  it('Sentry: a throwing SDK never reaches the caller, and only the screen name is sent', () => {
    const calls: unknown[] = [];
    const ok = createSentryCrashAdapter({ captureException: (e, h) => calls.push([e, h]) }, true);
    ok.report(new Error('boom'), { screen: 'Chat' });
    expect(calls).toHaveLength(1);
    expect((calls[0] as [unknown, { tags: Record<string, string> }])[1]).toEqual({ tags: { screen: 'Chat' } });

    const broken = createSentryCrashAdapter({ captureException: () => { throw new Error('sdk down'); } }, true);
    expect(() => broken.report(new Error('boom'))).not.toThrow();
  });

  it('PostHog: a throwing SDK never reaches the caller, and the switch turns it off', () => {
    const seen: string[] = [];
    createPostHogAnalyticsAdapter({ capture: (e) => seen.push(e) }, true).track('app_opened');
    createPostHogAnalyticsAdapter({ capture: (e) => seen.push(e) }, false).track('never');
    expect(seen).toEqual(['app_opened']);

    const broken = createPostHogAnalyticsAdapter({ capture: () => { throw new Error('down'); } }, true);
    expect(() => broken.track('x')).not.toThrow();
  });
});
