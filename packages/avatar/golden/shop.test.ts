import { describe, expect, it } from 'vitest';
import { drawnOutfit, ITEM_CLASHES, PLAIN_LOOK, shopItems, starterOutfit, type OutfitSlot } from '@grumani/config';
import { ACCS, BOTTOMS, CLASH, HATS, PREMIUM_ACCS, PREMIUM_BOTTOMS, PREMIUM_HATS, PREMIUM_ITEMS, PREMIUM_SHOES, PREMIUM_TOPS, renderSam, SHOES, TOPS } from '../src';

/** The shop's catalogue (packages/config) against the drawing engine's: the server cannot import the engine. */
const names = (slot: OutfitSlot) => shopItems.filter((i) => i.slot === slot).map((i) => i.name).sort();
const noNone = (l: readonly string[]) => l.filter((n) => n !== 'None').sort();

describe('the shop sells exactly what can be drawn', () => {
  it('all 65 clothes, hats and accessories, each in its own category', () => {
    expect(names('top')).toEqual(noNone([...TOPS, ...PREMIUM_TOPS]));
    expect(names('bottom')).toEqual(noNone([...BOTTOMS, ...PREMIUM_BOTTOMS]));
    expect(names('shoes')).toEqual(noNone([...SHOES, ...PREMIUM_SHOES]));
    expect(names('hat')).toEqual(noNone([...HATS, ...PREMIUM_HATS]));
    expect(names('acc')).toEqual(noNone([...ACCS, ...PREMIUM_ACCS]));
  });
  it('the Premium ones are the 32 of GRUMANI section 7', () => {
    const clothes = shopItems.filter((i) => i.section !== 'room' && i.section !== 'hair');
    expect(clothes).toHaveLength(65);
    expect(clothes.filter((i) => i.price === null).map((i) => i.name).sort()).toEqual([...PREMIUM_ITEMS].sort());
  });
  it('the same clashes', () => {
    expect(ITEM_CLASHES).toEqual(CLASH);
  });
  it('every item draws in every colour, and each colour looks different; every hairstyle draws on both bodies', () => {
    const start = starterOutfit(PLAIN_LOOK.m);
    for (const i of shopItems) {
      if (i.slot === 'room' || i.slot === 'hairColour') continue;
      const seen = new Set<string>();
      for (let colour = 0; colour < i.colours.length; colour++) {
        const worn = { item: i.id, colour };
        const d = drawnOutfit(i.slot === 'acc' ? { ...start, accs: [worn] } : { ...start, [i.slot]: worn });
        for (const base of i.slot === 'hair' ? (['m', 'f'] as const) : (['m'] as const)) {
          seen.add(renderSam({ base, day: 30, look: { ...PLAIN_LOOK[base], style: d.style, hcol: d.hcol, top: d.top, bottom: d.bottom, shoes: d.shoes }, wearing: { hat: d.hat, accs: d.accs, colours: d.colours } }));
        }
      }
      expect(seen.size, i.name).toBe(i.slot === 'hair' ? 2 : i.colours.length);
    }
  });
});

describe('clothes fit together (owner, 23 Dec)', () => {
  const at = (svg: string, colour: string) => svg.includes(colour);
  it('no hair above a closed hat: every hairstyle under every hat is cut at the hat line', () => {
    for (const hat of ['Cap', 'Beanie', 'Cowboy hat', 'Fur trapper hat', 'Beret', 'Bandana', 'Bucket hat', 'Durag', 'Backwards cap']) {
      const svg = renderSam({ base: 'm', day: 12, look: { ...PLAIN_LOOK.m, style: 'Quiff', hcol: 10 }, wearing: { hat }, id: 'x' });
      expect(svg, hat).toContain('clip-path="url(#xhf)"');
    }
  });
  it('boots go over narrow trousers, and under wide ones', () => {
    const order = (bottom: string) => {
      const svg = renderSam({ base: 'm', day: 12, look: { ...PLAIN_LOOK.m, bottom, shoes: 'Boots' }, id: 'x' });
      return svg.indexOf('#A0744A') > svg.indexOf('fill:url(#xj)');
    };
    expect(order('Joggers')).toBe(true);
    expect(order('Dark jeans')).toBe(true);
    expect(order('Baggy grey jeans')).toBe(false);
  });
  it('a painted shoe keeps its sole, a painted graphic tee its smiley', () => {
    const shoe = renderSam({ base: 'm', day: 12, look: { ...PLAIN_LOOK.m, shoes: 'Black trainers' }, wearing: { colours: { shoes: '!#C8323C' } } });
    expect(at(shoe, '#C8323C') && at(shoe, '#F2F2F2')).toBe(true);
    const tee = renderSam({ base: 'm', day: 12, look: { ...PLAIN_LOOK.m, top: 'Graphic tee' }, wearing: { colours: { top: '!#C8323C' } } });
    expect(at(tee, '#FFC23A')).toBe(true);
  });
});
