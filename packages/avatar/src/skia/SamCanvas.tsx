/**
 * Sam drawn on the phone with react-native-skia (TECH-COMPLIANCE 1: one drawing path).
 * The drawing is renderSam(state), the one drawing API, prepared for Skia (toSkiaSvg) and parsed once per state;
 * parsed drawings are kept, so moving between days or items only swaps a ready picture.
 * If Skia cannot draw it, the bundled flat picture for that base and day is shown instead (ARCHITECTURE-RULES 9.4).
 */
import { useMemo, type ReactNode } from 'react';
import { Image, PixelRatio } from 'react-native';
import { BlendColor, Canvas, Group, Image as SkiaImage, ImageSVG, Paint, Skia, type SkImage, type SkSVG } from '@shopify/react-native-skia';
import { renderSam, clampDay, GOLDEN_LOOKS, type Base, type SamLook, type SamState } from '../sam';
import { toSkiaSvg } from '../skiaSvg';
import { FALLBACKS } from './fallbacks';

/**
 * Every day is drawn in a 420 x 640 frame: the width of the days 0 to 6 drawing (golden.py widens it so the
 * wild hair and flies are never clipped). The narrower day 7 drawing sits centred in it at the same scale,
 * so Sam keeps the same height every day (GRUMANI.md section 11).
 */
export const SAM_ASPECT = 420 / 640;
const MAX_KEPT = 160;
const kept = new Map<string, SkSVG | null>();

function keyOf(state: SamState, height: number): string {
  return `${height.toFixed(1)}|${JSON.stringify({ ...state, day: clampDay(state.day) })}`;
}

/** From day 7 his drawing is 300 wide, centred in the 420 frame: say so, so an arm stretched out is never cut off. */
const inFrame = (svg: string): string => svg.replace('viewBox="0 0 300 640"', 'viewBox="-60 0 420 640"');

/** The parsed Skia drawing for a state and canvas height (null if Skia could not read it). */
export function samSkSvg(state: SamState, height: number): SkSVG | null {
  const key = keyOf(state, height);
  if (kept.has(key)) return kept.get(key) ?? null;
  let svg: SkSVG | null;
  try {
    svg = Skia.SVG.MakeFromString(toSkiaSvg(inFrame(renderSam(state)), { width: height * SAM_ASPECT, height }));
  } catch {
    svg = null;
  }
  if (kept.size >= MAX_KEPT) kept.delete(kept.keys().next().value as string);
  kept.set(key, svg);
  return svg;
}

/**
 * Finished pictures (26 Dec): a drawing painted once, at the screen's own sharpness, so showing it is a plain copy. For
 * movement made of whole pictures (the gym's curl): painting a drawing afresh for each took a phone too long. Kept only
 * while someone holds them (holdSamPictures), because each is a few megabytes.
 */
const painted = new Map<string, SkImage>();
let holders = 0;
let clearing: ReturnType<typeof setTimeout> | undefined;

export function paintSam(state: SamState, height: number): void {
  const key = keyOf(state, height);
  if (painted.has(key)) return;
  const svg = samSkSvg(state, height);
  if (!svg) return;
  try {
    const r = PixelRatio.get();
    const surface = Skia.Surface.MakeOffscreen(Math.ceil(height * SAM_ASPECT * r), Math.ceil(height * r));
    if (!surface) return;
    const canvas = surface.getCanvas();
    canvas.scale(r, r);
    canvas.drawSvg(svg, height * SAM_ASPECT, height);
    surface.flush();
    const picture = surface.makeImageSnapshot().makeNonTextureImage();
    if (picture) painted.set(key, picture);
  } catch {
    // No finished picture: the drawing itself is shown, as everywhere else.
  }
}

/** Keeps the finished pictures until the returned function is called (and a moment longer, for the next screen). */
export function holdSamPictures(): () => void {
  holders += 1;
  clearTimeout(clearing);
  return () => {
    holders -= 1;
    if (holders > 0) return;
    clearing = setTimeout(() => {
      if (holders === 0) painted.clear();
    }, 2000);
  };
}

/** Parses every day for a look ahead of time, a few per frame, so a day slider never waits. */
export function preloadSamDays(base: Base, height: number, look: SamLook = GOLDEN_LOOKS[base], perFrame = 3): () => void {
  let day = 0;
  let cancelled = false;
  const step = (): void => {
    if (cancelled) return;
    for (let i = 0; i < perFrame && day <= 30; i++, day++) samSkSvg({ base, day, look }, height);
    if (day <= 30) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return () => {
    cancelled = true;
  };
}

/** The bundled flat picture of Sam for a base and day: never a blank space. */
export function SamFallback({ base, day, height, testID }: { base: Base; day: number; height: number; testID?: string }) {
  return <Image testID={testID} accessibilityLabel="Sam" source={FALLBACKS[base][clampDay(day)]!} style={{ width: height * SAM_ASPECT, height }} resizeMode="contain" />;
}

export interface SamCanvasProps {
  /** everything that decides how Sam looks (renderSam's input) */
  state: SamState;
  /** Height in points; the width follows Sam's proportions. */
  height: number;
  /** Shown if the drawing cannot be made; defaults to the bundled flat picture for the day. */
  fallback?: ReactNode;
  /** Draw him as a flat silhouette in this colour ("Revealed at birth": nobody sees him before the reveal). */
  silhouette?: string;
  /** Show only this window of him, in points of a drawing `height` tall (the shop's close-ups): the canvas is that size. */
  crop?: { x: number; y: number; width: number; height: number };
  testID?: string;
}

export function SamCanvas({ state, height, fallback, silhouette, crop, testID }: SamCanvasProps) {
  const svg = useMemo(() => samSkSvg(state, height), [state, height]);
  const width = height * SAM_ASPECT;
  if (!svg) return <>{fallback ?? <SamFallback base={state.base} day={state.day} height={height} testID={testID ? `${testID}-fallback` : undefined} />}</>;
  if (crop) {
    return (
      <Canvas testID={testID} style={{ width: crop.width, height: crop.height }}>
        <ImageSVG svg={svg} x={-crop.x} y={-crop.y} width={width} height={height} />
      </Canvas>
    );
  }
  return (
    <Canvas testID={testID} style={{ width, height }}>
      {silhouette ? (
        <Group
          layer={
            <Paint>
              <BlendColor color={silhouette} mode="srcIn" />
            </Paint>
          }
        >
          <ImageSVG svg={svg} x={0} y={0} width={width} height={height} />
        </Group>
      ) : (
        <ImageSVG svg={svg} x={0} y={0} width={width} height={height} />
      )}
    </Canvas>
  );
}

export interface SamBlinkCanvasProps {
  /** Sam as he is */
  state: SamState;
  /** the same Sam with his eyes shut */
  shut: SamState;
  /** show the eyes-shut picture */
  eyesShut: boolean;
  height: number;
  testID?: string;
}

/**
 * Sam and his blink in ONE canvas (two pictures, one shown). Two canvases swapped by opacity flickered on phones:
 * a hidden Skia canvas may not keep its picture, so every blink could show an empty frame.
 */
export function SamBlinkCanvas({ state, shut, eyesShut, height, testID }: SamBlinkCanvasProps) {
  const open = useMemo(() => samSkSvg(state, height), [state, height]);
  const closed = useMemo(() => samSkSvg(shut, height), [shut, height]);
  const width = height * SAM_ASPECT;
  if (!open) return <SamFallback base={state.base} day={state.day} height={height} testID={testID ? `${testID}-fallback` : undefined} />;
  const pic = eyesShut && closed ? closed : open;
  const ready = painted.size > 0 ? painted.get(keyOf(eyesShut && closed ? shut : state, height)) : undefined;
  return (
    <Canvas testID={testID} style={{ width, height }}>
      {ready ? <SkiaImage image={ready} x={0} y={0} width={width} height={height} fit="fill" /> : <ImageSVG svg={pic} x={0} y={0} width={width} height={height} />}
    </Canvas>
  );
}
