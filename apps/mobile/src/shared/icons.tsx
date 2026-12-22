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
} as const;

export function LineIcon({ name, size = 18, tint = colour.black, weight = 1.8, label, testID }: { name: keyof typeof PATHS; size?: number; tint?: string; weight?: number; label?: string; testID?: string }) {
  return (
    <View testID={testID} accessibilityLabel={label}>
      <Canvas style={{ width: size, height: size }}>
        <Path path={PATHS[name]} style="stroke" strokeWidth={weight} strokeJoin="round" strokeCap="round" color={tint} transform={[{ scale: size / 24 }]} />
      </Canvas>
    </View>
  );
}
