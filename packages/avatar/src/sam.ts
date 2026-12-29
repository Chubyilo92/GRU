/**
 * Sam on his 30-day path, as one SVG document. Ported from design/renderer/golden.py (day_svg and fin),
 * which is exactly how the golden reference drawings in design/golden/days/ were made.
 *
 * Days 0 to 6: the old engine (studio2) with B-style shading and the group's face, skin and hair colour.
 * Day 7 on: the parts engine (outfit) in the group's full design; neglect (`bad`) fades out by day 10,
 * then the glow-up (`glow`) grows to day 30. Every day is drawn at day 6's height.
 */
import { el } from './engine/svg';
import { ACCS, BOTTOMS, HATS, PARTS_MARKS, PREMIUM_ACCS, PREMIUM_BOTTOMS, PREMIUM_HATS, PREMIUM_SHOES, PREMIUM_TOPS, RECOVERY, SHOES, TOPS } from './engine/data';
import { avatar } from './engine/studio2';
import { clashes, dress, OUTFIT_POSES } from './engine/outfit';
import type { ArmPose } from './engine/arms';
import { pose, type PoseName } from './engine/poses';
import type { MoodFace } from './engine/extras';
import { fx } from './engine/py';
import { cut, draws, pruneDefs, withMarks } from './engine/layers';

export type Base = 'm' | 'f';

/** What the group designed (the target look), using the catalogue's names and option numbers. */
export interface SamLook {
  /** hairstyle name, e.g. "Curly top" */
  style: string;
  /** hair colour (HAIR_COLS index) */
  hcol: number;
  /** skin tone (TONES index) */
  tone: number;
  /** eye colour (EYE_COLS index) */
  ecol: number;
  top: string;
  bottom: string;
  shoes: string;
  /** eye shape, brows, nose, mouth (option numbers) */
  ey: number;
  br: number;
  no: number;
  mo: number;
}

/** The two looks the golden drawings use (design/renderer/pathtest.py, first row of each). */
export const GOLDEN_LOOKS: Record<Base, SamLook> = {
  m: { style: 'Curly top', hcol: 0, tone: 5, ecol: 0, top: 'Hoodie', bottom: 'Baggy grey jeans', shoes: 'White trainers', ey: 1, br: 2, no: 2, mo: 1 },
  f: { style: 'Long waves', hcol: 1, tone: 2, ecol: 2, top: 'Knit sweater', bottom: 'Baggy grey jeans', shoes: 'White trainers', ey: 0, br: 3, no: 4, mo: 4 },
};

/** Last day drawn by the old engine; day 7 switches to the parts engine (GRUMANI.md section 11). */
export const LAST_OLD_ENGINE_DAY = 6;
export const FIRST_DAY = 0;
export const LAST_DAY = 30;
/** Parts-engine Sam is scaled so his head-to-feet height matches day 6 (golden.py K). */
export const PARTS_SCALE = (632 - 96) / (632 - 68);
/** Days 0 to 6 use a wider viewBox so the wild hair and flies are never clipped. */
export const OLD_VIEWBOX = '-60 0 420 640';
export const PARTS_VIEWBOX = '0 0 300 640';

/** golden.py: neglect on days 7, 8 and 9 (gone by 10), glow-up from day 10 to 30. */
const BAD_BY_DAY: Record<number, number> = { 7: 0.55, 8: 0.38, 9: 0.2 };

export interface DayParams {
  engine: 'old' | 'parts';
  /** old engine: the recovery step (0..6) */
  level?: number;
  /** parts engine: neglect 0..1 and glow-up 0..1 */
  bad: number;
  glow: number;
  viewBox: string;
}

export function dayParams(day: number): DayParams {
  const dd = clampDay(day);
  if (dd <= LAST_OLD_ENGINE_DAY) return { engine: 'old', level: dd, bad: 0, glow: 0, viewBox: OLD_VIEWBOX };
  return { engine: 'parts', bad: BAD_BY_DAY[dd] ?? 0.0, glow: Math.max(0.0, (dd - 10) / 20), viewBox: PARTS_VIEWBOX };
}

export function clampDay(day: number): number {
  return Math.max(FIRST_DAY, Math.min(LAST_DAY, Math.round(day)));
}

function finish(inner: string, defs: string, viewBox: string, radius: string): string {
  // studio2.svg / outfit.svg at w=300, then golden.fin: add xmlns, drop the border radius.
  const svg = `<svg viewBox="0 0 300 640" width="300" height="640" role="img" aria-label="x" style="display:block;border-radius:${radius}">` + el('defs', {}, defs) + inner + '</svg>';
  return svg
    .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
    .replace('border-radius:16px', '')
    .replace('border-radius:14px', '')
    .replace('viewBox="0 0 300 640"', `viewBox="${viewBox}"`);
}

/** What Sam is wearing on top of the group's design (the shop and wardrobe, day 7 on). */
export interface Wearing {
  /** replace the designed top, bottom or shoes */
  top?: string;
  bottom?: string;
  shoes?: string;
  /** one hat (faith headwear included) */
  hat?: string;
  /** up to 2 accessories (GRUMANI.md section 11 wear limit) */
  accs?: string[];
  /** a colour bought for an item, by slot, as #RRGGBB (colours.ts PALETTE or METALS) */
  colours?: Partial<Record<'top' | 'bottom' | 'shoes' | 'hat' | 'acc' | 'acc2', string>>;
}

/** Everything that decides how Sam looks. The one input of renderSam. */
export interface SamState {
  base: Base;
  /** day on the 30-day path (0 = rock bottom, 10 = normal, 30 = full glow-up) */
  day: number;
  /** the group's design; defaults to the golden look for the base */
  look?: SamLook;
  /** clothes and items worn now; drawn from day 7 (days 0 to 6 are the fixed rock-bottom outfit) */
  wearing?: Wearing;
  /** day 7 on only: replaces that day's neglect (0..1); the test screens and the golden item drawings use it */
  bad?: number;
  /** prefix for gradient and filter ids; give each Sam on one page its own */
  id?: string;
  /** M4b: one of Sam's 8 mood faces (GRUMANI 8); none draws the day's own face */
  mood?: Mood;
  /** M4b: a pose for the animations (design/renderer/poses.py on days 0 to 6, outfit.py POSES from day 7) */
  pose?: PoseName;
  /** how far the pose's arms have got, 0 hanging to 1 there (the phone draws him lifting them); before day 7 only for the gym */
  armsAt?: number;
  /** M4b: eyes closed (the blink in the idle animation) */
  blink?: boolean;
  /** M4b: leave out the flies and smell lines (the phone draws them moving around him instead) */
  noFlies?: boolean;
  /** M4b: blushing (the caress; the old engine's own blush, days 0 to 6) */
  blush?: boolean;
  /** M6d, the dance: his arms at any angle with the dance's hands, on every day; instead of `pose` */
  arms?: DanceArms;
  /** exactly the reference drawing (design/golden) and the web's stacked layers, without the fitting rules (DressOpts.fit) */
  asDrawn?: boolean;
}

/** His two arms by their angles (engine/arms.ts ArmPose): the same numbers on both engines. */
export type DanceArms = { L?: ArmPose; R?: ArmPose };

export type Mood = 'happy' | 'smug' | 'starving' | 'disgusted' | 'sleepy' | 'angry' | 'sad' | 'confused';
const FACE: Record<Mood, MoodFace> = { happy: 'Happy', smug: 'Smug', starving: 'Starving', disgusted: 'Disgusted', sleepy: 'Sleepy', angry: 'Angry', sad: 'Sad', confused: 'Confused' };

/**
 * The parts engine (day 7 on) has its own five poses (outfit.py POSES); the other key poses of poses.py are drawn
 * by the old engine only, so from day 7 those show his arms at rest (docs/DECISIONS.md, M4b).
 */
export const PARTS_POSE: Record<PoseName, keyof typeof OUTFIT_POSES | null> = {
  idle: null,
  wave: 'wave',
  eat: null,
  shower: 'rinse',
  quiz: null,
  gym: 'gym',
  tidy: 'tidy',
  reveal: 'celebrate',
  celebrate: 'celebrate',
  slump: null,
};

export class UnknownItem extends Error {}

const ITEMS = {
  top: [...TOPS, ...PREMIUM_TOPS],
  bottom: [...BOTTOMS, ...PREMIUM_BOTTOMS],
  shoes: [...SHOES, ...PREMIUM_SHOES],
  hat: [...HATS, ...PREMIUM_HATS],
  acc: [...ACCS, ...PREMIUM_ACCS],
} as const;

function check(slot: keyof typeof ITEMS, name: string | undefined): void {
  if (name !== undefined && !(ITEMS[slot] as readonly string[]).includes(name)) throw new UnknownItem(`"${name}" is not a ${slot} in the catalogue`);
}

/** The worn items after the wear limit and the clash rule (a clashing accessory is left off, as in outfit.py). */
export function resolveWearing(look: SamLook, w: Wearing = {}): { top: string; bottom: string; shoes: string; hat: string; accs: string[] } {
  check('top', w.top);
  check('bottom', w.bottom);
  check('shoes', w.shoes);
  check('hat', w.hat);
  for (const a of w.accs ?? []) check('acc', a);
  const hat = w.hat ?? 'None';
  const accs = (w.accs ?? []).filter((a) => a !== 'None' && !clashes(hat, a)).slice(0, 2);
  if (accs[0] === accs[1]) accs.length = Math.min(accs.length, 1);
  return { top: w.top ?? look.top, bottom: w.bottom ?? look.bottom, shoes: w.shoes ?? look.shoes, hat, accs };
}

interface Drawn {
  inner: string;
  defs: string;
  viewBox: string;
  radius: string;
  /** the parts engine draws inside one scale group (every day at day 6's height) */
  transform: string | null;
}

function draw(state: SamState): Drawn {
  const { base } = state;
  const look = state.look ?? GOLDEN_LOOKS[base];
  const dd = clampDay(state.day);
  const p = dayParams(dd);
  const key = state.id ?? `g${base}${dd}`;
  const worn = resolveWearing(look, state.wearing);
  const expr = state.mood ? FACE[state.mood] : null;
  if (p.engine === 'old') {
    const step = RECOVERY[dd]!;
    const opts = {
      needs: step.needs,
      fx: { ...step.fx, ...(state.blink ? { blink: true } : {}), ...(state.noFlies ? { flies: 0, smell: 0 } : {}), ...(state.blush ? { blush: 1 } : {}) },
      tone: look.tone,
      hcol: look.hcol,
      bg: false,
      face: { ey: look.ey, br: look.br, no: look.no, ecol: look.ecol },
      expr,
    };
    const [inner, defs] = state.arms ? avatar(base, -1, key, { ...opts, pose: { arms: state.arms } }) : state.pose && state.pose !== 'idle' ? pose(base, -1, key, state.pose, opts, state.armsAt) : avatar(base, -1, key, opts);
    return { inner, defs, viewBox: OLD_VIEWBOX, radius: '16px', transform: null };
  }
  const posed = state.pose ? PARTS_POSE[state.pose] : null;
  const bad = state.bad ?? p.bad;
  const c = state.wearing?.colours ?? {};
  const [inner, defs] = dress(base, look.tone, key, {
    top: worn.top,
    bottom: worn.bottom,
    shoes: worn.shoes,
    hat: worn.hat,
    acc: worn.accs[0] ?? 'None',
    acc2: worn.accs[1] ?? 'None',
    top_c: c.top ?? null,
    bottom_c: c.bottom ?? null,
    shoes_c: c.shoes ?? null,
    hat_c: c.hat ?? null,
    acc_c: c.acc ?? null,
    acc2_c: c.acc2 ?? null,
    style: look.style,
    hcol: look.hcol,
    ecol: look.ecol,
    ey: look.ey,
    br: look.br,
    no: look.no,
    mo: look.mo,
    bg: false,
    bad,
    fit: !state.asDrawn,
    glow: p.glow,
    // days 7 to 9: the marks keep counting down from day 6; girls get no face stubble (decided 15 Dec).
    // Neglect set by hand (test screen, golden items) shows the full neglect marks instead.
    marks: state.bad === undefined && PARTS_MARKS[dd] ? { ...PARTS_MARKS[dd], ...(base === 'f' ? { stubble: 0 } : {}) } : null,
    expr,
    pose: posed && !state.arms ? { ...OUTFIT_POSES[posed] } : null,
    arms: state.arms ?? null,
    armsAt: state.armsAt,
    blink: state.blink,
  });
  return { inner, defs, viewBox: PARTS_VIEWBOX, radius: '14px', transform: `translate(150 632) scale(${fx(PARTS_SCALE, 3)}) translate(-150 -632)` };
}

const wrap = (inner: string, transform: string | null): string => (transform ? `<g transform="${transform}">${inner}</g>` : inner);

/**
 * Sam as one standalone SVG document. This is the only way anything draws Sam: the phone (SamCanvas, through
 * Skia), the server and the web layer export all call it (docs/build/M1b.md).
 */
export function renderSam(state: SamState): string {
  const r = draw(state);
  return finish(wrap(r.inner, r.transform), r.defs, r.viewBox, r.radius);
}

/** One web layer: a standalone SVG holding one part of Sam, in the same frame as all the others. */
export interface SamLayer {
  name: string;
  svg: string;
}

/** The frame every web layer and fallback picture uses: the phone's 420 x 640 frame, so Sam is the same height every day. */
export const LAYER_VIEWBOX = OLD_VIEWBOX;

/**
 * The same drawing as renderSam(state), cut into its layers in drawing order (back hair, shoes, bottoms, skin, top,
 * head, eyes, brows, nose, mouth, front hair, hat, accessory...). Stacked in order they make the same picture.
 * Layers that draw nothing are left out. Used by the web layer export (scripts/export-pictures.ts).
 */
export function renderSamLayers(state: SamState): SamLayer[] {
  const r = withMarks(() => draw({ ...state, id: state.id ?? 's' }));
  return cut(r.inner)
    .filter(([, content]) => draws(content))
    .map(([name, content]) => ({ name, svg: framed(finish(wrap(content, r.transform), pruneDefs(r.defs, content), LAYER_VIEWBOX, r.radius)) }));
}

/** renderSam in the layer frame (420 x 640): used for the flat fallback and web pictures. */
export function renderSamFramed(state: SamState): string {
  const r = draw(state);
  return framed(finish(wrap(r.inner, r.transform), r.defs, LAYER_VIEWBOX, r.radius));
}

/** The layer frame is 420 wide: the document's own size must say so, or Sam is shrunk to fit 300. */
const framed = (svg: string): string => svg.replace('width="300" height="640"', 'width="420" height="640"');
