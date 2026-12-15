/**
 * The item preview "shows every item with no clipping" (docs/build/M1b.md): every one of the 65 items, on both
 * bases, on the day 30 look and on the heavier day 7 body, drawn in the phone's 420 x 640 frame (SamCanvas),
 * leaves the frame's edges clear. A drawing that reached an edge would be cut off on the phone.
 */
import { describe, expect, it } from 'vitest';
import { ACCS, BOTTOMS, HATS, PREMIUM_ACCS, PREMIUM_BOTTOMS, PREMIUM_HATS, PREMIUM_SHOES, PREMIUM_TOPS, SHOES, TOPS, renderSam, toSkiaSvg, type SamState, type Wearing } from '../src/index';
import { rasterise } from './compare';

const items: [keyof Wearing | 'acc', string][] = [
  ...[...TOPS, ...PREMIUM_TOPS].map((n) => ['top', n] as ['top', string]),
  ...[...BOTTOMS, ...PREMIUM_BOTTOMS].map((n) => ['bottom', n] as ['bottom', string]),
  ...[...SHOES, ...PREMIUM_SHOES].map((n) => ['shoes', n] as ['shoes', string]),
  ...[...HATS, ...PREMIUM_HATS].filter((n) => n !== 'None').map((n) => ['hat', n] as ['hat', string]),
  ...[...ACCS, ...PREMIUM_ACCS].filter((n) => n !== 'None').map((n) => ['acc', n] as ['acc', string]),
];

/**
 * Largest alpha (0..255) found along the top, left and right edges (2 pixels deep), and along the bottom edge.
 * The bottom is counted apart: the soft floor shadow under the feet fades out at the bottom edge by design.
 */
function edgeAlpha(svg: string): number {
  const r = rasterise(svg);
  const band = 2;
  let sides = 0;
  let bottom = 0;
  for (let y = 0; y < r.height; y++) {
    for (let x = 0; x < r.width; x++) {
      const a = r.pixels[(y * r.width + x) * 4 + 3]!;
      if (y >= r.height - band) bottom = Math.max(bottom, a);
      else if (x < band || x >= r.width - band || y < band) sides = Math.max(sides, a);
    }
  }
  // a faint shadow (under 40 of 255) is allowed at the bottom; anything solid there would be cut-off feet
  return Math.max(sides, bottom >= 40 ? bottom : 0);
}

describe('no item is clipped in the phone frame', () => {
  it('lists all 65 items', () => expect(items).toHaveLength(65));
  for (const base of ['m', 'f'] as const) {
    it.each(items.map(([slot, name]) => [`${slot} ${name}`, slot, name] as const))(`${base}: %s`, (_l, slot, name) => {
      const wearing: Wearing = slot === 'acc' ? { accs: [name] } : { [slot]: name };
      for (const s of [{ base, day: 30, wearing }, { base, day: 7, bad: 0.55, wearing }] as SamState[]) {
        // the phone draws at a canvas of height h and width h * 420 / 640 (SamCanvas); 210 x 320 here
        expect(edgeAlpha(toSkiaSvg(renderSam(s), { width: 210, height: 320 })), `day ${s.day}`).toBeLessThan(24);
      }
    });
  }
  // Days 0 to 2: the tips of the wild rock-bottom hair touch the sides of the frame, exactly as in the golden
  // drawings (design/renderer/golden.py's own frame); that is the art itself, noted in docs/PROGRESS.md.
  it('every day 3 to 30 is clear of the edges too', () => {
    for (const base of ['m', 'f'] as const) for (let day = 3; day <= 30; day++) expect(edgeAlpha(toSkiaSvg(renderSam({ base, day }), { width: 210, height: 320 })), `${base} day ${day}`).toBeLessThan(24);
  });
});
