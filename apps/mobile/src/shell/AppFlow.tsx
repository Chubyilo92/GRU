import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';
import { ageVerdict, systemClock } from '@grumani/core';
import type { Me } from '@grumani/api';
import { UpdateRequired } from './UpdateRequired';
import { CommunityRulesSheet, ContactPage, RestoreScreen, SettingsScreen, StartScreen } from '../features/identity';
import { CreateGroupScreen, EnterCodeScreen, GroupSheet, JoinNicknameScreen, NoticeSheet, RefusedScreen } from '../features/groups';
import { BoardScreen, BuildEntry, InvitedScreen, InviteScreen, NameScreen, OptionScreen, PartsScreen, PromiseScreen, RevealScreen, WhoScreen } from '../features/build';
import { GameScreen } from '../features/games';
import { PlusSheet } from '../features/shop';
import { LeaderboardSheet, WalletSheet } from '../features/economy';
import { BlockedPage, forgetChat } from '../features/chat';
import { forgetChats } from '../shared/chats';
import { MeProvider } from '../shared/me';
import { NavigationProvider, type Navigation, type Route, type ShopPlace } from '../shared/navigation';
import { useAppServices } from '../shared/services';
import { useScreenData } from '../shared/useScreenData';
import { colour } from '@grumani/ui';
import { Opening, OPENING } from './Opening';
import { SHOW_TEST_BADGE, TestBadge, useTapCounter } from './TestBadge';

/** Kept outside "screen:" so the crash-loop guard never forgets that this person confirmed they are 13 or older. */
export const AGE_CONFIRMED_KEY = 'identity:age-confirmed';

/** The Grumani this person was looking at last, on this phone. */
export const LAST_GRUMANI_KEY = 'home:last';

function isMe(raw: unknown): Me | null {
  const me = raw as Me | null;
  return me && typeof me === 'object' && Array.isArray(me.groups) && Array.isArray(me.notices) ? me : null;
}

/** Draws one route. Pages cover the screen; sheets draw their own sheet over what is below. */
function RouteView({ route }: { route: Route }) {
  switch (route.name) {
    case 'createGroup':
      return <CreateGroupScreen />;
    case 'enterCode':
      return <EnterCodeScreen variant={route.variant} />;
    case 'joinNickname':
      return <JoinNicknameScreen code={route.code} groupName={route.groupName} />;
    case 'refused':
      return <RefusedScreen reason={route.reason} groupName={route.groupName} />;
    case 'group':
      return <GroupSheet groupId={route.groupId} />;
    case 'settings':
      return <SettingsScreen />;
    case 'restore':
      return <RestoreScreen />;
    case 'communityRules':
      return null;
    case 'buildEntry':
      return <BuildEntry groupId={route.groupId} />;
    case 'buildWho':
      return <WhoScreen groupId={route.groupId} />;
    case 'buildParts':
      return <PartsScreen groupId={route.groupId} />;
    case 'buildOption':
      return <OptionScreen groupId={route.groupId} card={route.card} />;
    case 'buildName':
      return <NameScreen groupId={route.groupId} />;
    case 'buildInvite':
      return <InviteScreen groupId={route.groupId} />;
    case 'buildBoard':
      return <BoardScreen groupId={route.groupId} />;
    case 'reveal':
      return <RevealScreen groupId={route.groupId} />;
    case 'promise':
      return <PromiseScreen groupId={route.groupId} />;
    case 'invite':
      return <InvitedScreen code={route.code} />;
    case 'game':
      return <GameScreen groupId={route.groupId} kind={route.kind} />;
    case 'wallet':
      return <WalletSheet groupId={route.groupId} />;
    case 'leaderboard':
      return <LeaderboardSheet groupId={route.groupId} />;
    case 'plus':
      return <PlusSheet />;
    case 'blocked':
      return <BlockedPage />;
    case 'contact':
      return <ContactPage />;
  }
}

const SHEETS = new Set<Route['name']>(['group', 'communityRules', 'wallet', 'leaderboard', 'plus']);

/**
 * What the phone's own back (Android's back button or gesture) does on the page on top, the same as its ‹ arrow
 * (02 section 8b): the reveal and the promise are forward only, so back does nothing there; the live board and the
 * refused page go back to Home, as their arrows do; everything else closes the top page. Sheets drawn as a Modal get
 * the back press themselves first (their own Close or Cancel).
 */
export function backAction(top: Route | undefined): 'leave-app' | 'stay' | 'home' | 'close' | 'game' {
  if (!top) return 'leave-app';
  // A mini-game asks "Leave the game?" itself: the press is passed on to the game's own back handler (React runs the
  // game's effect before this one, so this handler is asked first). Day complete and the reward are forward only.
  if (top.name === 'game') return 'game';
  if (top.name === 'reveal' || top.name === 'promise') return 'stay';
  if (top.name === 'buildBoard' || top.name === 'refused') return 'home';
  return 'close';
}
const isSheet = (route: Route) => SHEETS.has(route.name) || (route.name === 'enterCode' && route.variant === 'sheet') || (route.name === 'refused' && route.reason === 'too_many_groups');

/** The signed-in app: the tabs, the pages and sheets opened over them, and the one-time notices. */
function SignedIn({ tabs, stack, setStack, onSignedOut }: { tabs: ReactNode; stack: Route[]; setStack: (fn: (s: Route[]) => Route[]) => void; onSignedOut: () => void }) {
  const { api, store, purchases } = useAppServices();
  const me = useScreenData<Me>({ key: 'account', store, fetcher: () => api.me(), validate: isMe, isEmpty: () => false });
  const refresh = me.refresh;

  // Whatever is bought on this phone belongs to the account that is signed in now (M5).
  const userId = me.data?.userId;
  useEffect(() => {
    if (userId) void purchases?.identify(userId);
  }, [purchases, userId]);

  const [homeSignal, setHomeSignal] = useState(0);
  const [shopSignal, setShopSignal] = useState(0);
  const [chatSignal, setChatSignal] = useState(0);
  const shopPlace = useRef<ShopPlace | null>(null);
  // The app always opens on the Grumani this person was looking at last (owner, 24 Dec; CLAUDE.md "Never again").
  // Undefined while the phone looks it up: nothing is shown before that, so no other Grumani flashes by.
  const [homeGroupId, setShown] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    store
      .getItem(LAST_GRUMANI_KEY)
      .catch(() => null)
      .then((id) => alive && setShown((now) => (now === undefined ? id : now)));
    return () => {
      alive = false;
    };
  }, [store]);
  const setHomeGroupId = useCallback(
    (id: string) => {
      setShown(id);
      store.setItem(LAST_GRUMANI_KEY, id).catch(() => {});
    },
    [store],
  );
  const nav: Navigation = useMemo(
    () => ({
      home: (groupId?: string) => {
        setStack(() => []);
        if (groupId) setHomeGroupId(groupId);
        setHomeSignal((n) => n + 1);
      },
      homeSignal,
      homeGroupId,
      choose: setHomeGroupId,
      shop: (place?: ShopPlace) => {
        shopPlace.current = place ?? null;
        setStack(() => []);
        setShopSignal((n) => n + 1);
      },
      shopSignal,
      chat: () => {
        setStack(() => []);
        setChatSignal((n) => n + 1);
      },
      chatSignal,
      takeShopPlace: () => {
        const place = shopPlace.current;
        shopPlace.current = null;
        return place;
      },
      // The same screen twice in a row is never opened (a double tap that slips past a button's own guard, or two
      // copies of Home under each other, opened two games; found by the break-it journey).
      open: (route) =>
        setStack((s) => {
          const top = s[s.length - 1];
          return top && JSON.stringify(top) === JSON.stringify(route) ? s : [...s, route];
        }),
      replace: (route) => setStack((s) => [...s.slice(0, -1), route]),
      back: () => setStack((s) => s.slice(0, -1)),
      reset: (route) => setStack(() => (route ? [route] : [])),
      refreshMe: refresh,
      signedOut: onSignedOut,
    }),
    [setStack, refresh, onSignedOut, homeSignal, homeGroupId, setHomeGroupId, shopSignal, chatSignal],
  );

  const top = stack[stack.length - 1];
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const what = backAction(top);
      if (what === 'leave-app' || what === 'game') return false;
      if (what === 'home') nav.reset();
      else if (what === 'close') nav.back();
      return true;
    });
    return () => sub.remove();
  }, [top, nav]);

  // M6a: this phone's push address goes to the server once pushes are allowed (again when it changes, and each time
  // the app comes back to the front, in case they were just switched on in the phone's settings).
  const { device: phone } = useAppServices();
  useEffect(() => {
    if (!phone.notify || !userId) return undefined;
    let sent: string | null = null;
    const register = async () => {
      const t = await phone.notify!.token().catch(() => null);
      if (!t || t.token === sent) return;
      await Promise.resolve()
        .then(() => api.pushToken(t.token, t.platform))
        .then(() => (sent = t.token))
        .catch(() => {});
    };
    void register();
    const sub = AppState.addEventListener?.('change', (s) => s === 'active' && void register());
    return () => sub?.remove();
  }, [phone, api, userId]);

  // M6a: a push was tapped (02 section 10). A chat message or Sam's record line opens that chat; everything else
  // (morning, 6pm, rescue, birth, nudge, away) opens Home of that Grumani; the reveal and the promise still come
  // first when they are due. A push about a group this person is no longer in opens the app as usual.
  const groupsRef = useRef<Me['groups']>([]);
  groupsRef.current = me.data?.groups ?? [];
  const pushed = useRef<{ kind?: string; groupId?: string } | null>(null);
  const followPush = useCallback(() => {
    const p = pushed.current;
    if (!p || groupsRef.current.length === 0) return;
    pushed.current = null;
    const group = groupsRef.current.find((g) => g.id === p.groupId);
    if (!group) return;
    refresh();
    if ((p.kind === 'chat' || p.kind === 'record') && group.state !== 'building' && !group.pendingReveal) {
      setHomeGroupId(group.id);
      setStack(() => []);
      setChatSignal((n) => n + 1);
    } else {
      setStack(() => []);
      setHomeGroupId(group.id);
      setHomeSignal((n) => n + 1);
    }
  }, [refresh, setHomeGroupId, setStack]);
  useEffect(
    () =>
      phone.notify?.onOpened((p) => {
        pushed.current = p;
        followPush();
      }),
    [phone, followPush],
  );
  // The app was opened by the push before the groups were known: follow it as soon as they are.
  const groupCount = me.data?.groups.length ?? 0;
  useEffect(() => {
    if (groupCount > 0 && homeGroupId !== undefined) followPush();
  }, [groupCount, homeGroupId, followPush]);

  // A link opened while the app is in use (01 Flow 4): the invite page on top of whatever is open.
  const { device } = useAppServices();
  useEffect(() => device.onInviteLink?.((code) => setStack((s) => [...s, { name: 'invite', code }])), [device, setStack]);

  // Anyone who reaches the app another way (built on the web, joined after birth, or was away at the birth) sees the
  // reveal if they missed it, then the promise, before their first Home of that Grumani (01 section 3b.12).
  const opened = useRef(new Set<string>());
  useEffect(() => {
    if (stack.length > 0) return;
    const due = me.data?.groups.find((g) => g.pendingReveal && !opened.current.has(g.id));
    if (!due) return;
    opened.current.add(due.id);
    setStack(() => [{ name: 'buildEntry', groupId: due.id }]);
  }, [me.data, stack.length, setStack]);

  const notice = stack.length === 0 ? me.data?.notices[0] : undefined;
  const [hidden, setHidden] = useState<number[]>([]);

  return (
    <MeProvider value={{ me: homeGroupId === undefined ? null : me.data, loading: homeGroupId === undefined || me.state === 'loading', failed: me.state === 'error', refresh }}>
      <NavigationProvider value={nav}>
        <View style={{ flex: 1 }}>
          {tabs}
          {stack.map((route, i) =>
            isSheet(route) ? (
              route.name === 'communityRules' ? <CommunityRulesSheet key={i} onClose={nav.back} /> : <RouteView key={i} route={route} />
            ) : (
              <View key={i} style={StyleSheet.absoluteFill}>
                <RouteView route={route} />
              </View>
            ),
          )}
          {notice && !hidden.includes(notice.id) ? (
            <NoticeSheet
              notice={notice}
              onSeen={() => {
                setHidden((h) => [...h, notice.id]);
                void api.noticeSeen(notice.id).catch(() => {}).finally(refresh);
              }}
            />
          ) : null}
        </View>
      </NavigationProvider>
    </MeProvider>
  );
}

/**
 * Identity first (01 sections 1 and 3b): the invisible account is made the moment the app opens; the start screen
 * shows until the person taps any button on it (which confirms they are 13 or older); after that the app always
 * opens on the tabs. Deleting the account brings the start screen back with a fresh invisible account.
 */
export const OPENING_SEEN_KEY = 'opening:seen';

export function AppFlow({ tabs }: { tabs: ReactNode }) {
  const { identity, store, ageSignals } = useAppServices();
  const [phase, setPhase] = useState<'checking' | 'start' | 'app'>('checking');
  const [tooYoung, setTooYoung] = useState(false);
  const [opening, setOpening] = useState<'first' | 'again' | null>(null);
  const [openingShown, setOpeningShown] = useState(true);
  const [stack, setStackState] = useState<Route[]>([]);
  const setStack = useCallback((fn: (s: Route[]) => Route[]) => setStackState(fn), []);

  useEffect(() => {
    let cancelled = false;
    void identity.start();
    Promise.all([store.getItem(AGE_CONFIRMED_KEY).catch(() => null), store.getItem(OPENING_SEEN_KEY).catch(() => null)])
      .then(async ([confirmed, seen]) => {
        if (cancelled) return;
        // The animated opening plays once, the very first time; every later open shows the still logo.
        setOpening(!confirmed && !seen ? 'first' : 'again');
        if (confirmed) {
          setPhase('app');
          return;
        }
        setPhase('start');
        const range = ageSignals ? await ageSignals.check() : null;
        if (!cancelled && ageVerdict(range) === 'too_young') setTooYoung(true);
      });
    return () => {
      cancelled = true;
    };
  }, [identity, store, ageSignals]);

  const continueTo = useCallback(
    (route: Route) => {
      void store.setItem(AGE_CONFIRMED_KEY, systemClock.now().toISOString()).catch(() => {});
      setStackState([route]);
      setPhase('app');
    },
    [store],
  );

  // A grumani.app/i/CODE link that opened the app before the start screen was passed: the invite page, whose own
  // button carries the age line (01 Flow 4 screen 1).
  const { device } = useAppServices();
  useEffect(() => {
    if (phase !== 'start') return;
    return device.onInviteLink?.((code) => continueTo({ name: 'invite', code }));
  }, [phase, device, continueTo]);

  const onSignedOut = useCallback(() => {
    // The account is gone: nothing it said or was about to say stays in this phone's memory.
    forgetChat();
    forgetChats();
    setStackState([]);
    setPhase('start');
    void identity.start();
  }, [identity]);

  const tapCounter = useTapCounter();

  const onOpeningDone = useCallback(() => {
    setOpeningShown(false);
    if (opening === 'first') void store.setItem(OPENING_SEEN_KEY, systemClock.now().toISOString()).catch(() => {});
  }, [opening, store]);

  // Belt and braces: whatever happens to the animation, the opening layer is gone after OPENING.hardStopMs, and the
  // first-time animation still counts as seen.
  useEffect(() => {
    if (!opening) return;
    const t = setTimeout(onOpeningDone, OPENING.hardStopMs);
    return () => clearTimeout(t);
  }, [opening, onOpeningDone]);

  const overlay =
    openingShown && opening ? <Opening mode={opening} ready={phase !== 'checking'} onDone={onOpeningDone} /> : openingShown ? <View testID="app-checking" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colour.white, pointerEvents: 'none' }} /> : null;

  return (
    <View style={{ flex: 1 }} onStartShouldSetResponderCapture={SHOW_TEST_BADGE ? tapCounter.onStartShouldSetResponderCapture : undefined}>
      {phase === 'checking' ? null : phase === 'start' ? (
        <StartScreen
        tooYoung={tooYoung}
        onStartNew={() => continueTo({ name: 'createGroup' })}
        onInvited={() => continueTo({ name: 'enterCode', variant: 'page' })}
        onRestore={() => continueTo({ name: 'restore' })}
        onWebCode={() => continueTo({ name: 'enterCode', variant: 'page' })}
        />
      ) : (
        <SignedIn tabs={tabs} stack={stack} setStack={setStack} onSignedOut={onSignedOut} />
      )}
      {overlay}
      <UpdateRequired />
      {SHOW_TEST_BADGE ? <TestBadge taps={tapCounter.count.current} state={`${phase}${openingShown ? ` · opening ${opening ?? 'wait'}` : ''}`} /> : null}
    </View>
  );
}
