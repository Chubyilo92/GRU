/** The phone version (prepared for Skia) of every item drawing still draws its golden (M1b). */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { toSkiaSvg } from '../src/index';
import { GOLDEN_DIR, MAX_DIFFERENT_SHARE, comparePixels, portSvg, readManifest } from './compare';

const all = readManifest();
const items = all.filter((e) => e.kind === 'item');

describe('the phone version of every item still draws the golden', () => {
  it.each(items.map((e) => [e.file, e] as const))('%s at full size', (_f, e) => {
    const r = comparePixels(e.file, toSkiaSvg(portSvg(e)), readFileSync(join(GOLDEN_DIR, e.file), 'utf8'));
    expect(r.share, `${r.differentPixels} pixels differ`).toBeLessThanOrEqual(MAX_DIFFERENT_SHARE);
  });
});
