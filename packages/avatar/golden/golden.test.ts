/**
 * The golden drawing test (docs/ARCHITECTURE-RULES.md section 7, docs/build/M1a.md "Done when"):
 * every base and day entry of design/golden/manifest.json is rendered from the port and from the golden SVG
 * with resvg, and the pixels must match within a small tolerance. A failure fails CI.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { toSkiaSvg } from '../src/index';
import { CHANNEL_TOLERANCE, GOLDEN_DIR, MAX_DIFFERENT_SHARE, comparePixels, compareEntry, portSvg, rasterise, readManifest } from './compare';

const all = readManifest();
const days = all.filter((e) => e.kind === 'day');
const items = all.filter((e) => e.kind === 'item');

describe('golden drawings: bases and days (M1a)', () => {
  it.each(days.map((e) => [e.file, e] as const))('%s', (_f, e) => {
    const r = compareEntry(e);
    expect(r.width).toBe(300);
    expect(r.height).toBe(640);
    expect(r.share, `${r.differentPixels} pixels differ (max channel change ${r.maxChannelDelta})`).toBeLessThanOrEqual(MAX_DIFFERENT_SHARE);
  });

  it('the comparison fails when a drawing really differs', () => {
    const e = days[0]!;
    const wrong = comparePixels(e.file, portSvg(days[3]!), portSvg(e));
    expect(wrong.pass).toBe(false);
    expect(CHANNEL_TOLERANCE).toBeLessThan(16);
  });
});

describe('the phone version (prepared for Skia) still draws the golden', () => {
  it.each(days.map((e) => [e.file, e] as const))('%s at full size', (_f, e) => {
    const r = comparePixels(e.file, toSkiaSvg(portSvg(e)), readFileSync(join(GOLDEN_DIR, e.file), 'utf8'));
    expect(r.share, `${r.differentPixels} pixels differ`).toBeLessThanOrEqual(MAX_DIFFERENT_SHARE);
  });
  it.each(items.map((e) => [e.file, e] as const))('%s at full size', (_f, e) => {
    const r = comparePixels(e.file, toSkiaSvg(portSvg(e)), readFileSync(join(GOLDEN_DIR, e.file), 'utf8'));
    expect(r.share, `${r.differentPixels} pixels differ`).toBeLessThanOrEqual(MAX_DIFFERENT_SHARE);
  });
  it.each(days.filter((e) => e.day! % 5 === 0).map((e) => [e.file, e] as const))('%s sized for a 150 x 320 canvas', (_f, e) => {
    const r = comparePixels(e.file, toSkiaSvg(portSvg(e), { width: 150, height: 320 }), readFileSync(join(GOLDEN_DIR, e.file), 'utf8'), 150);
    expect([r.width, r.height]).toEqual([150, 320]);
    expect(r.share, `${r.differentPixels} pixels differ`).toBeLessThanOrEqual(MAX_DIFFERENT_SHARE);
  });
});

describe('on the phone Sam is the same height every day (GRUMANI.md section 11)', () => {
  // The phone draws every day in a 420 x 640 frame (SAM_ASPECT); measure where his opaque pixels start and end.
  const span = (day: number): [number, number] => {
    const r = rasterise(toSkiaSvg(portSvg({ kind: 'day', base: 'm', day, file: '' }), { width: 420, height: 640 }));
    const rows: number[] = [];
    for (let y = 0; y < r.height; y++) {
      for (let x = 0; x < r.width; x++) if (r.pixels[(y * r.width + x) * 4 + 3]! > 200) { rows.push(y); break; }
    }
    return [rows[0]!, rows[rows.length - 1]!];
  };
  it('day 6 (old engine) and day 7 (parts engine) stand on the same line at the same height', () => {
    const [top6, feet6] = span(6);
    const [top7, feet7] = span(7);
    expect(Math.abs(feet6 - feet7)).toBeLessThanOrEqual(2);
    expect(Math.abs((feet6 - top6) - (feet7 - top7)) / (feet7 - top7)).toBeLessThan(0.03);
  });
});

describe('golden drawings: every top, bottom, shoe, hat and accessory (M1b)', () => {
  it('the manifest lists all 216 drawings', () => {
    expect(all.length).toBe(216);
    expect(items.length).toBe(154);
  });
  it.each(items.map((e) => [e.file, e] as const))('%s', (_f, e) => {
    const r = compareEntry(e);
    expect([r.width, r.height]).toEqual([300, 640]);
    expect(r.share, `${r.differentPixels} pixels differ (max channel change ${r.maxChannelDelta})`).toBeLessThanOrEqual(MAX_DIFFERENT_SHARE);
  });
});
