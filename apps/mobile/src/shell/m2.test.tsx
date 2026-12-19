import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { createFakeAgeSignals, createFakeAnalytics, createFakeCrash, createFakeIdentity, createMemoryStore } from '@grumani/adapters';
import type { ApiClient, GroupDetail, Me, RedeemResponse } from '@grumani/api';
import { ServicesProvider, type Services } from '../shared/services';
import { AppFlow, AGE_CONFIRMED_KEY } from './AppFlow';
import { TabShell } from './TabShell';

/**
 * M2 screens end to end on the phone side, with a fake server: the start screen, creating a group, joining with a
 * code, every refusal, the group sheet's actions, notices, Settings (back up, delete account) and the age signal.
 */
const group = (over: Partial<GroupDetail> = {}): GroupDetail => ({
  id: 'g1',
  name: 'The Lads',
  state: 'building',
  role: 'creator',
  memberCount: 2,
  maxMembers: 12,
  inviteCode: 'ABCDEFGH',
  inviteLink: 'https://grumani.app/i/ABCDEFGH',
  timezone: 'Europe/London',
  timezoneChanged: false,
  groupSize: 5,
  members: [
    { userId: 'u1', nickname: 'Mark', initial: 'M', role: 'creator', state: 'installed', isMe: true },
    { userId: 'u2', nickname: 'Jon', initial: 'J', role: 'member', state: 'away', isMe: false },
  ],
  ...over,
});

function fakeApi(over: Partial<Record<keyof ApiClient, jest.Mock>> = {}) {
  let me: Me = { userId: 'u1', nickname: null, backupProvider: null, groups: [], notices: [], maxGroups: 10 };
  const api = {
    call: jest.fn(),
    health: jest.fn(),
    me: jest.fn(async () => me),
    createGroup: jest.fn(async () => {
      const g = group({ members: [group().members[0]!], memberCount: 1 });
      me = { ...me, nickname: 'Mark', groups: [{ id: g.id, name: g.name, state: g.state, role: 'creator', memberCount: 1, maxMembers: 12 }] };
      return g;
    }),
    group: jest.fn(async () => group()),
    redeem: jest.fn(async (): Promise<RedeemResponse> => ({ result: 'invalid' })),
    leave: jest.fn(async () => ({ ok: true as const, newCreatorNickname: null })),
    removeMember: jest.fn(async () => ({ ok: true as const })),
    resetInvite: jest.fn(async () => group({ inviteCode: 'NEWCODE2', inviteLink: 'https://grumani.app/i/NEWCODE2' })),
    rename: jest.fn(async () => group()),
    setTimezone: jest.fn(async () => group()),
    deleteGroup: jest.fn(async () => ({ ok: true as const })),
    noticeSeen: jest.fn(async () => ({ ok: true as const })),
    backup: jest.fn(async () => ({ ...me, backupProvider: 'apple' as const })),
    mergeTicket: jest.fn(async () => ({ ticket: 't' })),
    merge: jest.fn(async () => ({ kept: [], leftOut: [] })),
    deleteAccount: jest.fn(async () => ({ ok: true as const })),
    ...over,
    setMe(next: Partial<Me>) {
      me = { ...me, ...next };
    },
  };
  return api;
}

async function renderApp(options: { api?: ReturnType<typeof fakeApi>; confirmed?: boolean; tooYoung?: boolean; identity?: ReturnType<typeof createFakeIdentity> } = {}) {
  const api = options.api ?? fakeApi();
  const store = createMemoryStore(options.confirmed ? { [AGE_CONFIRMED_KEY]: '2026-12-15' } : {});
  const identity = options.identity ?? createFakeIdentity();
  const shared: string[] = [];
  const services: Services = {
    analytics: createFakeAnalytics(),
    crash: createFakeCrash(),
    store,
    api: api as unknown as ApiClient,
    identity,
    ageSignals: createFakeAgeSignals(options.tooYoung ? { lowerBound: 0, upperBound: 12 } : null),
    device: { timezone: () => 'Europe/Rome', share: async (m) => void shared.push(m), appVersion: '1.2.3' },
  };
  await render(
    <ServicesProvider services={services}>
      <AppFlow tabs={<TabShell />} />
    </ServicesProvider>,
  );
  return { api, store, identity, shared };
}

describe('first open: the start screen', () => {
  it('makes the invisible account at once and shows two buttons, the age line and the two links', async () => {
    const { identity } = await renderApp();
    await screen.findByTestId('start-screen');
    expect(identity.calls).toContain('start');
    expect(screen.getByText('Start a new Grumani')).toBeTruthy();
    expect(screen.getByText('I was invited')).toBeTruthy();
    expect(screen.getByText("By continuing you confirm you're 13 or older and agree to the Terms and Privacy Policy.")).toBeTruthy();
    expect(screen.getByTestId('start-room')).toBeTruthy();
  });

  it('the boy and the girl Grumani stand in the room, sized to the space above the card', async () => {
    await renderApp();
    const area = await screen.findByTestId('start-room-area');
    await act(async () => {
      area.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 420 } } });
    });
    expect(screen.getByTestId('start-sam-boy')).toBeTruthy();
    expect(screen.getByTestId('start-sam-girl')).toBeTruthy();
    expect(screen.getByTestId('start-sam-boy').props.style.height).toBe(258);
  });

  it('when the store says the person is under 13, no button is offered', async () => {
    await renderApp({ tooYoung: true });
    expect(await screen.findByTestId('start-too-young')).toBeTruthy();
    expect(screen.queryByTestId('start-new')).toBeNull();
  });

  it('once any button was tapped, the app opens on the tabs next time', async () => {
    await renderApp({ confirmed: true });
    expect(await screen.findByTestId('tab-bar')).toBeTruthy();
    expect(screen.queryByTestId('start-screen')).toBeNull();
  });
});

describe('creating a group (phone 1)', () => {
  it('"Who\'s building the Grumani?" creates the group with this phone\'s time zone and goes on to "Who is your Grumani?" (M3: building first)', async () => {
    const { api, store } = await renderApp();
    await fireEvent.press(await screen.findByTestId('start-new'));
    expect(await store.getItem(AGE_CONFIRMED_KEY)).toBeTruthy();
    expect(screen.getByText("Who's building the Grumani?")).toBeTruthy();
    expect(screen.getByPlaceholderText('e.g. The Lads, Boss Ladies')).toBeTruthy();
    expect(screen.getByTestId('size-value').props.children).toBe(5);
    expect(screen.getByTestId('size-split').props.children).toBe('2 of you add 3 parts, 3 of you add 2.');
    await fireEvent.press(screen.getByTestId('size-plus'));
    await fireEvent.press(screen.getByTestId('size-plus'));
    expect(screen.getByTestId('size-split').props.children).toBe('5 of you add 2 parts, 2 of you add 1.');
    expect(screen.getByTestId('create-next').props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(screen.getByTestId('create-nickname'), 'Mark');
    await fireEvent.changeText(screen.getByTestId('create-group-name'), 'The Lads');
    await fireEvent.press(screen.getByTestId('create-next'));
    await waitFor(() => expect(api.createGroup).toHaveBeenCalledWith({ nickname: 'Mark', groupName: 'The Lads', groupSize: 7, timezone: 'Europe/Rome' }));
    expect(await screen.findByTestId('build-who')).toBeTruthy();
    expect(screen.queryByTestId('group-sheet')).toBeNull();
  });

  it('the stepper stays between 1 and 12', async () => {
    await renderApp({ confirmed: true });
    await fireEvent.press(await screen.findByTestId('tab-me'));
    await fireEvent.press(await screen.findByTestId('me-new-grumani'));
    for (let i = 0; i < 15; i++) await fireEvent.press(screen.getByTestId('size-plus'));
    expect(screen.getByTestId('size-value').props.children).toBe(12);
    expect(screen.getByTestId('size-split').props.children).toBe('Each of you adds 1 part');
    for (let i = 0; i < 15; i++) await fireEvent.press(screen.getByTestId('size-minus'));
    expect(screen.getByTestId('size-split').props.children).toBe('You add all 12 parts');
  });
});

describe('joining with a code (phone 2)', () => {
  it('"I was invited": code, nickname, joined, then the build (never the invite first)', async () => {
    const api = fakeApi({
      redeem: jest.fn(async (body: { nickname?: string }) =>
        body.nickname ? { result: 'joined', groupId: 'g1', alreadyMember: false } : { result: 'preview', groupId: 'g1', groupName: 'The Lads', memberCount: 1, maxMembers: 12 },
      ),
    });
    await renderApp({ api });
    await fireEvent.press(await screen.findByTestId('start-invited'));
    await fireEvent.changeText(screen.getByTestId('code-input'), 'abcdefgh');
    await fireEvent.press(screen.getByTestId('code-continue'));
    expect(await screen.findByText("What's your nickname?")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('join-nickname-input'), 'Sara');
    await fireEvent.press(screen.getByTestId('join-continue'));
    await waitFor(() => expect(api.redeem).toHaveBeenLastCalledWith({ code: 'ABCDEFGH', nickname: 'Sara' }));
    expect(await screen.findByTestId('build-entry')).toBeTruthy();
    expect(screen.queryByTestId('group-sheet')).toBeNull();
  });

  it('a nickname already in the group asks for a letter', async () => {
    const api = fakeApi({
      redeem: jest.fn(async (body: { nickname?: string }) =>
        body.nickname ? { result: 'nickname_taken', nickname: 'Sara' } : { result: 'preview', groupId: 'g1', groupName: 'The Lads', memberCount: 1, maxMembers: 12 },
      ),
    });
    await renderApp({ api, confirmed: true });
    await fireEvent.press(await screen.findByTestId('tab-me'));
    await fireEvent.press(await screen.findByTestId('me-enter-code'));
    await fireEvent.changeText(screen.getByTestId('code-input'), 'ABCDEFGH');
    await fireEvent.press(screen.getByTestId('code-continue'));
    await fireEvent.changeText(await screen.findByTestId('join-nickname-input'), 'Sara');
    // The code sheet must close when the nickname page opens: on a phone a sheet left open covers the page and takes its typing.
    expect(screen.queryByTestId('enter-code-sheet')).toBeNull();
    await fireEvent.press(screen.getByTestId('join-continue'));
    expect(await screen.findByText("There's already a Sara here. Add a letter?")).toBeTruthy();
  });

  const refusals: [RedeemResponse, string][] = [
    [{ result: 'refused', reason: 'full', groupName: 'The Lads' }, 'The Lads have all 12 spots taken. Bring your friends and build your own Grumani.'],
    [{ result: 'refused', reason: 'link_changed', groupName: 'The Lads' }, 'This invite link has been changed. Ask the group for the new one.'],
    [{ result: 'refused', reason: 'group_deleted', groupName: 'The Lads' }, "This group doesn't exist any more."],
    [{ result: 'refused', reason: 'removed', groupName: null }, "You can't join this group."],
  ];
  for (const [answer, line] of refusals) {
    it(`refused (${answer.result === 'refused' ? answer.reason : ''}): says so and offers "Start your own · +200"`, async () => {
      await renderApp({ api: fakeApi({ redeem: jest.fn(async () => answer) }), confirmed: true });
      await fireEvent.press(await screen.findByTestId('tab-me'));
      await fireEvent.press(await screen.findByTestId('me-enter-code'));
      await fireEvent.changeText(screen.getByTestId('code-input'), 'ABCDEFGH');
      await fireEvent.press(screen.getByTestId('code-continue'));
      expect(await screen.findByText(line)).toBeTruthy();
      await fireEvent.press(screen.getByTestId('refused-start-own'));
      expect(await screen.findByText("Who's building the Grumani?")).toBeTruthy();
    });
  }

  it('10 groups is the drawn sheet', async () => {
    await renderApp({ api: fakeApi({ redeem: jest.fn(async () => ({ result: 'refused', reason: 'too_many_groups', groupName: 'The Lads' })) }), confirmed: true });
    await fireEvent.press(await screen.findByTestId('tab-me'));
    await fireEvent.press(await screen.findByTestId('me-enter-code'));
    await fireEvent.changeText(screen.getByTestId('code-input'), 'ABCDEFGH');
    await fireEvent.press(screen.getByTestId('code-continue'));
    expect(await screen.findByText("That's the most allowed. Leave one to join The Lads.")).toBeTruthy();
  });

  it('an unknown code and too many guesses stay on the box', async () => {
    const redeem = jest.fn(async (): Promise<RedeemResponse> => ({ result: 'refused', reason: 'not_found', groupName: null }));
    await renderApp({ api: fakeApi({ redeem }), confirmed: true });
    await fireEvent.press(await screen.findByTestId('tab-me'));
    await fireEvent.press(await screen.findByTestId('me-enter-code'));
    await fireEvent.changeText(screen.getByTestId('code-input'), 'ZZZZZZZZ');
    await fireEvent.press(screen.getByTestId('code-continue'));
    expect(await screen.findByText("We can't find that code. Check it and try again.")).toBeTruthy();
    redeem.mockImplementation(async () => ({ result: 'too_many_guesses' }));
    await fireEvent.press(screen.getByTestId('code-continue'));
    expect(await screen.findByText('Slow down a little. Try again in a minute.')).toBeTruthy();
  });
});

describe('Me: your Grumanis (owner, 19 Dec)', () => {
  it("each row shows the Grumani's name, with the group and his day underneath; one being built says so", async () => {
    const api = fakeApi();
    api.setMe({
      nickname: 'Mark',
      groups: [
        { id: 'g1', name: 'The Lads', state: 'active', role: 'creator', memberCount: 5, maxMembers: 12, mascotName: 'Gary', pendingReveal: false, samDay: 6 },
        { id: 'g2', name: 'Uni flat', state: 'active', role: 'member', memberCount: 3, maxMembers: 12, mascotName: 'Big Tony', pendingReveal: false, samDay: 0 },
        { id: 'g3', name: 'Sunday football', state: 'building', role: 'member', memberCount: 2, maxMembers: 12 },
      ],
    });
    await renderApp({ api, confirmed: true });
    await fireEvent.press(await screen.findByTestId('tab-me'));
    const titles = await screen.findAllByTestId('grumani-row-title');
    const lines = screen.getAllByTestId('grumani-row-line');
    expect(titles[0]).toHaveTextContent('Gary');
    expect(lines[0]).toHaveTextContent('The Lads · Day 6');
    expect(titles[1]).toHaveTextContent('Big Tony');
    expect(lines[1]).toHaveTextContent('Uni flat · Day 0');
    expect(titles[2]).toHaveTextContent('Being built');
    expect(lines[2]).toHaveTextContent('Sunday football · Building');
  });
});

describe('the Group sheet', () => {
  async function openGroup(api = fakeApi()) {
    api.setMe({ nickname: 'Mark', groups: [{ id: 'g1', name: 'The Lads', state: 'building', role: 'creator', memberCount: 2, maxMembers: 12 }] });
    const out = await renderApp({ api, confirmed: true });
    await fireEvent.press(await screen.findByTestId('tab-me'));
    // While being built he has no name yet: "Being built", with the group underneath (owner, 19 Dec).
    expect((await screen.findAllByTestId('grumani-row-title'))[0]).toHaveTextContent('Being built');
    expect((await screen.findAllByTestId('grumani-row-line'))[0]).toHaveTextContent('The Lads · Building');
    // The group sheet opens from the group line on Home (02 section 4); a Grumani in Me opens the Grumani itself.
    await fireEvent.press(screen.getByTestId('tab-home'));
    await fireEvent.press(await screen.findByTestId('home-group-line'));
    await screen.findByTestId('group-body');
    return out;
  }

  it('shows "You" first with Y, the creator tag, Away, "2 of 5" and the code', async () => {
    await openGroup();
    expect(screen.getByText('2 of 5')).toBeTruthy();
    expect(screen.getByText('Y')).toBeTruthy();
    expect(screen.getByTestId('group-code').props.children).toBe('ABCDEFGH');
    expect(screen.getByText('You')).toBeTruthy();
    expect(screen.getAllByText('Creator').length).toBeGreaterThan(0);
    expect(screen.getByText('Away')).toBeTruthy();
    expect(screen.getByText('London')).toBeTruthy();
  });

  it('the creator removes someone after one confirmation', async () => {
    const { api } = await openGroup();
    await fireEvent.press(screen.getByTestId('member-more-Jon'));
    expect(screen.getByText("Jon leaves the group, the chat and the rota. They won't be able to rejoin with the invite link.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('remove-confirm'));
    await waitFor(() => expect(api.removeMember).toHaveBeenCalledWith('g1', 'u2'));
  });

  it('reset invite link shares the new link', async () => {
    const { api, shared } = await openGroup();
    await fireEvent.press(screen.getByTestId('group-reset'));
    await fireEvent.press(screen.getByTestId('reset-confirm'));
    await waitFor(() => expect(api.resetInvite).toHaveBeenCalledWith('g1'));
    await waitFor(() => expect(shared).toEqual(['Help us build a human. Get Grumani, tap "I was invited" and type the code NEWCODE2. https://grumani.app/i/NEWCODE2']));
  });

  it('the time zone changes once to this phone\'s time zone; delete needs the name typed', async () => {
    const { api } = await openGroup();
    await fireEvent.press(screen.getByTestId('group-timezone'));
    await fireEvent.press(screen.getByTestId('timezone-confirm'));
    await waitFor(() => expect(api.setTimezone).toHaveBeenCalledWith('g1', 'Europe/Rome'));
    await fireEvent.press(screen.getByTestId('group-delete'));
    expect(screen.getByTestId('delete-group-confirm').props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(screen.getByTestId('delete-group-input'), 'the lads');
    await fireEvent.press(screen.getByTestId('delete-group-confirm'));
    await waitFor(() => expect(api.deleteGroup).toHaveBeenCalledWith('g1', 'the lads'));
  });

  it('a member sees "Creator only" and no remove or delete', async () => {
    const api = fakeApi({ group: jest.fn(async () => group({ role: 'member', members: [{ ...group().members[0]!, role: 'member' }, { ...group().members[1]!, role: 'creator' }] })) });
    await openGroup(api);
    expect(screen.getByText('Creator only')).toBeTruthy();
    expect(screen.queryByTestId('member-more-Jon')).toBeNull();
    expect(screen.queryByTestId('group-delete')).toBeNull();
  });

  it('the creator leaving is told who inherits', async () => {
    const api = fakeApi({ group: jest.fn(async () => group({ members: [group().members[0]!, { ...group().members[1]!, state: 'installed' }] })) });
    await openGroup(api);
    await fireEvent.press(screen.getByTestId('group-leave'));
    expect(screen.getByText('Leaving passes the group to Jon, the longest-active member.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('leave-confirm'));
    await waitFor(() => expect(api.leave).toHaveBeenCalledWith('g1'));
  });
});

describe('notices, Home and Settings', () => {
  it('"You\'re no longer in [group]" shows once and is marked seen', async () => {
    const api = fakeApi();
    api.setMe({ notices: [{ id: 7, kind: 'no_longer_in', groupId: 'g1', groupName: 'The Lads', leftOut: [] }] });
    await renderApp({ api, confirmed: true });
    expect(await screen.findByText("You're no longer in The Lads")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('sheet-close'));
    await waitFor(() => expect(api.noticeSeen).toHaveBeenCalledWith(7));
  });

  it('Home with no Grumani says so and starts one', async () => {
    await renderApp({ confirmed: true });
    expect(await screen.findByText('No Grumani yet')).toBeTruthy();
    expect(screen.getByTestId('home-empty-room')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('home-start'));
    expect(await screen.findByText("Who's building the Grumani?")).toBeTruthy();
  });

  it('back up with Apple on iPhone, then the row says so', async () => {
    const api = fakeApi();
    const identity = createFakeIdentity({ backUp: { status: 'linked', appleAuthorizationCode: 'code' } });
    await renderApp({ api, confirmed: true, identity });
    await fireEvent.press(await screen.findByTestId('tab-me'));
    await fireEvent.press(await screen.findByTestId('me-settings'));
    expect(screen.getByText('Not yet')).toBeTruthy();
    expect(screen.getByText('Grumani 1.2.3')).toBeTruthy();
    api.setMe({ backupProvider: 'apple' });
    await fireEvent.press(screen.getByTestId('settings-backup'));
    await waitFor(() => expect(api.backup).toHaveBeenCalledWith({ provider: 'apple', appleAuthorizationCode: 'code', appleRefreshToken: undefined }));
    expect(await screen.findByText('Backed up with Apple ✓')).toBeTruthy();
  });

  it('a failed backup says so, nothing else changes', async () => {
    const identity = createFakeIdentity({ backUp: { status: 'failed' } });
    await renderApp({ confirmed: true, identity });
    await fireEvent.press(await screen.findByTestId('tab-me'));
    await fireEvent.press(await screen.findByTestId('me-settings'));
    await fireEvent.press(screen.getByTestId('settings-backup'));
    expect(await screen.findByText("We couldn't back up your account. Try again.")).toBeTruthy();
  });

  it('delete account: asks once, deletes, signs out, and the start screen comes back', async () => {
    const api = fakeApi();
    const identity = createFakeIdentity();
    const { store } = await renderApp({ api, confirmed: true, identity });
    await fireEvent.press(await screen.findByTestId('tab-me'));
    await fireEvent.press(await screen.findByTestId('me-settings'));
    await fireEvent.press(screen.getByTestId('settings-delete'));
    expect(screen.getByText("You'll fade out of every group. Your Grumanis stay with their groups.")).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByTestId('delete-confirm'));
    });
    await waitFor(() => expect(api.deleteAccount).toHaveBeenCalled());
    expect(identity.calls).toContain('signOut');
    expect(await screen.findByTestId('start-screen')).toBeTruthy();
    expect(await store.getItem(AGE_CONFIRMED_KEY)).toBeNull();
  });

  it('Community rules open as an information sheet', async () => {
    await renderApp({ confirmed: true });
    await fireEvent.press(await screen.findByTestId('tab-me'));
    await fireEvent.press(await screen.findByTestId('me-settings'));
    await fireEvent.press(screen.getByTestId('settings-community'));
    expect(await screen.findByTestId('community-rules')).toBeTruthy();
    expect(screen.getByText('Be kind to the group.')).toBeTruthy();
  });

  it('restore: signs in to the backup and merges this phone\'s fresh account', async () => {
    const api = fakeApi();
    const identity = createFakeIdentity({ signIn: 'ok' });
    await renderApp({ api, identity });
    await fireEvent.press(await screen.findByTestId('start-restore'));
    await fireEvent.press(screen.getByTestId('restore-google'));
    await waitFor(() => expect(api.merge).toHaveBeenCalledWith('t'));
    expect(identity.calls).toContain('signIn:google');
  });
});
