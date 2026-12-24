/**
 * SVG building blocks, ported from design/renderer/gen.py (el, st, P, E, C, R, G)
 * and design/renderer/studio.py (lin, rad, blur, B).
 */

import { pyRound } from './py';

export type Val = string | number;
export type Style = Record<string, Val>;

export function el(tag: string, attrs: Record<string, Val>, inner = ''): string {
  const a = Object.entries(attrs)
    .map(([k, v]) => `${k}="${v}"`)
    .join(' ');
  return `<${tag} ${a}>${inner}</${tag}>`;
}

export function st(kw: Style): string {
  return Object.entries(kw)
    .map(([k, v]) => `${k.replaceAll('_', '-')}:${v}`)
    .join(';');
}

export const P = (d: string, kw: Style = {}): string => el('path', { d, style: st(kw) });
export const E = (cx: Val, cy: Val, rx: Val, ry: Val, kw: Style = {}): string =>
  el('ellipse', { cx, cy, rx, ry, style: st(kw) });
export const C = (cx: Val, cy: Val, r: Val, kw: Style = {}): string => el('circle', { cx, cy, r, style: st(kw) });
export const R = (x: Val, y: Val, w: Val, h: Val, rx: Val = 0, kw: Style = {}): string =>
  el('rect', { x, y, width: w, height: h, rx, style: st(kw) });
export const G = (inner: string, transform?: string): string =>
  el('g', transform ? { transform } : { style: 'opacity:1' }, inner);

/** A gradient stop: [offset, colour] or [offset, colour, opacity]. */
export type Stop = [number, string] | [number, string, Val];

function stops(cs: Stop[]): string {
  let out = '';
  for (const [off, col, op] of cs) {
    const style = `stop-color:${col}` + (op !== undefined ? `;stop-opacity:${op}` : '');
    out += el('stop', { offset: String(off), style });
  }
  return out;
}

export function lin(
  i: string,
  cs: Stop[],
  o: { x1?: string; y1?: string; x2?: string; y2?: string } = {},
): string {
  return el('linearGradient', { id: i, x1: o.x1 ?? '0', y1: o.y1 ?? '0', x2: o.x2 ?? '0', y2: o.y2 ?? '1' }, stops(cs));
}

export function rad(
  i: string,
  cs: Stop[],
  o: { cx?: string; cy?: string; r?: string; fx?: string; fy?: string } = {},
): string {
  const a: Record<string, Val> = { id: i, cx: o.cx ?? '42%', cy: o.cy ?? '36%', r: o.r ?? '70%' };
  if (o.fx) Object.assign(a, { fx: o.fx, fy: o.fy ?? '' });
  return el('radialGradient', a, stops(cs));
}

/** `wide`: room for the whole soft edge, so a flat shape's shadow is never cut off in a straight line. */
export function blur(i: string, sd: number, wide = false): string {
  return el(
    'filter',
    wide ? { id: i, x: '-100%', y: '-100%', width: '300%', height: '300%' } : { id: i, x: '-50%', y: '-50%', width: '200%', height: '200%' },
    el('feGaussianBlur', { stdDeviation: String(sd) }),
  );
}

/** A url(#id) reference for fill or filter. */
export const B = (i: string): string => `url(#${i})`;

/** studio2.hx and studio2.mix: blend two #RRGGBB colours, t clamped to 0..1. */
export function hx(c: string): [number, number, number] {
  const s = c.replace(/^#+/, '');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}

export const hex2 = (v: number): string => pyRound(v).toString(16).toUpperCase().padStart(2, '0');

export function mix(a: string, b: string, t: number): string {
  t = Math.max(0, Math.min(1, t));
  const A = hx(a);
  const Bc = hx(b);
  return '#' + [0, 1, 2].map((i) => hex2(A[i]! + (Bc[i]! - A[i]!) * t)).join('');
}
