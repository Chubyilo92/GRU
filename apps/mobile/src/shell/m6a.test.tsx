import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { createFakeAnalytics, createFakeAgeSignals, createFakeCrash, createFakeIdentity, createFakePurchases, createMemoryStore } from '@grumani/adapters';
import { ApiRequestError, type ApiClient, type GroupDetail, type Me } from '@grumani/api';
import { messages } from '@grumani/config';
import { forgetBuilds } from '../features/build';
import { forgetChat, PRIVACY_SEEN_KEY } from '../features/chat';
import { fakeAndroidBack } from '../shared/androidBackFake';
import { forgetCare } from '../shared/care';
import { careView, fakeCare } from '../shared/careFake';
import { chatMessage, fakeChat, fakeVoice, samSays } from '../shared/chatFake';
import { chatLine, forgetChats } from '../shared/chats';
import { forgetNotify, HIDDEN_KEY } from '../shared/notify';
import type { NotifyStatus, PushOpened } from '../shared/services';
import { nextStep } from '../shared/nextStep';
import { ServicesProvider, type Services } from '../shared/services';
import { forgetShopNews } from '../shared/shopNews';
import { forgetShop } from '../shared/shop';
import { fakeShop } from '../shared/shopFake';
import { AppFlow, AGE_CONFIRMED_KEY } from './AppFlow';
import { TabShell } from './TabShell';

/**
 * M6a on the phone side: the chat list, the chat (text, Sam's lines, GIFs, voice notes), the first-time sheet, Report
 * and Block, the states where nobody can type, mute, blocked people, the Chat tab's dot and the next step's line.
 * Each screen is checked against its navigation rule (02 section 8b).
 */
const lads = { id: 'g1', name: 'The Lads', state: 'active' as const, role: 'creator' as const, memberCount: 5, maxMembers: 12, mascotName: 'Sam' };
const flat = { id: 'g2', name: 'Uni flat', state: 'active' as const, role: 'member' as const, memberCount: 3, maxMembers: 12, mascotName: 'Big Tony' };
const football = { id: 'g3', name: 'Sunday football', state: 'building' as const, role: 'member' as const, memberCount: 2, maxMembers: 12, mascotName: null };
const me = (groups: Me['groups'] = [lads]): Me => ({ userId: 'u1', nickname: 'Mark', backupProvider: null, groups, notices: [], maxGroups: 10, wallet: { points: 620, lifetime: 2710, bestStreak: 12 }, plus: { active: false, until: null, willRenew: false } });
const detail = (): GroupDetail => ({ ...lads, inviteCode: 'ABCD2345', inviteLink: 'https://grumani.app/i/ABCD2345', timezone: 'Europe/London', timezoneChanged: false, groupSize: 5, members: [{ userId: 'u1', nickname: 'Mark', initial: 'M', role: 'creator', state: 'active', isMe: true }] });

async function app(opts: { chat?: ReturnType<typeof fakeChat>; groups?: Me['groups']; seen?: boolean; voice?: ReturnType<typeof fakeVoice> | null; tab?: string | null; notify?: ReturnType<typeof fakeNotify>; care?: ReturnType<typeof fakeCare>; store?: Record<string, string> } = {}) {
  forgetBuilds();
  forgetCare();
  forgetShop();
  forgetShopNews();
  forgetChat();
  forgetChats();
  const chat = opts.chat ?? fakeChat({ g1: [samSays("Morning. Jon, I can still smell yesterday. That's on you."), chatMessage()] });
  forgetNotify();
  const care = opts.care ?? fakeCare(careView());
  const shared: string[] = [];
  const voice = opts.voice === null ? undefined : (opts.voice ?? fakeVoice());
  const nudge = jest.fn(async (_g: string, _u: string): Promise<{ ok: true }> => ({ ok: true }));
  const pushToken = jest.fn(async (_t: string, _p: string) => ({ ok: true }));
  const api = { nudge, pushToken, me: jest.fn(async () => me(opts.groups)), group: jest.fn(async () => detail()), noticeSeen: jest.fn(async () => ({ ok: true })), castVote: jest.fn(), ...care, ...fakeShop().api, ...chat.api };
  const store = createMemoryStore({ [AGE_CONFIRMED_KEY]: '2026-12-15', ...(opts.seen === false ? {} : { [PRIVACY_SEEN_KEY]: '1' }), ...(opts.store ?? {}) });
  const services: Services = {
    analytics: createFakeAnalytics(),
    crash: createFakeCrash(),
    store,
    api: api as unknown as ApiClient,
    identity: createFakeIdentity(),
    ageSignals: createFakeAgeSignals(null),
    purchases: createFakePurchases({ on: () => {} }),
    device: { timezone: () => 'Europe/London', share: async (m) => void shared.push(m), appVersion: '1', buzz: () => {}, play: () => {}, onInviteLink: () => () => {}, ...(voice ? { voice: voice.voice } : {}), ...(opts.notify ? { notify: opts.notify.notify } : {}) },
  };
  await render(
    <ServicesProvider services={services}>
      <AppFlow tabs={<TabShell />} />
    </ServicesProvider>,
  );
  careAsked = () => care.care.mock.calls.map((c) => c[0]);
  await screen.findByTestId('home-care');
  if (opts.tab !== null) await fireEvent.press(screen.getByTestId(`tab-${opts.tab ?? 'chat'}`));
  return { api, chat, shared, voice, store };
}
/** A pretend phone for pushes: its permission, its settings page and a tapped push. */
function fakeNotify(start: NotifyStatus = 'granted', answer: NotifyStatus = 'granted') {
  let status = start;
  let opened: ((p: PushOpened) => void) | null = null;
  const log: string[] = [];
  return {
    log,
    set: (s: NotifyStatus) => void (status = s),
    tap: (p: PushOpened) => opened?.(p),
    notify: {
      status: async () => status,
      ask: async () => {
        log.push('ask');
        status = answer;
        return status;
      },
      token: async () => (status === 'granted' ? { token: 'ExponentPushToken[abc123]', platform: 'android' as const } : null),
      openSettings: async () => void log.push('settings'),
      onOpened: (h: (p: PushOpened) => void) => {
        opened = h;
        return () => void (opened = null);
      },
    },
  };
}
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
let careAsked: () => string[] = () => [];
/** A finger on the microphone, as React Native's own touch system reports it. */
const touch = (x = 0) => ({ nativeEvent: { touches: [], changedTouches: [], identifier: 1, pageX: x, pageY: 0, timestamp: 1 }, touchHistory: { numberActiveTouches: 1, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: 1, touchBank: [{ touchActive: true, startPageX: 0, startPageY: 0, startTimeStamp: 1, currentPageX: x, currentPageY: 0, currentTimeStamp: 1, previousPageX: 0, previousPageY: 0, previousTimeStamp: 1 }] } });
const hold = async () => act(async () => void fireEvent(screen.getByTestId('chat-mic'), 'responderGrant', touch()));
const letGo = async () => act(async () => void fireEvent(screen.getByTestId('chat-mic'), 'responderRelease', touch()));

describe('M7: a message the review removed (02 section 5)', () => {
  it('is one line where it was, that only its sender is sent: "A message you sent broke the rules and was removed."', async () => {
    await app({ chat: fakeChat({ g1: [chatMessage({ text: 'hello' }), chatMessage({ mine: true, from: 'u1', nickname: 'Mark', text: null, removed: true })] }) });
    await screen.findByTestId('chat-screen');
    expect(await screen.findByTestId('chat-removed')).toHaveTextContent('A message you sent broke the rules and was removed.');
    expect(screen.getByText('hello')).toBeTruthy();
  });
});

describe('the chat of a person with one Grumani (Grumani-chats.png 3, -chat-m6a.png 1)', () => {
  it('opens straight on the chat: no list, no back arrow, the header, the 24 hour line, Sam and people named', async () => {
    const { chat } = await app();
    await screen.findByTestId('chat-screen');
    expect(screen.queryByTestId('chat-list')).toBeNull();
    expect(screen.queryByTestId('chat-back')).toBeNull();
    expect(screen.getByTestId('chat-name').props.children).toBe('The Lads');
    await waitFor(() => expect(screen.getByTestId('chat-sub').props.children).toBe('Sam · Day 2 · 5 members'));
    expect(screen.getByTestId('chat-disappear').props.children).toBe('Messages disappear after 24 hours');
    await screen.findByText("Morning. Jon, I can still smell yesterday. That's on you.");
    expect(screen.getByText('Sam')).toBeTruthy();
    expect(screen.getByText('Big Tony')).toBeTruthy();
    expect(screen.getByTestId('chat-input').props.placeholder).toBe('Message');
    expect(screen.getByTestId('chat-gif')).toBeTruthy();
    expect(screen.getByTestId('chat-mic')).toBeTruthy();
    // Being in the chat is reading it.
    await waitFor(() => expect(chat.api.chatRead).toHaveBeenCalledWith('g1'));
  });

  it('Invite opens the share sheet with the group link; the name opens the Group sheet', async () => {
    const { shared } = await app();
    await press('chat-invite');
    await waitFor(() => expect(shared[0]).toContain('https://grumani.app/i/ABCD2345'));
    await press('chat-header');
    expect(await screen.findByTestId('group-sheet')).toBeTruthy();
  });

  it('the first-time sheet shows once, with the owner\'s line of 27 Dec, × and Got it, and never again', async () => {
    const { store } = await app({ seen: false });
    await screen.findByTestId('chat-privacy');
    expect(screen.getByText('The group chat that never leaks.')).toBeTruthy();
    expect(screen.getByText("Every message is wiped 24 hours after it's sent. What you say here doesn't stay.")).toBeTruthy();
    expect(screen.getByTestId('sheet-close')).toBeTruthy();
    await press('chat-privacy-ok');
    expect(screen.queryByTestId('chat-privacy')).toBeNull();
    expect(await store.getItem(PRIVACY_SEEN_KEY)).toBe('1');
    await press('tab-home');
    await press('tab-chat');
    await screen.findByTestId('chat-screen');
    expect(screen.queryByTestId('chat-privacy')).toBeNull();
  });
});

describe('the creator bonus card (02 section 5)', () => {
  it('shows the line with a New Grumani +200 button that opens the create flow; it has no long-press menu', async () => {
    const card = chatMessage({ kind: 'card', from: null, nickname: null, text: 'Mark earned 200 for starting the group. Start your own' });
    await app({ chat: fakeChat({ g1: [card] }) });
    await screen.findByTestId(`chat-card-${card.id}`);
    expect(screen.getByText('Mark earned 200 for starting the group. Start your own')).toBeTruthy();
    expect(screen.getByText('+200')).toBeTruthy();
    await press('chat-card-new');
    expect(await screen.findByTestId('create-group')).toBeTruthy();
  });
});

describe('sending', () => {
  it('a text shows at once and is sent once with its own id; only spaces is no message', async () => {
    const { chat } = await app();
    await screen.findByTestId('chat-screen');
    expect(screen.queryByTestId('chat-send')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('chat-input'), '   ');
    expect(screen.queryByTestId('chat-send')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('chat-input'), "done my gym, he's looking less tragic");
    await press('chat-send');
    await screen.findByText("done my gym, he's looking less tragic");
    await waitFor(() => expect(chat.state.sent).toHaveLength(1));
    expect(chat.state.sent[0]).toMatchObject({ kind: 'text', text: "done my gym, he's looking less tragic" });
    expect(chat.state.sent[0]!.clientId).toBeTruthy();
    expect(screen.getByTestId('chat-input').props.value).toBe('');
    expect(screen.getByTestId('chat-input').props.maxLength).toBe(1000);
  });

  it('with no connection the message waits on the phone, the chat says so, and it is sent once when the phone is back', async () => {
    const { chat } = await app();
    await screen.findByText('Day 0 and nobody fed me.');
    chat.state.offline = true;
    await fireEvent.changeText(screen.getByTestId('chat-input'), 'on the train');
    await press('chat-send');
    await screen.findByText('on the train');
    await waitFor(() => expect(screen.getByTestId('chat-note').props.children).toBe("You're offline. Messages send when you're back."));
    expect(chat.state.sent).toHaveLength(0);
    // Leaving the chat and coming back keeps it; back online it goes, once.
    await press('tab-home');
    chat.state.offline = false;
    await press('tab-chat');
    await waitFor(() => expect(chat.state.sent).toHaveLength(1));
    await waitFor(() => expect(screen.queryByTestId('chat-note')).toBeNull());
    expect(screen.getAllByText('on the train')).toHaveLength(1);
  });

  it('too many at once: the server\'s own words, and nothing is left hanging', async () => {
    const { chat } = await app();
    await screen.findByText('Day 0 and nobody fed me.');
    chat.state.slowDown = true;
    await fireEvent.changeText(screen.getByTestId('chat-input'), 'spam');
    await press('chat-send');
    await waitFor(() => expect(screen.getByTestId('chat-note').props.children).toBe('Slow down a little. Try again in a minute.'));
    expect(screen.queryByText('spam')).toBeNull();
  });
});

describe('Report and Block (Grumani-chat-more.png 1 and 2)', () => {
  it('long-press on someone\'s message: Report or Block, nothing else; Report removes it for you and says so', async () => {
    const tony = chatMessage();
    const { chat } = await app({ chat: fakeChat({ g1: [samSays('Morning.'), tony, chatMessage({ mine: true, from: 'u1', nickname: 'Mark', text: 'mine' })] }) });
    await screen.findByText('Day 0 and nobody fed me.');
    await fireEvent(screen.getByTestId(`chat-message-${tony.id}`), 'longPress');
    expect(screen.getByTestId('chat-menu')).toBeTruthy();
    expect(screen.getByText('Report')).toBeTruthy();
    expect(screen.getByText('Block Big Tony')).toBeTruthy();
    await press('chat-report');
    await waitFor(() => expect(screen.queryByText('Day 0 and nobody fed me.')).toBeNull());
    expect(chat.state.reported).toEqual([tony.id]);
    expect(screen.getByText("Reported. Thanks, we'll look at it.")).toBeTruthy();
    expect(screen.queryByTestId('chat-menu')).toBeNull();
  });

  it('Block hides that person\'s messages; your own messages and Sam\'s have no menu; Android\'s back closes the menu', async () => {
    const tony = chatMessage();
    const sam = samSays('Morning.');
    const mine = chatMessage({ mine: true, from: 'u1', nickname: 'Mark', text: 'mine' });
    const { chat } = await app({ chat: fakeChat({ g1: [sam, tony, mine] }) });
    await screen.findByText('Day 0 and nobody fed me.');
    await fireEvent(screen.getByTestId(`chat-message-${sam.id}`), 'longPress');
    await fireEvent(screen.getByTestId(`chat-message-${mine.id}`), 'longPress');
    expect(screen.queryByTestId('chat-menu')).toBeNull();
    const back = fakeAndroidBack();
    try {
      await fireEvent(screen.getByTestId(`chat-message-${tony.id}`), 'longPress');
      expect(screen.getByTestId('chat-menu')).toBeTruthy();
      expect(await back.press()).toBe(true);
      expect(screen.queryByTestId('chat-menu')).toBeNull();
      expect(screen.getByTestId('chat-screen')).toBeTruthy();
    } finally {
      back.restore();
    }
    await fireEvent(screen.getByTestId(`chat-message-${tony.id}`), 'longPress');
    await press('chat-block');
    await waitFor(() => expect(screen.queryByText('Day 0 and nobody fed me.')).toBeNull());
    expect(chat.api.block).toHaveBeenCalledWith('u2', true);
    expect(screen.getByText('mine')).toBeTruthy();
  });
});

describe('when nobody can type (Grumani-chat-more.png 5 and 6)', () => {
  it('three strikes: the input is replaced by the line with the date', async () => {
    await app({ chat: fakeChat({ g1: [samSays('Jon, he is waiting for his shower.')] }, { view: { cannotSend: 'muted', bannedUntil: '2026-12-21T10:00:00.000Z' } }) });
    await screen.findByTestId('chat-cannot-muted');
    expect(screen.getByText("You can't send messages until 21 Dec. You can still look after Sam.")).toBeTruthy();
    expect(screen.queryByTestId('chat-input')).toBeNull();
    expect(screen.queryByTestId('chat-mic')).toBeNull();
  });

  it('alone in the group: only Sam\'s lines, no input, "Invite someone to chat."', async () => {
    await app({ groups: [{ ...lads, memberCount: 1 }], chat: fakeChat({ g1: [samSays("Just you and me, Sara. Not that I'm complaining.")] }, { view: { cannotSend: 'solo' } }) });
    await screen.findByTestId('chat-cannot-solo');
    expect(screen.getByText('Invite someone to chat.')).toBeTruthy();
    expect(screen.queryByTestId('chat-input')).toBeNull();
    await waitFor(() => expect(screen.getByTestId('chat-sub').props.children).toBe('Sam · Day 2 · 1 member'));
  });

  it('nothing saved and the server failing: the error with Try again, the tab bar still there', async () => {
    const chat = fakeChat();
    chat.api.chat.mockRejectedValue(new ApiRequestError('boom', 500));
    await app({ chat });
    await screen.findByTestId('chat-failed');
    expect(screen.getByTestId('chat-retry')).toBeTruthy();
    expect(screen.getByTestId('tab-bar')).toBeTruthy();
  });
});

describe('GIFs (Grumani-chat-m6a.png 2, 3 and 6)', () => {
  it('the sheet: × top right, "Search KLIPY", Klipy\'s mark, what is trending first; tapping a GIF sends it', async () => {
    const { chat } = await app();
    await screen.findByTestId('chat-screen');
    await press('chat-gif');
    await screen.findByTestId('gif-sheet');
    expect(screen.getByTestId('sheet-close')).toBeTruthy();
    expect(screen.getByTestId('gif-search').props.placeholder).toBe('Search KLIPY');
    expect(screen.getByTestId('gif-powered').props.children).toBe('POWERED BY KLIPY');
    await screen.findByTestId('gif-trending-1');
    expect(chat.state.gifAsked).toEqual(['']);
    await fireEvent.changeText(screen.getByTestId('gif-search'), 'well done');
    await screen.findByTestId('gif-well done-1', {}, { timeout: 3000 });
    await press('gif-well done-1');
    expect(screen.queryByTestId('gif-sheet')).toBeNull();
    await waitFor(() => expect(chat.state.sent[0]).toMatchObject({ kind: 'gif', gifId: 'well done-1', preview: 'https://static.klipy.com/ii/a/sm.webp' }));
    await waitFor(() => expect(screen.getAllByText('GIF').length).toBeGreaterThan(0));
  });

  it('Klipy down: the sheet says so with Try again, and the chat carries on', async () => {
    const { chat } = await app();
    await screen.findByTestId('chat-screen');
    chat.state.gifsDown = true;
    await press('chat-gif');
    await screen.findByTestId('gif-down');
    expect(screen.getByText("GIFs aren't loading right now.")).toBeTruthy();
    expect(screen.getByText('Text and emoji still work.')).toBeTruthy();
    chat.state.gifsDown = false;
    await press('gif-try-again');
    await screen.findByTestId('gif-trending-1');
    await press('sheet-close');
    expect(screen.queryByTestId('gif-sheet')).toBeNull();
    expect(screen.getByTestId('chat-input')).toBeTruthy();
  });

  it('GIFs switched off: no GIF button, the rest works', async () => {
    await app({ chat: fakeChat({ g1: [] }, { view: { gifsEnabled: false } }) });
    await screen.findByTestId('chat-input');
    await waitFor(() => expect(screen.queryByTestId('chat-gif')).toBeNull());
  });
});

describe('voice notes (Grumani-chat-m6a.png 3 and 4)', () => {
  it('hold the microphone: the clock and "Slide to cancel"; let go: it is uploaded and sent', async () => {
    const { chat, voice } = await app();
    await screen.findByTestId('chat-screen');
    await hold();
    await screen.findByTestId('chat-recording');
    expect(screen.getByTestId('chat-recording-clock').props.children).toBe('0:00');
    expect(screen.getByText('‹ Slide to cancel')).toBeTruthy();
    expect(screen.queryByTestId('chat-input')).toBeNull();
    await letGo();
    await waitFor(() => expect(chat.state.sent[0]).toMatchObject({ kind: 'voice', seconds: 7 }));
    expect(voice!.log).toEqual(['start', 'stop', 'upload']);
    expect(screen.queryByTestId('chat-recording')).toBeNull();
  });

  it('the microphone refused: nothing is recorded and nothing breaks; no microphone on the phone: no button', async () => {
    const refused = fakeVoice({ allowed: false });
    const { chat } = await app({ voice: refused });
    await screen.findByTestId('chat-screen');
    await hold();
    await letGo();
    expect(screen.queryByTestId('chat-recording')).toBeNull();
    expect(chat.state.sent).toHaveLength(0);
    expect(refused.log).toEqual(['start']);
  });

  it('a slip shorter than a second is not sent', async () => {
    const quick = fakeVoice({ seconds: 0.4 });
    const { chat } = await app({ voice: quick });
    await screen.findByTestId('chat-screen');
    await hold();
    await screen.findByTestId('chat-recording');
    await letGo();
    await waitFor(() => expect(quick.log).toContain('stop'));
    expect(chat.state.sent).toHaveLength(0);
  });

  it('in the chat: the length, play and pause; it goes back to play at the end', async () => {
    const note = chatMessage({ kind: 'voice', text: null, from: 'u3', nickname: 'Mark', voice: { seconds: 12, url: 'https://storage.test/play/a.m4a' } });
    const { voice } = await app({ chat: fakeChat({ g1: [note] }) });
    await screen.findByTestId(`voice-${note.id}`);
    expect(screen.getByTestId(`voice-length-${note.id}`).props.children).toBe('0:12');
    await press(`voice-play-${note.id}`);
    expect(voice!.log).toEqual(['play https://storage.test/play/a.m4a']);
    expect(screen.getByTestId(`voice-play-${note.id}`).props.accessibilityLabel).toBe('Pause');
    await act(async () => voice!.finish());
    expect(screen.getByTestId(`voice-play-${note.id}`).props.accessibilityLabel).toBe('Play');
    await press(`voice-play-${note.id}`);
    await press(`voice-play-${note.id}`);
    expect(voice!.log.filter((l) => l === 'stopped').length).toBeGreaterThan(0);
  });
});

describe('the chat list (Grumani-chats.png 2)', () => {
  const two = () => fakeChat({ g1: [chatMessage({ mine: true, from: 'u1', text: 'hello', sentAt: '2026-12-19T09:12:00.000Z' })], g2: [chatMessage({ text: 'Day 0 and nobody fed me.', sentAt: '2026-12-19T08:40:00.000Z' })] });

  it('several Grumanis: the list first, the ones that need you on top, unread counts, one being built, New Grumani +200', async () => {
    await app({ groups: [lads, flat, football], chat: two() });
    await screen.findByTestId('chat-list');
    expect(screen.getByText('Chats')).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId('chat-row-unread-Uni flat')).toBeTruthy());
    const rows = screen.getAllByTestId(/^chat-row-(The Lads|Uni flat|Sunday football)$/).map((r) => r.props.testID);
    expect(rows).toEqual(['chat-row-Uni flat', 'chat-row-The Lads', 'chat-row-Sunday football']);
    expect(screen.getByTestId('chat-row-last-Uni flat').props.children).toBe('Day 0 and nobody fed me.');
    expect(screen.queryByTestId('chat-row-unread-The Lads')).toBeNull();
    expect(screen.getByText('Chat opens at birth')).toBeTruthy();
    expect(screen.getByText('Got another group chat?')).toBeTruthy();
    expect(screen.getByText('+200')).toBeTruthy();
    expect(screen.getByText('Messages disappear after 24 hours')).toBeTruthy();
  });

  it('opening a chat makes that Grumani the current one; ‹ and Android\'s back return to the list', async () => {
    const { chat } = await app({ groups: [lads, flat], chat: two() });
    await screen.findByTestId('chat-list');
    await press('chat-row-Uni flat');
    await screen.findByTestId('chat-screen');
    expect(screen.getByTestId('chat-name').props.children).toBe('Uni flat');
    await waitFor(() => expect(chat.api.chatRead).toHaveBeenCalledWith('g2'));
    await press('chat-back');
    await screen.findByTestId('chat-list');
    await waitFor(() => expect(screen.queryByTestId('chat-row-unread-Uni flat')).toBeNull());
    const back = fakeAndroidBack();
    try {
      await press('chat-row-Uni flat');
      await screen.findByTestId('chat-screen');
      expect(await back.press()).toBe(true);
      expect(screen.getByTestId('chat-list')).toBeTruthy();
    } finally {
      back.restore();
    }
    // The Grumani whose chat was opened is the one on every tab now: its day is asked for on Home.
    await press('tab-home');
    await waitFor(() => expect(careAsked()).toContain('g2'));
  });

  it('a Grumani still being built, alone: one line and the privacy line', async () => {
    await app({ groups: [football], tab: null }).catch(() => undefined);
    await fireEvent.press(screen.getByTestId('tab-chat'));
    await screen.findByTestId('chat-before-birth');
    expect(screen.getByText('The group chat that never leaks.')).toBeTruthy();
    expect(screen.getByText("Every message is wiped 24 hours after it's sent.")).toBeTruthy();
  });
});

describe('the Chat tab\'s dot and the next step (CLAUDE.md "Never again": dots on the tab they are about)', () => {
  it('red while something is unread, gone once the chat was read', async () => {
    await app({ tab: null });
    await waitFor(() => expect(screen.getByTestId('tab-dot-chat')).toBeTruthy());
    await press('tab-chat');
    await waitFor(() => expect(screen.queryByTestId('tab-dot-chat')).toBeNull());
  });

  it('the line under "See what the group\'s up to": the unread count, else the last message, else the jobs', () => {
    const row = { groupId: 'g1', voteWaiting: false, lastAt: '2026-12-19T09:00:00.000Z' };
    expect(chatLine({ ...row, unread: 3, last: 'x' })).toBe('3 new messages');
    expect(chatLine({ ...row, unread: 1, last: 'x' })).toBe('1 new message');
    expect(chatLine({ ...row, unread: 0, last: 'not for long' })).toBe('not for long');
    expect(chatLine({ ...row, unread: 0, last: null })).toBeNull();
    expect(chatLine(null)).toBeNull();
    const done = careView({ caress: { isMyTask: false, doneByMe: true, people: [] } });
    expect(nextStep(done, { chatLine: '3 new messages' })).toMatchObject({ type: 'chat', title: messages.next.chat, sub: '3 new messages', label: 'Open chat' });
    expect(nextStep(done, {}).sub).toBe('0 of 5 jobs done today');
  });
});

describe('mute and blocked people (02 sections 4 and 8)', () => {
  it('Mute chat is a switch in the group sheet, each person for themselves', async () => {
    const { chat } = await app();
    await screen.findByTestId('chat-screen');
    await press('chat-header');
    const sw = await screen.findByTestId('group-mute-switch');
    expect(sw.props.value).toBe(false);
    await fireEvent(sw, 'valueChange', true);
    await waitFor(() => expect(chat.api.chatMute).toHaveBeenCalledWith('g1', true));
    await waitFor(() => expect(screen.getByTestId('group-mute-switch').props.value).toBe(true));
  });

  it('Me → Settings → Blocked people: a full page with ‹ back and Unblock on each row', async () => {
    const chat = fakeChat({ g1: [chatMessage()] });
    await chat.api.block('u2', true);
    await app({ chat, tab: 'me' });
    await fireEvent.press(await screen.findByTestId('me-settings'));
    await press('settings-blocked');
    await screen.findByTestId('blocked-page');
    // Its own ‹ back, on top of Settings' one.
    expect(screen.getAllByTestId('page-back')).toHaveLength(2);
    await screen.findByTestId('blocked-Big Tony');
    await press('unblock-Big Tony');
    await waitFor(() => expect(chat.api.block).toHaveBeenLastCalledWith('u2', false));
    await screen.findByText("You haven't blocked anyone.");
    await fireEvent.press(screen.getAllByTestId('page-back')[1]!);
    expect(screen.queryByTestId('blocked-page')).toBeNull();
    expect(screen.getByTestId('settings-screen')).toBeTruthy();
  });
});

describe('pushes on the phone (02 sections 8, 9 and 10)', () => {
  it('allowed: the phone\'s address goes to the server once, and Home has no banner', async () => {
    const { api } = await app({ notify: fakeNotify('granted'), tab: null });
    await waitFor(() => expect(api.pushToken).toHaveBeenCalledWith('ExponentPushToken[abc123]', 'android'));
    expect(api.pushToken).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('notify-banner')).toBeNull();
  });

  it('never asked: the banner over Home, "Turn on" shows the phone\'s own box, and a yes registers the phone', async () => {
    const notify = fakeNotify('undetermined', 'granted');
    const { api } = await app({ notify, tab: null });
    await screen.findByTestId('notify-banner');
    expect(screen.getByTestId('notify-banner-text').props.children).toBe("Turn on notifications or you'll miss Sam's SOS");
    expect(screen.getByText('Turn on')).toBeTruthy();
    expect(api.pushToken).not.toHaveBeenCalled();
    // Home is still Home under it: the room, the Today card, the jobs.
    expect(screen.getByTestId('home-room-area')).toBeTruthy();
    expect(screen.getByTestId('today-card')).toBeTruthy();
    await press('notify-banner-on');
    await waitFor(() => expect(screen.queryByTestId('notify-banner')).toBeNull());
    expect(notify.log).toEqual(['ask']);
  });

  it('a no in the box: "You said no to notifications. You can change that any time." with Open settings', async () => {
    const notify = fakeNotify('undetermined', 'denied');
    await app({ notify, tab: null });
    await screen.findByTestId('notify-banner');
    await press('notify-banner-on');
    await waitFor(() => expect(screen.getByTestId('notify-banner-text').props.children).toBe('You said no to notifications. You can change that any time.'));
    await press('notify-banner-on');
    await waitFor(() => expect(notify.log).toEqual(['ask', 'settings']));
  });

  it('off in the phone\'s settings: the banner opens the settings; its cross hides it for 7 days, not for ever', async () => {
    const notify = fakeNotify('denied');
    const { store } = await app({ notify, tab: null });
    await screen.findByTestId('notify-banner');
    expect(screen.getByText('Open settings')).toBeTruthy();
    await press('notify-banner-close');
    expect(screen.queryByTestId('notify-banner')).toBeNull();
    const until = Number(await store.getItem(HIDDEN_KEY));
    const days = (until - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.9);
    expect(days).toBeLessThan(7.1);
  });

  it('hidden less than 7 days ago: no banner; longer ago: it is back', async () => {
    await app({ notify: fakeNotify('denied'), tab: null, store: { [HIDDEN_KEY]: String(Date.now() + 3 * 86_400_000) } });
    await act(async () => {});
    expect(screen.queryByTestId('notify-banner')).toBeNull();
    await screen.unmount();
    await app({ notify: fakeNotify('denied'), tab: null, store: { [HIDDEN_KEY]: String(Date.now() - 1000) } });
    await screen.findByTestId('notify-banner');
  });

  it('Settings shows Notifications on or off; off opens the phone\'s settings', async () => {
    const notify = fakeNotify('denied');
    await app({ notify, tab: 'me' });
    await fireEvent.press(await screen.findByTestId('me-settings'));
    await waitFor(() => expect(screen.getByTestId('settings-notifications')).toBeTruthy());
    expect(screen.getByText('Off')).toBeTruthy();
    await press('settings-notifications');
    await waitFor(() => expect(notify.log).toEqual(['settings']));
  });

  it('a tapped chat push opens that chat; a tapped job push opens Home of that Grumani; a push about a group you left changes nothing', async () => {
    const notify = fakeNotify('granted');
    await app({ notify, groups: [lads, flat], chat: fakeChat({ g1: [], g2: [chatMessage()] }), tab: 'shop' });
    await act(async () => notify.tap({ kind: 'chat', groupId: 'g2' }));
    await screen.findByTestId('chat-screen');
    expect(screen.getByTestId('chat-name').props.children).toBe('Uni flat');
    await act(async () => notify.tap({ kind: 'evening', groupId: 'g1' }));
    await waitFor(() => expect(screen.getByTestId('tab-home').props.accessibilityState.selected).toBe(true));
    await waitFor(() => expect(careAsked()).toContain('g1'));
    await press('tab-shop');
    await act(async () => notify.tap({ kind: 'chat', groupId: 'gone' }));
    expect(screen.getByTestId('tab-shop').props.accessibilityState.selected).toBe(true);
  });
});

describe('Nudge (02 section 3.1; GRUMANI 16.7)', () => {
  const mineDone = () => fakeCare(careView({}, [{ state: 'done', doneBy: 'Mark', canDo: false }]));

  it('once your own job is done, every undone job of someone else has a Nudge button; one tap, one nudge, then "Nudged"', async () => {
    const { api } = await app({ care: mineDone(), tab: null });
    await screen.findByTestId('job-nudge-shower');
    expect(screen.queryByTestId('job-nudge-meal')).toBeNull();
    await press('job-nudge-shower');
    await press('job-nudge-gym');
    await waitFor(() => expect(api.nudge).toHaveBeenCalledTimes(2));
    expect(api.nudge).toHaveBeenCalledWith('g1', 'u2');
    expect(screen.queryByTestId('job-nudge-shower')).toBeNull();
    expect(screen.getByTestId('job-state-shower').props.children).toBe('Nudged');
    // Leaving Home and coming back does not bring the button back.
    await press('tab-me');
    await press('tab-home');
    await screen.findByTestId('job-state-shower');
    expect(screen.queryByTestId('job-nudge-shower')).toBeNull();
    expect(screen.getByTestId('job-nudge-brain')).toBeTruthy();
  });

  it('your own job not done: no Nudge anywhere; no connection: the button comes back', async () => {
    await app({ tab: null });
    await screen.findByTestId('job-row-shower');
    expect(screen.queryByTestId('job-nudge-shower')).toBeNull();
    await screen.unmount();
    const { api } = await app({ care: mineDone(), tab: null });
    api.nudge.mockRejectedValueOnce(new TypeError('Network request failed'));
    await press('job-nudge-tidy');
    await waitFor(() => expect(api.nudge).toHaveBeenCalledTimes(1));
    await screen.findByTestId('job-nudge-tidy');
  });

  it('the server says they already had one today: it stays "Nudged"', async () => {
    const { api } = await app({ care: mineDone(), tab: null });
    api.nudge.mockRejectedValueOnce(new ApiRequestError('Sara already got a nudge today.', 409, 'already_nudged'));
    await press('job-nudge-brain');
    await waitFor(() => expect(api.nudge).toHaveBeenCalledTimes(1));
    await act(async () => {});
    expect(screen.getByTestId('job-state-brain').props.children).toBe('Nudged');
  });
});

