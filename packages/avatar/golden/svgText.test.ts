/**
 * Strict check of the port: each day and item drawing equals its golden SVG token for token, numbers compared
 * as numbers (Python prints 98.0 where JavaScript prints 98). It pinpoints any slip in the port;
 * the pixel test (golden.test.ts) is the acceptance test.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GOLDEN_DIR, firstDifference, portSvg, readManifest } from './compare';

const days = readManifest().filter((e) => e.kind === 'day');
const items = readManifest().filter((e) => e.kind === 'item');

describe('the port draws exactly what the Python engine draws (text)', () => {
  it('covers both bases, days 0 to 30, and all 154 item drawings', () => expect([days.length, items.length]).toEqual([62, 154]));
  it.each(days.map((e) => [e.file, e] as const))('%s', (_f, e) => {
    expect(firstDifference(portSvg(e), readFileSync(join(GOLDEN_DIR, e.file), 'utf8'))).toBeNull();
  });
  it.each(items.map((e) => [e.file, e] as const))('%s', (_f, e) => {
    expect(firstDifference(portSvg(e), readFileSync(join(GOLDEN_DIR, e.file), 'utf8'))).toBeNull();
  });
  it('the check itself catches a one-number change', () => {
    const e = days[8]!;
    const golden = readFileSync(join(GOLDEN_DIR, e.file), 'utf8');
    expect(firstDifference(portSvg(e).replace(/rx="(\d+)/, (_m, a: string) => `rx="${Number(a) + 0.01}`), golden)).not.toBeNull();
  });
});

describe('recovery makes sense day by day (decided 15 Dec)', () => {
  const count = (svg: string, re: RegExp): number => (svg.match(re) ?? []).length;
  const flies = (s: string) => count(s, /rx="5" ry="4" style="fill:#1d1d1d|rx="4.5" ry="3.5" style="fill:#1C1C20/g);
  const smell = (s: string) => count(s, /stroke:#8C9A63/g) / 3;
  const acne = (s: string) => count(s, /fill:#C8434E|fill:#8E3A48|fill:#D4504C/g);
  const stains = (s: string) => count(s, /fill:#6E5126|fill:#7A5A2E|fill:#B8322A|fill:#5A3A1E|fill:#6A5233|fill:#4A4030/g);
  for (const base of ['m', 'f'] as const) {
    it(`${base}: flies, smell, acne and stains never go up between day 0 and day 10`, () => {
      const days = Array.from({ length: 11 }, (_, d) => portSvg({ kind: 'day', base, day: d, file: '' }));
      for (const measure of [flies, smell, acne, stains]) {
        const v = days.map(measure);
        for (let d = 1; d <= 10; d++) expect(v[d], `day ${d}: ${v.join(',')}`).toBeLessThanOrEqual(v[d - 1]!);
        expect(v[10]).toBe(0);
      }
      expect(days.map(smell).slice(0, 7)).toEqual([6, 5, 4, 3, 2, 1, 0]);
      expect(days.map(flies).slice(0, 7)).toEqual([10, 7, 5, 3, 2, 1, 0]);
    });
  }
});
