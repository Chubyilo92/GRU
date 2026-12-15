import { useState, type ComponentType } from 'react';
import Constants from 'expo-constants';
import { StarterScreen, type StarterData } from '../features/starter';
import { ItemTestScreen, SamTestScreen } from '../features/avatar-test';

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

function MeScreen({ data }: { data: StarterData }) {
  // M1a and M1b: the Sam and item test screens open from the development buttons (never in a store build).
  const [test, setTest] = useState<'sam' | 'items' | null>(null);
  if (SHOW_TEST_TOOLS && test === 'sam') return <SamTestScreen onBack={() => setTest(null)} />;
  if (SHOW_TEST_TOOLS && test === 'items') return <ItemTestScreen onBack={() => setTest(null)} />;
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

function PlainScreen({ data }: { data: StarterData }) {
  return <StarterScreen data={data} />;
}

export const screens: readonly ScreenDefinition[] = [
  { key: 'home', label: 'Home', emptyText: 'Nothing here yet.', load: loadStarterData, Component: PlainScreen },
  { key: 'chat', label: 'Chat', emptyText: 'Nothing here yet.', load: loadStarterData, Component: PlainScreen },
  { key: 'journey', label: 'Journey', emptyText: 'Nothing here yet.', load: loadStarterData, Component: PlainScreen },
  { key: 'shop', label: 'Shop', emptyText: 'Nothing here yet.', load: loadStarterData, Component: PlainScreen },
  { key: 'me', label: 'Me', emptyText: 'Nothing here yet.', load: loadStarterData, Component: MeScreen },
];
