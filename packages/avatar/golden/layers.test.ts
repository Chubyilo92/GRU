/**
 * The web layer pictures (docs/build/M1b.md): proves the layer catalogue in src/webLayers.ts is right.
 * 1. Each layer depends only on the choices the catalogue says (change anything else and the layer is identical),
 *    so one picture per listed choice is enough.
 * 2. Stacking a choice's pictures gives the same picture as renderSam draws whole.
 */
import { describe, expect, it } from 'vitest';
import { Resvg } from '@resvg/resvg-js';
import { renderSamFramed, renderSamLayers } from '../src/sam';
import { PREMIUM_ITEMS } from '../src/engine/data';
import { BARE_LEG_BOTTOMS, MOMENTS, defaultChoice, domain, layerFile, layersOf, stackFor, stateFor, type Moment, type Param, type WebChoice } from '../src/webLayers';

const PARAMS: Param[] = ['tone', 'ey', 'ecol', 'br', 'no', 'mo', 'style', 'hcol', 'top', 'bottom', 'shoes', 'hat', 'acc'];
const moments = Object.keys(MOMENTS) as Moment[];
const layersOfChoice = (m: Moment, c: WebChoice): Map<string, string> => new Map(renderSamLayers(stateFor(m, c)).map((l) => [l.name, l.svg]));

describe('creation never offers a Premium item (GRUMANI.md section 16, decision 3)', () => {
  it('the web build options hold no Premium item', () => {
    for (const p of ['top', 'bottom', 'shoes', 'hat', 'acc'] as const) for (const v of domain(p, 'm')) expect(PREMIUM_ITEMS.has(String(v)), String(v)).toBe(false);
    expect(domain('top', 'm')).not.toContain('Zip hoodie');
    expect(domain('hat', 'm')).not.toContain('Bucket hat');
  });
});

describe('each web layer depends only on the choices listed for it', () => {
  for (const m of moments) {
    for (const base of ['m', 'f'] as const) {
      it(`${m}, ${base === 'm' ? 'boy' : 'girl'}`, () => {
        const c0 = defaultChoice(base);
        const ref = layersOfChoice(m, c0);
        const names = layersOf(m).map(([n]) => n);
        for (const n of ref.keys()) expect(names, `layer ${n} is not in the catalogue`).toContain(n);
        for (const p of PARAMS) {
          for (const v of domain(p, base)) {
            const c = { ...c0, [p]: v } as WebChoice;
            const got = layersOfChoice(m, c);
            for (const [name, deps] of layersOf(m)) {
              if (deps.includes(p) || (p === 'hat' && deps.includes('hatClass'))) continue;
              const a = ref.get(name);
              const b = got.get(name);
              if (name === 'legs' && p === 'bottom') {
                expect(b !== undefined, `legs with ${v}`).toBe(BARE_LEG_BOTTOMS.includes(String(v)));
                continue;
              }
              if (a === undefined || b === undefined) {
                expect(a === undefined && b === undefined, `${name} appears or disappears when ${p} = ${v}`).toBe(true);
                continue;
              }
              expect(b === a, `${name} changes when ${p} = ${v}`).toBe(true);
            }
          }
        }
      });
    }
  }
});

const W = 210;
const ras = (svg: string): Uint8Array => new Resvg(svg, { fitTo: { mode: 'width', value: W }, background: 'rgba(0,0,0,0)', font: { loadSystemFonts: false } }).render().pixels as Uint8Array;

/** Stacks premultiplied RGBA pictures (resvg's own pixel format), bottom first. */
function stack(pics: Uint8Array[]): Float64Array {
  const out = new Float64Array(pics[0]!.length);
  for (const p of pics) {
    for (let i = 0; i < out.length; i += 4) {
      const k = 1 - p[i + 3]! / 255;
      for (let c = 0; c < 4; c++) out[i + c] = p[i + c]! + out[i + c]! * k;
    }
  }
  return out;
}

function lcg(seed: number): () => number {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
}

describe('a stack of layer pictures is the same picture as renderSam draws whole', () => {
  const rnd = lcg(42);
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)]!;
  const choices: WebChoice[] = [];
  for (let i = 0; i < 6; i++) {
    const base = i % 2 ? 'f' : 'm';
    const c = { ...defaultChoice(base) } as WebChoice;
    for (const p of PARAMS) (c as unknown as Record<string, unknown>)[p] = pick(domain(p, base));
    if (i % 3 === 0) c.hat = 'None';
    choices.push(c);
  }
  choices.push({ ...defaultChoice('m'), bottom: 'Shorts', hat: 'Hijab', acc: 'Gold chain' });
  for (const m of moments) {
    it.each(choices.map((c, i) => [i, c] as const))(`${m} %i`, (_i, c) => {
      const layers = new Map(renderSamLayers(stateFor(m, c)).map((l) => [l.name, l.svg]));
      // the files the web would load are exactly the layers that draw something
      const files = stackFor(m, c, () => true);
      const drawn = layersOf(m).filter(([n]) => layers.has(n)).map(([n]) => layerFile(m, n, c));
      expect(drawn.every((f) => files.includes(f))).toBe(true);
      const whole = ras(renderSamFramed(stateFor(m, c)));
      const stacked = stack([...layers.values()].map(ras));
      let differ = 0;
      for (let i = 0; i < whole.length; i += 4) {
        let d = 0;
        for (let k = 0; k < 4; k++) d = Math.max(d, Math.abs(whole[i + k]! - stacked[i + k]!));
        if (d > 8) differ++;
      }
      expect(differ / (whole.length / 4)).toBeLessThanOrEqual(0.0005);
    });
  }
});
