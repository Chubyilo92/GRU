/**
 * Clothes that fit together (owner, 23 Dec): two pieces must never use one name for two different colours or cut-outs,
 * or the second is drawn in the first one's (a tracksuit jacket turned leather trousers blue, a raised arm took the
 * open shirt's sleeves away).
 */
import { describe, expect, it } from 'vitest';
import { shopItems } from '@grumani/config';
import { POSE_NAMES, renderSam, type SamState } from '../src/index';

const by = (section: string) => shopItems.filter((i) => i.section === section).map((i) => i.name);
const twice = (state: SamState): string[] => {
  const seen = new Map<string, string>();
  const out: string[] = [];
  for (const m of renderSam(state).matchAll(/<(linearGradient|radialGradient|filter|clipPath|mask) id="([^"]+)"[\s\S]*?<\/\1>/g)) {
    const before = seen.get(m[2]!);
    if (before !== undefined && before !== m[0]) out.push(m[2]!);
    seen.set(m[2]!, m[0]);
  }
  return out;
};

describe('clothes that fit together', () => {
  it('no top and bottom share a colour name', () => {
    for (const top of by('tops')) for (const bottom of by('bottoms')) expect(twice({ base: 'm', day: 10, wearing: { top, bottom } }), `${top} + ${bottom}`).toEqual([]);
  });
  it('no pose takes a colour from a top, a hat or an accessory', () => {
    for (const pose of POSE_NAMES) {
      for (const top of by('tops')) expect(twice({ base: 'f', day: 10, pose, wearing: { top } }), `${pose} + ${top}`).toEqual([]);
      for (const hat of by('hats')) for (const acc of by('accessories')) expect(twice({ base: 'm', day: 10, pose, wearing: { hat, accs: [acc] } }), `${pose} + ${hat} + ${acc}`).toEqual([]);
    }
  });
});
