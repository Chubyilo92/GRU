/**
 * The 22 premium items (decided 13 Dec; premium.py's own header still says 19), ported line by line from design/renderer/premium.py.
 * Same coordinates as outfit.ts: viewBox 0 0 300 640, Sam centred on x=150.
 * outfit.ts hands the item name to these functions; each returns the same thing as the matching layer there.
 */
import { rests } from './arms';
import { B, C, E, P, R, el, lin } from './svg';
import { fx, range } from './py';

export const TOPS = ['Satin bomber jacket', 'Leather biker jacket', 'Retro tracksuit jacket', 'Football shirt', 'Shearling coat', 'Basketball jersey'];
export const BOTTOMS = ['Parachute pants', 'Leather trousers', 'Pleated tennis skirt'];
export const SHOES = ['Platform boots', 'Chunky designer trainers', 'Cowboy boots'];
export const HATS = ['Cowboy hat', 'Fur trapper hat', 'Gold crown', 'Beret', 'Bandana'];
export const ACCS = ['Heart sunglasses', 'Cuban gold chain', 'Diamond chain', 'Fluffy scarf', 'Backpack'];

const g3 = (d: string, name: string, c1: string, c2: string): string => lin(d + name, [[0, c1], [1, c2]], { x2: '1', y2: '1' });

/** a little cloud of fluffy circles */
function _fur(cx: number, cy: number, n: number, r: number, col: string, shade: string, spread = 0): string {
  let o = '';
  for (const i of range(n)) {
    const a = i * 2.399;
    const rr = 1 + ((i * 37) % 10) / 10;
    const x = cx + Math.cos(a) * rr * spread;
    const y = cy + Math.sin(a) * rr * spread * 0.5;
    o += C(x, y, r, { fill: i % 3 ? col : shade });
  }
  return o;
}

/** premium.AWX / premium.NWX: extra arm and neck width on chubby days, set by outfit.dress before each top. */
let AWX = 0;
let NWX = 0;
export function setWidths(awx: number, nwx: number): void {
  AWX = awx;
  NWX = nwx;
}

function _geo(S: number, f: boolean) {
  const waist = S - (f ? 6 : 2);
  const _nw = (f ? 16 : 20) + NWX;
  const body = `M${150 - S - 1} 290 C${150 - S} 268 ${150 - _nw - 26} 256 ${150 - _nw - 4} 247 Q150 262 ${150 + _nw + 4} 247 C${150 + _nw + 26} 256 ${150 + S} 268 ${150 + S + 1} 290 ` + `L${150 + waist + 4} 396 Q150 406 ${150 - waist - 4} 396 Z`;
  const long_sleeves = (fill: string, cuff: string): string => {
    let o = '';
    for (const sg of [-1, 1].filter(rests)) {
      const o_ = 150 + sg * (S + 19 + AWX);
      const i_ = 150 + sg * (S - 2);
      o += P(`M${150 + sg * (S - 8)} 258 C${150 + sg * (S + 12 + AWX)} 258 ${o_ + sg * 3} 276 ${o_ + sg * 2} 322 Q${o_ + sg * 3} 370 ${o_} 396 L${i_ + sg * 7} 396 Q${i_ + sg * 2} 350 ${i_} 300 Z`, { fill });
      o += R(sg < 0 ? Math.min(o_, i_ + sg * 7) - 1 : i_ + 7 - 1, 390, Math.abs(o_ - (i_ + sg * 7)) + 2, 10, 4, { fill: cuff });
    }
    return o;
  };
  const short_sleeves = (fill: string): string => {
    let o = '';
    for (const sg of [-1, 1].filter(rests)) {
      const x = 150 + sg * S;
      o += P(`M${x - sg * 8} 258 C${x + sg * (10 + AWX)} 258 ${x + sg * (19 + AWX)} 272 ${x + sg * (20 + AWX)} 304 L${x - sg * 2} 308 Q${x - sg * 6} 286 ${x - sg * 12} 274 Z`, { fill });
    }
    return o;
  };
  return { waist, body, long_sleeves, short_sleeves };
}

function _panels(S: number, waist: number, fill: string, bottom = 404, inner = 14): string {
  let o = '';
  for (const sg of [-1, 1]) {
    o += P(`M${150 + sg * (S + 1)} 290 Q${150 + sg * (S + 6)} 330 ${150 + sg * (waist + 10)} ${bottom} L${150 + sg * inner} ${bottom + 2} Q${150 + sg * (inner - 2)} 330 ${150 + sg * (inner - 4)} 262 L${150 + sg * 22} 247 C${150 + sg * 44} 256 ${150 + sg * S} 268 ${150 + sg * (S + 1)} 290 Z`, { fill });
  }
  return o;
}

// ===================================================== tops
/** "23" in Archivo Black, 54 high, centred on the shirt. */
const NUMBER_23 = 'M147 349.4Q147 352.5 145.4 355Q143.8 357.6 141.5 359.5Q139.1 361.5 134.9 364.3Q132.6 365.8 131.2 366.9H147.4V376H116.6V373.4Q116.6 370.5 118 368.3Q119.3 366.1 121.8 363.8Q124.4 361.5 129.3 357.6Q133.2 354.6 134.7 352.9Q136.3 351.3 136.3 349.8Q136.3 348.1 135.1 346.9Q134 345.8 131.6 345.8Q129.2 345.8 127.8 347.2Q126.4 348.6 126.4 350.9V352H116.8Q116.7 351.5 116.7 350.8Q116.7 344.9 120.8 341.6Q124.9 338.2 132.7 338.2Q137 338.2 140.3 339.6Q143.5 341 145.2 343.5Q147 346 147 349.4ZM182.7 348.3Q182.7 351.1 181.2 353.3Q179.6 355.6 177.3 356.5V356.7Q180.3 357.7 182 360.1Q183.8 362.5 183.8 365.9Q183.5 370.7 179.6 373.7Q175.7 376.6 168.1 376.6Q162.9 376.6 159.3 375.2Q155.7 373.8 154 371.4Q152.3 369 152.3 366V364.8H161.8Q161.8 369.2 167.4 369.2Q173 369.2 173 364.3Q173 362.4 172 361.4Q170.9 360.4 169.2 360.4H165.3V353.8H168.4Q170 353.8 171.1 352.8Q172.1 351.8 172.1 349.9Q172.1 348.1 170.9 346.8Q169.6 345.6 167.4 345.6Q165.1 345.6 163.8 346.8Q162.5 348 162.5 349.7H153.5V348.4Q153.5 345.5 155.2 343.2Q157 340.9 160.3 339.5Q163.7 338.2 168.3 338.2Q172.7 338.2 176 339.5Q179.3 340.9 181 343.2Q182.7 345.5 182.7 348.3Z';
export function top(kind: string, S: number, f: boolean, d: string, fit = false): [string, string] {
  const { waist, body, long_sleeves, short_sleeves } = _geo(S, f);
  const tee = g3(d, 'pt', '#F4F5F7', '#CDD1D8');
  let o = '';
  let defs = '';
  if (kind === 'Satin bomber jacket') {
    defs += tee + g3(d, 'pb', '#2F7A63', '#123A2E');
    o += P(body, { fill: `url(#${d}pt)` }) + long_sleeves(`url(#${d}pb)`, '#0E2A21');
    o += _panels(S, waist, `url(#${d}pb)`, 408);
    o += P(`M${150 - waist - 10} 400 L${150 - 14} 402 L${150 - 14} 414 L${150 - waist - 10} 412 Z M${150 + waist + 10} 400 L${150 + 14} 402 L${150 + 14} 414 L${150 + waist + 10} 412 Z`, { fill: '#0E2A21' });
    o += P('M116 256 Q150 270 184 256 L186 268 Q150 284 114 268 Z', { fill: '#0E2A21' });
    o += P('M150 270 L150 412', { fill: 'none', stroke: '#D5D9DF', stroke_width: 2 });
    if (rests(-1)) o += R(150 - S - 15, 304, 13, 36, 3, { fill: '#FF7A2F' }) + P(`M${150 - S - 14} 322 l11 0`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 1.6 });
    if (rests(1)) o += P(`M${150 + S + 14} 300 Q${150 + S + 16} 340 ${150 + S + 14} 380`, { fill: 'none', stroke: '#FF7A2F', stroke_width: 3 });
    o += E(128, 316, 6, 44, { fill: '#FFFFFF', opacity: '.38', filter: B(d + 'b8') }) + E(176, 350, 5, 40, { fill: '#FFFFFF', opacity: '.22', filter: B(d + 'b8') });
  } else if (kind === 'Leather biker jacket') {
    defs += tee + g3(d, 'pl', '#3C3C43', '#0C0C0F');
    o += P(body, { fill: `url(#${d}pt)` }) + long_sleeves(`url(#${d}pl)`, '#0C0C0F');
    o += _panels(S, waist, `url(#${d}pl)`, 406, 8);
    o += P('M122 266 L142 262 L174 400', { fill: 'none', stroke: '#C9CDD4', stroke_width: 2.6 });
    o += P(`M${150 - 10} 262 L${150 - 38} 250 L${150 - 30} 306 Z`, { fill: '#1E1E23' }) + P(`M${150 + 10} 262 L${150 + 40} 248 L${150 + 34} 312 L${150 + 4} 300 Z`, { fill: '#26262B' });
    o += P(`M${150 - waist - 8} 378 L${150 + waist + 8} 378`, { fill: 'none', stroke: '#1A1A1E', stroke_width: 8 }) + R(168, 373, 12, 10, 2, { fill: '#C9CDD4' });
    for (const sg of [-1, 1].filter(rests)) {
      o += P(`M${150 + sg * (S + 10)} 376 L${150 + sg * (S + 28)} 376`, { fill: 'none', stroke: '#C9CDD4', stroke_width: 2.4 });
      o += P(`M${150 + sg * (S - 4)} 298 L${150 + sg * (S + 14)} 300`, { fill: 'none', stroke: '#C9CDD4', stroke_width: 2 });
    }
    o += C(150 - 33, 262, 2.4, { fill: '#C9CDD4' });
    o += E(124, 330, 5, 36, { fill: '#FFFFFF', opacity: '.28', filter: B(d + 'b4') }) + E(178, 320, 4, 30, { fill: '#FFFFFF', opacity: '.16', filter: B(d + 'b4') });
  } else if (kind === 'Retro tracksuit jacket') {
    defs += g3(d, 'pj', '#3566D8', '#1B3E96');
    o += P(body, { fill: `url(#${d}pj)` }) + long_sleeves(`url(#${d}pj)`, '#FFFFFF');
    o += _panels(S, waist, `url(#${d}pj)`, 410, 10);
    o += P(`M${150 - waist - 10} 400 L${150 - 10} 402 L${150 - 10} 414 L${150 - waist - 10} 412 Z M${150 + waist + 10} 400 L${150 + 10} 402 L${150 + 10} 414 L${150 + waist + 10} 412 Z`, { fill: '#FFFFFF' });
    o += P('M122 236 Q150 244 178 236 L184 266 Q150 278 116 266 Z', { fill: '#1B3E96' }) + P('M122 236 Q150 244 178 236', { fill: 'none', stroke: '#FFFFFF', stroke_width: 3 });
    o += P('M150 244 L150 412', { fill: 'none', stroke: '#FFFFFF', stroke_width: 2.4 }) + R(146, 246, 8, 12, 2, { fill: '#E6E8EC' });
    for (const sg of [-1, 1].filter(rests)) {
      o += P(`M${150 + sg * (S + 14)} 280 Q${150 + sg * (S + 17)} 340 ${150 + sg * (S + 14)} 388`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 3.4 });
      o += P(`M${150 + sg * (S + 7)} 282 Q${150 + sg * (S + 10)} 340 ${150 + sg * (S + 8)} 388`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 3.4 });
    }
    o += E(128, 326, 6, 38, { fill: '#FFFFFF', opacity: '.22', filter: B(d + 'b8') });
  } else if (kind === 'Football shirt') {
    defs += g3(d, 'pr', '#D8323C', '#8E1A22');
    const n = 7;
    o += P(body, { fill: `url(#${d}pr)` }) + short_sleeves(`url(#${d}pr)`);
    const [wt, wb] = [S, waist + 4];
    for (const k of range(1, n, 2)) {
      const [x0t, x1t] = [150 - wt + (k * 2 * wt) / n, 150 - wt + ((k + 1) * 2 * wt) / n];
      const [x0b, x1b] = [150 - wb + (k * 2 * wb) / n, 150 - wb + ((k + 1) * 2 * wb) / n];
      o += P(`M${fx(x0t, 1)} 262 L${fx(x1t, 1)} 262 L${fx(x1b, 1)} 400 L${fx(x0b, 1)} 400 Z`, { fill: '#F6F6F8', opacity: '.95' });
    }
    o += P('M122 262 Q150 292 178 262 L172 258 Q150 278 128 258 Z', { fill: '#1E1E22' });
    for (const sg of [-1, 1].filter(rests)) o += P(`M${150 + sg * (S + 2)} 296 L${150 + sg * (S + 20)} 300 L${150 + sg * (S + 19)} 306 L${150 + sg * (S + 1)} 302 Z`, { fill: '#1E1E22' });
    o += C(150 + 26, 296, 8, { fill: '#F2C23A' }) + C(150 + 26, 296, 4.5, { fill: '#D8323C' });
    o += R(124, 330, 52, 4, 2, { fill: '#1E1E22', opacity: '.0' });
    o += E(130, 330, 8, 34, { fill: '#FFFFFF', opacity: '.2', filter: B(d + 'b8') });
  } else if (kind === 'Shearling coat') {
    defs += tee + g3(d, 'pc', '#C9996A', '#7C5632');
    const long_body = `M${150 - S - 4} 266 Q150 252 ${150 + S + 4} 266 L${150 + waist + 14} 440 Q150 452 ${150 - waist - 14} 440 Z`;
    o += P(long_body, { fill: `url(#${d}pc)` }) + long_sleeves(`url(#${d}pc)`, '#F4EEE2');
    o += P('M150 262 L150 442', { fill: 'none', stroke: '#6C4A2A', stroke_width: 2.4 });
    for (const y of range(262, 444, 11)) {
      for (const sg of [-1, 1]) o += C(150 + sg * 8, y, 6.4, { fill: '#F7F1E6' }) + C(150 + sg * 9, y + 4, 4.6, { fill: '#E6DDCB' });
    }
    for (const i of range(0, 12)) {
      const x = 150 - waist - 12 + i * ((2 * waist + 24) / 11);
      o += C(x, 440, 7, { fill: '#F7F1E6' });
    }
    for (const sg of [-1, 1].filter(rests)) {
      for (const k of range(5)) o += C(150 + sg * (S + 19) + (k - 2) * sg * 3, 394 + (k % 2) * 4, 6, { fill: '#F7F1E6' });
    }
    for (const i of range(0, 11)) {
      const x = 120 + i * 6;
      o += C(x, 254 + Math.abs(i - 5) * -0.8 + 6, 9, { fill: '#F7F1E6' }) + C(x, 266 + (5 - Math.abs(i - 5)) * 2.4, 7, { fill: '#E6DDCB' });
    }
    o += E(126, 340, 8, 50, { fill: '#FFFFFF', opacity: '.2', filter: B(d + 'b8') });
  } else if (kind === 'Basketball jersey') {
    defs += tee + g3(d, 'pj2', '#3A6BE0', '#1B3E96');
    o += P(body, { fill: `url(#${d}pt)` }) + short_sleeves(`url(#${d}pt)`);
    const jer = `M${150 - S + 12} 262 L${150 - S + 28} 258 Q150 306 ${150 + S - 28} 258 L${150 + S - 12} 262 Q${150 + S - 2} 290 ${150 + S - 6} 312 ` + `L${150 + waist + 14} 426 Q150 440 ${150 - waist - 14} 426 L${150 - S + 6} 312 Q${150 - S + 2} 290 ${150 - S + 12} 262 Z`;
    o += P(jer, { fill: `url(#${d}pj2)` });
    o += P(`M${150 - S + 28} 258 Q150 306 ${150 + S - 28} 258`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 5 });
    for (const sg of [-1, 1]) o += P(`M${150 + sg * (S - 12)} 262 Q${150 + sg * (S - 2)} 290 ${150 + sg * (S - 6)} 312`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 5 });
    o += P(`M${150 - waist - 14} 426 Q150 440 ${150 + waist + 14} 426`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 6 });
    o += P(`M${150 - waist - 13} 414 Q150 428 ${150 + waist + 13} 414`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 2 });
    // The number as a shape: the phone's drawing library has no fonts, so the lettering was missing on the shirt.
    o += fit ? P(NUMBER_23, { fill: '#FFFFFF' }) : el('text', { x: 150, y: 376, 'text-anchor': 'middle', 'font-size': 54, 'font-weight': 900, 'font-family': 'Archivo Black, DejaVu Sans, sans-serif', fill: '#FFFFFF' }, '23');
    o += E(126, 340, 7, 44, { fill: '#FFFFFF', opacity: '.18', filter: B(d + 'b8') });
  }
  return [o, defs];
}

// ===================================================== bottoms
/** Narrow trousers that stand on the shoes (feet at 118 and 182): each leg tapers from both sides and reaches the shoe. */
export const narrowLegs = (H: number, end = 604): string =>
  `M${150 - H} 392 Q${150 - H - 4} 490 ${150 - H - 1} ${end} L134 ${end} Q142 520 149 452 L151 452 Q158 520 166 ${end} L${150 + H + 1} ${end} Q${150 + H + 4} 490 ${150 + H} 392 Z`;
export function bottom(kind: string, Hh: number, d: string, defs_out: string[], fit = false): string {
  let o = '';
  const pj = fit ? 'pjb' : 'pj'; // the tracksuit jacket uses `pj` too
  if (kind === 'Parachute pants') {
    defs_out.push(lin(d + pj, [[0, '#86A06A'], [0.5, '#62804A'], [1, '#44602F']], { x2: '1', y2: '0' }));
    const H = Hh + 4;
    const pth = `M${150 - H} 392 Q${150 - H - 16} 470 ${150 - H - 12} 540 Q${150 - H - 10} 580 ${150 - H + 8} 592 L148 592 L148 452 L152 452 L152 592 ` + `L${150 + H - 8} 592 Q${150 + H + 10} 580 ${150 + H + 12} 540 Q${150 + H + 16} 470 ${150 + H} 392 Z`;
    o += P(pth, { fill: `url(#${d}${pj})` });
    for (const sg of [-1, 1]) {
      o += P(`M${150 + sg * (H + 6)} 590 L${150 + sg * (H - 26)} 590`, { fill: 'none', stroke: '#2E4220', stroke_width: 9, stroke_linecap: 'round' });
      o += P(`M${150 + sg * (H - 4)} 440 Q${150 + sg * (H + 4)} 500 ${150 + sg * (H + 2)} 560`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 10, opacity: '.16', stroke_linecap: 'round' });
      o += R(150 + sg * (H - 6) - (sg > 0 ? 22 : 0), 468, 22, 24, 4, { fill: '#506B3A', stroke: '#3A5028', stroke_width: 1.6 });
    }
    o += P(`M${150 - H + 2} 400 L${150 + H - 2} 400`, { fill: 'none', stroke: '#2E4220', stroke_width: 6 });
    o += P('M144 404 L142 432 M156 404 L158 432', { fill: 'none', stroke: '#E8E6D8', stroke_width: 2.2 }) + C(142, 434, 2.6, { fill: '#E8E6D8' }) + C(158, 434, 2.6, { fill: '#E8E6D8' });
  } else if (kind === 'Leather trousers') {
    defs_out.push(lin(d + pj, [[0, '#42424A'], [0.5, '#1E1E23'], [1, '#0B0B0E']], { x2: '1', y2: '0' }));
    const H = Hh;
    const pth = fit ? narrowLegs(H) : `M${150 - H} 392 Q${150 - H - 2} 480 ${150 - H + 10} 590 L148 590 L149 452 L151 452 L152 590 L${150 + H - 10} 590 Q${150 + H + 2} 480 ${150 + H} 392 Z`;
    o += P(pth, { fill: `url(#${d}${pj})` });
    o += E(150 - H / 2 - 2, 470, 5, 62, { fill: '#FFFFFF', opacity: '.3', filter: B(d + 'b4') }) + E(150 + H / 2 + 4, 520, 4, 48, { fill: '#FFFFFF', opacity: '.16', filter: B(d + 'b4') });
    o += P(`M${150 - H + 2} 400 L${150 + H - 2} 400`, { fill: 'none', stroke: '#101013', stroke_width: 6 }) + R(144, 396, 12, 8, 2, { fill: '#C9CDD4' });
    for (const sg of [-1, 1]) o += P(`M${150 + sg * (H - 8)} 420 L${150 + sg * (H - 8)} 584`, { fill: 'none', stroke: '#6A6A74', stroke_width: 1.2, stroke_dasharray: '3 3', opacity: '.7' });
  } else if (kind === 'Pleated tennis skirt') {
    o += P(`M${150 - Hh} 392 L${150 - Hh - 22} 478 Q150 492 ${150 + Hh + 22} 478 L${150 + Hh} 392 Z`, { fill: '#F6F6F8' });
    for (const i of range(0, 15)) {
      const x0 = 150 - Hh + i * ((2 * Hh) / 14);
      const x1 = 150 - Hh - 22 + i * ((2 * Hh + 44) / 14);
      o += P(`M${fx(x0, 1)} 396 L${fx(x1, 1)} 482`, { fill: 'none', stroke: '#C9CCD4', stroke_width: 1.6, opacity: '.9' });
    }
    o += P(`M${150 - Hh - 21} 468 Q150 482 ${150 + Hh + 21} 468 L${150 + Hh + 22} 478 Q150 492 ${150 - Hh - 22} 478 Z`, { fill: '#1B2A5C' });
    o += P(`M${150 - Hh - 19} 462 Q150 476 ${150 + Hh + 19} 462`, { fill: 'none', stroke: '#D8323C', stroke_width: 2.4 });
    o += R(150 - Hh, 389, 2 * Hh, 14, 4, { fill: '#1B2A5C' });
  }
  return o;
}

// ===================================================== shoes
export function shoes(kind: string, d: string, defs_out: string[]): string {
  void d;
  void defs_out;
  let o = '';
  for (const cx of [118, 182]) {
    if (kind === 'Platform boots') {
      o += P(`M${cx - 20} 548 L${cx + 18} 548 L${cx + 20} 596 Q${cx + 34} 598 ${cx + 34} 606 L${cx - 26} 606 Q${cx - 26} 596 ${cx - 22} 594 Z`, { fill: '#1A1A1E' });
      o += R(cx - 30, 600, 66, 24, 9, { fill: '#2E2E34' }) + R(cx - 30, 612, 66, 12, 6, { fill: '#F2F2F2' });
      for (const k of range(6)) o += P(`M${cx - 24 + k * 11} 614 l0 8`, { fill: 'none', stroke: '#BDBDC4', stroke_width: 2 });
      o += P(`M${cx - 20} 568 L${cx + 19} 568 M${cx - 20} 582 L${cx + 20} 582`, { fill: 'none', stroke: '#C9CDD4', stroke_width: 3 });
      o += R(cx - 2, 564, 8, 22, 2, { fill: '#C9CDD4', opacity: '.0' }) + R(cx + 8, 564, 7, 8, 1, { fill: '#C9CDD4' });
      o += E(cx - 8, 566, 4, 16, { fill: '#FFFFFF', opacity: '.18' });
    } else if (kind === 'Chunky designer trainers') {
      o += E(cx, 622, 38, 12, { fill: '#F4F4F6' }) + E(cx, 628, 36, 5, { fill: '#B7BBC4' });
      o += E(cx, 606, 36, 22, { fill: '#E9EAEE' });
      o += P(`M${cx - 30} 612 Q${cx - 6} 590 ${cx + 30} 610 L${cx + 30} 616 Q${cx} 602 ${cx - 30} 620 Z`, { fill: '#B9BDC6' });
      o += P(`M${cx - 24} 600 Q${cx - 6} 584 ${cx + 16} 596 Q${cx + 2} 600 ${cx - 24} 608 Z`, { fill: '#C7F04A' });
      o += E(cx + 20, 604, 12, 10, { fill: '#9AA0AC' });
      o += P(`M${cx - 6} 590 l8 4 M${cx - 2} 586 l8 4 M${cx + 2} 582 l8 4`, { fill: 'none', stroke: '#6C7280', stroke_width: 2.2, stroke_linecap: 'round' });
      o += E(cx - 12, 598, 10, 4, { fill: '#FFFFFF', opacity: '.6' });
    } else if (kind === 'Cowboy boots') {
      o += P(`M${cx - 20} 546 L${cx + 18} 546 L${cx + 20} 598 Q${cx + 36} 602 ${cx + 42} 616 L${cx - 24} 616 Z`, { fill: '#B17C48' });
      o += P(`M${cx - 20} 546 Q${cx - 1} 560 ${cx + 18} 546`, { fill: 'none', stroke: '#6E4524', stroke_width: 3 });
      o += R(cx - 26, 614, 52, 7, 3, { fill: '#4B2F1A' }) + R(cx - 26, 618, 16, 10, 2, { fill: '#3A2415' });
      o += P(`M${cx - 14} 572 Q${cx - 2} 560 ${cx + 10} 572 Q${cx - 2} 584 ${cx - 14} 572 Z`, { fill: 'none', stroke: '#EBCB8E', stroke_width: 2 });
      o += P(`M${cx - 16} 596 l8 -8 l8 8 l8 -8 l8 8`, { fill: 'none', stroke: '#EBCB8E', stroke_width: 1.8 });
      o += E(cx - 8, 572, 3, 20, { fill: '#FFFFFF', opacity: '.18' });
    }
  }
  return o;
}

// ===================================================== hats
export function hat(kind: string, W: number, d: string): string {
  const [L, Rr] = [150 - W, 150 + W];
  let o = '';
  if (kind === 'Cowboy hat') {
    o += E(150, 114, W + 50, 12, { fill: '#8E6234' });
    o += P(`M${L - 48} 110 Q${L - 56} 94 ${L - 44} 90 Q${L - 40} 104 ${L - 30} 112 Z M${Rr + 48} 110 Q${Rr + 56} 94 ${Rr + 44} 90 Q${Rr + 40} 104 ${Rr + 30} 112 Z`, { fill: '#A87440' });
    o += P(`M${L + 2} 112 Q${L - 2} 56 ${L + 12} 44 Q${150 - 10} 34 150 50 Q${150 + 10} 34 ${Rr - 12} 44 Q${Rr + 2} 56 ${Rr - 2} 112 Q150 122 ${L + 2} 112 Z`, { fill: '#C79A5A' });
    o += P(`M${L + 2} 94 Q150 106 ${Rr - 2} 94 L${Rr - 2} 108 Q150 120 ${L + 2} 108 Z`, { fill: '#4A2F1C' });
    o += R(146, 100, 8, 10, 1, { fill: '#E7C04E' });
    o += P('M150 50 Q150 70 150 90', { fill: 'none', stroke: '#9C7340', stroke_width: 2, opacity: '.7' });
    o += E(130, 66, 14, 8, { fill: '#FFFFFF', opacity: '.22', filter: B(d + 'b2') });
  } else if (kind === 'Fur trapper hat') {
    const [fur, fur2, fur3] = ['#CFC9BF', '#B4AEA4', '#9A948A'];
    for (const sg of [-1, 1]) {
      // ear flaps hang down over the ears
      const [xo, xi] = [150 + sg * (W + 10), 150 + sg * (W - 22)];
      o += P(`M${xi} 100 L${xo} 100 Q${xo + sg * 6} 150 ${xo} 192 Q${(xo + xi) / 2} 206 ${xi} 192 Z`, { fill: fur2 });
      for (const k of range(7)) o += C((xo + xi) / 2 + (k % 2) * sg * 3 - sg * 2, 118 + k * 12.5, 9.5, { fill: k % 2 ? fur : fur2 });
      o += C((xo + xi) / 2, 196, 10, { fill: fur }) + C(xo - sg * 3, 190, 8, { fill: fur2 }) + C(xi + sg * 3, 190, 8, { fill: fur2 });
    }
    o += P(`M${L - 8} 110 Q${L - 16} 40 150 32 Q${Rr + 16} 40 ${Rr + 8} 110 Q150 96 ${L - 8} 110 Z`, { fill: fur2 });
    for (const i of range(15)) {
      const a_ = Math.PI * (0.05 + (0.9 * i) / 14);
      o += C(150 - Math.cos(a_) * (W + 2), 108 - Math.sin(a_) * 72, 11, { fill: i % 2 ? fur : fur2 });
    }
    o += E(150, 62, W - 6, 26, { fill: fur });
    o += _fur(150, 64, 22, 7, fur, fur3, 30);
    for (const i of range(15)) {
      const x = L - 4 + i * ((2 * W + 8) / 14);
      o += C(x, 106 - Math.abs(i - 7) * 0.8, 9, { fill: i % 2 ? fur : fur2 });
    }
    o += P('M142 84 l8 -9 l8 9 l-8 -3 Z', { fill: '#C8323C' });
  } else if (kind === 'Gold crown') {
    const pts = `M${L + 6} 102 L${L + 2} 52 L${L + 24} 76 L${150 - 18} 36 L150 72 L${150 + 18} 36 L${Rr - 24} 76 L${Rr - 2} 52 L${Rr - 6} 102 Z`;
    o += P(pts, { fill: '#E8B93A' });
    o += P(pts, { fill: 'none', stroke: '#B8861A', stroke_width: 2 });
    o += R(L + 2, 94, 2 * W - 4, 16, 5, { fill: '#F3CC52', stroke: '#B8861A', stroke_width: 2 });
    for (const [px, py] of [[L + 2, 50], [150 - 18, 34], [150 + 18, 34], [Rr - 2, 50]] as const) o += C(px, py, 5, { fill: '#F3CC52', stroke: '#B8861A', stroke_width: 1.6 });
    ['#D8323C', '#3D5BD8', '#2FB36A', '#3D5BD8', '#D8323C'].forEach((col, k) => {
      o += C(L + 14 + k * ((2 * W - 28) / 4), 102, 4.6, { fill: col, stroke: '#7A5410', stroke_width: 1.2 });
    });
    o += E(130, 84, 8, 4, { fill: '#FFFFFF', opacity: '.4', filter: B(d + 'b2') });
  } else if (kind === 'Beret') {
    o += P(`M${L - 8} 104 Q${L - 18} 58 ${L + 14} 46 Q150 28 ${Rr + 8} 46 Q${Rr + 22} 70 ${Rr + 4} 104 Q150 92 ${L - 8} 104 Z`, { fill: '#B2283A' });
    o += P(`M${L + 4} 98 Q150 90 ${Rr - 2} 98 L${Rr - 2} 108 Q150 100 ${L + 4} 108 Z`, { fill: '#7E1827' });
    o += R(146, 26, 8, 12, 3, { fill: '#7E1827' });
    o += P(`M${L + 14} 62 Q150 44 ${Rr - 4} 64`, { fill: 'none', stroke: '#8E1E2E', stroke_width: 2, opacity: '.55' });
    o += E(128, 58, 18, 8, { fill: '#FFFFFF', opacity: '.22', filter: B(d + 'b2') });
  } else if (kind === 'Bandana') {
    o += P(`M${L - 6} 118 Q${L - 10} 48 150 42 Q${Rr + 10} 48 ${Rr + 6} 118 Q150 102 ${L - 6} 118 Z`, { fill: '#C8323C' });
    for (const i of range(0, 26)) {
      const x = L + 6 + ((i * 0.618) % 1) * (2 * W - 12);
      const y = 54 + ((i * 0.381 + 0.17) % 1) * 40;
      o += C(x, y, 2.2, { fill: '#FFFFFF', opacity: '.9' }) + P(`M${x - 4} ${y + 5} q4 -6 8 0`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 1.2, opacity: '.7' });
    }
    o += P(`M${L - 6} 106 Q150 88 ${Rr + 6} 106 L${Rr + 6} 118 Q150 102 ${L - 6} 118 Z`, { fill: '#8E1F27' });
    o += C(Rr + 4, 108, 8, { fill: '#A8262F' }) + P(`M${Rr + 2} 112 Q${Rr + 22} 130 ${Rr + 14} 160 L${Rr + 4} 156 Q${Rr + 8} 134 ${Rr - 2} 118 Z`, { fill: '#B02A33' }) + P(`M${Rr + 6} 112 Q${Rr + 30} 124 ${Rr + 30} 150 L${Rr + 20} 148 Q${Rr + 20} 128 ${Rr + 4} 116 Z`, { fill: '#C8323C' });
    o += E(130, 62, 16, 8, { fill: '#FFFFFF', opacity: '.22', filter: B(d + 'b2') });
  }
  return o;
}

// ===================================================== accessories
type Pt = readonly [number, number];
function _bez(p0: Pt, p1: Pt, p2: Pt, t: number): [number, number, number] {
  const x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0];
  const y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1];
  const dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
  const dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  return [x, y, Math.atan2(dy, dx)];
}

function _oval(cx: number, cy: number, rx: number, ry: number, ang: number, kw: Record<string, string | number>): string {
  const pts: [number, number][] = [];
  for (const k of range(20)) {
    const a = (k / 20) * 2 * Math.PI;
    const [x, y] = [rx * Math.cos(a), ry * Math.sin(a)];
    pts.push([cx + x * Math.cos(ang) - y * Math.sin(ang), cy + x * Math.sin(ang) + y * Math.cos(ang)]);
  }
  return P('M' + pts.map(([x, y]) => `${fx(x, 1)} ${fx(y, 1)}`).join(' L') + ' Z', kw);
}

export function acc(kind: string, W: number, S: number, d: string): string {
  let o = '';
  if (kind === 'Heart sunglasses') {
    for (const cx of [124, 176]) {
      o += P(`M${cx} 170 C${cx - 26} 152 ${cx - 20} 132 ${cx - 9} 135 C${cx - 4} 137 ${cx} 142 ${cx} 143 C${cx} 142 ${cx + 4} 137 ${cx + 9} 135 C${cx + 20} 132 ${cx + 26} 152 ${cx} 170 Z`, { fill: '#FF4F86', opacity: '.92', stroke: '#1E1E22', stroke_width: 3.4, stroke_linejoin: 'round' });
      o += P(`M${cx - 14} 143 Q${cx - 12} 138 ${cx - 6} 139`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 2.6, opacity: '.6', stroke_linecap: 'round' });
    }
    o += P('M148 146 Q150 143 152 146', { fill: 'none', stroke: '#1E1E22', stroke_width: 3 });
    o += P(`M99 146 L${150 - W} 146 M201 146 L${150 + W} 146`, { fill: 'none', stroke: '#1E1E22', stroke_width: 3 });
  } else if (kind === 'Cuban gold chain') {
    const [p0, p1, p2]: Pt[] = [[120, 258], [150, 318], [180, 258]];
    for (const i of range(0, 15)) {
      const [x, y, a] = _bez(p0!, p1!, p2!, i / 14);
      o += _oval(x, y, 7.4, 4.6, a + (i % 2 ? Math.PI / 2 : 0), { fill: i % 2 ? '#E9BE40' : '#D3A02A', stroke: '#9A6D12', stroke_width: 1.2 });
      o += _oval(x - 1, y - 1, 2.6, 1.4, a, { fill: '#FFF3B8', opacity: '.6' });
    }
    const [x, y] = _bez(p0!, p1!, p2!, 0.5);
    o += C(x, y + 12, 11, { fill: '#E9BE40', stroke: '#9A6D12', stroke_width: 1.6 }) + C(x, y + 12, 6.4, { fill: 'none', stroke: '#B8861A', stroke_width: 1.6 });
    o += E(x - 3, y + 8, 3.4, 2, { fill: '#FFF3B8', opacity: '.8' });
  } else if (kind === 'Diamond chain') {
    const [p0, p1, p2]: Pt[] = [[118, 256], [150, 322], [182, 256]];
    for (const i of range(0, 19)) {
      const [x, y] = _bez(p0!, p1!, p2!, i / 18);
      o += C(x, y, 5.4, { fill: '#CFD6E2', stroke: '#7C8698', stroke_width: 1.2 }) + C(x, y, 3.4, { fill: '#F4FBFF' }) + C(x - 1, y - 1, 1.2, { fill: '#FFFFFF' });
    }
    const [x, y] = _bez(p0!, p1!, p2!, 0.5);
    o += P(`M${x} ${y + 4} L${x - 16} ${y + 20} L${x} ${y + 46} L${x + 16} ${y + 20} Z`, { fill: '#DCE6F5', stroke: '#7C8698', stroke_width: 2 });
    o += P(`M${x} ${y + 4} L${x - 6} ${y + 20} L${x} ${y + 46} L${x + 6} ${y + 20} Z`, { fill: '#F7FBFF' }) + P(`M${x - 16} ${y + 20} L${x + 16} ${y + 20}`, { fill: 'none', stroke: '#9FB0CC', stroke_width: 1.4 });
    for (const [sx, sy, r] of [[x - 12, y + 6, 6], [x + 14, y + 30, 5], [x + 20, y + 4, 4]] as const) {
      o += P(`M${sx} ${sy - r} L${sx + r * 0.3} ${sy - r * 0.3} L${sx + r} ${sy} L${sx + r * 0.3} ${sy + r * 0.3} L${sx} ${sy + r} L${sx - r * 0.3} ${sy + r * 0.3} L${sx - r} ${sy} L${sx - r * 0.3} ${sy - r * 0.3} Z`, { fill: '#FFFFFF' });
    }
  } else if (kind === 'Fluffy scarf') {
    o += P('M114 244 Q150 268 186 244 L194 270 Q150 300 106 270 Z', { fill: '#C94B5A' });
    for (const i of range(0, 14)) {
      const x = 108 + i * 6.6;
      o += C(x, 270 + 12 * Math.sin((i / 13) * Math.PI) * 1.0 - 4 + (i % 2) * 2, 6.6, { fill: i % 2 ? '#D8606E' : '#C94B5A' });
      o += i % 3 === 0 ? C(x, 248 + 8 * Math.sin((i / 13) * Math.PI) * 0, 5.2, { fill: '#D8606E' }) : '';
    }
    o += P('M158 272 Q176 304 172 352 L148 352 Q152 308 144 280 Z', { fill: '#B83E4E' });
    for (const k of range(6)) o += C(150 + k * 4.4 + (k % 2) * 1.2, 352, 3.8, { fill: '#D8606E' });
    o += P('M154 296 L168 296 M154 318 L170 318 M153 338 L170 338', { fill: 'none', stroke: '#F2D7DD', stroke_width: 3, opacity: '.7' });
    o += E(130, 262, 14, 5, { fill: '#FFFFFF', opacity: '.22', filter: B(d + 'b2') });
  } else if (kind === 'Backpack') {
    for (const sg of [-1, 1]) {
      o += P(`M${150 + sg * (S - 12)} 256 Q${150 + sg * (S - 4)} 320 ${150 + sg * (S - 8)} 402 L${150 + sg * (S - 26)} 402 Q${150 + sg * (S - 22)} 322 ${150 + sg * (S - 30)} 262 Z`, { fill: '#E8602C' });
      o += P(`M${150 + sg * (S - 12)} 256 Q${150 + sg * (S - 4)} 320 ${150 + sg * (S - 8)} 402`, { fill: 'none', stroke: '#A83E14', stroke_width: 2 });
      o += R(150 + sg * (S - 17) - 5, 394, 10, 14, 3, { fill: '#C9CDD4' });
    }
    o += P(`M${150 - S + 22} 322 L${150 + S - 22} 322`, { fill: 'none', stroke: '#8F3510', stroke_width: 5 }) + R(144, 316, 12, 12, 2, { fill: '#C9CDD4' });
    o += P(`M${150 - S + 16} 296 L${150 - S + 20} 296`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 2 });
    o += E(150 - S + 14, 330, 3, 34, { fill: '#FFFFFF', opacity: '.22', filter: B(d + 'b2') });
  }
  return o;
}
