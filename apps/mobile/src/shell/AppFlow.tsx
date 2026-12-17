import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ageVerdict, systemClock } from '@grumani/core';
import type { Me } from '@grumani/api';
import { CommunityRulesSheet, RestoreScreen, SettingsScreen, StartScreen } from '../features/identity';
import { CreateGroupScreen, EnterCodeScreen, GroupSheet, JoinNicknameScreen, NoticeSheet, RefusedScreen } from '../features/groups';
import { MeProvider } from '../shared/me';
import { NavigationProvider, type Navigation, type Route } from '../shared/navigation';
import { useAppServices } from '../shared/services';
import { useScreenData } from '../shared/useScreenData';
import { colour } from '@grumani/ui';
import { Opening, OPENING } from './Opening';
import { SHOW_TEST_BADGE, TestBadge, useTapCounter } from './TestBadge';

/** Kept outside "screen:" so the crash-loop guard never forgets that this person confirmed they are 13 or older. */
export const AGE_CONFIRMED_KEY = 'identity:age-confirmed';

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
  }
}

const SHEETS = new Set<Route['name']>(['group', 'communityRules']);
const isSheet = (route: Route) => SHEETS.has(route.name) || (route.name === 'enterCode' && route.variant === 'sheet') || (route.name === 'refused' && route.reason === 'too_many_groups');

/** The signed-in app: the tabs, the pages and sheets opened over them, and the one-time notices. */
function SignedIn({ tabs, stack, setStack, onSignedOut }: { tabs: ReactNode; stack: Route[]; setStack: (fn: (s: Route[]) => Route[]) => void; onSignedOut: () => void }) {
  const { api, store } = useAppServices();
  const me = useScreenData<Me>({ key: 'account', store, fetcher: () => api.me(), validate: isMe, isEmpty: () => false });
  const refresh = me.refresh;

  const nav: Navigation = useMemo(
    () => ({
      open: (route) => setStack((s) => [...s, route]),
      replace: (route) => setStack((s) => [...s.slice(0, -1), route]),
      back: () => setStack((s) => s.slice(0, -1)),
      reset: (route) => setStack(() => (route ? [route] : [])),
      refreshMe: refresh,
      signedOut: onSignedOut,
    }),
    [setStack, refresh, onSignedOut],
  );

  const notice = stack.length === 0 ? me.data?.notices[0] : undefined;
  const [hidden, setHidden] = useState<number[]>([]);

  return (
    <MeProvider value={{ me: me.data, loading: me.state === 'loading', failed: me.state === 'error', refresh }}>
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

  const onSignedOut = useCallback(() => {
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
      {SHOW_TEST_BADGE ? <TestBadge taps={tapCounter.count.current} state={`${phase}${openingShown ? ` · opening ${opening ?? 'wait'}` : ''}`} /> : null}
    </View>
  );
}
