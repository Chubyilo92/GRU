import { FEMALE_HAIR_NAMES, HAIR_COLOUR_NAMES, MALE_HAIR_NAMES, type BuiltLook } from './parts';
import { roomPieces } from './roomPieces';

/**
 * The shop's catalogue (GRUMANI.md section 7 "Item list and prices", section 11, section 16.13, 16.15): every item, its
 * price in points (50, 150 or 400) or Premium (null: £1.99 or Grumani+), and its colours. Clothes, hats and accessories
 * have 3 colours each: the drawn one first, then two from the renderer's palette (docs/DECISIONS.md, 22 Dec). Everything
 * for points has many more (EXTRA below, 23 Dec), so at least 80% of what hangs in the shop is for points. New colours
 * are only ever added at the end: what a group owns is remembered by its place in the list. The first colour a group buys costs the full price, each further one about 30% (15 / 45 / 120).
 * Pure data: the server and the phones read the same list. A test in packages/avatar proves the clothes are exactly the
 * drawing catalogue and that the Premium ones are the 32 in GRUMANI section 7.
 */
export type ItemPrice = 50 | 150 | 400 | null;
export const SHOP_SECTIONS = ['tops', 'bottoms', 'shoes', 'hats', 'accessories', 'hair', 'room'] as const;
export type ShopSection = (typeof SHOP_SECTIONS)[number];
/** What an item changes: a slot of the outfit, or a spot in the room. */
export const OUTFIT_SLOTS = ['top', 'bottom', 'shoes', 'hat', 'acc', 'hair', 'hairColour'] as const;
export type OutfitSlot = (typeof OUTFIT_SLOTS)[number];
/** The 12 spots of the room plus the Grumani mark above the bed (GRUMANI 11), in the order Decorate lists them. */
export const ROOM_SPOTS = ['backwall', 'leftwall', 'rightwall', 'window', 'ceiling', 'bed', 'desk', 'seat', 'floor', 'flooring', 'corner', 'walls', 'mark'] as const;
export type RoomSpot = (typeof ROOM_SPOTS)[number];

export interface ItemColour {
  name: string;
  /** The dot on the item page: the colour the item really has. */
  hex: string;
  /** What the item is called in this colour, when its own name says another one ("White tee" in black: "Black tee"). */
  itemName?: string;
  /** From the second colour on, what the drawing is recoloured to, when that is not the dot itself. */
  dye?: string;
}
export interface ShopItem {
  id: string;
  name: string;
  section: ShopSection;
  slot: OutfitSlot | 'room';
  spot?: RoomSpot;
  price: ItemPrice;
  colours: readonly ItemColour[];
}

const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** design/renderer/colours.py PALETTE and METALS. */
const PAL = {
  Black: '#24252A', White: '#EEF0F3', Grey: '#9CA1AA', Navy: '#2E3D6B', Red: '#C8323C', Pink: '#F2A0C0', Lilac: '#B49AE0', Sage: '#9DB89A', Butter: '#F2D57A', Camel: '#C49A6C',
  Gold: '#E2B64A', Silver: '#C9CDD4', 'Rose gold': '#E6A58E',
} as const;
type Pal = keyof typeof PAL;
/**
 * On some drawings the main part comes out in another shade than the palette colour (it sits next to a lighter shirt or
 * sole), so the name and the dot say what he really gets: palette colour, name, dot.
 */
type Shade = readonly [Pal, string, string];
/** name, price, the drawn colour (name and dot), then the two others */
type Row = readonly [string, ItemPrice, string, string, Pal | Shade, Pal | Shade];

const TOPS: readonly Row[] = [
  ['White tee', 50, 'White', '#EEF0F3', 'Black', 'Pink'],
  ['Tank top', 50, 'Black', '#24252A', 'White', 'Red'],
  ['Open shirt', 50, 'White', '#EEF0F3', 'Butter', 'Sage'],
  ['Graphic tee', 50, 'White', '#EEF0F3', 'Butter', 'Lilac'],
  ['Crop top', 50, 'Pink', '#F2A0C0', 'White', 'Black'],
  ['Hoodie', 150, 'Grey', '#8E939C', 'Navy', 'Red'],
  ['Knit sweater', 150, 'Red', '#B23A48', 'Sage', 'Camel'],
  ['Denim jacket', 400, 'Denim', '#5E7FA8', 'Black', 'White'],
  ['Zip hoodie', null, 'Navy', '#2E3D6B', 'Black', ['Pink', 'Berry', '#7A1440']],
  ['Puffer vest', null, 'White', '#EEF0F3', 'Black', 'Red'],
  ['Puffer jacket', null, 'Black', '#24252A', 'Butter', 'Red'],
  ['Varsity jacket', null, 'Green', '#2F6B45', 'Black', ['Pink', 'Berry', '#7A1440']],
  ['Satin bomber jacket', null, 'Green', '#1F6B55', 'Black', ['Pink', 'Hot pink', '#CC1F66']],
  ['Leather biker jacket', null, 'Black', '#24252A', 'Camel', 'Red'],
  ['Retro tracksuit jacket', null, 'Blue', '#2F5FB0', 'Red', 'Black'],
  ['Football shirt', null, 'Red', '#C8323C', 'Navy', 'Sage'],
  ['Shearling coat', null, 'Camel', '#B07B4A', 'Black', 'Grey'],
  ['Basketball jersey', null, 'Blue', '#2F5FC8', 'Black', ['Pink', 'Hot pink', '#CC1F66']],
];
const BOTTOMS: readonly Row[] = [
  ['Baggy light jeans', 50, 'Light denim', '#A9C0DA', 'White', 'Pink'],
  ['Joggers', 50, 'Grey', '#9CA1AA', 'Black', 'Navy'],
  ['Shorts', 50, 'Black', '#24252A', 'Red', 'Sage'],
  ['Dark jeans', 50, 'Dark denim', '#2F4468', 'Black', 'Grey'],
  ['Mini skirt', 50, 'Black', '#2E2E38', 'Pink', 'White'],
  ['Baggy grey jeans', 150, 'Grey', '#8C919A', 'Camel', 'Navy'],
  ['Cargo pants', null, 'Camel', '#A08A60', 'Black', 'Sage'],
  ['Pink sweatpants', null, 'Pink', '#F2A0C0', 'Lilac', 'Butter'],
  ['Parachute pants', null, 'Green', '#6F8A4A', 'Black', 'Grey'],
  ['Leather trousers', null, 'Black', '#24252A', 'Red', 'Camel'],
  ['Pleated tennis skirt', null, 'White', '#EEF0F3', 'Navy', 'Pink'],
];
const SHOES: readonly Row[] = [
  ['White trainers', 50, 'White', '#EEF0F3', 'Pink', 'Butter'],
  ['Black trainers', 50, 'Black', '#24252A', ['White', 'Slate', '#66788F'], ['Red', 'Red sole', '#C8323C']],
  ['Slides and socks', 50, 'Black', '#24252A', ['White', 'Slate', '#7A8AA8'], ['Pink', 'Berry', '#4A0D24']],
  ['Running shoes', 50, 'Blue', '#4E86D8', 'Red', 'Black'],
  ['Bunny slippers', 150, 'White', '#EEF0F3', 'Pink', 'Grey'],
  ['Boots', 400, 'Camel', '#A8743F', 'Black', 'Red'],
  ['High-tops', null, 'White', '#EEF0F3', 'Red', 'Black'],
  ['Monster slippers', null, 'Blue', '#3F55C8', 'Lilac', 'Pink'],
  ['Platform boots', null, 'Black', '#24252A', ['White', 'Slate', '#7A8AA8'], ['Pink', 'Berry', '#4A0D24']],
  ['Chunky designer trainers', null, 'White', '#EEF0F3', 'Black', 'Pink'],
  ['Cowboy boots', null, 'Camel', '#9A6233', 'Black', 'White'],
];
const HATS: readonly Row[] = [
  ['Cap', 50, 'Red', '#C8323C', 'Navy', 'Black'],
  ['Beanie', 50, 'Butter', '#E4B84A', 'Navy', 'Grey'],
  ['Headband', 50, 'Black', '#24252A', 'White', 'Red'],
  ['Backwards cap', 50, 'Black', '#24252A', 'White', 'Sage'],
  ['Hijab', 50, 'Blue', '#4E7496', 'Black', 'Pink'],
  ['Turban', 50, 'Butter', '#E2A53A', 'Navy', 'White'],
  ['Kippah', 50, 'Navy', '#2B3B6E', 'Black', 'White'],
  ['Durag', 50, 'Navy', '#2B3B8E', 'Black', 'Red'],
  ['Bucket hat', null, 'Cream', '#E8DFC6', 'Black', 'Pink'],
  ['Cowboy hat', null, 'Camel', '#B5834A', 'Black', 'Pink'],
  ['Fur trapper hat', null, 'Grey', '#C6C0B4', 'Black', 'Camel'],
  ['Gold crown', null, 'Gold', '#E2B64A', 'Silver', 'Rose gold'],
  ['Beret', null, 'Red', '#B02A38', 'Black', 'Camel'],
  ['Bandana', null, 'Red', '#C8323C', 'Navy', 'Black'],
];
const ACCESSORIES: readonly Row[] = [
  ['Glasses', 50, 'Black', '#24252A', 'Camel', 'Red'],
  ['Watch', 50, 'Black', '#24252A', ['White', 'Silver', '#93A1B5'], ['Pink', 'Berry', '#7A1440']],
  ['Hoops', 50, 'Gold', '#E2B64A', 'Silver', 'Rose gold'],
  ['Headphones', 150, 'White', '#EEF0F3', 'Black', 'Pink'],
  ['Sunglasses', 150, 'Black', '#24252A', 'Red', 'Camel'],
  ['Gold chain', null, 'Gold', '#E2B64A', 'Silver', 'Rose gold'],
  ['Heart sunglasses', null, 'Red', '#E0405A', 'Pink', 'Black'],
  ['Cuban gold chain', null, 'Gold', '#E2B64A', 'Silver', 'Rose gold'],
  ['Diamond chain', null, 'Silver', '#C9CDD4', 'Gold', 'Rose gold'],
  ['Fluffy scarf', null, 'Rose', '#D65C6E', 'White', 'Sage'],
  ['Backpack', null, 'Orange', '#EA6430', 'Navy', 'Butter'],
];

const colourOf = (c: Pal | Shade): ItemColour => (typeof c === 'string' ? { name: c, hex: PAL[c] } : { name: c[1], hex: c[2], dye: PAL[c[0]] });
/** Items named after a colour, in their other two colours. */
const RENAMED: Record<string, readonly [string, string]> = {
  'White tee': ['Black tee', 'Pink tee'],
  'Baggy light jeans': ['Baggy white jeans', 'Baggy pink jeans'],
  'Dark jeans': ['Black jeans', 'Grey jeans'],
  'Baggy grey jeans': ['Baggy camel jeans', 'Baggy navy jeans'],
  'White trainers': ['Pink-trim trainers', 'Butter-trim trainers'],
  'Black trainers': ['Slate trainers', 'Red-sole trainers'],
  'Pink sweatpants': ['Lilac sweatpants', 'Butter sweatpants'],
  'Gold crown': ['Silver crown', 'Rose gold crown'],
  'Gold chain': ['Silver chain', 'Rose gold chain'],
  'Cuban gold chain': ['Cuban silver chain', 'Cuban rose gold chain'],
};
/** The wider palette for things bought with points (owner, 23 Dec: "a lot more than the paid"). */
const WIDE = {
  ...PAL,
  Sky: '#8EC1E8', Orange: '#E8813A', Forest: '#2F6B45', Burgundy: '#7A1F33', Teal: '#2E8C8C', Brown: '#6B4A32', Mint: '#A8DCC4', Cobalt: '#2F5FC8',
} as const;
/** The further colours of each points item, after its first three. Picked by eye from a sheet of all of them. */
const EXTRA: Record<string, string> = {
  'White tee': 'Navy Red Sky Sage Butter Forest Orange Lilac',
  'Tank top': 'Navy Pink Sky Butter Forest Orange Lilac Grey',
  'Open shirt': 'Sky Pink Lilac Mint Camel Red Navy Forest',
  'Graphic tee': 'Black Pink Sky Mint Red Cobalt Forest Grey',
  'Crop top': 'Red Lilac Sky Butter Mint Orange Cobalt Sage',
  Hoodie: 'Black Pink Sage Sky Forest Burgundy Lilac Butter',
  'Knit sweater': 'Navy Black White Pink Sky Forest Burgundy Butter',
  'Denim jacket': 'Grey Pink Sage Burgundy Forest Sky Camel Lilac',
  'Baggy light jeans': 'Sky Sage Lilac Black Red Butter',
  Joggers: 'Red Forest Camel Pink Sky Burgundy',
  Shorts: 'Navy Sky Orange Cobalt Butter Pink',
  'Dark jeans': 'White Brown Burgundy Forest Camel Pink',
  'Mini skirt': 'Red Camel Navy Lilac Sky Burgundy',
  'Baggy grey jeans': 'Forest Burgundy Brown Cobalt Teal Orange',
  'White trainers': 'Red Sky Cobalt Forest Lilac Orange',
  'Black trainers': 'Red Cobalt Pink Forest Butter Burgundy',
  'Slides and socks': 'Red Cobalt Pink Forest Butter Orange',
  'Running shoes': 'Pink Forest Lilac Teal Grey Burgundy',
  'Bunny slippers': 'Brown Black Sky Lilac Butter Mint',
  Boots: 'White Brown Pink Navy Forest Burgundy',
  Cap: 'White Pink Forest Sky Camel Burgundy',
  Beanie: 'Red Black Pink Forest Orange Sky',
  Headband: 'Pink Sky Navy Lilac Butter Forest',
  'Backwards cap': 'Red Navy Pink Sky Burgundy Orange',
  Hijab: 'Sage Camel Burgundy Navy Lilac Teal',
  Turban: 'Red Black Burgundy Forest Pink Teal',
  Kippah: 'Burgundy Forest Sky Grey Brown Teal',
  Durag: 'White Pink Burgundy Forest Sky Grey',
  Glasses: 'Navy White Pink Forest Burgundy Cobalt Gold Silver',
  Watch: 'White Red Navy Forest Pink Brown Sky Orange',
  Hoops: 'Black Red Pink Cobalt Forest Lilac Orange',
  Headphones: 'Red Navy Sky Mint Lilac Butter Camel Orange',
  Sunglasses: 'White Pink Cobalt Forest Lilac Sky Orange Burgundy',
};
/** These paint one part of the drawing (packages/avatar colours.ts MAIN). */
const ONE_PART = new Set(['Black trainers', 'Slides and socks', 'Running shoes', 'Open shirt', 'Graphic tee', 'Watch']);
/** What an item named after a colour is called in its further colours. */
const NAMED: Record<string, (c: string) => string> = {
  'White tee': (c) => `${c} tee`,
  'Baggy light jeans': (c) => `Baggy ${c.toLowerCase()} jeans`,
  'Dark jeans': (c) => `${c} jeans`,
  'Baggy grey jeans': (c) => `Baggy ${c.toLowerCase()} jeans`,
  'White trainers': (c) => `${c}-trim trainers`,
  'Black trainers': (c) => `${c} trainers`,
};
const furtherColours = (item: string): ItemColour[] =>
  (EXTRA[item]?.split(' ') ?? []).map((c) => {
    const hex = WIDE[c as keyof typeof WIDE];
    return { name: c, hex, ...(ONE_PART.has(item) ? { dye: `!${hex}` } : {}), ...(NAMED[item] ? { itemName: NAMED[item](c) } : {}) };
  });
const wear = (rows: readonly Row[], section: ShopSection, slot: OutfitSlot): ShopItem[] =>
  rows.map(([name, price, native, hex, a, b]) => ({
    id: slug(name),
    name,
    section,
    slot,
    price,
    colours: [{ name: native, hex }, ...[a, b].map((c, k) => ({ ...colourOf(c), ...(RENAMED[name] ? { itemName: RENAMED[name][k] } : {}) })), ...furtherColours(name)],
  }));

/** GRUMANI 16.15: a hairstyle is 150, a hair colour 50. Every style is for sale to every base ("other-gender styles buyable"). */
const HAIR_DOTS = ['#2A2A30', '#4A3020', '#7A5136', '#8E3E26', '#D07A3A', '#A88452', '#DDBE78', '#E6E2D8', '#F28AB8', '#B49AE0', '#5AA0E8', '#8EE0BE', '#D2303C'];
const hair: ShopItem[] = [
  ...[...MALE_HAIR_NAMES, ...FEMALE_HAIR_NAMES].map((name): ShopItem => ({ id: `hair-${slug(name)}`, name, section: 'hair', slot: 'hair', price: 150, colours: [{ name: 'His hair colour', hex: '#4A3020' }] })),
  ...HAIR_COLOUR_NAMES.map((name, i): ShopItem => ({ id: `hair-colour-${slug(name)}`, name: `${name} hair`, section: 'hair', slot: 'hairColour', price: 50, colours: [{ name, hex: HAIR_DOTS[i]! }] })),
];

/** A dot for each colour name the room pieces use (the pieces are ready-made pictures, one per colour). */
const ROOM_DOTS: Record<string, string> = {
  Red: '#C8323C', Blue: '#2F6FD0', Green: '#3F9A5A', Yellow: '#F2C230', Teal: '#14A89A', Amber: '#F0A020', Orange: '#F07A1A', Lime: '#B8E62E', Pink: '#F28AB8', Cyan: '#5AD0E8', Peach: '#F4B48A', Sage: '#9DB89A', Mint: '#A8DCC4', Sand: '#E6CFA0', Sky: '#A9CBE3', Rose: '#E9A8B8', Mist: '#C9D3E6', Cream: '#EDE6D6', Clay: '#E9C4B0', Navy: '#2F3A55', Forest: '#1F5F4A', Wine: '#8A2E3C', Charcoal: '#3D3D44',
  Black: '#24252A', White: '#F2F0EA', Grey: '#9A9CA2', Silver: '#C9CDD4', Wood: '#A9743F', Oak: '#C99A5E', Walnut: '#6B4428', Natural: '#C9A06A', Sepia: '#D8BE8C', Warm: '#D8B48A', Cool: '#8FB0D0', Mono: '#6E7178', Pastel: '#F4C6D0', Ice: '#BFE6F5', Light: '#D0D0D4', Dark: '#6A6A72', Terracotta: '#D07A50', Day: '#8FC8F0', Sunset: '#F08A5A', Night: '#26305A', Champagne: '#E8D2A8', Emerald: '#0F6B4B',
  Mustard: '#E0A92E', Honey: '#DDA54E', Cherry: '#96492F',
  'Warm white': '#FFE7B0', 'Black frames': '#24252A', 'White frames': '#F2F0EA', 'Wood frames': '#B9824F', 'Black and white': '#7A7A80', 'Blue and white': '#5E8AB8', 'Red velvet': '#8E0F1F', 'Royal blue': '#1C2F8C', Classic: '#E2B64A',
};
const room: ShopItem[] = roomPieces.map((p) => ({
  id: p.id,
  name: p.name,
  section: 'room',
  slot: 'room',
  spot: p.spot as RoomSpot,
  price: p.price,
  colours: p.colours.map((name) => ({ name, hex: ROOM_DOTS[name] ?? '#9A9CA2' })),
}));

export const shopItems: readonly ShopItem[] = [
  ...wear(TOPS, 'tops', 'top'),
  ...wear(BOTTOMS, 'bottoms', 'bottom'),
  ...wear(SHOES, 'shoes', 'shoes'),
  ...wear(HATS, 'hats', 'hat'),
  ...wear(ACCESSORIES, 'accessories', 'acc'),
  ...hair,
  ...room,
];
const byId = new Map(shopItems.map((i) => [i.id, i]));
export const shopItem = (id: string): ShopItem | undefined => byId.get(id);

/** What hangs together in the shop: a section, or one spot of the room. */
const rail = (i: ShopItem): string => (i.section === 'room' ? `room ${i.spot}` : i.section);
const RAILS = new Map<string, { points: ShopItem[]; premium: number }>();
for (const i of shopItems) {
  const r = RAILS.get(rail(i)) ?? { points: [], premium: 0 };
  if (i.price === null) r.premium++;
  else r.points.push(i);
  RAILS.set(rail(i), r);
}
/**
 * How many of its colours an item shows each day (owner, 23 Dec: the shop is 80% for points, 20% Premium, "across the
 * board"). Premium shows one. Points items show as many as it takes for at least 4 points tiles to every Premium one.
 */
export function coloursADay(item: ShopItem): number {
  if (item.price === null) return 1;
  const { points, premium } = RAILS.get(rail(item))!;
  let n = 1;
  const tiles = (): number => points.reduce((sum, i) => sum + Math.min(i.colours.length, n), 0);
  while (tiles() < premium * 4 && points.some((i) => i.colours.length > n)) n++;
  return Math.min(item.colours.length, n);
}

/**
 * Pairs that cannot be worn together (GRUMANI 11; the drawing engine's own list, a test proves they are the same),
 * by name: hat, accessory.
 */
export const ITEM_CLASHES: readonly (readonly [string, string])[] = [
  ['Cap', 'Headphones'], ['Backwards cap', 'Headphones'], ['Bucket hat', 'Headphones'], ['Hijab', 'Headphones'], ['Turban', 'Headphones'], ['Hijab', 'Hoops'],
];

/** One worn or placed thing: an item and which of its colours. */
export interface Worn {
  item: string;
  colour: number;
}
/** What a thing is called in the colour it has. */
export const nameOf = (w: Worn): string => byId.get(w.item)?.colours[w.colour]?.itemName ?? byId.get(w.item)?.name ?? '';
/** Everything he has on (GRUMANI 11 wear limit: 1 top, 1 bottom, 1 shoes, 1 hat, up to 2 accessories), plus his hair. */
export interface Outfit {
  top: Worn;
  bottom: Worn;
  shoes: Worn;
  hat: Worn | null;
  accs: Worn[];
  hair: Worn;
  hairColour: Worn;
}

/** The outfit the group chose when it built him: free, his from birth, always his to go back to. */
export function starterOutfit(look: BuiltLook): Outfit {
  const w = (name: string): Worn => ({ item: slug(name), colour: 0 });
  return {
    top: w(look.top),
    bottom: w(look.bottom),
    shoes: w(look.shoes),
    hat: look.hat === 'None' ? null : w(look.hat),
    accs: look.acc === 'None' ? [] : [w(look.acc)],
    hair: { item: `hair-${slug(look.style)}`, colour: 0 },
    hairColour: { item: `hair-colour-${slug(HAIR_COLOUR_NAMES[look.hcol] ?? 'Black')}`, colour: 0 },
  };
}

/** What the drawing engine needs for an outfit: names, hair, and a recolour for every colour after the first. */
export function drawnOutfit(outfit: Outfit): { top: string; bottom: string; shoes: string; hat: string; accs: string[]; style: string; hcol: number; colours: Partial<Record<'top' | 'bottom' | 'shoes' | 'hat' | 'acc' | 'acc2', string>> } {
  const colours: Partial<Record<'top' | 'bottom' | 'shoes' | 'hat' | 'acc' | 'acc2', string>> = {};
  const name = (w: Worn, as?: keyof typeof colours): string => {
    const i = byId.get(w.item);
    if (as && w.colour > 0 && i?.colours[w.colour]) colours[as] = i.colours[w.colour]!.dye ?? i.colours[w.colour]!.hex;
    return i?.name ?? '';
  };
  const hcol = HAIR_COLOUR_NAMES.findIndex((n) => `hair-colour-${slug(n)}` === outfit.hairColour.item);
  return {
    top: name(outfit.top, 'top'),
    bottom: name(outfit.bottom, 'bottom'),
    shoes: name(outfit.shoes, 'shoes'),
    hat: outfit.hat ? name(outfit.hat, 'hat') : 'None',
    accs: outfit.accs.map((a, k) => name(a, k === 0 ? 'acc' : 'acc2')),
    style: name(outfit.hair),
    hcol: hcol < 0 ? 0 : hcol,
    colours,
  };
}
