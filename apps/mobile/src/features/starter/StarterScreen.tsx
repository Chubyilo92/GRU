import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colour, font, Logo, radius, space } from '@grumani/ui';
import { useServices } from '../../shared/services';

export interface StarterData {
  /** The app version, so a person can tell which build is open. */
  version: string;
}

/** Throws on purpose, so the "Something went wrong" state can be seen with the tab bar still working. */
function Broken(): never {
  throw new Error('Deliberately broken screen (M0 test)');
}

function DevButton({ label, onPress, testID }: { label: string; onPress: () => void; testID: string }) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={{ backgroundColor: colour.black, borderRadius: radius.pill, paddingHorizontal: space.xl, paddingVertical: space.md }}
    >
      <Text style={{ fontFamily: font.semibold, fontSize: 15, color: colour.white }}>{label}</Text>
    </Pressable>
  );
}

/** An extra development button the shell adds (for example "Sam test"), so features stay sealed. */
export interface DevAction {
  label: string;
  testID: string;
  onPress: () => void;
}

/** Test buttons for the development build only (never shown in a store build). */
function DevTools({ actions = [] }: { actions?: readonly DevAction[] }) {
  const { crash, analytics } = useServices();
  const [broken, setBroken] = useState(false);
  if (broken) return <Broken />;
  return (
    <View testID="dev-tools" style={{ gap: space.md, marginTop: space.xxl, alignItems: 'center' }}>
      <DevButton testID="dev-test-crash" label="Send test crash" onPress={() => crash.report(new Error('Grumani M0 test crash'), { screen: 'me' })} />
      <DevButton testID="dev-test-event" label="Send test event" onPress={() => analytics.track('m0_test_event', { source: 'dev_tools' })} />
      <DevButton testID="dev-break-screen" label="Break this screen" onPress={() => setBroken(true)} />
      {actions.map((a) => (
        <DevButton key={a.testID} testID={a.testID} label={a.label} onPress={a.onPress} />
      ))}
    </View>
  );
}

/** The black-and-white starter screen: white, the logo, the build number. Every tab uses it until its real screen exists. */
export function StarterScreen({ data, showDevTools, devActions }: { data: StarterData; showDevTools?: boolean; devActions?: readonly DevAction[] }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colour.white, padding: space.xl }}>
      <Logo size={44} />
      <Text testID="starter-version" style={{ marginTop: space.md, fontFamily: font.regular, fontSize: 13, color: colour.grey.text3 }}>
        {data.version}
      </Text>
      {showDevTools ? <DevTools actions={devActions} /> : null}
    </View>
  );
}
