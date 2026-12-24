/**
 * Makes every ready-made picture of Sam from the one drawing engine (renderSam), in one script (docs/build/M1b.md):
 *
 *   layers     the web page's layer pictures: one WebP per layer and per choice it depends on (src/webLayers.ts),
 *              640 px wide, into apps/web/public/sam/layers/ with a manifest.json listing them (not committed:
 *              the web deploy runs this; about 7,000 small files)
 *   landing    the two pictures of the website's first screen (day 0 and day 30), into apps/web/public/sam/
 *   fallbacks  the flat pictures the app shows if the engine ever fails (both bases, days 0 to 30), into
 *              packages/avatar/fallback/ plus the list the app loads them from (src/skia/fallbacks.ts)
 *
 *   npm run pictures -w @grumani/avatar                 (everything)
 *   npm run pictures -w @grumani/avatar -- layers --sample   (a quick check: the default choices only; CI runs this)
 *
 * It fails if a picture breaks the speed budget in 01-WEB-AND-ONBOARDING section 3d.
 */
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { spawn } from 'node:child_process';
import { Resvg } from '@resvg/resvg-js';
import { GOLDEN_LOOKS, renderSamFramed, renderSamLayers, type Base, type SamLook } from '../src/sam';
import { MOMENTS, defaultChoice, domain, layerFile, layersOf, stackFor, stateFor, type Moment, type Param, type WebChoice } from '../src/webLayers';

const ROOT = join(__dirname, '..', '..', '..');
const WEB = join(ROOT, 'apps', 'web', 'public', 'sam');
const LAYERS_DIR = join(WEB, 'layers');
const FALLBACK_DIR = join(ROOT, 'packages', 'avatar', 'fallback');

/** Speed budget (01 section 3d): the website's two Sam pictures together about 100 KB; a whole Sam stack within the 150 KB first load. */
export const BUDGET = { landingPair: 105 * 1024, stack: 150 * 1024 };
const WIDTH = 640;
const FALLBACK_HEIGHT = 480;

/** The website's Sam (design/renderer/onbassets.py SAM). */
const LANDING_LOOK: SamLook = { style: 'Quiff', hcol: 1, tone: 3, ecol: 1, top: 'Hoodie', bottom: 'Baggy grey jeans', shoes: 'White trainers', ey: 1, br: 2, no: 2, mo: 1 };

/**
 * The WebP encoder is libwebp compiled to WebAssembly (@jsquash/webp): nothing to compile or download at install,
 * so it can never stop a phone build (a native encoder did, on Apple's build machine, 15 Dec 2026).
 */
type Encode = (img: { data: Uint8ClampedArray; width: number; height: number }, o: { quality: number; method: number; alpha_quality: number }) => Promise<ArrayBuffer>;
let encoder: Encode | null = null;
async function getEncoder(): Promise<Encode> {
  if (encoder) return encoder;
  const mod = (await import('@jsquash/webp/encode.js')) as unknown as { init: (o: { wasmBinary: Buffer }) => Promise<unknown>; default: Encode };
  const dir = dirname(createRequire(__filename).resolve('@jsquash/webp/package.json'));
  await mod.init({ wasmBinary: readFileSync(join(dir, 'codec', 'enc', 'webp_enc_simd.wasm')) });
  return (encoder = mod.default);
}

/** effort 6 squeezes the few pictures that ship on the first screen; 4 keeps thousands of layers quick to make. */
async function webp(svg: string, opts: { width?: number; height?: number; effort?: number }, file: string): Promise<number> {
  const fitTo = opts.height ? ({ mode: 'height', value: opts.height } as const) : ({ mode: 'width', value: opts.width ?? WIDTH } as const);
  const img = new Resvg(svg, { fitTo, background: 'rgba(0,0,0,0)', font: { loadSystemFonts: false } }).render();
  // resvg gives premultiplied colours; WebP stores them straight
  const px = new Uint8ClampedArray(img.pixels);
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3]!;
    if (a && a < 255) for (let c = 0; c < 3; c++) px[i + c] = Math.round((px[i + c]! * 255) / a);
  }
  const out = await (await getEncoder())({ data: px, width: img.width, height: img.height }, { quality: 80, method: opts.effort ?? 4, alpha_quality: 100 });
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(out));
  return out.byteLength;
}

// ---------------------------------------------------------------- layers
interface Job {
  m: Moment;
  layer: string;
  c: WebChoice;
}

/** A choice where the layer's dependencies take the given values and everything else the default. */
function choiceFor(base: Base, deps: readonly Param[], values: (string | number)[]): WebChoice {
  const c = { ...defaultChoice(base) } as WebChoice;
  deps.forEach((p, i) => {
    const v = values[i]!;
    if (p === 'hatClass') {
      if (!deps.includes('hat')) c.hat = { none: 'None', tucked: 'Beanie', covered: 'Hijab' }[v as string]!;
    } else (c as unknown as Record<string, unknown>)[p] = v;
  });
  return c;
}

function product(lists: (readonly (string | number)[])[]): (string | number)[][] {
  return lists.reduce<(string | number)[][]>((acc, l) => acc.flatMap((a) => l.map((v) => [...a, v])), [[]]);
}

function allJobs(sample: boolean): Job[] {
  const jobs: Job[] = [];
  for (const m of Object.keys(MOMENTS) as Moment[]) {
    for (const base of ['m', 'f'] as const) {
      if (sample) {
        const c = defaultChoice(base);
        for (const [layer] of layersOf(m)) jobs.push({ m, layer, c: layer === 'legs' ? { ...c, bottom: 'Shorts' } : c });
        continue;
      }
      for (const [layer, deps] of layersOf(m)) {
        for (const values of product(deps.map((p) => domain(p, base)))) {
          let c = choiceFor(base, deps, values);
          if (layer === 'legs') c = { ...c, bottom: 'Shorts' };
          jobs.push({ m, layer, c });
        }
      }
    }
  }
  return jobs;
}

async function runShard(jobs: Job[], shard: number, of: number): Promise<string[]> {
  const made: string[] = [];
  for (let i = shard; i < jobs.length; i += of) {
    const { m, layer, c } = jobs[i]!;
    const l = renderSamLayers(stateFor(m, c)).find((x) => x.name === layer);
    if (!l) continue; // this choice draws nothing on this layer (for example front hair under a hijab)
    const file = layerFile(m, layer, c);
    await webp(l.svg, { width: WIDTH }, join(LAYERS_DIR, file));
    made.push(file);
  }
  return made;
}

async function layers(sample: boolean): Promise<void> {
  const jobs = allJobs(sample);
  rmSync(LAYERS_DIR, { recursive: true, force: true });
  // Many small shards, a few at a time: each drawing process is short-lived, so its memory never builds up
  // (one process for all 7,000 pictures ran out of memory, 17 Dec 2026).
  const workers = sample ? 1 : Math.max(1, Math.min(4, availableParallelism()));
  const shards = sample ? 1 : Math.max(workers, Math.ceil(jobs.length / 250));
  const t0 = Date.now();
  let files: string[];
  if (shards === 1) files = await runShard(jobs, 0, 1);
  else {
    const runOne = (i: number) =>
      new Promise<string[]>((resolve, reject) => {
        const child = spawn(process.execPath, [...process.execArgv, __filename, '--shard', `${i}/${shards}`], { stdio: ['ignore', 'pipe', 'inherit'] });
        let out = '';
        child.stdout.on('data', (b: Buffer) => (out += b.toString()));
        child.on('exit', (code) => (code === 0 ? resolve(JSON.parse(out.slice(out.indexOf('[')))) : reject(new Error(`shard ${i} failed (exit ${code})`))));
      });
    const results: string[][] = [];
    let next = 0;
    await Promise.all(
      [...Array(workers).keys()].map(async () => {
        while (next < shards) {
          const i = next++;
          results[i] = await runOne(i);
        }
      }),
    );
    files = results.flat();
  }
  files.sort();
  const manifest = {
    about: 'Sam layer pictures for the web page, made by packages/avatar/scripts/export-pictures.ts. Stack a choice\'s files bottom first (packages/avatar/src/webLayers.ts stackFor); a file not listed draws nothing and is skipped.',
    width: WIDTH,
    frame: '420 x 640 (the viewBox -60 0 420 640)',
    moments: Object.fromEntries((Object.keys(MOMENTS) as Moment[]).map((m) => [m, layersOf(m).map(([name, deps]) => ({ name, deps }))])),
    files,
  };
  writeFileSync(join(LAYERS_DIR, 'manifest.json'), JSON.stringify(manifest));
  const have = new Set(files);
  let total = 0;
  for (const f of files) total += statSync(join(LAYERS_DIR, f)).size;
  console.log(`layers: ${files.length} pictures (${jobs.length - files.length} choices draw nothing), ${(total / 1024 / 1024).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  // the size of a whole Sam on each moment, for the default choices
  for (const m of Object.keys(MOMENTS) as Moment[]) {
    for (const base of ['m', 'f'] as const) {
      const stack = stackFor(m, defaultChoice(base), (f) => have.has(f));
      const kb = stack.reduce((s, f) => s + statSync(join(LAYERS_DIR, f)).size, 0);
      console.log(`  ${m} ${base}: ${stack.length} layers, ${(kb / 1024).toFixed(0)} KB`);
      if (kb > BUDGET.stack) throw new Error(`a whole Sam on ${m} is ${(kb / 1024).toFixed(0)} KB, over the ${BUDGET.stack / 1024} KB budget`);
    }
  }
}

// ---------------------------------------------------------------- landing
async function landing(): Promise<void> {
  let total = 0;
  for (const day of [0, 30]) {
    const file = join(WEB, `sam-day-${String(day).padStart(2, '0')}.webp`);
    total += await webp(renderSamFramed({ base: 'm', day, look: LANDING_LOOK, id: `w${day}`, asDrawn: true }), { width: WIDTH, effort: 6 }, file);
  }
  console.log(`landing: 2 pictures, ${(total / 1024).toFixed(0)} KB together (budget about 100 KB)`);
  if (total > BUDGET.landingPair) throw new Error(`the website's two Sam pictures are ${(total / 1024).toFixed(0)} KB, over budget`);
}

// ---------------------------------------------------------------- fallbacks
async function fallbacks(): Promise<void> {
  let total = 0;
  const lines: string[] = [];
  for (const base of ['m', 'f'] as const) {
    const req: string[] = [];
    for (let day = 0; day <= 30; day++) {
      const name = `${base}-day-${String(day).padStart(2, '0')}.webp`;
      total += await webp(renderSamFramed({ base, day, look: GOLDEN_LOOKS[base], id: `fb${day}`, asDrawn: true }), { height: FALLBACK_HEIGHT, effort: 6 }, join(FALLBACK_DIR, name));
      req.push(`require('../../fallback/${name}')`);
    }
    lines.push(`  ${base}: [\n    ${req.join(',\n    ')},\n  ],`);
  }
  writeFileSync(
    join(ROOT, 'packages', 'avatar', 'src', 'skia', 'fallbacks.ts'),
    `/**\n * Made by scripts/export-pictures.ts (fallbacks): do not edit by hand.\n * Flat pictures of Sam for each base and day 0 to 30, shown if the drawing engine fails\n * (docs/ARCHITECTURE-RULES.md section 9.4). The group's own look is not in them; they keep the screen from being blank.\n */\n/* eslint-disable @typescript-eslint/no-require-imports */\nexport const FALLBACKS: Record<'m' | 'f', number[]> = {\n${lines.join('\n')}\n};\n`,
  );
  console.log(`fallbacks: 62 pictures, ${(total / 1024).toFixed(0)} KB in the app`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const sample = args.includes('--sample');
  const shardAt = args.indexOf('--shard');
  if (shardAt >= 0) {
    const [i, n] = args[shardAt + 1]!.split('/').map(Number) as [number, number];
    process.stdout.write(JSON.stringify(await runShard(allJobs(sample), i, n)));
    return;
  }
  const what = args.filter((a) => !a.startsWith('--'));
  const all = what.length === 0;
  if (all || what.includes('landing')) await landing();
  if (all || what.includes('fallbacks')) await fallbacks();
  if (all || what.includes('layers')) await layers(sample);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
