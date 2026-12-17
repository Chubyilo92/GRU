import { describe, expect, it } from 'vitest';
import * as parts from '@grumani/config';
import { ACCS, BOTTOMS, BROWS, EYE_COLS, EYES, FEMALE_HAIR, HAIR_COLS, HATS, MALE_HAIR, MOUTHS, NOSES, PREMIUM_ITEMS, SHOES, TONES, TOPS } from '../src/engine/data';
import { defaultChoice } from '../src/webLayers';
import { renderSam } from '../src/sam';

/**
 * The part cards (packages/config parts.ts) must offer exactly what the drawing catalogue draws, minus Premium items
 * (GRUMANI.md section 16, decision 3), so the server, the app and the web page always offer the same options.
 */
const creation = (items: readonly string[]) => items.filter((i) => i !== 'None' && !PREMIUM_ITEMS.has(i));

describe('the part cards match the drawing catalogue', () => {
  it('names and order', () => {
    expect(parts.TONE_NAMES).toEqual(TONES.map((t) => t[0]));
    expect(parts.HAIR_COLOUR_NAMES).toEqual(HAIR_COLS.map((t) => t[0]));
    expect(parts.EYE_COLOUR_NAMES).toEqual(EYE_COLS.map((t) => t[0]));
    expect(parts.EYE_NAMES).toEqual(EYES);
    expect(parts.BROW_NAMES).toEqual(BROWS);
    expect(parts.NOSE_NAMES).toEqual(NOSES);
    expect(parts.MOUTH_NAMES).toEqual(MOUTHS);
    expect(parts.MALE_HAIR_NAMES).toEqual(MALE_HAIR);
    expect(parts.FEMALE_HAIR_NAMES).toEqual(FEMALE_HAIR);
    expect(parts.CREATION_TOPS).toEqual(creation(TOPS));
    expect(parts.CREATION_BOTTOMS).toEqual(creation(BOTTOMS));
    expect(parts.CREATION_SHOES).toEqual(creation(SHOES));
    expect(parts.CREATION_HATS).toEqual(creation(HATS));
    expect(parts.CREATION_ACCS).toEqual(creation(ACCS));
  });

  it('every option of every card draws', () => {
    for (const base of ['m', 'f'] as const) {
      for (const card of parts.CARD_IDS) {
        for (const option of parts.cardOptions(card, base)) {
          const look = parts.lookFromPicks(base, { [card]: option }, parts.PLAIN_LOOK[base]);
          const svg = renderSam({
            base,
            day: 10,
            look: { style: look.style, hcol: look.hcol, tone: look.tone, ecol: look.ecol, top: look.top, bottom: look.bottom, shoes: look.shoes, ey: look.ey, br: look.br, no: look.no, mo: look.mo },
            wearing: { hat: look.hat, accs: look.acc === 'None' ? [] : [look.acc] },
          });
          expect(svg.length).toBeGreaterThan(1000);
        }
      }
    }
  });

  it('the plain body is the web build moment', () => {
    for (const base of ['m', 'f'] as const) {
      const d = defaultChoice(base);
      expect([parts.PLAIN_LOOK[base].top, parts.PLAIN_LOOK[base].bottom, parts.PLAIN_LOOK[base].shoes]).toEqual([d.top, d.bottom, d.shoes]);
    }
  });
});
