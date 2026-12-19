/**
 * A small drawing (packages/avatar/src/art.ts) on a Skia canvas, parsed once and kept (M4b: flies, smell lines,
 * sparkles, hearts, coins). Draws nothing if Skia cannot read it: these are decoration, never information.
 */
import { useMemo } from 'react';
import { Canvas, ImageSVG, Skia, type SkSVG } from '@shopify/react-native-skia';

const kept = new Map<string, SkSVG | null>();

/** Skia draws an SVG at its own written size (docs/DECISIONS.md, M1a), so the size is written into the drawing. */
function sized(svg: string, width: number, height: number): string {
  return svg.replace(/^<svg([^>]*?) width="[^"]*" height="[^"]*"/, `<svg$1 width="${width.toFixed(1)}" height="${height.toFixed(1)}"`);
}

function parse(svg: string): SkSVG | null {
  if (kept.has(svg)) return kept.get(svg) ?? null;
  let out: SkSVG | null;
  try {
    out = Skia.SVG.MakeFromString(svg);
  } catch {
    out = null;
  }
  if (kept.size > 64) kept.delete(kept.keys().next().value as string);
  kept.set(svg, out);
  return out;
}

export function ArtSvg({ svg, width, height, testID }: { svg: string; width: number; height: number; testID?: string }) {
  const parsed = useMemo(() => parse(sized(svg, width, height)), [svg, width, height]);
  if (!parsed) return null;
  return (
    <Canvas testID={testID} style={{ width, height }} pointerEvents="none">
      <ImageSVG svg={parsed} x={0} y={0} width={width} height={height} />
    </Canvas>
  );
}
