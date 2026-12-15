/**
 * The golden comparison (CLAUDE.md "The one hard part"; docs/build/M1a.md).
 * Renders the port's drawing and the golden SVG from design/golden/ with resvg and compares the pixels.
 * Node only: used by the tests and by `npm run golden`, never shipped in the app.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { renderSamSvg, type Base } from '../src/index';

export const GOLDEN_DIR = join(__dirname, '..', '..', '..', 'design', 'golden');

export interface ManifestEntry {
  kind: 'day' | 'item';
  base: Base;
  day?: number;
  slot?: string;
  item?: string;
  state?: string;
  file: string;
}

export function readManifest(): ManifestEntry[] {
  return (JSON.parse(readFileSync(join(GOLDEN_DIR, 'manifest.json'), 'utf8')) as { files: ManifestEntry[] }).files;
}

/** The port's drawing for a manifest entry. M1a draws the day entries; items arrive in M1b. */
export function portSvg(e: ManifestEntry): string {
  if (e.kind === 'day') return renderSamSvg(e.base, e.day!);
  throw new Error(`item entries are ported in M1b: ${e.file}`);
}

/** Small tolerance: a pixel counts as different if a channel moves by more than this (0..255)... */
export const CHANNEL_TOLERANCE = 8;
/** ...and a drawing fails if more than this share of its pixels differ. */
export const MAX_DIFFERENT_SHARE = 0.0005;

export function rasterise(svg: string, width?: number): { width: number; height: number; pixels: Uint8Array; png: Buffer } {
  const fitTo = width ? ({ mode: 'width', value: width } as const) : ({ mode: 'original' } as const);
  const img = new Resvg(svg, { fitTo, background: 'rgba(0,0,0,0)', font: { loadSystemFonts: false } }).render();
  return { width: img.width, height: img.height, pixels: img.pixels as Uint8Array, png: img.asPng() };
}

export interface PixelResult {
  file: string;
  width: number;
  height: number;
  differentPixels: number;
  share: number;
  maxChannelDelta: number;
  pass: boolean;
}

/** goldenWidth: draw the golden at this width (to compare a drawing sized for a smaller canvas). */
export function comparePixels(file: string, portSvgText: string, goldenSvgText: string, goldenWidth?: number): PixelResult {
  const a = rasterise(portSvgText);
  const b = rasterise(goldenSvgText, goldenWidth);
  if (a.width !== b.width || a.height !== b.height) {
    return { file, width: a.width, height: a.height, differentPixels: a.width * a.height, share: 1, maxChannelDelta: 255, pass: false };
  }
  let different = 0;
  let maxDelta = 0;
  for (let i = 0; i < a.pixels.length; i += 4) {
    let px = 0;
    for (let c = 0; c < 4; c++) px = Math.max(px, Math.abs(a.pixels[i + c]! - b.pixels[i + c]!));
    if (px > maxDelta) maxDelta = px;
    if (px > CHANNEL_TOLERANCE) different++;
  }
  const share = different / (a.width * a.height);
  return { file, width: a.width, height: a.height, differentPixels: different, share, maxChannelDelta: maxDelta, pass: share <= MAX_DIFFERENT_SHARE };
}

export function compareEntry(e: ManifestEntry): PixelResult {
  return comparePixels(e.file, portSvg(e), readFileSync(join(GOLDEN_DIR, e.file), 'utf8'));
}

const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
/** Strict text check: equal token for token, numbers compared as numbers. Returns null when equal. */
export function firstDifference(a: string, b: string): string | null {
  const ta = a.split(NUM);
  const tb = b.split(NUM);
  const na = a.match(NUM) ?? [];
  const nb = b.match(NUM) ?? [];
  for (let i = 0; i < Math.max(ta.length, tb.length); i++) {
    if (ta[i] !== tb[i]) return `text differs: ${JSON.stringify((ta[i] ?? '').slice(0, 80))} vs ${JSON.stringify((tb[i] ?? '').slice(0, 80))} after ${JSON.stringify(ta.slice(Math.max(0, i - 3), i).join('#').slice(-120))}`;
    if (i < Math.max(na.length, nb.length)) {
      const x = Number(na[i]);
      const y = Number(nb[i]);
      if (!(na[i] === nb[i] || x === y || Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(x)))) {
        return `number differs: ${na[i]} vs ${nb[i]} after ${JSON.stringify(ta.slice(Math.max(0, i - 4), i + 1).join('#').slice(-160))}`;
      }
    }
  }
  return null;
}
