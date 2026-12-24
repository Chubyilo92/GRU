import { describe, expect, it } from 'vitest';
import { addDays } from './day';
import { config, nameOf, PLAIN_LOOK, shopItem, shopItems, starterOutfit, type Outfit, type Worn, coloursADay, ROOM_SPOTS, SHOP_SECTIONS } from '@grumani/config';
import { chipInAmounts, chipInNeeded, clashOf, colourIsOut, extraColourPrice, outfitLock, outfitProblem, placeProblem, plusIsActive, plusLeft, plusWeek, potAvailable, potShare, priceOf, rankByLifetime, sameOutfit, shopIsOpen, spendOutcome, spendVoters, takeOffLocked, todaysColours, todaysRail, wornKey } from './economy';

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

  it('the room: one piece at 50, two at 150 and one at 400 in each of the 11 furniture spots, 6 or 7 colours each', () => {
    for (const spot of ['backwall', 'leftwall', 'rightwall', 'window', 'ceiling', 'bed', 'desk', 'seat', 'floor', 'flooring', 'corner']) {
      const points = shopItems.filter((i) => i.spot === spot && i.price !== null);
      expect(points.map((i) => i.price).sort((a, b) => a! - b!), spot).toEqual([50, 150, 150, 400]);
      for (const p of points) expect(p.colours.length, p.name).toBeGreaterThanOrEqual(p.name === 'City view' ? 3 : 6);
    }
    expect(shopItems.filter((i) => i.spot === 'walls' && i.price === null)).toHaveLength(4);
    const mark = shopItems.filter((i) => i.spot === 'mark');
    expect(mark.filter((i) => i.name.endsWith('scarf') && i.price === 50)).toHaveLength(50);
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

  it('a change keeps him for that person for 2 hours; their later changes never make it longer; after it the next one starts', () => {
    const c = (by: string, at: string) => ({ by, at: `2026-12-23T${at}Z` });
    expect(outfitLock([], now)).toBeNull();
    expect(outfitLock([c('sara', '10:00:01')], now)).toEqual({ by: 'sara', until: '2026-12-23T12:00:01.000Z' });
    expect(outfitLock([c('sara', '10:00:00')], now)).toBeNull();
    expect(outfitLock([c('sara', '10:30:00'), c('sara', '11:59:00')], now)?.until).toBe('2026-12-23T12:30:00.000Z');
    expect(outfitLock([c('sara', '09:30:00'), c('sara', '11:29:00')], now)).toBeNull();
    expect(outfitLock([c('sara', '08:00:00'), c('jon', '11:00:00')], now)).toEqual({ by: 'jon', until: '2026-12-23T13:00:00.000Z' });
  });

  it('only owned things, each in its own slot, 2 accessories at most, no clash', () => {
    expect(outfitProblem(start, all)).toBeNull();
    expect(outfitProblem(start, (x) => x.item !== 'joggers')).toBe('not_owned');
    expect(outfitProblem({ ...start, top: w('joggers') }, all)).toBe('unknown_item');
    expect(outfitProblem({ ...start, top: w('hoodie', 99) }, all)).toBe('unknown_item');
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
    expect(config.shop).toMatchObject({ opensOnDay: 7, outfitLockHours: 2, premiumPriceGbp: 1.99, grumaniPlusPriceGbp: 3.99, grumaniPlusItemsPerWeek: 2 });
    expect(config.votes.closeAfterHours).toBe(8);
  });
});

describe('other items every day (owner, 24 Dec)', () => {
  const daily = shopItems.filter((i) => i.colours.length > 1);
  const people = Array.from({ length: 40 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`);
  const pages = [...SHOP_SECTIONS.map((x) => shopItems.filter((i) => i.section === x)), ...ROOM_SPOTS.map((x) => shopItems.filter((i) => i.spot === x))];
  const called = (here: typeof shopItems) => here[0]!.section + (here[0]!.spot ?? '');
  const days = Array.from({ length: 30 }, (_, k) => addDays('2026-12-20', k)); // over New Year
  const ids = (here: typeof shopItems, person: string, day: string) => new Set(todaysRail(here, person, day).map((x) => x.item));

  it('on every page, nothing that hangs today hangs tomorrow, and there is always something for points and something Premium', () => {
    for (const person of people.slice(0, 8)) for (const here of pages) for (const day of days.slice(0, 12)) {
      const [today, tomorrow] = [ids(here, person, day), ids(here, person, addDays(day, 1))];
      expect([...tomorrow].filter((x) => today.has(x)), called(here)).toEqual([]);
      expect([...today].some((x) => shopItem(x)!.price !== null), called(here)).toBe(true);
      if (here.some((i) => i.price === null) && here[0]!.section !== 'room') expect([...today].some((x) => shopItem(x)!.price === null), called(here)).toBe(true);
    }
  });

  it('everything comes round: points items every second day, Premium within a week, and in the end every colour', () => {
    for (const i of shopItems) {
      const out = days.map((d) => todaysColours(i, people[4]!, d));
      const gaps = out.map((c, k) => (c.length ? k : -1)).filter((k) => k >= 0);
      for (let k = 1; k < gaps.length; k++) expect(gaps[k]! - gaps[k - 1]!, i.name).toBeLessThanOrEqual(i.price === null ? 7 : 2);
      out.filter((c) => c.length).forEach((c) => {
        expect(c).toHaveLength(coloursADay(i));
        expect(new Set(c).size).toBe(c.length);
      });
      const long = Array.from({ length: 60 }, (_, k) => todaysColours(i, people[4]!, addDays('2026-12-20', k))).flat();
      expect(new Set(long).size, i.name).toBe(i.colours.length);
    }
  });

  it('when an item comes back, it comes in other colours if it has enough of them', () => {
    for (const i of daily.filter((x) => x.colours.length > coloursADay(x))) {
      const times = days.map((d) => todaysColours(i, people[4]!, d)).filter((c) => c.length);
      for (let k = 1; k < times.length; k++) expect([...times[k]!].sort(), i.name).not.toEqual([...times[k - 1]!].sort());
    }
  });

  it('each person has their own shop: no two of 40 people see the same one, and half of the tops are others', () => {
    const shops = people.map((p) => JSON.stringify(todaysRail(shopItems, p, '2026-12-23')));
    expect(new Set(shops).size).toBe(people.length);
    const tops = shopItems.filter((i) => i.section === 'tops');
    expect(new Set(people.map((p) => [...ids(tops, p, '2026-12-23')].sort().join())).size).toBeGreaterThan(30);
  });

  it('at least 80% of every section and every spot of the room is for points, every day, and 1 in 5 tiles at most is Premium as you scroll', () => {
    for (const person of people.slice(0, 8)) for (const here of pages) for (const day of days.slice(0, 12)) {
      const rail = todaysRail(here, person, day).map((x) => shopItem(x.item)!.price === null);
      expect(rail.filter((premium) => !premium).length / rail.length, called(here)).toBeGreaterThanOrEqual(0.8);
      for (let k = 1; k <= rail.length; k++) expect(rail.slice(0, k).filter(Boolean).length).toBeLessThanOrEqual(Math.ceil(k / 5));
    }
  });

  it('only what is out can be bought, Premium the same', () => {
    for (const id of ['hoodie', 'zip-hoodie']) {
      const i = shopItem(id)!;
      for (const day of days.slice(0, 4)) {
        const out = i.colours.map((_, c) => c).filter((c) => colourIsOut(i, c, people[3]!, day));
        expect(out).toEqual([...todaysColours(i, people[3]!, day)].sort((x, y) => x - y));
      }
    }
  });

  it('the same shop never comes back in 60 days', () => {
    const shops = Array.from({ length: 60 }, (_, k) => JSON.stringify(todaysRail(shopItems, people[2]!, addDays('2026-12-20', k))));
    expect(new Set(shops).size).toBe(60);
  });

  it('one item never hangs next to itself among the clothes', () => {
    for (const here of pages.filter((x) => x[0]!.section !== 'room')) for (const person of people.slice(0, 8)) for (const day of days.slice(0, 6)) {
      const rail = todaysRail(here, person, day).map((x) => x.item);
      for (let k = 1; k < rail.length; k++) expect(rail[k], called(here)).not.toBe(rail[k - 1]);
    }
  });

  it('an item is never called by a colour it does not have', () => {
    expect([0, 1, 2].map((colour) => nameOf({ item: 'white-tee', colour }))).toEqual(['White tee', 'Black tee', 'Pink tee']);
    for (const i of daily) i.colours.forEach((c, colour) => {
      const said = /\b(white|black|pink|red|navy|grey|light|dark|gold)\b/i.exec(nameOf({ item: i.id, colour }))?.[0];
      if (said && colour > 0 && i.section !== 'room') expect(c.name.toLowerCase(), nameOf({ item: i.id, colour })).toContain(said.toLowerCase());
    });
  });
});
