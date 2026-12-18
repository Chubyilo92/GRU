import { drawBase, type BuiltLook } from '@grumani/config';

/**
 * Which ready-made layer pictures make up Sam for a look (BLUEPRINT D1: the web page never runs the drawing engine).
 * The same rules as packages/avatar/src/webLayers.ts (layerFile, stackFor), written out here so the web page does not
 * download the drawing engine; apps/web/src/layers.test.ts proves the two give the same files.
 */
export type Moment = 'build' | 'goal' | 'day0';
type Param = 'base' | 'tone' | 'ey' | 'ecol' | 'br' | 'no' | 'mo' | 'style' | 'hcol' | 'top' | 'bottom' | 'shoes' | 'hat' | 'acc' | 'hatClass';

const PARTS: readonly (readonly [string, readonly Param[]])[] = [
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
];
const OLD: readonly (readonly [string, readonly Param[]])[] = [
  ['body', ['base', 'tone']],
  ['hair-back', ['base', 'hcol']],
  ['head', ['base', 'tone']],
  ['eyes', ['base', 'ey', 'ecol', 'tone']],
  ['brows', ['base', 'br', 'hcol']],
  ['nose', ['base', 'no', 'tone']],
  ['mouth', ['base', 'tone']],
  ['hair', ['base', 'hcol']],
  ['fx', ['base', 'tone']],
];
const BARE_LEG_BOTTOMS = ['Shorts', 'Mini skirt'];

function layersOf(m: Moment): (readonly [string, readonly Param[]])[] {
  const list = m === 'day0' ? OLD : PARTS;
  return list.map(([name, deps]) => (m === 'goal' && name === 'mouth' ? ([name, ['base', 'tone']] as const) : ([name, deps] as const)));
}

function hatClass(hat: string): 'none' | 'tucked' | 'covered' {
  if (hat === 'Hijab' || hat === 'Turban') return 'covered';
  if (['Beanie', 'Bucket hat', 'Durag', 'Backwards cap', 'Cap'].includes(hat)) return 'tucked';
  return 'none';
}

const slug = (v: string | number): string => String(v).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function stackFor(m: Moment, look: BuiltLook): string[] {
  const c = { ...look, base: drawBase(look.base) };
  const valueOf = (p: Param): string | number => (p === 'hatClass' ? hatClass(c.hat) : c[p]);
  return layersOf(m)
    .filter(([name]) => name !== 'legs' || BARE_LEG_BOTTOMS.includes(c.bottom))
    .map(([name, deps]) => {
      const key = deps.filter((p) => p !== 'base').map((p) => slug(valueOf(p))).join('_') || 'all';
      return `${m}/${c.base}/${name}/${key}.webp`;
    });
}
