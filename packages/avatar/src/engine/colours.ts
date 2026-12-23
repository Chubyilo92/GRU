/**
 * Colour variants for clothes, hats and accessories, ported from design/renderer/colours.py: recolour an item's
 * own drawing onto a target colour, keeping its shading (lighter and darker parts stay lighter and darker).
 */
import { pyRound } from './py';

export const PALETTE: readonly (readonly [string, string])[] = [
  ['Black', '#24252A'], ['White', '#EEF0F3'], ['Grey', '#9CA1AA'], ['Navy', '#2E3D6B'], ['Red', '#C8323C'],
  ['Pink', '#F2A0C0'], ['Lilac', '#B49AE0'], ['Sage', '#9DB89A'], ['Butter', '#F2D57A'], ['Camel', '#C49A6C'],
];
export const METALS: readonly (readonly [string, string])[] = [['Gold', '#E2B64A'], ['Silver', '#C9CDD4'], ['Rose gold', '#E6A58E']];
const KEEP = new Set(['#FFFFFF', '#FFF', '#000', '#000000']);
const HX = /#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g;

function _rgb(h: string): [number, number, number] {
  let s = h.replace(/^#+/, '');
  if (s.length === 3) s = [...s].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as [number, number, number];
}

function _hex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, pyRound(v * 255))).toString(16).toUpperCase().padStart(2, '0')).join('');
}

// Python's colorsys (rgb_to_hls / hls_to_rgb), same arithmetic.
function rgbToHls(r: number, g: number, b: number): [number, number, number] {
  const maxc = Math.max(r, g, b);
  const minc = Math.min(r, g, b);
  const sumc = maxc + minc;
  const rangec = maxc - minc;
  const l = sumc / 2.0;
  if (minc === maxc) return [0.0, l, 0.0];
  const s = l <= 0.5 ? rangec / sumc : rangec / (2.0 - maxc - minc);
  const rc = (maxc - r) / rangec;
  const gc = (maxc - g) / rangec;
  const bc = (maxc - b) / rangec;
  let h: number;
  if (r === maxc) h = bc - gc;
  else if (g === maxc) h = 2.0 + rc - bc;
  else h = 4.0 + gc - rc;
  h = h / 6.0;
  h = ((h % 1.0) + 1.0) % 1.0;
  return [h, l, s];
}
const ONE_THIRD = 1.0 / 3.0;
const ONE_SIXTH = 1.0 / 6.0;
const TWO_THIRD = 2.0 / 3.0;
function _v(m1: number, m2: number, hue: number): number {
  hue = ((hue % 1.0) + 1.0) % 1.0;
  if (hue < ONE_SIXTH) return m1 + (m2 - m1) * hue * 6.0;
  if (hue < 0.5) return m2;
  if (hue < TWO_THIRD) return m1 + (m2 - m1) * (TWO_THIRD - hue) * 6.0;
  return m1;
}
function hlsToRgb(h: number, l: number, s: number): [number, number, number] {
  if (s === 0.0) return [l, l, l];
  const m2 = l <= 0.5 ? l * (1.0 + s) : l + s - l * s;
  const m1 = 2.0 * l - m2;
  return [_v(m1, m2, h + ONE_THIRD), _v(m1, m2, h), _v(m1, m2, h - ONE_THIRD)];
}

/** parts: SVG strings belonging to one item (its drawing and its gradient defs). Returns them recoloured, in order. */
export function recolor(parts: string[], target: string | null | undefined): string[] {
  if (!target) return parts;
  const cols = new Set<string>();
  for (const p of parts) for (const c of p.match(HX) ?? []) cols.add(c.toUpperCase());
  for (const k of KEEP) cols.delete(k);
  if (cols.size === 0) return parts;
  const ls = [...cols].map((c) => rgbToHls(..._rgb(c))[1]).sort((a, b) => a - b);
  const main = ls[Math.floor(ls.length / 2)]!;
  const [th, tl, ts] = rgbToHls(..._rgb(target));
  const span = tl > 0.85 || tl < 0.2 ? 0.6 : 1.0; // very light / very dark targets compress the shading
  const sub = (m: string): string => {
    const c = m.toUpperCase();
    if (KEEP.has(c)) return m;
    const l = rgbToHls(..._rgb(c))[1];
    const nl = Math.max(0.04, Math.min(0.97, tl + (l - main) * span));
    return _hex(...hlsToRgb(th, nl, ts));
  };
  return parts.map((p) => p.replace(HX, sub));
}

/**
 * Items whose colour is one part of the drawing (owner, 23 Dec: many more colours). A target written "!#RRGGBB" paints
 * only these: the shoe and not its sole, the shirt and not the vest under it, the tee and not its smiley. The first one
 * becomes the target; the others keep their difference to it.
 */
const MAIN: Record<string, readonly string[]> = {
  'Black trainers': ['#2A2B30'],
  'Slides and socks': ['#2A2B30'],
  'Running shoes': ['#4A7FE0'],
  'Open shirt': ['#D9DCE2', '#FFFFFF', '#C9CDD4', '#E6E8EC'],
  'Graphic tee': ['#CDD1D8', '#F4F5F7', '#B9BDC4'],
  Watch: ['#1E1E22'],
};
/** recolor() for a named item: understands "!#RRGGBB". */
export function dyed(item: string, parts: string[], target: string | null | undefined): string[] {
  const main = MAIN[item];
  if (!target?.startsWith('!') || !main) return recolor(parts, target?.replace('!', ''));
  const [h, tl, s] = rgbToHls(..._rgb(target.slice(1)));
  const l0 = rgbToHls(..._rgb(main[0]!))[1];
  const to = new Map(main.map((m) => [m, _hex(...hlsToRgb(h, Math.max(0.04, Math.min(0.97, tl + (rgbToHls(..._rgb(m))[1] - l0) * 0.7)), s))]));
  return parts.map((p) => p.replace(HX, (m) => to.get(m.toUpperCase()) ?? m));
}

/** One-part form, for a drawing with no defs. */
export const recolor1 = (part: string, target: string | null | undefined): string => recolor([part], target)[0]!;
