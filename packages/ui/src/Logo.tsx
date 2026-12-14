import { Text } from 'react-native';
import { colour, font } from './tokens';

/** "grumani." in Archivo Black: lime "gr" and full stop, black "umani" (design/brand, GRUMANI.md section 1). */
export function Logo({ size = 40, onDark = false }: { size?: number; onDark?: boolean }) {
  return (
    <Text
      accessibilityRole="header"
      accessibilityLabel="Grumani"
      testID="logo"
      style={{ fontFamily: font.display, fontSize: size, letterSpacing: -size * 0.02, color: onDark ? colour.white : colour.black }}
    >
      <Text style={{ color: colour.lime }}>gr</Text>
      umani
      <Text style={{ color: colour.lime }}>.</Text>
    </Text>
  );
}
