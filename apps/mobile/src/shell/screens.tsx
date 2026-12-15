import { useState, type ComponentType } from 'react';
import Constants from 'expo-constants';
import { StarterScreen, type StarterData } from '../features/starter';
import { SamTestScreen } from '../features/avatar-test';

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

function MeScreen({ data }: { data: StarterData }) {
  // M1a: the Sam test screen opens from the development buttons (never in a store build).
  const [samTest, setSamTest] = useState(false);
  if (__DEV__ && samTest) return <SamTestScreen onBack={() => setSamTest(false)} />;
  return <StarterScreen data={data} showDevTools={__DEV__} devActions={[{ label: 'Sam test', testID: 'dev-sam-test', onPress: () => setSamTest(true) }]} />;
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
