/**
 * The part catalogue for faces, hair and skin: names and colours copied from design/renderer/
 * (base.py TONES, hairkit.py HAIR_COLS, EYE_COLS, MALE, FEMALE; facekit.py part names; recovery.py).
 * Art is data: the names are the ones the group picks from.
 */
import { pyRound } from './py';

export type Four = [string, string, string, string];

/** base.py TONES: 8 skin tones, light to deep. Index 5 and up count as dark tones. */
export const TONES: [string, Four][] = [
  ['Porcelain', ['#FBE3D2', '#F2CBB3', '#D9A88C', '#BE8A70']],
  ['Fair', ['#F6D2B6', '#EBB898', '#CF9677', '#B47A5E']],
  ['Light', ['#F0C39E', '#E2A981', '#C58761', '#A86B4A']],
  ['Medium', ['#E3AE84', '#D1966A', '#B2774E', '#925C38']],
  ['Tan', ['#CFA071', '#BB8758', '#9A6A40', '#7D532F']],
  ['Brown', ['#B07A52', '#9A653F', '#7C4E2D', '#5F3A20']],
  ['Dark', ['#8A5A3A', '#74482C', '#5A351E', '#432614']],
  ['Deep', ['#6A432B', '#563420', '#412617', '#2E190E']],
];

/** hairkit.py HAIR_COLS: 8 natural colours then 5 fun colours. */
export const HAIR_COLS: [string, Four][] = [
  ['Black', ['#55555E', '#2A2A30', '#1A1A1E', '#0C0C0F']],
  ['Dark brown', ['#7A5842', '#4A3020', '#33200F', '#1E1209']],
  ['Brown', ['#A77A55', '#7A5136', '#5B3A25', '#3A2416']],
  ['Auburn', ['#C46A48', '#8E3E26', '#6E2C1A', '#4A1A0E']],
  ['Ginger', ['#F2A868', '#D07A3A', '#B05E26', '#8A4418']],
  ['Dark blonde', ['#D8B47C', '#A88452', '#8A693E', '#6A4E2C']],
  ['Blonde', ['#F6E2AE', '#DDBE78', '#C29F5C', '#9C7C40']],
  ['Platinum', ['#FFFFFF', '#E6E2D8', '#C6C1B6', '#A39E92']],
  ['Pink', ['#FFD0E4', '#F28AB8', '#D2608F', '#A23E6A']],
  ['Lilac', ['#E6D8FF', '#B49AE0', '#8C70C0', '#644C96']],
  ['Blue', ['#BFE0FF', '#5AA0E8', '#3270C0', '#1E4A8E']],
  ['Mint', ['#D8FFEE', '#8EE0BE', '#5CB894', '#3A8C6C']],
  ['Cherry red', ['#FF8A8A', '#D2303C', '#A21E28', '#701018']],
];

/** hairkit.py brow_col: fun hair colours keep natural dark-brown brows. */
export function browCol(hcol: number, hc: readonly string[]): string {
  if (hcol >= 8) return '#3A2416';
  return hcol < 5 ? hc[3]! : hc[2]!;
}

/** hairkit.py EYE_COLS. */
export const EYE_COLS: [string, [string, string, string]][] = [
  ['Dark brown', ['#7A4E2A', '#3E2410', '#170B04']],
  ['Brown', ['#B07C48', '#6E4320', '#2E1808']],
  ['Hazel', ['#B5A055', '#7A6A2A', '#3A2E10']],
  ['Green', ['#8CC08A', '#3E7A44', '#163A1C']],
  ['Blue', ['#9CC8F0', '#3E78B8', '#163456']],
  ['Grey', ['#D0D8E0', '#7E8C9A', '#36404A']],
];

/** facekit.py part names, in option order. */
export const EYES = ['Almond', 'Round', 'Hooded', 'Monolid', 'Upturned', 'Downturned'];
export const BROWS = ['Soft arch', 'Straight', 'Bold', 'Thin arch', 'Angled', 'Bushy'];
export const NOSES = ['Button', 'Straight', 'Wide', 'Roman', 'Upturned', 'Broad'];
export const MOUTHS = ['Soft', 'Full', 'Thin', 'Wide smile', "Cupid's bow", 'Smirk'];

/** hairkit.py hair style names. */
export const MALE_HAIR = ['Fluffy curtain', 'Buzz cut', 'Side part', 'Quiff', 'Curly top', 'Afro', 'Short twists', 'Man bun', 'Locs fade', 'High top fade', 'Low taper', 'Mohawk', 'Slicked back', 'Crew cut', 'Undercut', 'French crop', '360 waves', 'Cornrows', 'Shoulder length', 'Bald', 'Dreads', 'Half-up bun'];
export const FEMALE_HAIR = ['Long straight', 'Long waves', 'Bob', 'Pixie', 'High ponytail', 'Top bun', 'Box braids', 'Curls', 'Curtain bangs', 'Space buns', 'Wolf cut', 'Afro puff', 'Lob', 'Low ponytail', 'Half-up', 'Two plaits', 'Low bun', 'Shag', 'Bantu knots', 'Side swept'];
export const LONG = new Set(['Long straight', 'Long waves', 'Curtain bangs', 'Half-up', 'Side swept', 'Shoulder length', 'Lob', 'Bob', 'Wolf cut', 'Shag', 'Half-up bun']);
export const TEXTURED = new Set(['Afro', 'Curls', 'Afro puff', 'Curly top', 'Bantu knots']);
export const ROPES = new Set(['Box braids', 'Dreads', 'Locs fade', 'Short twists', 'Two plaits', 'Cornrows']);

/** outfit.py item names (the bodies of tops, bottoms and shoes are ported; hats and accessories arrive in M1b). */
export const TOPS = ['White tee', 'Graphic tee', 'Tank top', 'Hoodie', 'Zip hoodie', 'Puffer vest', 'Puffer jacket', 'Varsity jacket', 'Knit sweater', 'Crop top', 'Open shirt', 'Denim jacket'];
export const BOTTOMS = ['Baggy light jeans', 'Baggy grey jeans', 'Dark jeans', 'Cargo pants', 'Joggers', 'Shorts', 'Pink sweatpants', 'Mini skirt'];
export const SHOES = ['White trainers', 'Black trainers', 'High-tops', 'Slides and socks', 'Boots', 'Bunny slippers', 'Monster slippers', 'Running shoes'];
export const HATS = ['None', 'Backwards cap', 'Cap', 'Beanie', 'Bucket hat', 'Headband', 'Durag', 'Hijab', 'Turban', 'Kippah'];
export const ACCS = ['None', 'Glasses', 'Sunglasses', 'Headphones', 'Gold chain', 'Hoops', 'Watch'];
/** premium.py item names (drawn in M1b). */
export const PREMIUM_TOPS = ['Satin bomber jacket', 'Leather biker jacket', 'Retro tracksuit jacket', 'Football shirt', 'Shearling coat', 'Basketball jersey'];
export const PREMIUM_BOTTOMS = ['Parachute pants', 'Leather trousers', 'Pleated tennis skirt'];
export const PREMIUM_SHOES = ['Platform boots', 'Chunky designer trainers', 'Cowboy boots'];
export const PREMIUM_HATS = ['Cowboy hat', 'Fur trapper hat', 'Gold crown', 'Beret', 'Bandana'];
export const PREMIUM_ACCS = ['Heart sunglasses', 'Cuban gold chain', 'Diamond chain', 'Fluffy scarf', 'Backpack'];
/**
 * GRUMANI.md section 7 item list: the 32 Premium outfit items (£1.99 or Grumani+). The 22 new pieces above plus these
 * 10 from outfit.py. Never offered during creation (GRUMANI.md section 16, decision 3).
 */
export const PREMIUM_FROM_OUTFIT = ['Zip hoodie', 'Puffer vest', 'Puffer jacket', 'Varsity jacket', 'Cargo pants', 'Pink sweatpants', 'High-tops', 'Monster slippers', 'Bucket hat', 'Gold chain'];
export const PREMIUM_ITEMS: ReadonlySet<string> = new Set([...PREMIUM_TOPS, ...PREMIUM_BOTTOMS, ...PREMIUM_SHOES, ...PREMIUM_HATS, ...PREMIUM_ACCS, ...PREMIUM_FROM_OUTFIT]);

/** recovery.py: days 0 to 10, rock bottom back to normal, one visible step per full-care day. */
export const RECOVERY_LABELS = ['Rock bottom', 'Smell fading, 3 flies fewer', 'Fitter, standing straighter', 'Acne half gone', 'Hair growing back on top', 'Double chin gone', 'Teeth whiter', 'The 2 missing teeth are back', 'Hair short and dark again', 'Eyes straight, skin healthy', 'Normal'];
const HYG = [1, 0.97, 0.93, 0.9, 0.8, 0.7, 0.6, 0.5, 0.35, 0.2, 0];
const FLIES = [10, 7, 5, 3, 2, 1, 0, 0, 0, 0, 0];
const ACNE = [1, 0.8, 0.7, 0.5, 0.45, 0.35, 0.3, 0.25, 0.2, 0.1, 0];
/** Smell lines fade one a day (decided 15 Dec). */
const SMELL = [6, 5, 4, 3, 2, 1, 0, 0, 0, 0, 0];

/** Days 7 to 9 (parts engine): the neglect marks keep counting down from day 6 and never come back (decided 15 Dec). */
export interface Marks {
  flies?: number;
  smell?: number;
  grime?: boolean;
  acne?: number;
  stubble?: number;
}
export const PARTS_MARKS: Record<number, Marks> = {
  7: { flies: 0, smell: 0, grime: false, acne: 3, stubble: 18 },
  8: { flies: 0, smell: 0, grime: false, acne: 2, stubble: 12 },
  9: { flies: 0, smell: 0, grime: false, acne: 1, stubble: 6 },
};
/** Extra kilograms shown on the recovery cards. */
export const RECOVERY_KG = [...Array(11).keys()].map((d) => pyRound(1.5 * 70 * (1 - d / 10)));

export interface Needs {
  hunger: number;
  hygiene: number;
  brain: number;
  fitness: number;
}
export interface Fx {
  /** recovery days: how many smell lines (6 down to 0) */
  smell?: number;
  stink?: boolean;
  flies?: number;
  acne?: number;
  washed?: boolean;
  teeth_missing?: boolean;
  yellow?: number;
  stubble?: boolean;
  wet?: number;
  blush?: number;
  blink?: boolean;
  hide?: string[];
}

export const RECOVERY: { day: number; label: string; needs: Needs; fx: Fx }[] = [...Array(11).keys()].map((d) => {
  const fx: Fx = d === 0 ? { smell: SMELL[d]! } : { smell: SMELL[d]!, flies: FLIES[d]!, acne: ACNE[d]!, washed: d >= 1 };
  if (d >= 4 && d <= 6) fx.teeth_missing = true;
  if (d === 6) fx.yellow = 0.25;
  if (d >= 7) fx.yellow = Math.max(0, 0.15 - (d - 7) * 0.05);
  return {
    day: d,
    label: RECOVERY_LABELS[d]!,
    needs: { hunger: 1 - d / 10, hygiene: HYG[d]!, brain: 1 - d / 10, fitness: 1.5 * (1 - d / 10) },
    fx,
  };
});
