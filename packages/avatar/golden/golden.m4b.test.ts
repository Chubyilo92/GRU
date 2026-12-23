/**
 * The golden drawing test for M4b (docs/build/M4b.md "Port them with golden checks like M1"): Sam's 8 mood faces,
 * his poses and the blink, on both bases and on both engines, against the Python engine's own drawings
 * (packages/avatar/golden/m4b/, made by make.py from design/renderer). Text must match number for number, and the
 * pixels within the same tolerance as M1.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderSam, toSkiaSvg, type Mood, type PoseName } from '../src/index';
import { MAX_DIFFERENT_SHARE, comparePixels, firstDifference } from './compare';

interface Entry {
  file: string;
  base: 'm' | 'f';
  day: number;
  mood?: Mood;
  pose?: PoseName;
  blink?: boolean;
}

const DIR = join(__dirname, 'm4b');
const entries = (JSON.parse(readFileSync(join(DIR, 'manifest.json'), 'utf8')) as { files: Entry[] }).files;
const port = (e: Entry) => renderSam({ base: e.base, day: e.day, mood: e.mood, pose: e.pose, blink: e.blink, asDrawn: true });

describe('golden drawings: mood faces, poses and the blink (M4b)', () => {
  it('covers all 8 moods and every pose on both bases', () => {
    expect(new Set(entries.map((e) => e.mood).filter(Boolean)).size).toBe(8);
    expect(new Set(entries.map((e) => e.pose).filter(Boolean))).toEqual(new Set(['wave', 'eat', 'shower', 'quiz', 'gym', 'tidy', 'reveal', 'celebrate', 'slump']));
    expect(new Set(entries.map((e) => e.base))).toEqual(new Set(['m', 'f']));
  });

  it.each(entries.map((e) => [e.file, e] as const))('%s', (_f, e) => {
    const golden = readFileSync(join(DIR, e.file), 'utf8');
    const ours = port(e);
    expect(firstDifference(ours, golden)).toBeNull();
    const r = comparePixels(e.file, ours, golden);
    expect(r.share, `${r.differentPixels} pixels differ (max channel change ${r.maxChannelDelta})`).toBeLessThanOrEqual(MAX_DIFFERENT_SHARE);
  });

  it.each(entries.filter((_, i) => i % 6 === 0).map((e) => [e.file, e] as const))('%s, prepared for the phone (Skia)', (_f, e) => {
    const r = comparePixels(e.file, toSkiaSvg(port(e)), readFileSync(join(DIR, e.file), 'utf8'));
    expect(r.share, `${r.differentPixels} pixels differ`).toBeLessThanOrEqual(MAX_DIFFERENT_SHARE);
  });

  it('a mood changes only the face: the same day without a mood is a different drawing', () => {
    const plain = renderSam({ base: 'm', day: 10 });
    const happy = renderSam({ base: 'm', day: 10, mood: 'happy' });
    expect(happy).not.toBe(plain);
    expect(comparePixels('x', happy, plain).share).toBeLessThan(0.02);
  });
});
