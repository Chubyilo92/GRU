/* eslint-disable @typescript-eslint/no-require-imports -- React Native bundles pictures through require */
import { Image } from 'react-native';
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
