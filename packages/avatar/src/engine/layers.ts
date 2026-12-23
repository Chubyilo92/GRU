/**
 * Layer marks for the web's ready-made layer images (BLUEPRINT D1, docs/build/M1b.md).
 *
 * The engines draw Sam in a fixed order (back hair, shoes, bottoms, skin, top, head, eyes, ...). While marking is
 * on, each engine writes an SVG comment before each part of that order, so one drawing can be cut into named layers.
 * Stacked in order, the layers are the same picture (a test proves it). Marking is off for every normal drawing,
 * so the drawings themselves never change.
 */
import { G } from './svg';

let marking = false;

/** The mark that starts the layer `name` (empty unless marking). */
export const mk = (name: string): string => (marking ? `<!--L:${name}-->` : '');

export function withMarks<T>(fn: () => T): T {
  marking = true;
  try {
    return fn();
  } finally {
    marking = false;
  }
}

const MARK = /<!--L:([a-z0-9-]+)-->/;

/** Wraps every marked piece of `inner` in the same transform group (a transform applies to each child alike). */
export function wrapEach(inner: string, transform: string): string {
  if (!marking) return G(inner, transform);
  const parts = inner.split(new RegExp(MARK.source, 'g'));
  let out = parts[0] ? G(parts[0], transform) : '';
  for (let i = 1; i < parts.length; i += 2) out += `<!--L:${parts[i]}-->` + (parts[i + 1] ? G(parts[i + 1]!, transform) : '');
  return out;
}

/** Cuts a marked drawing into [name, content] pieces, in drawing order. Pieces with the same name are joined. */
export function cut(inner: string): [string, string][] {
  const parts = inner.split(new RegExp(MARK.source, 'g'));
  const out = new Map<string, string>();
  if (parts[0]) out.set('start', parts[0]);
  for (let i = 1; i < parts.length; i += 2) out.set(parts[i]!, (out.get(parts[i]!) ?? '') + (parts[i + 1] ?? ''));
  return [...out.entries()];
}

const DEF = /<(filter|linearGradient|radialGradient|clipPath)\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/\1>/g;

/** Only the gradient and filter definitions that `content` uses, in their original order. */
export function pruneDefs(defs: string, content: string): string {
  const used = new Set([...content.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]!));
  let out = '';
  for (const m of defs.matchAll(DEF)) if (used.has(m[2]!)) out += m[0];
  return out;
}

/** True if the piece draws anything at all. */
export const draws = (content: string): boolean => /<(path|ellipse|circle|rect|text)\b/.test(content);
