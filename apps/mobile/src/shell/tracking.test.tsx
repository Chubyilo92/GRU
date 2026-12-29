import { ANALYTICS_EVENTS, createFakeAnalytics, createFakePurchases } from '@grumani/adapters';
import type { ApiClient } from '@grumani/api';
import type { DeviceServices, PushOpened } from '../shared/services';
import { trackedApi, trackedDevice, trackedPurchases, trackOpen, trackTab } from './tracking';

/**
 * M6b: the events are sent from one place, after the thing really happened, with only what the list allows.
 * Never chat content: the text of a message, a GIF's search words and a name are handed to the server and to nothing else.
 */
const called: Record<string, unknown[]> = {};
function fakeApi(fail: string[] = []): ApiClient {
  return new Proxy({} as ApiClient, {
    get: (_, name: string) =>
      async (...args: unknown[]) => {
        called[name] = args;
        if (fail.includes(name)) throw new Error('refused');
        if (name === 'redeem') return { result: (args[0] as { nickname?: string }).nickname ? 'joined' : 'preview' };
        return { ok: true };
      },
    ownKeys: () => [],
  });
}

describe('events come from the wiring, once the thing happened', () => {
  it('a chat message says only its kind; the words never reach analytics', async () => {
    const analytics = createFakeAnalytics();
    const api = trackedApi(fakeApi(), analytics);
    await api.chatSend('g1', { kind: 'text', text: 'my secret plan for Friday', clientId: '0b1c2d3e-0000-4000-8000-000000000000' });
    await api.chatSend('g1', { kind: 'voice', path: 'voice/g1/a.m4a', seconds: 4, clientId: '0b1c2d3e-0000-4000-8000-000000000001' });
    expect(analytics.events).toEqual([
      { event: 'chat_message_sent', properties: { kind: 'text' } },
      { event: 'chat_message_sent', properties: { kind: 'voice' } },
    ]);
    expect(JSON.stringify(analytics.events)).not.toMatch(/secret|Friday|voice\/g1|g1"/);
    // The server still got the whole message.
    expect(called.chatSend).toEqual(['g1', expect.objectContaining({ path: 'voice/g1/a.m4a' })]);
  });

  it('a GIF search is counted without its words; the trending list is not a search', async () => {
    const analytics = createFakeAnalytics();
    const api = trackedApi(fakeApi(), analytics);
    await api.gifSearch('');
    await api.gifSearch('happy birthday mark');
    expect(analytics.events).toEqual([{ event: 'gif_searched', properties: undefined }]);
  });

  it('a name suggested for him, a nickname and a group name are never sent', async () => {
    const analytics = createFakeAnalytics();
    const api = trackedApi(fakeApi(), analytics);
    await api.suggestName('g1', 'Barnaby');
    await api.createGroup({ nickname: 'Chris', groupName: 'The Lads', groupSize: 5, timezone: 'Europe/London' });
    await api.redeem({ code: 'ABC123' });
    await api.redeem({ code: 'ABC123', nickname: 'Chris' });
    expect(analytics.events).toEqual([{ event: 'name_suggested', properties: undefined }, { event: 'group_created', properties: { group_size: 5 } }, { event: 'group_joined', properties: undefined }]);
    expect(JSON.stringify(analytics.events)).not.toMatch(/Barnaby|Chris|Lads|ABC123/);
  });

  it('nothing is sent when the server said no, and the refusal reaches the screen untouched', async () => {
    const analytics = createFakeAnalytics();
    const api = trackedApi(fakeApi(['doJob', 'shopBuy']), analytics);
    await expect(api.doJob('g1', 'meal')).rejects.toThrow('refused');
    await expect(api.shopBuy('g1', { item: 'lava-lamp', colour: 1 })).rejects.toThrow('refused');
    expect(analytics.events).toEqual([]);
  });

  it('the daily loop, the shop and the room', async () => {
    const analytics = createFakeAnalytics();
    const api = trackedApi(fakeApi(), analytics);
    await api.doJob('g1', 'meal');
    await api.doJob('g1', 'gym', '2026-12-29T10:00:00.000Z');
    await api.caress('g1');
    await api.castVote('g1', 'v1', 'u2');
    await api.shopBuy('g1', { item: 'lava-lamp', colour: 1 });
    await api.shopVote('g1', 'v1', true);
    await api.shopPlace('g1', 'corner', { item: 'lava-lamp', colour: 1 });
    expect(analytics.events).toEqual([
      { event: 'job_done', properties: { job: 'meal', offline: false } },
      { event: 'job_done', properties: { job: 'gym', offline: true } },
      { event: 'caress_done', properties: undefined },
      { event: 'group_vote_cast', properties: undefined },
      { event: 'item_bought_with_points', properties: { item: 'lava-lamp' } },
      { event: 'spend_vote_cast', properties: { yes: true } },
      { event: 'room_piece_placed', properties: { spot: 'corner' } },
    ]);
  });

  it('a broken tracker never breaks what it watches', async () => {
    const api = trackedApi(fakeApi(), {
      track() {
        throw new Error('analytics is down');
      },
    });
    await expect(api.caress('g1')).resolves.toEqual({ ok: true });
  });

  it('purchases say how they ended, never a price; a share is an invite; notifications say the answer; a push its kind', async () => {
    const analytics = createFakeAnalytics();
    const purchases = trackedPurchases(createFakePurchases(), analytics);
    await purchases.buyPremiumItem();
    await purchases.restore();
    let opened: ((p: PushOpened) => void) | null = null;
    const device = trackedDevice(
      {
        timezone: () => 'Europe/London',
        share: async () => {},
        appVersion: 'test',
        notify: { status: async () => 'undetermined', ask: async () => 'granted', token: async () => null, openSettings: async () => {}, onOpened: (h) => ((opened = h), () => {}) },
      } satisfies DeviceServices,
      analytics,
    );
    await device.share('Join us: https://grumani.app/i/ABC123');
    await device.notify!.ask();
    const got: PushOpened[] = [];
    device.notify!.onOpened((p) => got.push(p));
    opened!({ kind: 'chat', groupId: 'g1' });
    trackOpen(analytics);
    trackTab(analytics, 'shop');
    expect(analytics.events.map((e) => [e.event, e.properties])).toEqual([
      ['premium_item_purchase', { result: 'bought' }],
      ['purchases_restored', { worked: true }],
      ['invite_shared', undefined],
      ['notifications_answered', { answer: 'granted' }],
      ['push_opened', { kind: 'chat' }],
      ['app_opened', undefined],
      ['tab_opened', { tab: 'shop' }],
    ]);
    expect(got).toEqual([{ kind: 'chat', groupId: 'g1' }]);
    expect(JSON.stringify(analytics.events)).not.toMatch(/ABC123|g1/);
  });

  it('every event the wiring can send is on the list', async () => {
    const analytics = createFakeAnalytics();
    const api = trackedApi(fakeApi(), analytics);
    const w = { item: 'lava-lamp', colour: 1 };
    await api.createGroup({ nickname: 'n', groupSize: 4, timezone: 'UTC' });
    await api.redeem({ code: 'c', nickname: 'n' });
    await api.setBase('g', 'boy' as never);
    await api.pick('g', 'hairColour', 'Black');
    expect(analytics.events.at(-1)).toEqual({ event: 'part_picked', properties: { card: 'hair_colour' } });
    await Promise.all([api.suggestName('g', 'n'), api.voteName('g', 's'), api.finishEarly('g'), api.revealSeen('g'), api.promise('g'), api.nudge('g', 'u'), api.chatMute('g', true), api.chatReport('g', 'm'), api.block('u', true)]);
    await Promise.all([api.shopAsk('g', w, 0), api.shopWear('g', {} as never), api.shopPremium('g', w), api.shopTake('g', w), api.backup({ provider: 'apple' }), api.leave('g'), api.removeMember('g', 'u'), api.deleteGroup('g', 'n'), api.deleteAccount()]);
    for (const e of analytics.events) expect(Object.keys(ANALYTICS_EVENTS)).toContain(e.event);
    expect(new Set(analytics.events.map((e) => e.event)).size).toBe(22);
  });
});
