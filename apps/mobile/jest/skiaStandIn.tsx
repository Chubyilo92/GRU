/**
 * Jest only: react-native-skia draws natively, which Jest cannot run. This stand-in keeps every screen
 * renderable in tests; the drawing itself is proven by the golden tests in packages/avatar (resvg) and
 * by Skia's own SVG module (packages/avatar/golden/skia_check.py).
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';

export const Canvas = ({ children, testID, style }: { children?: ReactNode; testID?: string; style?: object }) => (
  <View testID={testID} style={style}>
    {children}
  </View>
);
export const ImageSVG = () => null;
export const Skia = { SVG: { MakeFromString: (s: string) => (s.startsWith('<svg') ? { stand_in: true } : null) } };
export type SkSVG = object;
export const Group = ({ children }: { children?: ReactNode }) => <>{children}</>;
export const Paint = ({ children }: { children?: ReactNode }) => <>{children}</>;
export const BlendColor = () => null;
export const Path = () => null;
