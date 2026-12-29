import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import { BackHandler } from 'react-native';
import Constants from 'expo-constants';
import { StarterScreen, type StarterData } from '../features/starter';
import { ItemTestScreen, SamTestScreen } from '../features/avatar-test';
import { CareTestScreen } from '../features/care-test';
import { MeScreen } from '../features/me';
import { HomeCare, HomeEmpty, HomeWithGroup } from '../features/home';
import { Decorate, Room } from '../features/room';
import { ShopBeforeBirth, ShopTab, SpendCard } from '../features/shop';
import { VoteTab } from '../features/vote';
import { JourneyBeforeBirth, JourneyTab } from '../features/journey';
import { fill, messages } from '@grumani/config';
import { useMe } from '../shared/me';
import { useNavigation } from '../shared/navigation';
import { useAppServices, useServices } from '../shared/services';
import { useCare } from '../shared/care';
import { samNow } from '../shared/samNow';
import { ChatBeforeBirth, ChatList, ChatScreen } from '../features/chat';
import { chatRow, useChats } from '../shared/chats';
import { refreshShops, useShop } from '../shared/shop';

/**
 * The screen registry. Every tab is one entry, and every entry is drawn inside the ScreenFrame (four states,
 * its own error boundary, saved data first). Later milestones replace a `Component`; the chaos test walks this list,
 * so a new screen is covered by it automatically.
 */
export interface ScreenDefinition<T = StarterData> {
  key: string;
  label: string;
  /** One line saying what to do when there is nothing yet. */
  emptyText: string;
  load: () => Promise<T | null | undefined>;
  Component: ComponentType<{ data: T }>;
}

async function loadStarterData(): Promise<StarterData> {
  return { version: Constants.expoConfig?.version ?? '0.0.0' };
}

/**
 * Test buttons (and the Sam test screen) show in development builds and in preview builds, the ones the owner
 * installs to check a milestone (EXPO_PUBLIC_TEST_TOOLS in eas.json). Never in a store (production) build.
 */
const SHOW_TEST_TOOLS = __DEV__ || process.env.EXPO_PUBLIC_TEST_TOOLS === 'true';

function MeTab({ data }: { data: StarterData }) {
  // M1a and M1b: the Sam and item test screens open from the test buttons (never in a store build).
  const [test, setTest] = useState<'sam' | 'items' | 'care' | null>(null);
  const { crash, analytics, api } = useServices();
  // Android's back button does what the page's arrow does (02 section 8b): it closes the test page, never the app.
  useEffect(() => {
    if (test === null) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setTest(null);
      return true;
    });
    return () => sub.remove();
  }, [test]);
  if (SHOW_TEST_TOOLS && test === 'sam') return <SamTestScreen onBack={() => setTest(null)} />;
  if (SHOW_TEST_TOOLS && test === 'items') return <ItemTestScreen onBack={() => setTest(null)} />;
  // M4a: the seeded test group, played against the real server rules (needs the account service).
  if (SHOW_TEST_TOOLS && test === 'care' && api) return <CareTestScreen onBack={() => setTest(null)} />;
  // Before M2 wiring (or in old tests) there is no account service: keep the starter screen.
  if (!api) {
    return (
      <StarterScreen
        data={data}
        showDevTools={SHOW_TEST_TOOLS}
        devActions={[
          { label: 'Sam test', testID: 'dev-sam-test', onPress: () => setTest('sam') },
          { label: 'Item test', testID: 'dev-item-test', onPress: () => setTest('items') },
        ]}
      />
    );
  }
  const tools = SHOW_TEST_TOOLS
    ? [
        { label: 'Sam test', testID: 'dev-sam-test', onPress: () => setTest('sam') },
        { label: 'Item test', testID: 'dev-item-test', onPress: () => setTest('items') },
        { label: 'Care test', testID: 'dev-care-test', onPress: () => setTest('care') },
        { label: 'Send test crash', testID: 'dev-test-crash', onPress: () => crash.report(new Error('Grumani test crash'), { screen: 'me' }) },
        { label: 'Send test event', testID: 'dev-test-event', onPress: () => analytics.track('m0_test_event', { source: 'dev_tools' }) },
      ]
    : [];
  return <MeScreen testTools={tools} />;
}

/** The Grumani on every tab: the one picked in the switcher or Me, else the one used last (first in the list). */
export function useShownGroup() {
  const { me } = useMe();
  const { homeGroupId } = useNavigation();
  return me?.groups.find((g) => g.id === homeGroupId) ?? me?.groups[0];
}

/**
 * Wiring only (ARCHITECTURE-RULES 8b): the shared room's Decorate gets the Grumani as an occupant card, his room, the
 * pieces the group owns for it and a way to place one. The room feature itself never reads care or shop data.
 */
function DecorateRoom({ groupId, onDone }: { groupId: string; onDone: () => void }) {
  const { view } = useCare(groupId, { poll: true });
  const { view: shop, run } = useShop(groupId);
  const { api } = useAppServices();
  const nav = useNavigation();
  const t = messages.shop;
  const now = useMemo(() => (view ? samNow(view) : null), [view]);
  const scene = useMemo(() => (now ? { ...now.room, placed: shop?.room ?? now.room.placed } : null), [now, shop?.room]);
  const occupants = useMemo(() => (now ? [now.occupant] : []), [now]);
  const pieces = useMemo(() => (shop?.owned ?? []).map((o) => ({ item: o.item, colour: o.colour, locked: o.locked, under: o.locked ? t.backWithPlus : o.by === 'group' ? t.boughtByGroup : o.nickname ? fill(t.boughtBy, { nickname: o.nickname }) : t.owned })), [shop?.owned, t]);
  return <Decorate scene={scene} occupants={occupants} pieces={pieces} onPlace={(spot, piece) => run(() => api.shopPlace(groupId, spot, piece))} onMore={(spot) => nav.shop?.({ section: 'room', spot })} onDone={onDone} />;
}

/** Home: "No Grumani yet" when the person has none (02 section 13); the room and the group otherwise, until the real Home (M4b). */
function HomeTab({ data }: { data: StarterData }) {
  const { me } = useMe();
  const shown = useShownGroup();
  const { homeSignal } = useNavigation();
  // M5: Decorate mode, over the same room (02 section 3.4). Asking for Home always shows Home itself.
  const [decorating, setDecorating] = useState(false);
  const done = useCallback(() => setDecorating(false), []);
  useEffect(() => setDecorating(false), [homeSignal]);
  if (me && me.groups.length === 0) return <HomeEmpty />;
  // M4b: a born Grumani's Home is the room with Sam, the Today card and the jobs; one being built keeps the build button.
  if (shown && shown.state !== 'building' && !shown.pendingReveal) return decorating ? <DecorateRoom groupId={shown.id} onDone={done} /> : <HomeCare key={shown.id} group={shown} Room={Room} onDecorate={() => setDecorating(true)} />;
  if (shown) return <HomeWithGroup group={shown} />;
  return <StarterScreen data={data} />;
}

/**
 * The Chat tab (Doc 2 section 5, M6a): the chat list first; with one Grumani the list is skipped. "Open chat" from Home
 * (nav.chat) goes straight into the chat of the Grumani on Home. Opening a chat makes that Grumani the current one.
 * The vote cards belong to other features, so they are handed to the chat from here (ARCHITECTURE-RULES 2).
 */
let chatSignalUsed = 0;
function ChatTab({ data }: { data: StarterData }) {
  const { me } = useMe();
  const nav = useNavigation();
  const shown = useShownGroup();
  const { chats } = useChats();
  // A vote just opened in this chat (the chat list says so within seconds): its card is fetched at once, not at the
  // shop's and the vote's own slow pace.
  const voteWaiting = chatRow(chats, shown?.id)?.voteWaiting === true;
  useEffect(() => {
    if (voteWaiting) refreshShops();
  }, [voteWaiting]);
  const signal = nav.chatSignal ?? 0;
  const [list, setList] = useState(signal === chatSignalUsed);
  useEffect(() => {
    if (signal !== chatSignalUsed) setList(false);
    chatSignalUsed = signal;
  }, [signal]);
  const groups = me?.groups ?? [];
  if (me && groups.length === 0) return <HomeEmpty />;
  if (!shown) return <StarterScreen data={data} />;
  const unborn = shown.state === 'building' || !!shown.pendingReveal;
  if (groups.length > 1 && (list || unborn))
    return (
      <ChatList
        groups={groups}
        chats={chats}
        onOpen={(id) => {
          nav.choose?.(id);
          setList(false);
        }}
      />
    );
  if (unborn) return <ChatBeforeBirth name={shown.mascotName ?? messages.me.defaultName} />;
  return (
    <ChatScreen
      key={shown.id}
      group={shown}
      onBack={groups.length > 1 ? () => setList(true) : undefined}
      cards={
        <>
          <SpendCard key={shown.id} groupId={shown.id} />
          <VoteTab bare wake={voteWaiting} groupId={shown.id} name={shown.mascotName ?? messages.me.defaultName} />
        </>
      }
    />
  );
}

/** M5: the Shop of the Grumani on Home; one line while it is still being built. */
function ShopOfShown({ data }: { data: StarterData }) {
  const { me } = useMe();
  const shown = useShownGroup();
  if (me && me.groups.length === 0) return <HomeEmpty />;
  if (!shown) return <StarterScreen data={data} />;
  if (shown.state === 'building' || shown.pendingReveal) return <ShopBeforeBirth name={messages.me.defaultName} />;
  return <ShopTab key={shown.id} group={shown} />;
}

/** M6c: the Journey of the Grumani on Home; one line while it is still being built (02 section 3.6). */
function JourneyOfShown({ data }: { data: StarterData }) {
  const { me } = useMe();
  const shown = useShownGroup();
  if (me && me.groups.length === 0) return <HomeEmpty />;
  if (!shown) return <StarterScreen data={data} />;
  if (shown.state === 'building' || shown.pendingReveal) return <JourneyBeforeBirth name={shown.mascotName ?? messages.me.defaultName} />;
  return <JourneyTab key={shown.id} group={shown} />;
}

export const screens: readonly ScreenDefinition[] = [
  { key: 'home', label: 'Home', emptyText: 'Nothing here yet.', load: loadStarterData, Component: HomeTab },
  { key: 'chat', label: 'Chat', emptyText: 'Nothing here yet.', load: loadStarterData, Component: ChatTab },
  { key: 'journey', label: 'Journey', emptyText: 'Nothing here yet.', load: loadStarterData, Component: JourneyOfShown },
  { key: 'shop', label: 'Shop', emptyText: 'Nothing here yet.', load: loadStarterData, Component: ShopOfShown },
  { key: 'me', label: 'Me', emptyText: 'Nothing here yet.', load: loadStarterData, Component: MeTab },
];
