import { describe, expect, it } from 'vitest';
import { CARD_IDS, cardOptions, lookFromPicks, PLAIN_LOOK } from '@grumani/config';
import { stackFor as engineStack, type WebChoice } from '../../../packages/avatar/src/webLayers';
import { stackFor } from './layers';

/** The web page's copy of the layer rules must name exactly the pictures the export makes. */
describe('web layer stacks match packages/avatar', () => {
  it('for every option of every card, on every moment, both bases', () => {
    for (const base of ['m', 'f'] as const) {
      for (const card of CARD_IDS) {
        for (const option of cardOptions(card, base)) {
          const look = lookFromPicks(base, { [card]: option }, PLAIN_LOOK[base]);
          const choice: WebChoice = { ...look, base };
          for (const m of ['build', 'goal', 'day0'] as const) expect(stackFor(m, look)).toEqual(engineStack(m, choice));
        }
      }
    }
  });
  it('Neither is drawn on the Boy body', () => {
    const look = { ...PLAIN_LOOK.m, base: 'n' as const };
    expect(stackFor('build', look)).toEqual(stackFor('build', { ...look, base: 'm' }));
  });
});
