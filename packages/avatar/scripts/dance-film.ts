/**
 * Films Sam's dance moves with the real drawing engine (M6d): every frame is renderSam's own picture, moved as
 * src/dance.ts says, exactly as the phone will show it. Needs ffmpeg.
 *
 *   npx tsx scripts/dance-film.ts <out folder> [move ...]
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Resvg } from '@resvg/resvg-js';
import { renderSamFramed, type Base } from '../src/sam';
import { BEAT_MS, DANCE_MOVES, danceArms, danceBody, danceMood, danceMs, dancePictures, type DanceMove } from '../src/dance';

const OUT = process.argv[2] ?? '/tmp/dance/films';
const moves = (process.argv.slice(3).length ? process.argv.slice(3) : [...DANCE_MOVES]) as DanceMove[];
const FPS = 30;
const SAMS: [Base, number, string][] = [['m', 3, 'Day 3'], ['f', 3, 'Day 3'], ['m', 12, 'Day 12'], ['f', 12, 'Day 12']];
const CW = 440;
const CH = 760;
const FLOOR = 690;
const NAMES: Record<DanceMove, string> = { pump: 'Bounce and fist pump', point: 'Low lean and point', hitch: 'Hitchhiker', freeze: 'Finger-guns freeze' };

mkdirSync(OUT, { recursive: true });
const cache = new Map<string, string>();
function picture(base: Base, day: number, move: DanceMove, ms: number, id: string): string {
  const arms = danceArms(move, ms, day >= 7);
  const dancing = ms >= -100 && ms <= danceMs(move);
  const key = `${base}${day}${dancing ? danceMood(move) : ''}${JSON.stringify(arms ?? 0)}`;
  let inner = cache.get(key);
  if (!inner) {
    inner = renderSamFramed({ base, day, noFlies: true, id, ...(dancing ? { mood: danceMood(move) } : {}), ...(arms ? { arms } : {}) }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    cache.set(key, inner);
  }
  return inner;
}

for (const move of moves) {
  const dir = join(OUT, move);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const lead = 500;
  const tail = 700;
  const n = Math.ceil(((lead + danceMs(move) + tail) / 1000) * FPS);
  for (let f = 0; f < n; f++) {
    const ms = (f * 1000) / FPS - lead;
    let cells = '';
    SAMS.forEach(([base, day, label], i) => {
      const b = danceBody(move, ms);
      const inner = picture(base, day, move, ms, `s${i}`);
      const x0 = i * CW;
      // His feet stay at the floor line: everything turns and stretches about the middle of his feet (frame 210, 632).
      const tf = `translate(${(x0 + CW / 2 + b.x).toFixed(2)} ${(FLOOR + b.y).toFixed(2)}) rotate(${b.rot.toFixed(3)}) scale(${b.sx.toFixed(4)} ${b.sy.toFixed(4)}) translate(-210 -632)`;
      cells += `<rect x="${x0}" y="0" width="${CW}" height="${FLOOR - 26}" fill="#F3F1EC"/><rect x="${x0}" y="${FLOOR - 26}" width="${CW}" height="${CH - FLOOR + 26}" fill="#DDD8CE"/>`;
      cells += `<ellipse cx="${x0 + CW / 2 + b.x * 0.6}" cy="${FLOOR + 2}" rx="${90 - Math.min(0, b.y) * -1.2}" ry="11" fill="#000" opacity="${(0.13 + Math.min(0, b.y) * 0.004).toFixed(3)}"/>`;
      cells += `<g transform="${tf}"><svg x="0" y="0" width="420" height="640" viewBox="-60 0 420 640" overflow="visible">${inner}</svg></g>`;
      cells += `<text x="${x0 + 18}" y="34" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="700" fill="#111">${label}</text>`;
      if (i) cells += `<rect x="${x0 - 1}" y="0" width="2" height="${CH}" fill="#fff"/>`;
    });
    const beat = Math.floor(ms / BEAT_MS);
    const onBeat = ms >= 0 && ms <= danceMs(move) && ms - beat * BEAT_MS < 90;
    const W = CW * SAMS.length;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${CH}" viewBox="0 0 ${W} ${CH}">${cells}<text x="${W / 2}" y="${CH - 20}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" fill="#111">${NAMES[move]}</text><circle cx="${W - 28}" cy="${CH - 28}" r="9" fill="${onBeat ? '#111' : '#C9C4B8'}"/></svg>`;
    writeFileSync(join(dir, `f${String(f).padStart(4, '0')}.png`), new Resvg(svg, { fitTo: { mode: 'width', value: W }, font: { loadSystemFonts: true } }).render().asPng());
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, 'f%04d.png'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', join(OUT, `sam-dance-${move}.mp4`)]);
  console.log(move, n, 'frames;', dancePictures(move, true).length, 'arm pictures (day 7 on),', dancePictures(move, false).length, '(days 0 to 6)');
}
