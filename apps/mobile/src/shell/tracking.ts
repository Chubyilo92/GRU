import type { AnalyticsAdapter, AnalyticsEventName, EventProperties, PurchasesAdapter } from '@grumani/adapters';
import type { ApiClient } from '@grumani/api';
import type { DeviceServices, Services } from '../shared/services';

/**
 * Where the app's events are sent from (M6b): one place, in the wiring, so no screen calls analytics and no feature
 * changes when the list does. An event is sent after the thing really happened (the server said yes, the store
 * answered), with only what the list allows (packages/adapters ANALYTICS_EVENTS; docs/ANALYTICS-EVENTS.md).
 * Never any chat content, name, code or id. Analytics fails open: a broken tracker never breaks what it watches.
 */
/** The catalogue's own words as the list wants them: "hairColour" is sent as "hair_colour". */
const word = (w: string): string => w.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

type Send = (event: AnalyticsEventName, properties?: EventProperties) => void;

function sender(analytics: AnalyticsAdapter): Send {
  return (event, properties) => {
    try {
      analytics.track(event, properties);
    } catch {
      // fail open
    }
  };
}

/** After a call that worked, say so. The call's own result or error is handed on untouched. */
function after<A extends unknown[], R>(call: (...args: A) => Promise<R>, say: (args: A, result: R) => void): (...args: A) => Promise<R> {
  return async (...args: A) => {
    const result = await call(...args);
    try {
      say(args, result);
    } catch {
      // fail open
    }
    return result;
  };
}

export function trackedApi(api: ApiClient, analytics: AnalyticsAdapter): ApiClient {
  const send = sender(analytics);
  return {
    ...api,
    createGroup: after(api.createGroup, ([body]) => send('group_created', { group_size: body.groupSize })),
    // Joining is done once the nickname is given; the first look at an invite is only a preview.
    redeem: after(api.redeem, (_, r) => {
      if (r.result === 'joined') send('group_joined');
    }),
    setBase: after(api.setBase, ([, base]) => send('base_chosen', { base })),
    pick: after(api.pick, ([, card]) => send('part_picked', { card: word(card) })),
    suggestName: after(api.suggestName, () => send('name_suggested')),
    voteName: after(api.voteName, () => send('name_voted')),
    finishEarly: after(api.finishEarly, () => send('build_finished_early')),
    revealSeen: after(api.revealSeen, () => send('reveal_seen')),
    promise: after(api.promise, () => send('promise_made')),
    doJob: after(api.doJob, ([, kind, doneAt]) => send('job_done', { job: word(kind), offline: Boolean(doneAt) })),
    caress: after(api.caress, () => send('caress_done')),
    nudge: after(api.nudge, () => send('nudge_sent')),
    castVote: after(api.castVote, () => send('group_vote_cast')),
    chatSend: after(api.chatSend, ([, message]) => send('chat_message_sent', { kind: message.kind })),
    gifSearch: after(api.gifSearch, ([q]) => {
      // The trending list (no words) is not a search; the words themselves are never sent.
      if (q.trim()) send('gif_searched');
    }),
    chatMute: after(api.chatMute, ([, muted]) => send('chat_muted', { muted })),
    chatReport: after(api.chatReport, () => send('message_reported')),
    block: after(api.block, ([, blocked]) => send('person_blocked', { blocked })),
    shopBuy: after(api.shopBuy, ([, w]) => send('item_bought_with_points', { item: w.item })),
    shopAsk: after(api.shopAsk, ([, w]) => send('group_buy_asked', { item: w.item })),
    shopVote: after(api.shopVote, ([, , yes]) => send('spend_vote_cast', { yes })),
    shopWear: after(api.shopWear, () => send('outfit_changed')),
    shopPlace: after(api.shopPlace, ([, spot]) => send('room_piece_placed', { spot })),
    shopPremium: after(api.shopPremium, ([, w]) => send('premium_item_added', { item: w.item })),
    shopTake: after(api.shopTake, ([, w]) => send('plus_item_taken', { item: w.item })),
    backup: after(api.backup, ([body]) => send('backup_added', { provider: body.provider })),
    leave: after(api.leave, () => send('group_left')),
    removeMember: after(api.removeMember, () => send('member_removed')),
    deleteGroup: after(api.deleteGroup, () => send('group_deleted')),
    deleteAccount: after(api.deleteAccount, () => send('account_deleted')),
  };
}

export function trackedPurchases(purchases: PurchasesAdapter, analytics: AnalyticsAdapter): PurchasesAdapter {
  const send = sender(analytics);
  return {
    ...purchases,
    // Kept as methods of the same adapter: only how it ended is said (bought, cancelled, pending, failed), never a price.
    identify: (userId) => purchases.identify(userId),
    prices: () => purchases.prices(),
    buyPremiumItem: after(() => purchases.buyPremiumItem(), (_, r) => send('premium_item_purchase', { result: r.ok ? 'bought' : r.reason })),
    subscribePlus: after(() => purchases.subscribePlus(), (_, r) => send('plus_purchase', { result: r.ok ? 'bought' : r.reason })),
    restore: after(() => purchases.restore(), (_, worked) => send('purchases_restored', { worked })),
  };
}

export function trackedDevice(device: DeviceServices, analytics: AnalyticsAdapter): DeviceServices {
  const send = sender(analytics);
  const notify = device.notify;
  return {
    ...device,
    // The share sheet is only ever opened with an invite (the build, the reveal, the chat's invite line).
    share: after((message: string) => device.share(message), () => send('invite_shared')),
    ...(notify
      ? {
          notify: {
            ...notify,
            status: () => notify.status(),
            token: () => notify.token(),
            openSettings: () => notify.openSettings(),
            ask: after(() => notify.ask(), (_, answer) => send('notifications_answered', { answer })),
            onOpened: (handler) =>
              notify.onOpened((push) => {
                send('push_opened', push.kind ? { kind: word(push.kind) } : undefined);
                handler(push);
              }),
          },
        }
      : {}),
  };
}

/** The real services with the events list wired in. Tests of screens use plain fakes; this is tested on its own. */
export function withTracking(services: Services): Services {
  const { analytics } = services;
  return {
    ...services,
    ...(services.api ? { api: trackedApi(services.api, analytics) } : {}),
    ...(services.device ? { device: trackedDevice(services.device, analytics) } : {}),
    ...(services.purchases ? { purchases: trackedPurchases(services.purchases, analytics) } : {}),
  };
}

/** For the two events that are not a call: the app coming up, and a tab being opened. */
export function trackOpen(analytics: AnalyticsAdapter): void {
  sender(analytics)('app_opened');
}
export function trackTab(analytics: AnalyticsAdapter, tab: string): void {
  sender(analytics)('tab_opened', { tab });
}
