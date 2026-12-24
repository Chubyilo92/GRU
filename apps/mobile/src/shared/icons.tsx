import { View } from 'react-native';
import { Canvas, Path } from '@shopify/react-native-skia';
import { colour } from '@grumani/ui';

/** The app's thin line icons (CLAUDE.md "Look"), each drawn on a 24 x 24 grid. */
const PATHS = {
  crown: 'M3.5 17.5 L2.5 7.5 L8 11.5 L12 4.5 L16 11.5 L21.5 7.5 L20.5 17.5 Z M4 20.5 L20 20.5',
  trophy: 'M7 3.5 H17 V9.5 A5 5 0 0 1 7 9.5 Z M7 5.5 H3.5 V7 A3.5 3.5 0 0 0 7 10.5 M17 5.5 H20.5 V7 A3.5 3.5 0 0 1 17 10.5 M12 14.5 V20.5 M8 20.5 H16',
  pencil: 'M4 20 L5 15.5 L16.3 4.2 A1.7 1.7 0 0 1 18.7 4.2 L19.8 5.3 A1.7 1.7 0 0 1 19.8 7.7 L8.5 19 Z M14.3 6.2 L17.8 9.7',
  check: 'M4.5 12.5 L10 18 L20 6.5',
  plus: 'M12 5 V19 M5 12 H19',
  clock: 'M3.5 12 A8.5 8.5 0 1 0 20.5 12 A8.5 8.5 0 1 0 3.5 12 M12 7 V12 L15.5 14',
  // The tab bar's five, exactly as drawn (design/screens/p1lib.py TAB).
  home: 'M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z',
  chat: 'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  journey: 'M6 21V4M6 4h11l-2.5 4L17 12H6',
  shop: 'M5 8h14l-1.2 12H6.2zM9 8V6.5a3 3 0 0 1 6 0V8',
  me: 'M8.2 8.5a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0M4.5 20.5c1.2-4 4.2-5.8 7.5-5.8s6.3 1.8 7.5 5.8',
} as const;
export type IconName = keyof typeof PATHS;
export const isIcon = (name: string): name is IconName => name in PATHS;

export function LineIcon({ name, size = 18, tint = colour.black, weight = 1.8, label, testID }: { name: IconName; size?: number; tint?: string; weight?: number; label?: string; testID?: string }) {
  return (
    <View testID={testID} accessibilityLabel={label}>
      <Canvas style={{ width: size, height: size }}>
        <Path path={PATHS[name]} style="stroke" strokeWidth={weight} strokeJoin="round" strokeCap="round" color={tint} transform={[{ scale: size / 24 }]} />
      </Canvas>
    </View>
  );
}
