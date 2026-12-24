/**
 * The web page's ready-made layer images (BLUEPRINT D1, 01-WEB-AND-ONBOARDING section 3d, docs/build/M1b.md).
 *
 * The web never runs the drawing engine. It stacks pictures cut from renderSam's own drawing (renderSamLayers), one
 * picture per layer and per choice that layer depends on. This file is the catalogue of those pictures: the moments
 * the web shows, the order of the layers, what each layer depends on, and the file name of each picture.
 * scripts/export-pictures.ts makes the pictures from it; a test proves the dependencies are right and that a stack
 * of pictures is the same as the whole drawing.
 */
import { ACCS, BOTTOMS, EYE_COLS, EYES, BROWS, FEMALE_HAIR, HAIR_COLS, HATS, MALE_HAIR, MOUTHS, NOSES, PREMIUM_ITEMS, SHOES, TONES, TOPS } from './engine/data';
import { GOLDEN_LOOKS, type Base, type SamLook, type SamState } from './sam';

/** The three pictures of Sam the web shows. */
export const MOMENTS = {
  /** "Pick his [card]": a full, plain body showing only this person's choice (01 screen 5). Day 10 is the normal look. */
  build: { day: 10 },
  /** reveal screen 1, "Your goal": the finished look (as design/renderer/onbassets.py draws it). */
  goal: { day: 30 },
  /** reveal screen 2, "Day 0": rock bottom. */
  day0: { day: 0 },
} as const;
export type Moment = keyof typeof MOMENTS;

/** The plain body of the build screen: white tee, grey joggers, white trainers (01 screen 5). */
export const PLAIN = { top: 'White tee', bottom: 'Joggers', shoes: 'White trainers' } as const;

/** Everything the 12 part cards and the base choose (creation offers no premium item, GRUMANI.md section 11). */
export interface WebChoice {
  base: Base;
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
  /** the "Accessory or hat" card: a hat (faith headwear included), an accessory, or neither */
  hat: string;
  acc: string;
}
export type Param = keyof WebChoice | 'hatClass';

/** How a hat treats the hair (outfit.py): none, tucked under it (front hair hidden), or fully covered. */
export function hatClass(hat: string): 'none' | 'tucked' | 'covered' {
  if (hat === 'Hijab' || hat === 'Turban') return 'covered';
  if (['Beanie', 'Bucket hat', 'Durag', 'Backwards cap', 'Cap'].includes(hat)) return 'tucked';
  return 'none';
}

/** Bottoms that show bare legs: the legs layer is only stacked with these. */
export const BARE_LEG_BOTTOMS: readonly string[] = ['Shorts', 'Mini skirt'];

type Engine = 'parts' | 'old';
export const engineOf = (m: Moment): Engine => (MOMENTS[m].day <= 6 ? 'old' : 'parts');

/** Each engine's layers in drawing order, with the choices each one depends on. */
export const LAYERS: Record<Engine, readonly (readonly [string, readonly Param[]])[]> = {
  parts: [
    ['shadow', []],
    ['hair-back', ['base', 'style', 'hcol', 'hatClass']],
    ['hat-back', ['base', 'hat']],
    ['legs', ['base', 'tone']],
    ['shoes', ['shoes']],
    ['bottom', ['base', 'bottom']],
    ['skin', ['base', 'tone']],
    ['top', ['base', 'top']],
    ['head', ['base', 'tone']],
    ['eyes', ['base', 'ey', 'ecol', 'tone']],
    ['brows', ['br', 'hcol']],
    ['nose', ['no', 'tone']],
    ['mouth', ['base', 'mo', 'tone']],
    ['hair-front', ['base', 'style', 'hcol', 'hatClass']],
    ['hat', ['base', 'hat']],
    ['acc', ['base', 'acc']],
  ],
  old: [
    ['body', ['base', 'tone']],
    ['hair-back', ['base', 'hcol']],
    ['head', ['base', 'tone']],
    ['eyes', ['base', 'ey', 'ecol', 'tone']],
    ['brows', ['base', 'br', 'hcol']],
    ['nose', ['base', 'no', 'tone']],
    ['mouth', ['base', 'tone']],
    ['hair', ['base', 'hcol']],
    ['fx', ['base', 'tone']],
  ],
};

/** The layers of a moment with their dependencies. On the goal day the glow-up smile replaces the chosen mouth. */
export function layersOf(m: Moment): (readonly [string, readonly Param[]])[] {
  return LAYERS[engineOf(m)].map(([name, deps]) => (m === 'goal' && name === 'mouth' ? ([name, ['base', 'tone']] as const) : ([name, deps] as const)));
}

const idx = (n: number): number[] => [...Array(n).keys()];
/** Creation offers every points item and never a Premium one (GRUMANI.md section 16, decision 3). */
const creation = (items: readonly string[]): string[] => items.filter((i) => !PREMIUM_ITEMS.has(i));
/** Every value a choice can take on the web (creation options only). */
export function domain(p: Param, base: Base): readonly (string | number)[] {
  switch (p) {
    case 'base': return [base];
    case 'tone': return idx(TONES.length);
    case 'hcol': return idx(HAIR_COLS.length);
    case 'ecol': return idx(EYE_COLS.length);
    case 'ey': return idx(EYES.length);
    case 'br': return idx(BROWS.length);
    case 'no': return idx(NOSES.length);
    case 'mo': return idx(MOUTHS.length);
    case 'style': return base === 'f' ? FEMALE_HAIR : MALE_HAIR;
    case 'top': return creation(TOPS);
    case 'bottom': return creation(BOTTOMS);
    case 'shoes': return creation(SHOES);
    case 'hat': return creation(HATS);
    case 'acc': return creation(ACCS);
    case 'hatClass': return ['none', 'tucked', 'covered'];
  }
}

export const slug = (v: string | number): string => String(v).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The value of a dependency for a choice. */
export const valueOf = (c: WebChoice, p: Param): string | number => (p === 'hatClass' ? hatClass(c.hat) : c[p]);

/** File of one layer picture, relative to the layers folder: {moment}/{base}/{layer}/{key}.webp */
export function layerFile(m: Moment, layer: string, c: WebChoice): string {
  const deps = layersOf(m).find(([n]) => n === layer)?.[1];
  if (!deps) throw new Error(`no layer ${layer} on ${m}`);
  const key = deps.filter((p) => p !== 'base').map((p) => slug(valueOf(c, p))).join('_') || 'all';
  return `${m}/${c.base}/${layer}/${key}.webp`;
}

/** The pictures to stack, bottom first, for a choice on a moment. `exists` filters out layers that draw nothing. */
export function stackFor(m: Moment, c: WebChoice, exists: (file: string) => boolean = () => true): string[] {
  return layersOf(m)
    .filter(([name]) => name !== 'legs' || BARE_LEG_BOTTOMS.includes(c.bottom))
    .map(([name]) => layerFile(m, name, c))
    .filter(exists);
}

/** The base's default choice (the golden look), wearing the plain build-screen clothes. */
export function defaultChoice(base: Base): WebChoice {
  const g = GOLDEN_LOOKS[base];
  return { base, tone: g.tone, ey: g.ey, ecol: g.ecol, br: g.br, no: g.no, mo: g.mo, style: g.style, hcol: g.hcol, ...PLAIN, hat: 'None', acc: 'None' };
}

/** The renderSam state that draws a choice on a moment. */
export function stateFor(m: Moment, c: WebChoice): SamState {
  const look: SamLook = { style: c.style, hcol: c.hcol, tone: c.tone, ecol: c.ecol, top: c.top, bottom: c.bottom, shoes: c.shoes, ey: c.ey, br: c.br, no: c.no, mo: c.mo };
  return { base: c.base, day: MOMENTS[m].day, look, wearing: { hat: c.hat, accs: c.acc === 'None' ? [] : [c.acc] }, id: 's', asDrawn: true };
}
