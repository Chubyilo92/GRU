import { describe, expect, it } from 'vitest';
import { config, nameOf, PLAIN_LOOK, shopItem, shopItems, starterOutfit, type Outfit, type Worn } from '@grumani/config';
import { chipInAmounts, chipInNeeded, clashOf, colourIsOut, extraColourPrice, outfitLockedUntil, outfitProblem, placeProblem, plusIsActive, plusLeft, plusWeek, potAvailable, potShare, priceOf, rankByLifetime, sameOutfit, shopIsOpen, spendOutcome, spendVoters, takeOffLocked, todaysColour, wornKey } from './economy';

/** GRUMANI.md section 7 and section 16 (12, 15), read as tests. */
const w = (item: string, colour = 0): Worn => ({ item, colour });
const now = new Date('2026-12-23T12:00:00Z');

describe('prices', () => {
  it('the shop opens on day 7 and stays open, even if Sam slips back (his best day decides)', () => {
    expect(shopIsOpen(6)).toBe(false);
    expect(shopIsOpen(7)).toBe(true);
  });

  it('three tiers, 50, 150 and 400; an extra colour is 15, 45 or 120', () => {
    expect([50, 150, 400].map(extraColourPrice)).toEqual([15, 45, 120]);
    expect(priceOf(shopItem('hoodie')!, false)).toBe(150);
    expect(priceOf(shopItem('hoodie')!, true)).toBe(45);
    expect(new Set(shopItems.map((i) => i.price))).toEqual(new Set([50, 150, 400, null]));
  });

  it('a Premium item has no points price, whatever he owns', () => {
    expect(priceOf(shopItem('varsity-jacket')!, true)).toBeNull();
  });

  it('16.15: a hairstyle 150, a hair colour 50, paint 50, wallpaper 150, a scarf colour 50', () => {
    expect([shopItem('hair-quiff'), shopItem('hair-colour-pink'), shopItem('sage-paint'), shopItem('stripes-wallpaper'), shopItem('red-and-white-scarf')].map((i) => i!.price)).toEqual([150, 50, 50, 150, 50]);
  });

  it('the room: one piece at 50, two at 150 and one at 400 in each of the 11 furniture spots, 3 colours each', () => {
    for (const spot of ['backwall', 'leftwall', 'rightwall', 'window', 'ceiling', 'bed', 'desk', 'seat', 'floor', 'flooring', 'corner']) {
      const points = shopItems.filter((i) => i.spot === spot && i.price !== null);
      expect(points.map((i) => i.price).sort((a, b) => a! - b!), spot).toEqual([50, 150, 150, 400]);
      for (const p of points) expect(p.colours, p.name).toHaveLength(3);
    }
    expect(shopItems.filter((i) => i.spot === 'walls' && i.price === null)).toHaveLength(4);
    const mark = shopItems.filter((i) => i.spot === 'mark');
    expect(mark.filter((i) => i.name.endsWith('scarf') && i.price === 50)).toHaveLength(12);
    expect(mark.filter((i) => i.name.endsWith('scarf') && i.price === null)).toHaveLength(8);
    expect(mark.filter((i) => i.price === 150)).toHaveLength(5);
  });

  it('every item has its own id and at least one colour', () => {
    expect(new Set(shopItems.map((i) => i.id)).size).toBe(shopItems.length);
    for (const i of shopItems) expect(i.colours.length, i.name).toBeGreaterThan(0);
  });
});

describe('the spending vote', () => {
  const voters = ['a', 'b', 'c', 'd', 'e'];
  const b = (yes: string, no = '') => [...[...yes].map((voter) => ({ voter, yes: true })), ...[...no].map((voter) => ({ voter, yes: false }))];

  it('needs the majority of the members active in the last 7 days, not just of those who voted', () => {
    expect(spendOutcome({ voters, ballots: b('ab'), timeUp: false })).toBe('open');
    expect(spendOutcome({ voters, ballots: b('ab'), timeUp: true })).toBe('failed');
    expect(spendOutcome({ voters, ballots: b('abc'), timeUp: false })).toBe('passed');
    expect(spendOutcome({ voters, ballots: b('abc'), timeUp: true })).toBe('passed');
  });

  it('a tie means no buy', () => {
    expect(spendOutcome({ voters: ['a', 'b', 'c', 'd'], ballots: b('ab', 'cd'), timeUp: false })).toBe('tie');
    expect(spendOutcome({ voters, ballots: b('ab', 'cd'), timeUp: true })).toBe('tie');
    expect(spendOutcome({ voters: ['a', 'b'], ballots: b('a', 'b'), timeUp: false })).toBe('tie');
  });

  it('ends as soon as it is certain: the majority said no', () => {
    expect(spendOutcome({ voters, ballots: b('a', 'bcd'), timeUp: false })).toBe('failed');
    expect(spendOutcome({ voters, ballots: b('a', 'bc'), timeUp: false })).toBe('open');
  });

  it('someone playing alone decides alone: asking is the one yes it needs (16.12)', () => {
    expect(spendOutcome({ voters: ['a'], ballots: b('a'), timeUp: false })).toBe('passed');
  });

  it('a ballot from someone without a say is not counted', () => {
    expect(spendOutcome({ voters: ['a', 'b', 'c'], ballots: b('az'), timeUp: false })).toBe('open');
  });

  it('who has a say: app members active in the last 7 days and not away, and always the person asking', () => {
    const m = (userId: string, daysAgo: number, over: object = {}) => ({ userId, app: true, away: false, lastActive: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(), ...over });
    expect(spendVoters([m('a', 30), m('b', 7), m('c', 7.1), m('d', 0, { away: true }), m('e', 0, { app: false })], 'a', now)).toEqual(['a', 'b']);
  });

  it('chipping in: the pot pays what the chip-ins do not, and the two together must cover the price', () => {
    expect(potAvailable(820, 400)).toBe(420);
    expect(potShare(400, 70)).toBe(330);
    expect(chipInNeeded(400, 280)).toBe(120);
    expect(chipInNeeded(400, 820)).toBe(0);
    expect(chipInAmounts(330, 1000)).toEqual([10, 25, 50, 330]);
    expect(chipInAmounts(330, 40)).toEqual([10, 25, 40]);
    expect(chipInAmounts(25, 1000)).toEqual([10, 25]);
    expect(chipInAmounts(100, 0)).toEqual([]);
  });
});

describe('Grumani+: 2 a week, back every Monday at 4:00am', () => {
  it('the week turns at 4:00am on Monday in the person\'s own time zone', () => {
    expect(plusWeek(new Date('2026-12-28T03:59:59Z'), 'Europe/London')).toBe('2026-12-21');
    expect(plusWeek(new Date('2026-12-28T04:00:00Z'), 'Europe/London')).toBe('2026-12-28');
    expect(plusWeek(new Date('2026-12-28T04:00:00Z'), 'America/New_York')).toBe('2026-12-21');
    expect(plusWeek(new Date('2026-12-27T23:00:00Z'), 'Europe/London')).toBe('2026-12-21');
  });
  it('2 a week, never more, never carried over', () => {
    expect([0, 1, 2, 3].map(plusLeft)).toEqual([2, 1, 0, 0]);
  });
  it('active until the paid time runs out', () => {
    expect(plusIsActive(null, now)).toBe(false);
    expect(plusIsActive('2026-12-23T12:00:01Z', now)).toBe(true);
    expect(plusIsActive('2026-12-23T12:00:00Z', now)).toBe(false);
  });
});

describe('the wardrobe', () => {
  const start = starterOutfit(PLAIN_LOOK.m);
  const all = () => true;

  it('the starter outfit is what the group chose', () => {
    expect(start).toEqual({ top: w('white-tee'), bottom: w('joggers'), shoes: w('white-trainers'), hat: null, accs: [], hair: w('hair-quiff'), hairColour: w('hair-colour-dark-brown') });
    for (const k of [start.top, start.bottom, start.shoes, start.hair, start.hairColour]) expect(shopItem(k.item), k.item).toBeDefined();
  });

  it('a change locks him for 2 hours', () => {
    expect(outfitLockedUntil(null, now)).toBeNull();
    expect(outfitLockedUntil('2026-12-23T10:00:01Z', now)).toBe('2026-12-23T12:00:01.000Z');
    expect(outfitLockedUntil('2026-12-23T10:00:00Z', now)).toBeNull();
  });

  it('only owned things, each in its own slot, 2 accessories at most, no clash', () => {
    expect(outfitProblem(start, all)).toBeNull();
    expect(outfitProblem(start, (x) => x.item !== 'joggers')).toBe('not_owned');
    expect(outfitProblem({ ...start, top: w('joggers') }, all)).toBe('unknown_item');
    expect(outfitProblem({ ...start, top: w('hoodie', 7) }, all)).toBe('unknown_item');
    expect(outfitProblem({ ...start, accs: [w('glasses'), w('watch')] }, all)).toBeNull();
    expect(outfitProblem({ ...start, accs: [w('glasses'), w('watch'), w('hoops')] }, all)).toBe('too_many');
    expect(outfitProblem({ ...start, accs: [w('glasses'), w('glasses', 1)] }, all)).toBe('too_many');
    expect(outfitProblem({ ...start, hat: w('cap'), accs: [w('headphones')] }, all)).toBe('clash');
    expect(clashOf(w('cap'), w('headphones'))).toEqual({ hat: 'Cap', acc: 'Headphones' });
    expect(clashOf(w('beanie'), w('headphones'))).toBeNull();
  });

  it('switching colour is a change of outfit; the order of accessories is not', () => {
    expect(sameOutfit(start, { ...start, top: w('white-tee', 1) })).toBe(false);
    expect(sameOutfit({ ...start, accs: [w('glasses'), w('watch')] }, { ...start, accs: [w('watch'), w('glasses')] })).toBe(true);
  });

  it('a locked item comes off and he goes back to what he wore in that slot before', () => {
    const hoodie: Outfit = { ...start, top: w('hoodie') };
    const puffer: Outfit = { ...hoodie, top: w('puffer-jacket') };
    const locked = (x: Worn) => x.item !== 'puffer-jacket';
    const r = takeOffLocked(puffer, [puffer, hoodie], start, locked);
    expect(r.outfit.top).toEqual(w('hoodie'));
    expect(r.removed.map(wornKey)).toEqual(['puffer-jacket:0']);
  });

  it('if that is gone too, the piece the group first chose', () => {
    const vest: Outfit = { ...start, top: w('puffer-vest') };
    const puffer: Outfit = { ...start, top: w('puffer-jacket') };
    expect(takeOffLocked(puffer, [puffer, vest], start, (x) => !x.item.startsWith('puffer')).outfit).toEqual(start);
  });

  it('a hat or accessory taken with Grumani+ leaves nothing that clashes', () => {
    const before: Outfit = { ...start, hat: w('cap') };
    const wearing: Outfit = { ...start, hat: w('beret'), accs: [w('headphones'), w('gold-chain')] };
    const r = takeOffLocked(wearing, [wearing, before], start, (x) => x.item !== 'beret' && x.item !== 'gold-chain');
    expect(r.outfit.hat).toEqual(w('cap'));
    expect(r.outfit.accs).toEqual([]);
  });

  it('nothing locked: nothing changes', () => {
    const o: Outfit = { ...start, hat: w('cap'), accs: [w('watch')] };
    expect(takeOffLocked(o, [o], start, all)).toEqual({ outfit: o, removed: [] });
  });
});

describe('his room and the leaderboard', () => {
  it('a piece goes in its own spot only, and only if he has it; an empty spot is always fine', () => {
    expect(placeProblem('corner', w('lava-lamp', 1), () => true)).toBeNull();
    expect(placeProblem('bed', w('lava-lamp'), () => true)).toBe('unknown_item');
    expect(placeProblem('corner', w('lava-lamp'), () => false)).toBe('not_owned');
    expect(placeProblem('corner', w('hoodie'), () => true)).toBe('unknown_item');
    expect(placeProblem('corner', null, () => false)).toBeNull();
  });
  it('ranked by lifetime points; equal points keep the order they joined in', () => {
    const m = (id: string, lifetime: number, joinedAt: string) => ({ id, lifetime, joinedAt });
    expect(rankByLifetime([m('late', 50, '2'), m('top', 90, '3'), m('early', 50, '1')]).map((x) => x.id)).toEqual(['top', 'early', 'late']);
  });
  it('the numbers in config are GRUMANI section 7\'s', () => {
    expect(config.shop).toMatchObject({ opensOnDay: 7, outfitChangesPerMemberPerDay: 1, outfitLockHours: 2, premiumPriceGbp: 1.99, grumaniPlusPriceGbp: 3.99, grumaniPlusItemsPerWeek: 2 });
    expect(config.votes.closeAfterHours).toBe(8);
  });
});

describe('one colour a day (owner, 23 Dec)', () => {
  const daily = shopItems.filter((i) => i.price !== null && i.colours.length > 1);
  const people = Array.from({ length: 40 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`);

  it('every points item changes every day and shows all its colours in turn, also over New Year', () => {
    for (const i of daily) {
      const week = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'].map((d) => todaysColour(i, people[1]!, d));
      for (let k = 1; k < week.length; k++) expect(week[k], i.name).not.toBe(week[k - 1]);
      expect(new Set(week.slice(0, i.colours.length)).size, i.name).toBe(i.colours.length);
    }
  });

  it('each person has their own shop: no two of 40 people see the same one, and each colour is seen by about a third', () => {
    const shops = people.map((p) => daily.map((i) => todaysColour(i, p, '2026-12-23')).join(''));
    expect(new Set(shops).size).toBe(people.length);
    const all = shops.join('');
    for (const c of ['0', '1', '2']) expect(all.split(c).length / all.length).toBeGreaterThan(0.25);
  });

  it('only the colour that is out can be bought; Premium has every colour, every day, for everyone', () => {
    const hoodie = shopItem('hoodie')!;
    const out = [0, 1, 2].filter((c) => colourIsOut(hoodie, c, people[3]!, '2026-12-23'));
    expect(out).toEqual([todaysColour(hoodie, people[3]!, '2026-12-23')]);
    for (const i of shopItems.filter((x) => x.price === null)) i.colours.forEach((_, c) => expect(colourIsOut(i, c, people[3]!, '2026-12-23')).toBe(true));
  });

  it('a points item is never called by a colour it does not have', () => {
    expect([0, 1, 2].map((colour) => nameOf({ item: 'white-tee', colour }))).toEqual(['White tee', 'Black tee', 'Pink tee']);
    for (const i of daily) i.colours.forEach((c, colour) => {
      const said = /\b(white|black|pink|red|navy|grey|light|dark)\b/i.exec(nameOf({ item: i.id, colour }))?.[0];
      if (said && colour > 0 && i.section !== 'room') expect(c.name.toLowerCase(), nameOf({ item: i.id, colour })).toContain(said.toLowerCase());
    });
  });
});
