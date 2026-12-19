import { useEffect, useState, type ComponentType } from 'react';
import { BackHandler } from 'react-native';
import Constants from 'expo-constants';
import { StarterScreen, type StarterData } from '../features/starter';
import { ItemTestScreen, SamTestScreen } from '../features/avatar-test';
import { CareTestScreen } from '../features/care-test';
import { MeScreen } from '../features/me';
import { HomeCare, HomeEmpty, HomeWithGroup } from '../features/home';
import { VoteTab } from '../features/vote';
import { useMe } from '../shared/me';
import { useNavigation } from '../shared/navigation';
import { useServices } from '../shared/services';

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

/** Home: "No Grumani yet" when the person has none (02 section 13); the room and the group otherwise, until the real Home (M4b). */
function HomeTab({ data }: { data: StarterData }) {
  const { me } = useMe();
  const { homeGroupId } = useNavigation();
  if (me && me.groups.length === 0) return <HomeEmpty />;
  // The Grumani picked from Me, else the one used last (first in the list).
  const shown = me?.groups.find((g) => g.id === homeGroupId) ?? me?.groups[0];
  // M4b: a born Grumani's Home is the room with Sam, the Today card and the jobs; one being built keeps the build button.
  if (shown && shown.state !== 'building' && !shown.pendingReveal) return <HomeCare key={shown.id} group={shown} />;
  if (shown) return <HomeWithGroup group={shown} />;
  return <StarterScreen data={data} />;
}

/** Chat arrives in M6a; until then the Chat tab shows the group vote card of the Grumani on Home (M4b). */
function ChatTab({ data }: { data: StarterData }) {
  const { me } = useMe();
  const { homeGroupId } = useNavigation();
  const shown = me?.groups.find((g) => g.id === homeGroupId) ?? me?.groups[0];
  if (shown && shown.state !== 'building' && !shown.pendingReveal) return <VoteTab groupId={shown.id} name={shown.mascotName ?? 'Sam'} />;
  return <StarterScreen data={data} />;
}

function PlainScreen({ data }: { data: StarterData }) {
  return <StarterScreen data={data} />;
}

export const screens: readonly ScreenDefinition[] = [
  { key: 'home', label: 'Home', emptyText: 'Nothing here yet.', load: loadStarterData, Component: HomeTab },
  { key: 'chat', label: 'Chat', emptyText: 'Nothing here yet.', load: loadStarterData, Component: ChatTab },
  { key: 'journey', label: 'Journey', emptyText: 'Nothing here yet.', load: loadStarterData, Component: PlainScreen },
  { key: 'shop', label: 'Shop', emptyText: 'Nothing here yet.', load: loadStarterData, Component: PlainScreen },
  { key: 'me', label: 'Me', emptyText: 'Nothing here yet.', load: loadStarterData, Component: MeTab },
];
