import { View } from 'react-native';
import { Canvas, Path } from '@shopify/react-native-skia';
import type { CardId } from '@grumani/config';
import { colour } from '@grumani/ui';

/** Thin line icons for the 12 cards (Grumani-onboarding-1.png screen 4), drawn on a 24 x 24 grid. */
const PATHS: Record<CardId, string> = {
  face: 'M12 3.5 C7.5 3.5 6 7.5 6 11.5 C6 16.5 8.8 20.5 12 20.5 C15.2 20.5 18 16.5 18 11.5 C18 7.5 16.5 3.5 12 3.5 Z',
  eyes: 'M2.5 12 C5.5 7.5 9 6 12 6 C15 6 18.5 7.5 21.5 12 C18.5 16.5 15 18 12 18 C9 18 5.5 16.5 2.5 12 Z M12 9.2 A2.8 2.8 0 1 0 12 14.8 A2.8 2.8 0 1 0 12 9.2 Z',
  eyeColour: 'M12 3.5 A8.5 8.5 0 1 0 12 20.5 A8.5 8.5 0 1 0 12 3.5 Z M12 8.5 A3.5 3.5 0 1 0 12 15.5 A3.5 3.5 0 1 0 12 8.5 Z',
  brows: 'M3.5 14 C7 8.5 17 8.5 20.5 14',
  nose: 'M11 3.5 L11 15.5 C8.5 16 7.5 17.5 8.5 19 C10 20.5 14 20.5 15.5 19',
  mouth: 'M4 10.5 C7 16 17 16 20 10.5',
  hair: 'M4 17 C4 9 7.5 5 12 5 C16.5 5 20 9 20 17 M8 17 C8 12 9.5 9.5 12 9.5 C14.5 9.5 16 12 16 17',
  hairColour: 'M12 3 C9 8 6.5 11 6.5 14.5 C6.5 17.8 9 20.5 12 20.5 C15 20.5 17.5 17.8 17.5 14.5 C17.5 11 15 8 12 3 Z',
  top: 'M8.5 4 L4 6.5 L2.5 11 L6 12 L6 20 L18 20 L18 12 L21.5 11 L20 6.5 L15.5 4 C15 6 13.7 7 12 7 C10.3 7 9 6 8.5 4 Z',
  bottoms: 'M6.5 3.5 L17.5 3.5 L19 20.5 L13.5 20.5 L12 10 L10.5 20.5 L5 20.5 Z',
  shoes: 'M3 16.5 L3 9.5 L8 9.5 C9 12 11.5 13 14 13.5 L19 14.5 C20.5 14.8 21.5 15.8 21.5 17 L21.5 18.5 L3 18.5 Z',
  extra: 'M4 15 C4 9.5 7.5 6 12 6 C16.5 6 20 9.5 20 15 Z M20 15 L22.5 15.8',
};

export function CardIcon({ card, active = true, size = 40 }: { card: CardId; active?: boolean; size?: number }) {
  const s = size * 0.5;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colour.grey.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Canvas style={{ width: s, height: s }}>
        <Path path={PATHS[card]} style="stroke" strokeWidth={1.6} strokeJoin="round" strokeCap="round" color={active ? colour.black : colour.grey.text3} transform={[{ scale: s / 24 }]} />
      </Canvas>
    </View>
  );
}
