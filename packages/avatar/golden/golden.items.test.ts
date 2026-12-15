/**
 * The golden drawing test for items (M1b): every top, bottom, shoe, hat and accessory on its own, rendered from the
 * port and from the golden SVG with resvg; the pixels must match. Split from golden.test.ts to keep each file short.
 */
import { describe, expect, it } from 'vitest';
import { MAX_DIFFERENT_SHARE, compareEntry, readManifest } from './compare';

const all = readManifest();
const items = all.filter((e) => e.kind === 'item');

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
