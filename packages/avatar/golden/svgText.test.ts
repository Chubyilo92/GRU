/**
 * Strict check of the port: each day drawing equals its golden SVG token for token, numbers compared
 * as numbers (Python prints 98.0 where JavaScript prints 98). It pinpoints any slip in the port;
 * the pixel test (golden.test.ts) is the acceptance test.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GOLDEN_DIR, firstDifference, portSvg, readManifest } from './compare';

const days = readManifest().filter((e) => e.kind === 'day');

describe('the port draws exactly what the Python engine draws (text)', () => {
  it('covers both bases, days 0 to 30', () => expect(days.length).toBe(62));
  it.each(days.map((e) => [e.file, e] as const))('%s', (_f, e) => {
    expect(firstDifference(portSvg(e), readFileSync(join(GOLDEN_DIR, e.file), 'utf8'))).toBeNull();
  });
  it('the check itself catches a one-number change', () => {
    const e = days[8]!;
    const golden = readFileSync(join(GOLDEN_DIR, e.file), 'utf8');
    expect(firstDifference(portSvg(e).replace(/rx="(\d+)/, (_m, a: string) => `rx="${Number(a) + 0.01}`), golden)).not.toBeNull();
  });
});
