import { describe, expect, it } from 'vitest';
import { CARD_IDS, cardOptions, lookFromPicks, PLAIN_LOOK, MALE_HAIR_NAMES, FEMALE_HAIR_NAMES } from '@grumani/config';
import {
  allowanceAt,
  allowanceFor,
  birthDue,
  buildEndsAt,
  buildProgress,
  canFinishEarly,
  checkMascotName,
  decidePick,
  nameWinner,
  openCards,
  pronouns,
  randomFill,
  sameName,
  timeLeft,
  waitingFor,
  type BuildMember,
  type BuildPart,
} from './build';

const at = (min: number) => new Date(Date.UTC(2026, 11, 17, 10, min)).toISOString();
const member = (userId: string, min: number, done = false): BuildMember => ({ userId, joinedAt: at(min), done });
const picked = (card: BuildPart['card'], by: string, option: string): BuildPart => ({ card, pickedBy: by, option });

describe('allowance (01 section 2)', () => {
  const shares = (n: number) => Array.from({ length: n }, (_, i) => allowanceAt(n, i));
  it('9 people: the first 3 take up to 2, the other 6 take 1', () => {
    expect(shares(9)).toEqual([2, 2, 2, 1, 1, 1, 1, 1, 1]);
  });
  it('5 people: the first 2 take up to 3, the other 3 take up to 2', () => {
    expect(shares(5)).toEqual([3, 3, 2, 2, 2]);
  });
  it('12 people: everyone takes 1; 1 person takes all 12', () => {
    expect(shares(12)).toEqual(Array(12).fill(1));
    expect(shares(1)).toEqual([12]);
  });
  it('every split adds up to exactly 12', () => {
    for (let n = 1; n <= 12; n++) expect(shares(n).reduce((a, b) => a + b, 0)).toBe(12);
  });
  it('goes by join order, the creator first; anyone past N takes the smaller share', () => {
    const ms = [member('late', 9), member('creator', 0), member('second', 3)];
    expect(allowanceFor(5, ms, 'creator')).toBe(3);
    expect(allowanceFor(5, ms, 'second')).toBe(3);
    expect(allowanceFor(5, ms, 'late')).toBe(2);
    expect(allowanceFor(2, [...ms, member('x', 10)], 'x')).toBe(6);
  });
});

describe('picking a card: last come, last served', () => {
  const base = { building: true, base: 'm' as const, me: 'sara', allowance: 2, parts: [] as BuildPart[] };
  it('an open card can be taken with an option from its grid', () => {
    expect(decidePick({ ...base, card: 'hair', option: 'Quiff' })).toEqual({ ok: true });
  });
  it('a card someone else chose is "Just taken by" them', () => {
    expect(decidePick({ ...base, parts: [picked('hair', 'mark', 'Afro')], card: 'hair', option: 'Quiff' })).toEqual({ ok: false, reason: 'taken', takenBy: 'mark' });
  });
  it('a person can change their own card until birth; the last change wins', () => {
    expect(decidePick({ ...base, parts: [picked('hair', 'sara', 'Afro'), picked('top', 'sara', 'Hoodie')], card: 'hair', option: 'Quiff' })).toEqual({ ok: true });
  });
  it('never more than the allowance', () => {
    expect(decidePick({ ...base, parts: [picked('hair', 'sara', 'Afro'), picked('top', 'sara', 'Hoodie')], card: 'shoes', option: 'Boots' })).toMatchObject({ reason: 'allowance' });
  });
  it('only options from the catalogue; never a Premium item; the hair list follows the base', () => {
    expect(decidePick({ ...base, card: 'top', option: 'Satin bomber jacket' })).toMatchObject({ reason: 'unknown_option' });
    expect(decidePick({ ...base, card: 'hair', option: 'Long waves' })).toMatchObject({ reason: 'unknown_option' });
    expect(decidePick({ ...base, base: 'f', card: 'hair', option: 'Long waves' })).toEqual({ ok: true });
    expect(decidePick({ ...base, card: 'ears', option: 'x' })).toMatchObject({ reason: 'unknown_card' });
  });
  it('nothing changes once he is born', () => {
    expect(decidePick({ ...base, building: false, card: 'hair', option: 'Quiff' })).toMatchObject({ reason: 'not_building' });
  });
});

describe('the 8 hours and birth', () => {
  const start = at(0);
  const ends = buildEndsAt(start);
  it('the deadline is 8 hours after the creator pressed Next', () => {
    expect(ends).toBe(new Date(Date.UTC(2026, 11, 17, 18, 0)).toISOString());
  });
  it('is born at the deadline, not a minute before', () => {
    expect(birthDue({ building: true, parts: [], endsAt: ends, now: new Date(Date.parse(ends) - 60000) })).toBeNull();
    expect(birthDue({ building: true, parts: [], endsAt: ends, now: new Date(ends) })).toBe('deadline');
  });
  it('is born as soon as all 12 cards are picked', () => {
    const all = CARD_IDS.map((c) => picked(c, 'a', cardOptions(c, 'm')[0]!));
    expect(birthDue({ building: true, parts: all, endsAt: ends, now: new Date(start) })).toBe('all_picked');
    expect(birthDue({ building: false, parts: all, endsAt: ends, now: new Date(start) })).toBeNull();
  });
  it('random fill covers exactly the cards nobody took, from their grids', () => {
    const parts = [picked('hair', 'a', 'Afro'), picked('top', 'b', 'Hoodie')];
    const fill = randomFill('f', parts, (n) => n - 1);
    expect(fill.map((f) => f.card)).toEqual(openCards(parts));
    expect(fill).toHaveLength(10);
    for (const f of fill) expect(cardOptions(f.card, 'f')).toContain(f.option);
  });
  it('time left reads "7h 12m" and the bar fills', () => {
    expect(timeLeft(ends, new Date(Date.parse(start) + (48 * 60) * 1000))).toBe('7h 12m');
    expect(timeLeft(ends, new Date(Date.parse(ends) + 1000))).toBe('0h 00m');
    expect(buildProgress(ends, new Date(start))).toBe(0);
    expect(buildProgress(ends, new Date(ends))).toBe(1);
  });
});

describe('Finish early', () => {
  it('only for the creator, only once everyone who opened the link has picked', () => {
    const members = [member('creator', 0, true), member('sara', 1)];
    expect(canFinishEarly({ building: true, isCreator: true, members, parts: [] })).toBe(false);
    expect(waitingFor(members, []).map((m) => m.userId)).toEqual(['sara']);
    const parts = [picked('hair', 'sara', 'Afro')];
    expect(canFinishEarly({ building: true, isCreator: true, members, parts })).toBe(true);
    expect(canFinishEarly({ building: true, isCreator: false, members, parts })).toBe(false);
  });
  it('someone who found every card taken is not waited for', () => {
    const all = CARD_IDS.map((c) => picked(c, 'creator', cardOptions(c, 'm')[0]!));
    expect(waitingFor([member('creator', 0), member('late', 5)], all)).toEqual([]);
  });
});

describe('names', () => {
  it('most votes wins; a tie goes to the earliest; nobody named him: Sam', () => {
    expect(nameWinner([])).toBe('Sam');
    expect(nameWinner([{ id: '1', name: 'Gary', createdAt: at(1), votes: 1 }, { id: '2', name: 'Steve', createdAt: at(0), votes: 1 }])).toBe('Steve');
    expect(nameWinner([{ id: '1', name: 'Gary', createdAt: at(1), votes: 2 }, { id: '2', name: 'Steve', createdAt: at(0), votes: 1 }])).toBe('Gary');
  });
  it('a name is trimmed, not empty, not too long; capitals do not make a new name', () => {
    expect(checkMascotName('  Big   Tony ')).toEqual({ ok: true, value: 'Big Tony' });
    expect(checkMascotName('  ')).toEqual({ ok: false, reason: 'empty' });
    expect(checkMascotName('x'.repeat(21))).toEqual({ ok: false, reason: 'too_long' });
    expect(sameName('gary', 'Gary ')).toBe(true);
  });
  it('pronouns follow the base', () => {
    expect(pronouns('m').his).toBe('his');
    expect(pronouns('f').he).toBe('she');
    expect(pronouns('n').him).toBe('them');
    expect(pronouns('n').heIs).toBe("they're");
    expect(pronouns('n').arrives).toBe('arrive');
    // Nothing gendered before the creator chooses (owner, 17 Dec).
    expect(pronouns(null).he).toBe('they');
  });
});

describe('the catalogue the cards offer', () => {
  it('Boy, Girl and Neither each have their hair list (Neither drawn on the Boy body for now)', () => {
    expect(cardOptions('hair', 'm')).toEqual(MALE_HAIR_NAMES);
    expect(cardOptions('hair', 'f')).toEqual(FEMALE_HAIR_NAMES);
    expect(cardOptions('hair', 'n')).toEqual(MALE_HAIR_NAMES);
  });
  it('the accessory or hat card offers neither, a hat or an accessory', () => {
    const look = lookFromPicks('m', { extra: 'Beanie' }, PLAIN_LOOK.m);
    expect([look.hat, look.acc]).toEqual(['Beanie', 'None']);
    const look2 = lookFromPicks('m', { extra: 'Glasses', face: 'Deep', hair: 'Afro' }, PLAIN_LOOK.m);
    expect([look2.hat, look2.acc, look2.tone, look2.style]).toEqual(['None', 'Glasses', 7, 'Afro']);
  });
});

describe('cards nobody picked are filled from everyday options (owner, 18 Dec)', () => {
  it('natural hair colours, ordinary clothes and shoes, no extra, never a mohawk or bald', () => {
    for (const base of ['m', 'f', 'n'] as const) {
      for (let seed = 0; seed < 40; seed++) {
        const fill = randomFill(base, [], (n) => (seed * 7) % n);
        const got = Object.fromEntries(fill.map((f) => [f.card, f.option]));
        expect(fill).toHaveLength(12);
        expect(got.extra).toBe('None');
        expect(['Black', 'Dark brown', 'Brown', 'Auburn', 'Ginger', 'Dark blonde', 'Blonde']).toContain(got.hairColour);
        expect(['Mohawk', 'Bald']).not.toContain(got.hair);
        expect(['Bunny slippers', 'Slides and socks']).not.toContain(got.shoes);
        expect(['Tank top', 'Crop top']).not.toContain(got.top);
        expect(['Mini skirt', 'Shorts']).not.toContain(got.bottoms);
      }
    }
  });
});
