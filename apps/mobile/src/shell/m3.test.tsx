import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { createFakeAgeSignals, createFakeAnalytics, createFakeCrash, createFakeIdentity, createMemoryStore } from '@grumani/adapters';
import { ApiRequestError, type ApiClient, type BuildView, type InvitePreview, type Me } from '@grumani/api';
import { CARD_IDS, cardOptions, lookFromPicks, PLAIN_LOOK, type CardId } from '@grumani/config';
import { allowanceAt, nameWinner } from '@grumani/core';
import { forgetBuilds } from '../features/build';
import { ServicesProvider, type Services } from '../shared/services';
import { AppFlow, AGE_CONFIRMED_KEY } from './AppFlow';
import { TabShell } from './TabShell';

/**
 * M3 on the phone side with a fake server that follows the same rules (packages/core): create, who is he, pick parts,
 * the group type card, name him, invite, the live board, Finish early, the reveal, the promise, a link opened on the
 * phone, and "All parts are taken".
 */
type Fake = ReturnType<typeof fakeServer>;

function fakeServer(opts: { allTakenBy?: string; groupSize?: number } = {}) {
  const now = '2026-12-17T10:00:00.000Z';
  const picks = new Map<CardId, { by: string; option: string }>();
  if (opts.allTakenBy) for (const c of CARD_IDS) picks.set(c, { by: 'u2', option: cardOptions(c, 'm')[0]! });
  const names: { id: string; name: string; votes: number; mine: boolean; createdAt: string }[] = [];
  const state = { base: null as BuildView['base'], born: false, typeAsked: false, done: false, revealSeen: false, promised: false, myVote: null as string | null };
  const groupSize = opts.groupSize ?? 5;

  const view = (): BuildView => {
    const mine = [...picks.values()].filter((p) => p.by === 'u1').length;
    const pickObj: Partial<Record<CardId, string>> = {};
    for (const [c, p] of picks) pickObj[c] = p.option;
    return {
      groupId: 'g1',
      groupName: 'The Lads',
      state: state.born ? 'born' : 'building',
      isCreator: !opts.allTakenBy,
      base: state.base,
      groupSize,
      endsAt: '2026-12-17T18:00:00.000Z',
      serverTime: now,
      inviteCode: 'ABCDEFGH',
      inviteLink: 'https://grumani.app/i/ABCDEFGH',
      allowance: allowanceAt(groupSize, 0),
      myPicks: mine,
      myDone: state.done,
      pickedCount: picks.size,
      cards: CARD_IDS.map((card) => {
        const p = picks.get(card);
        return { card, pickedBy: p ? { userId: p.by, nickname: p.by === 'u1' ? 'Mark' : 'Sara', isMe: p.by === 'u1' } : null, myOption: p && p.by === 'u1' ? p.option : null };
      }),
      members: [
        { userId: 'u1', nickname: 'Mark', initial: 'M', isMe: true, isCreator: true, done: state.done },
        { userId: 'u2', nickname: 'Sara', initial: 'S', isMe: false, isCreator: false, done: true },
      ],
      waitingFor: [],
      recent: [...picks.entries()].slice(-1).map(([card, p]) => ({ nickname: p.by === 'u1' ? 'Mark' : 'Sara', card })),
      canFinishEarly: !opts.allTakenBy && state.done,
      groupTypeAsked: state.typeAsked,
      names: names.map(({ id, name, votes, mine: m }) => ({ id, name, votes, mine: m })),
      myVote: state.myVote,
      name: nameWinner(names),
      birth: state.born
        ? { bornAt: now, look: lookFromPicks(state.base ?? 'm', pickObj, PLAIN_LOOK.m), filled: [{ card: 'shoes', option: 'Boots' }], revealSeen: state.revealSeen, promised: state.promised }
        : null,
    };
  };

  let me: Me = { userId: 'u1', nickname: 'Mark', backupProvider: null, groups: [], notices: [], maxGroups: 10 };
  const api = {
    me: jest.fn(async () => me),
    createGroup: jest.fn(async () => {
      me = { ...me, groups: [{ id: 'g1', name: 'The Lads', state: 'building', role: 'creator', memberCount: 1, maxMembers: 12 }] };
      return { id: 'g1', name: 'The Lads', state: 'building', role: 'creator', memberCount: 1, maxMembers: 12, inviteCode: 'ABCDEFGH', inviteLink: 'https://grumani.app/i/ABCDEFGH', timezone: 'Europe/London', timezoneChanged: false, groupSize, members: [] };
    }),
    build: jest.fn(async () => view()),
    setBase: jest.fn(async (_g: string, base: BuildView['base']) => {
      state.base = base;
      return view();
    }),
    pick: jest.fn(async (_g: string, card: CardId, option: string) => {
      const p = picks.get(card);
      if (p && p.by !== 'u1') throw new ApiRequestError('Just taken by Sara', 409, 'taken');
      picks.set(card, { by: 'u1', option });
      return view();
    }),
    buildDone: jest.fn(async () => {
      state.done = true;
      return view();
    }),
    setGroupType: jest.fn(async () => {
      state.typeAsked = true;
      return view();
    }),
    suggestName: jest.fn(async (_g: string, name: string) => {
      names.push({ id: String(names.length + 1), name, votes: 0, mine: true, createdAt: now });
      return view();
    }),
    voteName: jest.fn(async (_g: string, id: string) => {
      state.myVote = id;
      const n = names.find((x) => x.id === id);
      if (n) n.votes += 1;
      return view();
    }),
    finishEarly: jest.fn(async () => {
      state.born = true;
      return view();
    }),
    revealSeen: jest.fn(async () => {
      state.revealSeen = true;
      return view();
    }),
    promise: jest.fn(async () => {
      state.promised = true;
      return view();
    }),
    redeem: jest.fn(async () => ({ result: 'preview', groupId: 'g1', groupName: 'The Lads', memberCount: 1, maxMembers: 12 })),
    invite: jest.fn(async (): Promise<InvitePreview> => ({ result: 'open', groupName: 'The Lads', creatorNickname: 'Sara', base: 'm', name: 'Sam', pickedCount: 4, groupSize: 5, memberCount: 2, endsAt: '2026-12-17T17:12:00.000Z', serverTime: now })),
    noticeSeen: jest.fn(async () => ({ ok: true })),
    group: jest.fn(),
    state,
    picks,
  };
  return api;
}

async function renderApp(api: Fake, options: { confirmed?: boolean; links?: string[] } = {}) {
  forgetBuilds();
  const store = createMemoryStore(options.confirmed ? { [AGE_CONFIRMED_KEY]: '2026-12-15', 'build:notifications-asked': '1' } : { 'build:notifications-asked': '1' });
  const shared: string[] = [];
  const copied: string[] = [];
  let linkHandler: ((code: string) => void) | null = null;
  const services: Services = {
    analytics: createFakeAnalytics(),
    crash: createFakeCrash(),
    store,
    api: api as unknown as ApiClient,
    identity: createFakeIdentity(),
    ageSignals: createFakeAgeSignals(null),
    device: {
      timezone: () => 'Europe/London',
      share: async (m) => void shared.push(m),
      appVersion: '1.2.3',
      copy: async (t) => void copied.push(t),
      buzz: () => {},
      askNotifications: async () => {},
      onInviteLink: (h) => {
        linkHandler = h;
        return () => {};
      },
    },
  };
  await render(
    <ServicesProvider services={services}>
      <AppFlow tabs={<TabShell />} />
    </ServicesProvider>,
  );
  return { shared, copied, openLink: (code: string) => act(async () => linkHandler?.(code)) };
}

describe('Flow 2: the creator builds first, then invites', () => {
  it('create, Who is he, pick parts, the group type card, name him, invite, the board, Finish early, the reveal', async () => {
    const api = fakeServer();
    const { shared, copied } = await renderApp(api);
    await fireEvent.press(await screen.findByTestId('start-new'));
    await fireEvent.changeText(screen.getByTestId('create-nickname'), 'Mark');
    await fireEvent.press(screen.getByTestId('create-next'));

    // 3 · Who is he?
    expect(await screen.findByTestId('build-who')).toBeTruthy();
    // Nothing gendered before the choice, and nothing preselected (owner, 17 Dec).
    expect(screen.getByText('Who is your Grumani?')).toBeTruthy();
    expect(screen.queryByText(/\b(he|his|him|she|her)\b/)).toBeNull();
    expect(screen.getByTestId('who-next').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByTestId('who-f'));
    await fireEvent.press(screen.getByTestId('who-next'));
    await waitFor(() => expect(api.setBase).toHaveBeenCalledWith('g1', 'f'));

    // 4 · Pick your parts: 5 people, the creator takes up to 3.
    expect(await screen.findByTestId('build-parts')).toBeTruthy();
    expect(screen.getByText('You can add up to 3 parts. 0 chosen.')).toBeTruthy();
    expect(screen.getByTestId('parts-done').props.accessibilityState.disabled).toBe(true);
    for (const card of CARD_IDS) expect(screen.getByTestId(`part-${card}`)).toBeTruthy();

    // 5 · Options: "Pick her hair", only you see this, choose.
    for (const card of ['hair', 'face', 'shoes'] as const) {
      await fireEvent.press(screen.getByTestId(`part-${card}`));
      expect(await screen.findByTestId('build-option')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('option-1'));
      await fireEvent.press(screen.getByTestId('option-choose'));
      await waitFor(() => expect(screen.queryByTestId('build-option')).toBeNull());
    }
    expect(api.pick).toHaveBeenCalledWith('g1', 'hair', cardOptions('hair', 'f')[1]);
    expect(screen.getByText('You can add up to 3 parts. 3 chosen.')).toBeTruthy();

    // 5b · once all of the creator's parts are chosen.
    expect(await screen.findByTestId('group-type-sheet')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('type-family'));
    await waitFor(() => expect(api.setGroupType).toHaveBeenCalledWith('g1', 'family', undefined));

    await fireEvent.press(screen.getByTestId('parts-done'));

    // 6 · Name her.
    expect(await screen.findByText('What should we call her?')).toBeTruthy();
    expect(screen.getByText("If nobody names her, she's Sam.")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('name-input'), 'Gina');
    await fireEvent.press(screen.getByTestId('name-suggest'));

    // 7 · Invite your group.
    expect(await screen.findByTestId('build-invite')).toBeTruthy();
    expect(screen.getByText('Gina is being built. 8h 00m left.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('invite-share'));
    expect(shared).toEqual(['Help us build a human. The Lads has 8h 00m left. https://grumani.app/i/ABCDEFGH']);
    await fireEvent.press(screen.getByTestId('invite-copy'));
    expect(copied).toEqual(['https://grumani.app/i/ABCDEFGH']);
    await fireEvent.press(screen.getByTestId('invite-continue'));

    // 8 · Live board.
    expect(await screen.findByTestId('build-board')).toBeTruthy();
    expect(screen.getByText('Gina is being built')).toBeTruthy();
    expect(screen.getByText('3 of 12 parts picked')).toBeTruthy();
    expect(screen.getByText('✓ Hair')).toBeTruthy();
    expect(screen.getByText('Extra')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('board-finish'));
    expect(screen.getByText('Finish now? Unpicked parts are randomised.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('finish-confirm'));

    // 9 · The reveal, forward only.
    expect(await screen.findByTestId('reveal-1')).toBeTruthy();
    expect(screen.getByText('This is Gina. This is what you built together.')).toBeTruthy();
    expect(screen.getByText('Nobody picked her shoes, so she got Boots.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('reveal-1'));
    expect(screen.getByText("…but she's born at rock bottom.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('reveal-2'));
    expect(screen.getByText('Now can your group get Gina back on track?')).toBeTruthy();
    expect(screen.queryByTestId('page-back')).toBeNull();
    await fireEvent.press(screen.getByTestId('reveal-meet'));

    // 10 · The promise: no skip, no back.
    expect(await screen.findByTestId('promise')).toBeTruthy();
    expect(screen.getByText('Gina is a symbol of our friendship.')).toBeTruthy();
    expect(screen.getByText('I promise to take care of her to the best of my abilities.')).toBeTruthy();
    expect(screen.queryByTestId('page-back')).toBeNull();
    expect(screen.queryByText('Skip')).toBeNull();
    await waitFor(() => expect(api.revealSeen).toHaveBeenCalled());
  });
});

describe('the group type card on Done', () => {
  it('Done with fewer parts than allowed shows the card once; Skip goes straight on to naming', async () => {
    const api = fakeServer();
    api.state.base = 'm';
    api.picks.set('hair', { by: 'u1', option: 'Afro' });
    api.me.mockResolvedValue({ userId: 'u1', nickname: 'Mark', backupProvider: null, groups: [{ id: 'g1', name: 'The Lads', state: 'building', role: 'creator', memberCount: 1, maxMembers: 12 }], notices: [], maxGroups: 10 });
    await renderApp(api, { confirmed: true });
    await fireEvent.press(await screen.findByTestId('home-open-group'));
    await fireEvent.press(await screen.findByTestId('parts-done'));
    expect(await screen.findByTestId('group-type-sheet')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('type-skip'));
    expect(await screen.findByTestId('build-name')).toBeTruthy();
    expect(screen.queryByTestId('group-type-sheet')).toBeNull();
    expect(api.buildDone).toHaveBeenCalledTimes(1);
  });
});

describe('Flow 4: invited, in the app', () => {
  it('a grumani.app/i/ link opens the invite page; the nickname comes next', async () => {
    const api = fakeServer();
    const { openLink } = await renderApp(api, { confirmed: true });
    await screen.findByTestId('tab-home');
    await openLink('ABCDEFGH');
    expect(await screen.findByTestId('invited-open')).toBeTruthy();
    expect(screen.getByText('Sara invited you to build a Grumani')).toBeTruthy();
    expect(screen.getByText('4 of 12 parts picked · 7h 12m left')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('invited-build'));
    expect(await screen.findByText("What's your nickname?")).toBeTruthy();
  });

  it('every card already taken: "All parts are taken", then straight to naming (no base chosen yet: they)', async () => {
    const api = fakeServer({ allTakenBy: 'u2' });
    api.me.mockResolvedValue({ userId: 'u1', nickname: 'Jon', backupProvider: null, groups: [{ id: 'g1', name: 'The Lads', state: 'building', role: 'member', memberCount: 2, maxMembers: 12 }], notices: [], maxGroups: 10 });
    await renderApp(api, { confirmed: true });
    await fireEvent.press(await screen.findByTestId('home-open-group'));
    expect(await screen.findByTestId('build-all-taken')).toBeTruthy();
    expect(screen.getByText('All parts are taken')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('all-taken-name'));
    expect(await screen.findByText('What should we call them?')).toBeTruthy();
  });
});

describe('the promise ring', () => {
  it('letting go early empties it; holding about 2 seconds makes the promise', async () => {
    jest.useFakeTimers();
    try {
      const api = fakeServer();
      api.state.born = true;
      api.state.revealSeen = true;
      api.picks.set('hair', { by: 'u1', option: 'Afro' });
      api.me.mockResolvedValue({ userId: 'u1', nickname: 'Mark', backupProvider: null, groups: [{ id: 'g1', name: 'The Lads', state: 'born', role: 'creator', memberCount: 2, maxMembers: 12, mascotName: 'Sam', pendingReveal: true }], notices: [], maxGroups: 10 });
      await renderApp(api, { confirmed: true });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(500);
      });
      // The born, unpromised group opens the promise before Home (01 section 3b.12) — here through the build entry.
      await act(async () => {
        await jest.advanceTimersByTimeAsync(500);
      });
      const hold = await screen.findByTestId('promise-hold');
      fireEvent(hold, 'pressIn');
      await act(async () => {
        await jest.advanceTimersByTimeAsync(800);
      });
      expect(screen.getByText('Keep holding')).toBeTruthy();
      fireEvent(hold, 'pressOut');
      expect(api.promise).not.toHaveBeenCalled();
      fireEvent(hold, 'pressIn');
      await act(async () => {
        await jest.advanceTimersByTimeAsync(2200);
      });
      expect(api.promise).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Promised.')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});
