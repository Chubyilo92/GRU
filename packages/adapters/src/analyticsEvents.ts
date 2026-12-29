/**
 * The PostHog events list (M6b). **This is the whole list**: an event or a property that is not here is dropped by the
 * analytics adapter before it leaves the phone (analytics.ts, next to this file), so nothing can be tracked by
 * accident. Never any chat content, name, nickname, search word, code or id of a person or a group.
 *
 * A property is one of three kinds, and nothing else can be sent:
 *   'word'   a short fixed word the app itself chose (a tab, a job, an item of the catalogue), never text a person typed
 *   'number' a count
 *   'yesno'  true or false
 * The same list, in plain words for the owner, is docs/ANALYTICS-EVENTS.md (a test keeps the two the same).
 */
export type AnalyticsPropertyKind = 'word' | 'number' | 'yesno';

export const ANALYTICS_EVENTS = {
  // Opening the app and moving around
  app_opened: {},
  tab_opened: { tab: 'word' },
  // Starting: making or joining a group, and building him
  group_created: { group_size: 'number' },
  group_joined: {},
  base_chosen: { base: 'word' },
  part_picked: { card: 'word' },
  name_suggested: {},
  name_voted: {},
  build_finished_early: {},
  reveal_seen: {},
  promise_made: {},
  invite_shared: {},
  // The daily loop
  job_done: { job: 'word', offline: 'yesno' },
  caress_done: {},
  nudge_sent: {},
  group_vote_cast: {},
  // Chat (what kind of message, never what it says)
  chat_message_sent: { kind: 'word' },
  gif_searched: {},
  chat_muted: { muted: 'yesno' },
  message_reported: {},
  person_blocked: { blocked: 'yesno' },
  // Shop, wardrobe and room
  item_bought_with_points: { item: 'word' },
  group_buy_asked: { item: 'word' },
  spend_vote_cast: { yes: 'yesno' },
  outfit_changed: {},
  room_piece_placed: { spot: 'word' },
  // Money
  premium_item_purchase: { result: 'word' },
  plus_purchase: { result: 'word' },
  premium_item_added: { item: 'word' },
  plus_item_taken: { item: 'word' },
  purchases_restored: { worked: 'yesno' },
  // Notifications
  notifications_answered: { answer: 'word' },
  push_opened: { kind: 'word' },
  // Account and leaving
  backup_added: { provider: 'word' },
  group_left: {},
  member_removed: {},
  group_deleted: {},
  account_deleted: {},
  // Test builds only: the "Send test event" button on Me
  m0_test_event: { source: 'word' },
} as const satisfies Record<string, Record<string, AnalyticsPropertyKind>>;

export type AnalyticsEventName = keyof typeof ANALYTICS_EVENTS;

/** A 'word': lower-case letters, digits, dash and underscore, at most 40. Text a person typed never fits by design of the list. */
export const ANALYTICS_WORD = /^[a-z0-9][a-z0-9_-]{0,39}$/;
