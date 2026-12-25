/**
 * Clothes that fit together (owner, 23 Dec): two pieces must never use one name for two different colours or cut-outs,
 * or the second is drawn in the first one's (a tracksuit jacket turned leather trousers blue, a raised arm took the
 * open shirt's sleeves away).
 */
import { describe, expect, it } from 'vitest';
import { shopItems } from '@grumani/config';
import { FITTED_POSES } from '../src/engine/arms';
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

describe('raised arms (owner, 23 Dec)', () => {
  it('are one limb: no arm is cut out and turned, and both hands have fingers', () => {
    const svg = renderSam({ base: 'm', day: 14, pose: 'celebrate' });
    expect(svg).not.toContain('gm14body');
    expect(svg.match(/stroke-width:5\.4/g)).toHaveLength(8);
  });
  it('every top but the tank top has a sleeve on a raised arm, dyed with it', () => {
    for (const top of by('tops')) {
      const up = renderSam({ base: 'm', day: 14, pose: 'celebrate', wearing: { top } });
      const bare = renderSam({ base: 'm', day: 14, pose: 'celebrate', wearing: { top: 'Tank top' } });
      if (top !== 'Tank top') expect(up.split('</g>').slice(-3).join(''), top).not.toBe(bare.split('</g>').slice(-3).join(''));
    }
  });
  it('never bend the wrong way at the elbow', () => {
    for (const [name, p] of Object.entries(FITTED_POSES)) for (const a of [p.L, p.R]) if (a && name !== 'tidy') expect(a.fore, name).toBeGreaterThanOrEqual(a.upper);
  });
  it('go up in steps, and a resting Sam is not touched by a pose drawn before him', () => {
    const rest = renderSam({ base: 'm', day: 14 });
    const steps = [0.2, 0.5, 0.8, 1].map((armsAt) => renderSam({ base: 'm', day: 14, pose: 'celebrate', armsAt }));
    expect(new Set(steps).size).toBe(4);
    expect(renderSam({ base: 'm', day: 14 })).toBe(rest);
  });
});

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

describe('the gym (owner, 25 Dec: he always holds the weights)', () => {
  it('both dumbbells are in his hands with the arms down, halfway and up, on every kind of day', () => {
    for (const base of ['m', 'f'] as const) for (const day of [0, 3, 6, 7, 10, 20, 30]) for (const armsAt of [0, 0.3, 0.6, 1]) {
      const svg = renderSam({ base, day, pose: 'gym', armsAt, noFlies: true });
      const bars = svg.split(day <= 6 ? 'width="44" height="6"' : 'width="44" height="8"').length - 1;
      expect(bars, `${base} day ${day} at ${armsAt}`).toBe(2);
      expect(svg).not.toContain('NaN');
    }
  });
});
