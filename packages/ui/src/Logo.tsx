/* eslint-disable @typescript-eslint/no-require-imports -- React Native bundles pictures through require */
import { Image, View } from 'react-native';
import { LOGO_ART } from './logoArt';

/**
 * The Grumani logo: lime "gr" and full stop with a thin black outline, black "umani" (owner, 16 Dec 2026, option 2).
 * Phones cannot outline normal text, so the logo is a picture (scripts/make-logo.py draws it in Archivo Black).
 * `size` is the font size the logo would have as text; the picture is scaled to match.
 */
export const LOGO_PICTURES = {
  whole: require('../assets/logo/logo.png') as number,
  gr: require('../assets/logo/gr.png') as number,
  umani: require('../assets/logo/umani.png') as number,
  dot: require('../assets/logo/dot.png') as number,
};

/** Size of the logo picture, and where its pieces sit, for a given font size. */
export function logoMetrics(size: number) {
  const k = size / LOGO_ART.drawnAt;
  return {
    width: LOGO_ART.width * k,
    height: LOGO_ART.height * k,
    umaniStart: LOGO_ART.umaniStart * k,
    umaniEnd: LOGO_ART.umaniEnd * k,
  };
}

export function Logo({ size = 40 }: { size?: number }) {
  const m = logoMetrics(size);
  return <Image testID="logo" accessibilityRole="header" accessibilityLabel="Grumani" source={LOGO_PICTURES.whole} style={{ width: m.width, height: m.height }} resizeMode="contain" />;
}

/**
 * The mark on black (GRUMANI 1: lime "gr" and full stop, white "umani"), in a small black pill: the brand inside a
 * picture, where a screenshot cannot crop it out (owner, 29 Dec, for the Journey). Same pictures as the logo.
 */
export function LogoOnBlack({ size = 14, testID }: { size?: number; testID?: string }) {
  const m = logoMetrics(size);
  const fill = { position: 'absolute' as const, left: 0, top: 0, width: m.width, height: m.height };
  return (
    <View testID={testID} accessibilityLabel="Grumani" style={{ backgroundColor: '#111111', borderRadius: size * 0.6, paddingHorizontal: size * 0.6, paddingVertical: size * 0.35 }}>
      <View style={{ width: m.width, height: m.height }}>
        <Image source={LOGO_PICTURES.gr} style={fill} />
        <Image source={LOGO_PICTURES.umani} style={{ ...fill, tintColor: '#FFFFFF' }} />
        <Image source={LOGO_PICTURES.dot} style={fill} />
      </View>
    </View>
  );
}
