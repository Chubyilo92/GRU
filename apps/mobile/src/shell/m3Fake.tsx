import { act, render } from '@testing-library/react-native';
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
export type Fake = ReturnType<typeof fakeServer>;

export function fakeServer(opts: { allTakenBy?: string; groupSize?: number } = {}) {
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
      if (state.born) throw new ApiRequestError('Your Grumani has already been born.', 409, 'born');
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

export async function renderApp(api: Fake, options: { confirmed?: boolean; links?: string[] } = {}) {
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

