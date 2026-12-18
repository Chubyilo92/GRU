/**
 * The 12 part cards and what each one offers while building (01-WEB-AND-ONBOARDING section 2; GRUMANI.md section 11).
 * Names come from the drawing catalogue in packages/avatar (engine/data.ts); creation never offers a Premium item
 * (GRUMANI.md section 16, decision 3). A test in packages/avatar proves these lists equal the catalogue, so the
 * server (which cannot import the drawing engine) and the screens always offer the same options.
 *
 * Every option is stored by its name. Cards that pick a number in the drawing (skin tone, eye shape...) are turned
 * back into that number with `optionIndex`.
 */

export const CARD_IDS = ['face', 'eyes', 'eyeColour', 'brows', 'nose', 'mouth', 'hair', 'hairColour', 'top', 'bottoms', 'shoes', 'extra'] as const;
export type CardId = (typeof CARD_IDS)[number];

/** The three bases on "Who is he?" (Boy, Girl, Neither). */
export const BASES = ['m', 'f', 'n'] as const;
export type BuildBase = (typeof BASES)[number];

export const TONE_NAMES = ['Porcelain', 'Fair', 'Light', 'Medium', 'Tan', 'Brown', 'Dark', 'Deep'] as const;
export const EYE_NAMES = ['Almond', 'Round', 'Hooded', 'Monolid', 'Upturned', 'Downturned'] as const;
export const EYE_COLOUR_NAMES = ['Dark brown', 'Brown', 'Hazel', 'Green', 'Blue', 'Grey'] as const;
export const BROW_NAMES = ['Soft arch', 'Straight', 'Bold', 'Thin arch', 'Angled', 'Bushy'] as const;
export const NOSE_NAMES = ['Button', 'Straight', 'Wide', 'Roman', 'Upturned', 'Broad'] as const;
export const MOUTH_NAMES = ['Soft', 'Full', 'Thin', 'Wide smile', "Cupid's bow", 'Smirk'] as const;
export const HAIR_COLOUR_NAMES = ['Black', 'Dark brown', 'Brown', 'Auburn', 'Ginger', 'Dark blonde', 'Blonde', 'Platinum', 'Pink', 'Lilac', 'Blue', 'Mint', 'Cherry red'] as const;
export const MALE_HAIR_NAMES = ['Fluffy curtain', 'Buzz cut', 'Side part', 'Quiff', 'Curly top', 'Afro', 'Short twists', 'Man bun', 'Locs fade', 'High top fade', 'Low taper', 'Mohawk', 'Slicked back', 'Crew cut', 'Undercut', 'French crop', '360 waves', 'Cornrows', 'Shoulder length', 'Bald', 'Dreads', 'Half-up bun'] as const;
export const FEMALE_HAIR_NAMES = ['Long straight', 'Long waves', 'Bob', 'Pixie', 'High ponytail', 'Top bun', 'Box braids', 'Curls', 'Curtain bangs', 'Space buns', 'Wolf cut', 'Afro puff', 'Lob', 'Low ponytail', 'Half-up', 'Two plaits', 'Low bun', 'Shag', 'Bantu knots', 'Side swept'] as const;
export const CREATION_TOPS = ['White tee', 'Graphic tee', 'Tank top', 'Hoodie', 'Knit sweater', 'Crop top', 'Open shirt', 'Denim jacket'] as const;
export const CREATION_BOTTOMS = ['Baggy light jeans', 'Baggy grey jeans', 'Dark jeans', 'Joggers', 'Shorts', 'Mini skirt'] as const;
export const CREATION_SHOES = ['White trainers', 'Black trainers', 'Slides and socks', 'Boots', 'Bunny slippers', 'Running shoes'] as const;
/** The "Accessory or hat" card: one hat (faith headwear included) or one accessory, or neither ("None"). */
export const CREATION_HATS = ['Backwards cap', 'Cap', 'Beanie', 'Headband', 'Durag', 'Hijab', 'Turban', 'Kippah'] as const;
export const CREATION_ACCS = ['Glasses', 'Sunglasses', 'Headphones', 'Hoops', 'Watch'] as const;
export const NO_EXTRA = 'None';

/**
 * The hair list per base. Neither has no drawing of its own yet (M1 drew Boy and Girl), so until it does it is drawn
 * on the Boy body and offers the Boy list (docs/DECISIONS.md, 17 Dec 2026).
 */
export function hairNames(base: BuildBase): readonly string[] {
  return base === 'f' ? FEMALE_HAIR_NAMES : MALE_HAIR_NAMES;
}

/** The options one card offers, in the order the grid shows them. */
export function cardOptions(card: CardId, base: BuildBase): readonly string[] {
  switch (card) {
    case 'face': return TONE_NAMES;
    case 'eyes': return EYE_NAMES;
    case 'eyeColour': return EYE_COLOUR_NAMES;
    case 'brows': return BROW_NAMES;
    case 'nose': return NOSE_NAMES;
    case 'mouth': return MOUTH_NAMES;
    case 'hair': return hairNames(base);
    case 'hairColour': return HAIR_COLOUR_NAMES;
    case 'top': return CREATION_TOPS;
    case 'bottoms': return CREATION_BOTTOMS;
    case 'shoes': return CREATION_SHOES;
    case 'extra': return [NO_EXTRA, ...CREATION_HATS, ...CREATION_ACCS];
  }
}

/**
 * A card nobody picked is filled at birth from everyday options only (owner, 18 Dec: a random purple mohawk with
 * glasses and bunny slippers did not work): natural hair colours, ordinary clothes and shoes, no extra. The faces,
 * skin and eyes keep their full lists. People can still pick anything themselves.
 */
const NOT_EVERYDAY: readonly string[] = ['Mohawk', 'Bald', 'Pink', 'Lilac', 'Blue', 'Mint', 'Cherry red', 'Platinum', 'Tank top', 'Crop top', 'Mini skirt', 'Shorts', 'Bunny slippers', 'Slides and socks'];

export function everydayOptions(card: CardId, base: BuildBase): readonly string[] {
  if (card === 'extra') return [NO_EXTRA];
  const all = cardOptions(card, base);
  const everyday = all.filter((o) => !NOT_EVERYDAY.includes(o));
  return everyday.length > 0 ? everyday : all;
}

export function isCardId(v: string): v is CardId {
  return (CARD_IDS as readonly string[]).includes(v);
}

/** The finished design: what the drawing engine needs, by name and number (packages/avatar SamLook plus wearing). */
export interface BuiltLook {
  base: BuildBase;
  tone: number;
  ey: number;
  ecol: number;
  br: number;
  no: number;
  mo: number;
  style: string;
  hcol: number;
  top: string;
  bottom: string;
  shoes: string;
  hat: string;
  acc: string;
}

/** Turn the picked option names (one per card) into the look the drawing engine draws. */
export function lookFromPicks(base: BuildBase, picks: Partial<Record<CardId, string>>, fallback: BuiltLook): BuiltLook {
  const index = (names: readonly string[], v: string | undefined, d: number): number => {
    const i = v === undefined ? -1 : names.indexOf(v);
    return i >= 0 ? i : d;
  };
  const extra = picks.extra;
  const hat = extra && (CREATION_HATS as readonly string[]).includes(extra) ? extra : extra === undefined ? fallback.hat : 'None';
  const acc = extra && (CREATION_ACCS as readonly string[]).includes(extra) ? extra : extra === undefined ? fallback.acc : 'None';
  const hair = picks.hair && hairNames(base).includes(picks.hair) ? picks.hair : fallback.style;
  return {
    base,
    tone: index(TONE_NAMES, picks.face, fallback.tone),
    ey: index(EYE_NAMES, picks.eyes, fallback.ey),
    ecol: index(EYE_COLOUR_NAMES, picks.eyeColour, fallback.ecol),
    br: index(BROW_NAMES, picks.brows, fallback.br),
    no: index(NOSE_NAMES, picks.nose, fallback.no),
    mo: index(MOUTH_NAMES, picks.mouth, fallback.mo),
    style: hair,
    hcol: index(HAIR_COLOUR_NAMES, picks.hairColour, fallback.hcol),
    top: picks.top ?? fallback.top,
    bottom: picks.bottoms ?? fallback.bottom,
    shoes: picks.shoes ?? fallback.shoes,
    hat,
    acc,
  };
}

/** The plain body of "Pick his [card]" (01 screen 5): white tee, grey joggers, white trainers, nothing else. */
export const PLAIN_LOOK: Record<'m' | 'f', BuiltLook> = {
  m: { base: 'm', tone: 3, ey: 1, ecol: 0, br: 2, no: 2, mo: 1, style: 'Quiff', hcol: 1, top: 'White tee', bottom: 'Joggers', shoes: 'White trainers', hat: 'None', acc: 'None' },
  f: { base: 'f', tone: 3, ey: 0, ecol: 0, br: 3, no: 4, mo: 4, style: 'Long waves', hcol: 1, top: 'White tee', bottom: 'Joggers', shoes: 'White trainers', hat: 'None', acc: 'None' },
};

/** The drawing body for a base (Neither is drawn on the Boy body until it has its own). */
export const drawBase = (base: BuildBase | null | undefined): 'm' | 'f' => (base === 'f' ? 'f' : 'm');
