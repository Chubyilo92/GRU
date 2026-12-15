/**
 * Sam on his 30-day path, as one SVG document. Ported from design/renderer/golden.py (day_svg and fin),
 * which is exactly how the golden reference drawings in design/golden/days/ were made.
 *
 * Days 0 to 6: the old engine (studio2) with B-style shading and the group's face, skin and hair colour.
 * Day 7 on: the parts engine (outfit) in the group's full design; neglect (`bad`) fades out by day 10,
 * then the glow-up (`glow`) grows to day 30. Every day is drawn at day 6's height.
 */
import { el } from './engine/svg';
import { PARTS_MARKS, RECOVERY } from './engine/data';
import { avatar } from './engine/studio2';
import { dress } from './engine/outfit';
import { fx } from './engine/py';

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

export interface RenderOptions {
  /** Parts-engine days only: replaces the day's own neglect (0..1). Days 0 to 6 have their fixed look. */
  bad?: number;
  /** Prefix for gradient and filter ids; give each Sam on one page its own. Defaults to golden.py's. */
  id?: string;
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

/** Sam for a base, a day (0..30) and the group's design, as a standalone SVG document. */
export function renderSamSvg(base: Base, day: number, look: SamLook = GOLDEN_LOOKS[base], opts: RenderOptions = {}): string {
  const dd = clampDay(day);
  const p = dayParams(dd);
  const key = opts.id ?? `g${base}${dd}`;
  if (p.engine === 'old') {
    const step = RECOVERY[dd]!;
    const [inner, defs] = avatar(base, -1, key, {
      needs: step.needs,
      fx: step.fx,
      tone: look.tone,
      hcol: look.hcol,
      bg: false,
      face: { ey: look.ey, br: look.br, no: look.no, ecol: look.ecol },
    });
    return finish(inner, defs, OLD_VIEWBOX, '16px');
  }
  const bad = opts.bad ?? p.bad;
  const [inner0, defs] = dress(base, look.tone, key, {
    top: look.top,
    bottom: look.bottom,
    shoes: look.shoes,
    style: look.style,
    hcol: look.hcol,
    ecol: look.ecol,
    ey: look.ey,
    br: look.br,
    no: look.no,
    mo: look.mo,
    bg: false,
    bad,
    glow: p.glow,
    // days 7 to 9: the marks keep counting down from day 6; girls get no face stubble (decided 15 Dec).
    // Neglect set by hand (test screen) shows the full neglect marks instead.
    marks: opts.bad === undefined && PARTS_MARKS[dd] ? { ...PARTS_MARKS[dd], ...(base === 'f' ? { stubble: 0 } : {}) } : null,
  });
  const inner = `<g transform="translate(150 632) scale(${fx(PARTS_SCALE, 3)}) translate(-150 -632)">${inner0}</g>`;
  return finish(inner, defs, PARTS_VIEWBOX, '14px');
}
