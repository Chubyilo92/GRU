/**
 * Sam drawn on the phone with react-native-skia (TECH-COMPLIANCE 1: one drawing path).
 * The drawing is the engine's SVG (renderSamSvg), prepared for Skia (toSkiaSvg) and parsed once per
 * look and day; parsed drawings are kept, so moving between days only swaps a ready picture.
 */
import { useMemo, type ReactNode } from 'react';
import { Canvas, ImageSVG, Skia, type SkSVG } from '@shopify/react-native-skia';
import { renderSamSvg, clampDay, GOLDEN_LOOKS, type Base, type SamLook } from '../sam';
import { toSkiaSvg } from '../skiaSvg';

/**
 * Every day is drawn in a 420 x 640 frame: the width of the days 0 to 6 drawing (golden.py widens it so the
 * wild hair and flies are never clipped). The narrower day 7 drawing sits centred in it at the same scale,
 * so Sam keeps the same height every day (GRUMANI.md section 11).
 */
export const SAM_ASPECT = 420 / 640;
const MAX_KEPT = 160;
const kept = new Map<string, SkSVG | null>();

function keyOf(base: Base, day: number, look: SamLook, bad: number | undefined, height: number): string {
  return `${base}|${clampDay(day)}|${bad === undefined ? '-' : bad.toFixed(3)}|${height.toFixed(1)}|${JSON.stringify(look)}`;
}

/** The parsed Skia drawing for a base, day, look and canvas height (null if Skia could not read it). */
export function samSkSvg(base: Base, day: number, height: number, look: SamLook = GOLDEN_LOOKS[base], bad?: number): SkSVG | null {
  const key = keyOf(base, day, look, bad, height);
  if (kept.has(key)) return kept.get(key) ?? null;
  let svg: SkSVG | null;
  try {
    svg = Skia.SVG.MakeFromString(toSkiaSvg(renderSamSvg(base, day, look, bad === undefined ? {} : { bad }), { width: height * SAM_ASPECT, height }));
  } catch {
    svg = null;
  }
  if (kept.size >= MAX_KEPT) kept.delete(kept.keys().next().value as string);
  kept.set(key, svg);
  return svg;
}

/** Parses every day for a look ahead of time, a few per frame, so a day slider never waits. */
export function preloadSamDays(base: Base, height: number, look: SamLook = GOLDEN_LOOKS[base], perFrame = 3): () => void {
  let day = 0;
  let cancelled = false;
  const step = (): void => {
    if (cancelled) return;
    for (let i = 0; i < perFrame && day <= 30; i++, day++) samSkSvg(base, day, height, look);
    if (day <= 30) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return () => {
    cancelled = true;
  };
}

export interface SamCanvasProps {
  base: Base;
  day: number;
  look?: SamLook;
  /** Days 7 to 30 only: replaces that day's neglect (0..1). */
  bad?: number;
  /** Height in points; the width follows Sam's proportions. */
  height: number;
  /** Shown if the drawing cannot be made (never a blank space). */
  fallback?: ReactNode;
  testID?: string;
}

export function SamCanvas({ base, day, look, bad, height, fallback = null, testID }: SamCanvasProps) {
  const lk = look ?? GOLDEN_LOOKS[base];
  const svg = useMemo(() => samSkSvg(base, day, height, lk, bad), [base, day, height, lk, bad]);
  const width = height * SAM_ASPECT;
  if (!svg) return <>{fallback}</>;
  return (
    <Canvas testID={testID} style={{ width, height }}>
      <ImageSVG svg={svg} x={0} y={0} width={width} height={height} />
    </Canvas>
  );
}
