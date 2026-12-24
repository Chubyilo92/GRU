/**
 * The shop grid's pictures (docs/build/M5.md; Grumani-shop.png: "each item alone, so you see what you are buying"): every
 * top, bottom, shoe, hat, accessory and hairstyle on its own, in each of its colours, cut from renderSam's own layers.
 * Writes WebP pictures to apps/mobile/assets/shop/ and the list the app loads them from (src/shared/shopArt.ts).
 *   npm run shop-pictures -w @grumani/avatar
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { FEMALE_HAIR_NAMES, shopItems, type ShopItem } from '@grumani/config';
import { GOLDEN_LOOKS, renderSamLayers, type SamState } from '../src/sam';

const ROOT = join(__dirname, '..', '..', '..');
const OUT = join(ROOT, 'apps', 'mobile', 'assets', 'shop');
const LIST = join(ROOT, 'apps', 'mobile', 'src', 'shared', 'shopArt.ts');
/** The grid shows them about 100 points wide: twice that is sharp on every phone. */
const MAX = 220;

const GIRL_ONLY = new Set(['Mini skirt', 'Crop top', 'Pleated tennis skirt', 'Hoops']);

function stateFor(item: ShopItem, colour: number): SamState {
  const base = GIRL_ONLY.has(item.name) || (FEMALE_HAIR_NAMES as readonly string[]).includes(item.name) ? 'f' : 'm';
  const look = { ...GOLDEN_LOOKS[base], hcol: 1, style: item.slot === 'hair' ? item.name : GOLDEN_LOOKS[base].style };
  const hex = colour > 0 ? (item.colours[colour]!.dye ?? item.colours[colour]!.hex) : undefined;
  const wearing: SamState['wearing'] = { top: 'White tee', bottom: 'Joggers', shoes: 'White trainers' };
  if (item.slot === 'top') wearing.top = item.name;
  if (item.slot === 'bottom') wearing.bottom = item.name;
  if (item.slot === 'shoes') wearing.shoes = item.name;
  if (item.slot === 'hat') wearing.hat = item.name;
  if (item.slot === 'acc') wearing.accs = [item.name];
  if (hex && item.slot !== 'hair' && item.slot !== 'hairColour' && item.slot !== 'room') wearing.colours = { [item.slot]: hex };
  return { base, day: 30, look, wearing, id: 's' };
}

const SCALE = 3;
interface Pix { px: Uint8Array; w: number; h: number }
function raster(svg: string): Pix {
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: 420 * SCALE }, background: 'rgba(0,0,0,0)', font: { loadSystemFonts: false } }).render();
  return { px: new Uint8Array(img.pixels), w: img.width, h: img.height };
}

/** Stacks premultiplied layers, cuts to what is drawn, and shrinks to MAX (box filter). */
function thumb(layers: Pix[]): { data: Uint8ClampedArray; width: number; height: number } {
  const { w, h } = layers[0]!;
  const acc = new Float32Array(w * h * 4);
  for (const l of layers) for (let i = 0; i < acc.length; i += 4) {
    const a = l.px[i + 3]! / 255;
    for (let c = 0; c < 4; c++) acc[i + c] = l.px[i + c]! + acc[i + c]! * (1 - a);
  }
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (acc[(y * w + x) * 4 + 3]! > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  if (x1 <= x0) throw new Error('nothing drawn');
  const [bw, bh] = [x1 - x0, y1 - y0];
  const k = Math.max(1, Math.max(bw, bh) / MAX);
  const [tw, th] = [Math.max(1, Math.round(bw / k)), Math.max(1, Math.round(bh / k))];
  const out = new Uint8ClampedArray(tw * th * 4);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const sum = [0, 0, 0, 0];
    let n = 0;
    for (let sy = Math.floor((y * bh) / th); sy < Math.max(Math.floor((y * bh) / th) + 1, Math.floor(((y + 1) * bh) / th)); sy++)
      for (let sx = Math.floor((x * bw) / tw); sx < Math.max(Math.floor((x * bw) / tw) + 1, Math.floor(((x + 1) * bw) / tw)); sx++) {
        const i = ((sy + y0) * w + sx + x0) * 4;
        for (let c = 0; c < 4; c++) sum[c]! += acc[i + c]!;
        n++;
      }
    const a = sum[3]! / n;
    const o = (y * tw + x) * 4;
    for (let c = 0; c < 3; c++) out[o + c] = a > 0 ? Math.round(((sum[c]! / n) * 255) / a) : 0;
    out[o + 3] = Math.round(a);
  }
  return edged(out, tw, th);
}

/** White and very light things get a thin grey edge, or they vanish on the shop's light grey tile. */
function edged(px: Uint8ClampedArray, w: number, h: number): { data: Uint8ClampedArray; width: number; height: number } {
  let [light, n] = [0, 0];
  for (let i = 0; i < px.length; i += 4) if (px[i + 3]! > 128) { light += (0.3 * px[i]! + 0.59 * px[i + 1]! + 0.11 * px[i + 2]!) / 255; n++; }
  if (n === 0 || light / n < 0.8) return { data: px, width: w, height: h };
  const PAD = 3;
  const [W, H] = [w + PAD * 2, h + PAD * 2];
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : px[(y * w + x) * 4 + 3]!);
  const out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let near = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const far = Math.hypot(dx, dy);
      if (far < 2.5) near = Math.max(near, at(x - PAD + dx, y - PAD + dy) * Math.min(1, 2.5 - far));
    }
    const a = at(x - PAD, y - PAD) / 255;
    const edge = (near / 255) * 0.85 * (1 - a);
    const o = (y * W + x) * 4;
    const i = ((y - PAD) * w + x - PAD) * 4;
    for (let c = 0; c < 3; c++) out[o + c] = a + edge > 0 ? ((a > 0 ? px[i + c]! : 0) * a + EDGE * edge) / (a + edge) : 0;
    out[o + 3] = Math.round((a + edge) * 255);
  }
  return { data: out, width: W, height: H };
}
const EDGE = 138; // the design's grey text3, #8A8A8A

type Encode = (img: { data: Uint8ClampedArray; width: number; height: number }, o: { quality: number; method: number; alpha_quality: number }) => Promise<ArrayBuffer>;

async function main() {
  const mod = (await import('@jsquash/webp/encode.js')) as unknown as { init: (o: { wasmBinary: Buffer }) => Promise<unknown>; default: Encode };
  await mod.init({ wasmBinary: readFileSync(join(dirname(createRequire(__filename).resolve('@jsquash/webp/package.json')), 'codec', 'enc', 'webp_enc_simd.wasm')) });
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const names: string[] = [];
  let bytes = 0;
  for (const item of shopItems) {
    if (item.slot === 'room' || item.slot === 'hairColour' || item.name === 'Bald') continue;
    for (let c = 0; c < item.colours.length; c++) {
      const st = stateFor(item, c);
      const on = renderSamLayers(st);
      const pick = on.filter((l) => PICK[item.slot as keyof typeof PICK].test(l.name));
      if (pick.length === 0) throw new Error(`${item.name}: no layer among ${on.map((l) => l.name).join(', ')}`);
      const file = await mod.default(thumb(pick.map((l) => raster(l.svg))), { quality: 82, method: 6, alpha_quality: 90 });
      const name = `${item.id}-${c}`;
      writeFileSync(join(OUT, `${name}.webp`), Buffer.from(file));
      names.push(name);
      bytes += file.byteLength;
      // Each big picture is thrown away at once: hundreds of them do not fit in memory together.
      (globalThis as { gc?: () => void }).gc?.();
      await new Promise((done) => setImmediate(done));
    }
  }
  writeFileSync(
    LIST,
    `// GENERATED by packages/avatar/scripts/shop-pictures.ts (npm run shop-pictures -w @grumani/avatar). Do not edit.\n/* eslint-disable @typescript-eslint/no-require-imports -- React Native bundles pictures through require */\n/** Each item on its own, by "<item id>-<colour number>". */\nexport const shopArt: Record<string, number> = {\n${names.map((n) => `  '${n}': require('../../assets/shop/${n}.webp'),`).join('\n')}\n};\n`,
  );
  console.log(`${names.length} pictures, ${(bytes / 1e6).toFixed(2)} MB`);
}
const PICK = { top: /^top/, bottom: /^bottom/, shoes: /^shoe/, hat: /^hat/, acc: /^acc/, hair: /hair/ };
void main();
