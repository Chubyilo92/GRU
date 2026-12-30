/**
 * The old-engine Sam with B-style shading (days 0 to 6), ported from design/renderer/studio2.py.
 * level: -1 (rock bottom) .. 0 (normal) .. +1 (thriving). viewBox 0 0 300 640.
 */
import type { ArmPose } from './arms';
import { mk, wrapEach } from './layers';
import { B, C, E, G, P, R, blur, el, hex2, hx, lin, mix, rad } from './svg';
import { EYE_COLS, HAIR_COLS, TONES, type Fx, type Needs } from './data';
import { eye as keye, brow as kbrow, nose as knose } from './facekit';
import { wildSides } from './hairkit';
import { expression, exprMouth } from './extras';
import { degrees, fx as f2, get, pyInt, pyRound, pyRoundN, range } from './py';

/** studio2.rnd: repeatable pseudo-random number for a seed. */
export function rnd(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function fly(x: number, y: number, k: number): string {
  const a = -20 + rnd(k) * 40;
  return el(
    'g',
    { transform: `rotate(${f2(a, 0)} ${x} ${y})` },
    P(`M${x - 22} ${y + 12} q9 -18 17 -5 q7 12 14 -4`, { fill: 'none', stroke: '#555', stroke_width: 1.2, stroke_dasharray: '2 4', opacity: '.55' }) +
      E(x - 4, y - 5, 5, 3.5, { fill: '#FFFFFF', opacity: '.85', stroke: '#9a9a9a', stroke_width: 0.8 }) +
      E(x + 4, y - 5, 5, 3.5, { fill: '#FFFFFF', opacity: '.85', stroke: '#9a9a9a', stroke_width: 0.8 }) +
      E(x, y, 5, 4, { fill: '#1d1d1d' }),
  );
}

/** Standard cartoon smell lines (decided 15 Dec): three thin wavy lines rising side by side, the middle one tallest. */
export function smellLines(x: number, y: number, h = 60, w = 2.6, op = '.8', col = '#8C9A63'): string {
  let o = '';
  for (const [dx, hh] of [[-9, 0.8], [0, 1.0], [9, 0.8]] as const) {
    const L = h * hh;
    o += P(`M${x + dx} ${y} c6 ${f2(-L / 6, 1)} -6 ${f2(-L / 3, 1)} 0 ${f2(-L / 2, 1)} c6 ${f2(-L / 6, 1)} -6 ${f2(-L / 3, 1)} 0 ${f2(-L / 2, 1)}`, { fill: 'none', stroke: col, stroke_width: w, stroke_linecap: 'round', opacity: op });
  }
  return o;
}

function stink(x: number, y: number, w = 4, op = 0.8): string {
  void w;
  return smellLines(x, y, 60, 2.6, f2(Math.min(0.85, op), 2));
}

function sparkle(x: number, y: number, s: number, col = '#FFFFFF'): string {
  return P(`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`, { fill: col });
}

/** Confident smile: corners clearly up, a band of top teeth, closed at the corners, right side a touch higher. */
export function coolSmile(sk: readonly string[], f: boolean, d: string, my = 206, u = 1.0, lipc: string | null = null, cx = 150): string {
  const w = 17 + u * 2;
  lipc = lipc || (f ? mix(sk[2]!, '#D0606C', 0.5) : mix(sk[2]!, '#B85A50', 0.3));
  const up_c = mix(lipc, '#000000', 0.1);
  const lo_c = mix(lipc, '#FFFFFF', 0.06);
  const L = cx - w;
  const Rr = cx + w;
  const yl = my - 4;
  const yr = my - 6 - u * 1.5;
  const yc = my + 2;
  let h = P(`M${L} ${yl} Q${cx} ${yc - 4} ${Rr} ${yr} Q${cx + w * 0.5} ${yc + 6} ${cx} ${yc + 6} Q${cx - w * 0.5} ${yc + 5} ${L} ${yl} Z`, { fill: '#4A2020' });
  h += P(`M${L + 2} ${yl} Q${cx} ${yc - 4} ${Rr - 2} ${yr} Q${cx + w * 0.5} ${yc + 3} ${cx} ${yc + 3} Q${cx - w * 0.5} ${yc + 2.5} ${L + 2} ${yl} Z`, { fill: '#FBFAF4' });
  h += P(`M${L - 1} ${yl} Q${cx - w * 0.55} ${my - 9} ${cx - 3} ${my - 8} Q${cx} ${my - 6.5} ${cx + 3} ${my - 8} Q${cx + w * 0.55} ${my - 10} ${Rr + 1} ${yr} ` + `Q${cx} ${yc - 4} ${L - 1} ${yl} Z`, { fill: up_c });
  h += P(`M${L + 2} ${yl + 0.5} Q${cx - w * 0.5} ${yc + 5} ${cx} ${yc + 6} Q${cx + w * 0.5} ${yc + 6} ${Rr - 2} ${yr + 0.5} ` + `Q${cx + w * 0.45} ${yc + 12} ${cx} ${yc + 12} Q${cx - w * 0.45} ${yc + 11} ${L + 2} ${yl + 0.5} Z`, { fill: lo_c });
  h += E(cx + 1, yc + 9.5, 5, 1.6, { fill: '#FFFFFF', opacity: '.3', filter: B(d + 'b2') });
  h += P(`M${Rr + 1} ${yr} q4 1 4 7`, { fill: 'none', stroke: sk[3]!, stroke_width: 1.7, stroke_linecap: 'round', opacity: '.6' });
  h += P(`M${L - 1} ${yl} q-3 1 -3 6`, { fill: 'none', stroke: sk[3]!, stroke_width: 1.4, stroke_linecap: 'round', opacity: '.45' });
  return h;
}

type Pt = [number, number];

/** Two-segment arm from shoulder P0 to hand target H (simple IK, elbow bends outward and down). */
function posedArm(sg: number, P0: Pt, H: Pt, w: number, skc: string, sk_out: string, sleeve: string | null = null, m = 0.0, hand = 9.0, free: ArmPose | null = null): [string, Pt] {
  const L1 = 64.0;
  const L2 = 62.0;
  const dx = H[0] - P0[0];
  const dy = H[1] - P0[1];
  const dist = Math.max(4.0, Math.min(L1 + L2 - 1, Math.hypot(dx, dy)));
  const base = Math.atan2(dy, dx);
  const off = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist))));
  const cands: Pt[] = [1, -1].map((k) => [P0[0] + L1 * Math.cos(base + k * off), P0[1] + L1 * Math.sin(base + k * off)]);
  const score = (c: Pt): number => sg * (c[0] - 150) + c[1] * 0.3;
  // The dance (M6d) gives the two angles themselves, as the day-7 arms take them (arms.ts ArmPose).
  const way = (deg: number): Pt => [sg * Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
  // On his widest days an arm held out would leave his picture (420 wide): it is held a little towards us instead,
  // which shows as a shorter arm, never a cut-off one.
  let near = 1;
  if (free) {
    const side = 200 - sg * (P0[0] - 150);
    // The hand with its fingers, and the elbow, each need their room.
    const out = sg * (L1 * way(free.upper)[0] + L2 * (free.seen ?? 1) * way(free.fore)[0]);
    const room = side - (free.hand === 'point' || free.hand === 'gun' ? 40 : 26) * (hand / 9.0) * (free.near ?? 1) * Math.abs(way(free.fore)[0]) - w * 0.4;
    const elbow = sg * L1 * way(free.upper)[0];
    if (out > 0 && out > room) near = Math.max(0.3, Math.max(0, room) / out);
    if (elbow > 0 && elbow * near > side - w * 0.6) near = Math.max(0.3, (side - w * 0.6) / elbow);
  }
  const [Ex, Ey] = free ? [P0[0] + L1 * near * way(free.upper)[0], P0[1] + L1 * near * way(free.upper)[1]] : score(cands[1]!) > score(cands[0]!) ? cands[1]! : cands[0]!;
  const reach = free ? L2 * near * (free.seen ?? 1) : L2;
  const Hx = free ? Ex + reach * way(free.fore)[0] : Ex + L2 * Math.cos(Math.atan2(H[1] - Ey, H[0] - Ex));
  const Hy = free ? Ey + reach * way(free.fore)[1] : Ey + L2 * Math.sin(Math.atan2(H[1] - Ey, H[0] - Ex));
  let o = '';
  const tseg = (x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, col: string): string => {
    const a_ = Math.atan2(y1 - y0, x1 - x0);
    const nx = -Math.sin(a_);
    const ny = Math.cos(a_);
    const pth = `M${f2(x0 + nx * r0, 1)} ${f2(y0 + ny * r0, 1)} L${f2(x1 + nx * r1, 1)} ${f2(y1 + ny * r1, 1)} ` + `L${f2(x1 - nx * r1, 1)} ${f2(y1 - ny * r1, 1)} L${f2(x0 - nx * r0, 1)} ${f2(y0 - ny * r0, 1)} Z`;
    return P(pth, { fill: col }) + C(pyRoundN(x0, 1), pyRoundN(y0, 1), pyRoundN(r0, 1), { fill: col }) + C(pyRoundN(x1, 1), pyRoundN(y1, 1), pyRoundN(r1, 1), { fill: col });
  };
  const r_sh = w * 0.62;
  const r_el = w * 0.46;
  const r_wr = w * 0.36;
  const mx = P0[0] + (Ex - P0[0]) * 0.45;
  const my = P0[1] + (Ey - P0[1]) * 0.45;
  const fxx = Ex + (Hx - Ex) * 0.3;
  const fy = Ey + (Hy - Ey) * 0.3;
  for (const [col, grow] of [[sk_out, 1.2], [skc, 0]] as const) {
    o += tseg(P0[0], P0[1], r_sh + grow, mx, my, r_el * (1.12 + m * 0.4) + grow, col);
    o += tseg(mx, my, r_el * (1.12 + m * 0.4) + grow, Ex, Ey, r_el + grow, col);
    o += tseg(Ex, Ey, r_el + grow, fxx, fy, r_el * (1.05 + m * 0.2) + grow, col);
    o += tseg(fxx, fy, r_el * (1.05 + m * 0.2) + grow, Hx, Hy, r_wr + grow, col);
  }
  if (m > 0.15) o += E(mx, my, r_el * 0.9, r_el * 0.5, { fill: '#FFFFFF', opacity: f2(m * 0.18, 2) });
  if (sleeve) o += tseg(P0[0], P0[1], r_sh + 2, P0[0] + (Ex - P0[0]) * 0.42, P0[1] + (Ey - P0[1]) * 0.42, r_el * 1.15 + 2, sleeve);
  const ang = degrees(Math.atan2(Hy - Ey, Hx - Ex));
  const hs = (hand / 9.0) * (free?.near ?? 1);
  // The thumb's side: seen along the forearm, as arms.ts counts it (1 is the right of a hand pointing up).
  const tsg = free && free.hand !== 'open' ? (free.thumb ?? -sg) : Hy < P0[1] ? -sg : sg;
  const line = `fill="${skc}" stroke="${sk_out}" stroke-width="1.1"`;
  const kind = free?.hand ?? 'open';
  const hd =
    kind !== 'open'
      ? // The dance's hands: a fist, with the thumb out to one side, the first finger out along the arm, or both.
        (kind === 'point' || kind === 'gun' ? `<path d="M8 ${1.2 * tsg} L29 ${1.2 * tsg} Q33 ${4 * tsg} 29 ${6.8 * tsg} L8 ${6.8 * tsg} Z" ${line}/>` : '') +
        (kind === 'thumb' ? `<path d="M2 ${6 * tsg} Q3 ${22 * tsg} 7 ${24 * tsg} Q12 ${23 * tsg} 11 ${6 * tsg} Z" ${line}/>` : kind === 'gun' ? `<path d="M3 ${6 * tsg} Q2 ${17 * tsg} 6 ${19 * tsg} Q11 ${18 * tsg} 11 ${6 * tsg} Z" ${line}/>` : '') +
        `<path d="M-2 -8 Q8 -11 15 -7 Q19 -2 18 3 Q16 9 9 10 Q3 10 -2 8 Z" ${line}/>` +
        `<path d="M12 ${-4 * tsg} L17 ${-3.4 * tsg} M12 ${0.4 * tsg} L17.4 ${1 * tsg}${kind === 'fist' || kind === 'thumb' ? ` M11.5 ${4.6 * tsg} L16.4 ${5.4 * tsg}` : ''}" fill="none" stroke="${sk_out}" stroke-width="1" opacity=".55" stroke-linecap="round"/>`
      :
    `<path d="M-2 -8 Q10 -10 17 -6 Q22 -2 22 2 Q21 7 15 9 Q6 11 -2 8 Z" fill="${skc}" stroke="${sk_out}" stroke-width="1.1"/>` +
    `<path d="M4 ${-7 * tsg} Q8 ${-15 * tsg} 13 ${-14 * tsg} Q15 ${-11 * tsg} 10 ${-6 * tsg}" fill="${skc}" stroke="${sk_out}" stroke-width="1.1"/>` +
    `<path d="M14 -2.5 L21 -1.5 M14 3 L20 4" fill="none" stroke="${sk_out}" stroke-width="1" opacity=".55" stroke-linecap="round"/>`;
  o += `<g transform="translate(${f2(Hx, 1)} ${f2(Hy, 1)}) rotate(${f2(ang, 0)}) scale(${f2(hs, 2)})">${hd}</g>`;
  return [o, [Hx, Hy]];
}

/** Last posed hand positions, for props. */
export const HANDS: Record<string, Pt> = {};
export const REST: Record<string, [number, number, number]> = {};

export interface Face {
  ey?: number;
  br?: number;
  no?: number;
  ecol?: number;
}
/** pose: L / R = [x, y, front] hand targets; head = [dx, dy, rot, turn?, hairLag?]. */
export interface Pose {
  L?: [number, number, boolean, number?];
  R?: [number, number, boolean, number?];
  head?: number[];
  /** M6d, the dance: an arm by its two angles and its hand (arms.ts ArmPose), drawn in front. Wins over L / R. */
  arms?: { L?: ArmPose; R?: ArmPose };
}
export interface AvatarOpts {
  needs?: Partial<Needs> | null;
  tone?: number | null;
  pose?: Pose | null;
  fx?: Fx | null;
  expr?: string | null;
  hcol?: number | null;
  bg?: boolean;
  face?: Face | null;
}

export function avatar(g: string, level: number, s: string, opts: AvatarOpts = {}): [string, string] {
  const parts = opts.face ?? null;
  const hasParts = !!parts && Object.keys(parts).length > 0;
  const pose: Pose = opts.pose || {};
  const fxo: Record<string, unknown> = (opts.fx || {}) as Record<string, unknown>;
  const tone = opts.tone ?? null;
  const hcol = opts.hcol ?? null;
  const bg = opts.bg ?? true;
  let late = '';
  const f = g === 'f';
  let b = Math.max(0.0, -level);
  const u = Math.max(0.0, level);
  const nd = (opts.needs || {}) as Record<string, unknown>;
  const bH = get(nd, 'hunger', b);
  const bY = get(nd, 'hygiene', b);
  const bB = get(nd, 'brain', b);
  const bF = get(nd, 'fitness', b);
  b = Math.max(bH, bY, bB, bF);
  const d = s;
  let sk0: string[];
  let hr0: string[];
  let jean: string[];
  if (f) {
    sk0 = ['#F7CFB2', '#EBB291', '#CF8E6C', '#B8775A'];
    hr0 = ['#C99A6B', '#9C6E47', '#6E4A2E', '#E2BE8F'];
    jean = ['#C9D3DE', '#9FAEBF', '#7D8DA0'];
  } else {
    sk0 = ['#E9B48C', '#D69A70', '#B97A52', '#9C6240'];
    hr0 = ['#7A5136', '#5B3A25', '#3A2416', '#A77A55'];
    jean = ['#A9ADB4', '#878C94', '#666B73'];
  }
  if (hcol !== null) {
    const _c = HAIR_COLS[hcol]![1];
    hr0 = [_c[1], _c[2], _c[3], _c[0]];
  }
  if (tone !== null) sk0 = [...TONES[tone]![1]];
  const dark_tone = tone !== null && tone >= 5;
  const _sallow = (c: string): string => {
    const [r, g_, b_] = hx(c);
    const L = 0.3 * r + 0.59 * g_ + 0.11 * b_;
    return '#' + [Math.min(255, L * 1.03), Math.min(255, L * 1.05), L * 0.72].map(hex2).join('');
  };
  const sick = tone !== null ? range(4).map((i) => mix(sk0[i]!, _sallow(sk0[i]!), 0.75)) : ['#D6CE9B', '#BDB37C', '#9C925E', '#7D7448'];
  const glow = !f ? ['#F7C9A2', '#E3A77C', '#C98458', '#A9683F'] : ['#FAD6BA', '#F0B996', '#D69472', '#BB7A5C'];
  const sk = range(4).map((i) => mix(mix(sk0[i]!, sick[i]!, Math.max(bH, bY * 0.5)), tone === null ? glow[i]! : mix(sk0[i]!, '#FFE2C0', 0.12), u));
  const grey = ['#D8D8D8', '#BDBDBD', '#9A9A9A', '#F2F2F2'];
  const greasy = ['#4A3F2A', '#382F1E', '#221C11', '#8E8660'];
  let hr = range(4).map((i) => mix(mix(hr0[i]!, greasy[i]!, Math.min(1, bY * 2)), grey[i]!, Math.max(0, (bY - 0.45) * 1.8)));
  if (hcol !== null) hr = range(4).map((i) => mix(hr0[i]!, greasy[i]!, Math.min(0.45, bY * 0.6)));
  if (u) hr[3] = mix(hr0[3]!, '#FFFFFF', u * 0.35);
  let defs = blur(d + 'b2', 2) + blur(d + 'b4', 4) + blur(d + 'b8', 8) + blur(d + 'b14', 14);
  defs += rad(d + 'skin', [[0, sk[0]!], [0.6, sk[1]!], [1, sk[2]!]], { cx: '40%', cy: '34%', r: '72%' });
  defs += lin(d + 'skinL', [[0, sk[1]!], [1, sk[2]!]], { x2: '1', y2: '0' });
  defs += lin(d + 'hair', [[0, hr[3]!], [0.35, hr[0]!], [1, hr[2]!]]);
  defs += lin(d + 'hairb', [[0, hr[1]!], [1, hr[2]!]]);
  if (hcol === null) defs += lin(d + 'white', [[0, '#FFFFFF'], [1, '#CFCFCF']]);
  else defs += lin(d + 'white', [[0, mix(hr0[3]!, '#E8E8E8', 0.25)], [1, mix(hr0[1]!, '#9A9A9A', 0.25)]]);
  if (hasParts && parts!.ecol !== undefined && parts!.ecol !== null) {
    const _e = EYE_COLS[parts!.ecol]![1];
    defs += rad(d + 'iris', [[0, _e[0]], [0.55, _e[1]], [1, _e[2]]], { cx: '40%', cy: '35%', r: '65%' });
  } else {
    defs += rad(d + 'iris', [[0, '#9A6A3E'], [0.55, '#5A3517'], [1, '#24130A']], { cx: '40%', cy: '35%', r: '65%' });
  }
  defs += lin(d + 'jean', [[0, jean[0]!], [0.5, jean[1]!], [1, jean[2]!]], { x2: '1', y2: '0' });
  defs += lin(d + 'vest', [[0, mix('#FFFFFF', '#C9C6B4', bY * 1.4)], [1, mix('#D9DCE2', '#A8A48E', bY * 1.4)]], { x2: '1', y2: '1' });
  defs += lin(d + 'tee', [[0, '#2A2B30'], [1, '#121215']], { x2: '1', y2: '1' });
  defs += lin(d + 'shoe', [[0, mix('#FFFFFF', '#D8D2B8', bY)], [1, mix('#D5D8DD', '#B0A98C', bY)]]);
  defs += lin(d + 'bg', [[0, '#D9DCE2'], [0.62, '#AEB2BB'], [0.62, '#C3C6CD'], [1, '#9EA2AA']]);
  let o = mk('body') + (bg ? R(0, 0, 300, 640, 0, { fill: B(d + 'bg') }) : '');
  if (u > 0.55) o += E(150, 330, 120, 260, { fill: '#FFF6D8', opacity: f2((u - 0.55) * 1.1, 2), filter: B(d + 'b14') });
  const hasSmell = 'smell' in fxo;
  const n_smell = hasSmell ? (fxo.smell as number) : get(fxo, 'stink', true) ? pyRound(bY * 6) : 0;
  if (hasSmell) {
    // the faint smell cloud fades with the lines
    if (bY > 0.55 && n_smell > 0) o += E(150, 380, 150, 210, { fill: '#9CC23A', opacity: f2(((bY - 0.55) * 0.5 * n_smell) / 6, 2), filter: B(d + 'b14') });
  } else if (bY > 0.55 && get(fxo, 'stink', true) && !get(fxo, 'washed', false)) {
    o += E(150, 380, 150, 210, { fill: '#9CC23A', opacity: f2((bY - 0.55) * 0.5, 2), filter: B(d + 'b14') });
  }
  o += E(150, 622, 92 + bF * 40, 12, { fill: '#000', opacity: '.28', filter: B(d + 'b8') });

  // ---------- body metrics ----------
  const bS = bF;
  const S = 50 + u * (!f ? 14 : 4) + bS * 14 - bH * (1 - bS) * 8;
  const T = 50 - u * (!f ? 6 : 4) + bS * 96 - bH * (1 - bS) * 14;
  const H = 52 + bS * 70 - bH * (1 - bS) * 6 - (!f ? u * 4 : 0);
  const waist = 396 + bS * 34;
  const belly_cy = 348 + bS * 22;
  const arm_w = 13 + u * (!f ? 9 : 2.5) + bS * 10 - bH * (1 - bS) * 5;

  const hide = new Set(get<string[]>(fxo, 'hide', []));
  const _o_sh = o;
  // ---------- shoes ----------
  const sx = 34 + bS * 30;
  for (const cx of [150 - sx, 150 + sx]) {
    o += E(cx, 624, 34, 9, { fill: '#AEB2BA' });
    o += E(cx, 614, 32, 15, { fill: B(d + 'shoe') });
    o += P(`M${cx - 30} 620 Q${cx} 630 ${cx + 30} 620`, { fill: 'none', stroke: '#C4C8CF', stroke_width: 3 });
    o += E(cx - 8, 608, 12, 5, { fill: '#FFFFFF', opacity: f2(1 - bY * 0.7, 2) });
  }
  if (hide.has('shoes')) {
    o = _o_sh;
    for (const cx of [150 - sx, 150 + sx]) o += E(cx, 620, 24, 10, { fill: sk[2]! });
  }
  const _o_je = o;
  // ---------- jeans ----------
  const gap = 3;
  const L = `M${150 - H} ${waist} Q${150 - H - 6} 480 ${150 - H - 6} 560 Q${150 - H - 8} 592 ${150 - H - 4} 606 L${150 - gap} 606 ` + `Q${150 - gap} 540 ${150 - gap} ${waist + 50} L${150 + gap} ${waist + 50} Q${150 + gap} 540 ${150 + gap} 606 L${150 + H + 4} 606 ` + `Q${150 + H + 8} 592 ${150 + H + 6} 560 Q${150 + H + 6} 480 ${150 + H} ${waist} Z`;
  o += P(L, { fill: B(d + 'jean') });
  o += E(150 - H / 2, 480, 12 + bS * 10, 44, { fill: '#FFFFFF', opacity: '.24', filter: B(d + 'b8') });
  o += E(150 + H / 2, 480, 12 + bS * 10, 44, { fill: '#FFFFFF', opacity: '.2', filter: B(d + 'b8') });
  o += P(`M150 ${waist + 50} L150 600`, { fill: 'none', stroke: jean[2]!, stroke_width: 3, opacity: '.7' });
  for (const y of [566, 580, 594]) {
    o += P(`M${150 - H - 4} ${y} Q${150 - H / 2} ${y - 7} ${147} ${y}`, { fill: 'none', stroke: jean[2]!, stroke_width: 2, opacity: '.55' });
    o += P(`M${153} ${y} Q${150 + H / 2} ${y - 7} ${150 + H + 4} ${y}`, { fill: 'none', stroke: jean[2]!, stroke_width: 2, opacity: '.55' });
  }
  if (hide.has('trousers')) {
    o = _o_je + P(L, { fill: B(d + 'skinL') });
    o += P(`M${150 - H - 2} ${waist} Q${150 - H - 8} ${waist + 60} ${150 - H - 8} ${waist + 96} L${150 - 2} ${waist + 96} L150 ${waist + 60} L${150 + 2} ${waist + 96} L${150 + H + 8} ${waist + 96} Q${150 + H + 8} ${waist + 60} ${150 + H + 2} ${waist} Z`, { fill: '#8C97A8' });
    o += P(`M${150 - H} ${waist + 8} L${150 + H} ${waist + 8}`, { fill: 'none', stroke: '#6E7A8C', stroke_width: 6 });
  }
  const wash = get(fxo, 'washed', false);
  for (const k of range(wash ? 0 : pyRound(bY * 5))) {
    const x = 150 + (rnd(k + 40) - 0.5) * 2 * H;
    o += E(x, 450 + rnd(k + 41) * 120, 7, 5, { fill: '#6E5126', opacity: '.45' });
  }

  // ---------- long back hair (female, before day 30 baldness) ----------
  const bald = bY >= 0.85;
  const hairlen = 1 + u * 0.12;
  if (f && !bald && parts === null) {
    const yb = 300 * hairlen + 130 * hairlen;
    const back = `M78 150 Q70 70 150 58 Q230 70 222 150 L${226 + bS * 8} 300 Q${230 + bS * 8} 380 214 ${f2(yb, 0)} L196 ${f2(yb - 14, 0)} L186 ${f2(yb + 6, 0)} L176 300 ` + `L124 300 L114 ${f2(yb + 6, 0)} L104 ${f2(yb - 14, 0)} L86 ${f2(yb, 0)} Q${70 - bS * 8} 380 ${74 - bS * 8} 300 Z`;
    o += P(back, { fill: B(d + 'hairb') });
  }
  // ---------- neck: on the body, reaching up to wherever the head sits ----------
  const _ty = bS * 26 + bB * 6 + 10;
  const _rot = (bS * 6 + bB * 3) * (Math.PI / 180);
  const _chin_y = 230 + bS * 14;
  const nx = 150 + bS * 4 - (_chin_y - 170) * Math.sin(_rot);
  const ntop = 170 + (_chin_y - 170) * Math.cos(_rot) + _ty - 22;
  const nw = (!f ? 19 : 16) + bS * 14 + (!f ? u * 4 : u * 1) - bH * 3;
  o += P(`M${f2(nx - nw, 1)} ${f2(ntop, 1)} Q${f2(150 - nw - 1, 1)} ${f2((ntop + 272) / 2, 1)} ${f2(150 - nw - 4, 1)} 274 Q150 282 ${f2(150 + nw + 4, 1)} 274 ` + `Q${f2(150 + nw + 1, 1)} ${f2((ntop + 272) / 2, 1)} ${f2(nx + nw, 1)} ${f2(ntop, 1)} Z`, { fill: B(d + 'skinL') });
  o += E(nx, ntop + 12, nw, 9, { fill: sk[3]!, opacity: '.35', filter: B(d + 'b4') });
  if (u > 0.3 && !f) o += P(`M${150 - nw} 252 Q${150 - nw - 14} 262 ${150 - S + 4} 270 L${150 + S - 4} 270 Q${150 + nw + 14} 262 ${150 + nw} 252 Z`, { fill: sk[2]!, opacity: '.55' });
  o += E(nx, ntop + 22, nw + 2, 10, { fill: sk[3]!, opacity: '.4', filter: B(d + 'b4') });
  // ---------- torso ----------
  const top_fill = f ? '#1A1A1E' : B(d + 'tee');
  const hw = Math.max(T, H + 3);
  let torso = `M${150 - S} 270 Q${150 - S * 0.55} 258 150 257 Q${150 + S * 0.55} 258 ${150 + S} 270 ` + `C${150 + S + 2} 300 ${150 + hw + (S - hw) * 0.25} ${waist - 56} ${150 + hw} ${waist + 6} Q150 ${waist + 11} ${150 - hw} ${waist + 6} ` + `C${150 - hw - (S - hw) * 0.25} ${waist - 56} ${150 - S - 2} 300 ${150 - S} 270 Z`;
  if (bS > 0.15) {
    o += E(150, waist - 10, T * 1.0, 22 + bS * 32, { fill: B(d + 'skin') });
    o += E(150 - T * 0.4, waist - 18 - bS * 14, T * 0.45, 10 + bS * 8, { fill: '#FFFFFF', opacity: '.2', filter: B(d + 'b8') });
    o += E(150 + T * 0.1, waist + 10 + bS * 14, T * 0.9, 10, { fill: '#2A2212', opacity: '.2', filter: B(d + 'b8') });
    o += P(`M146 ${waist + 4 + bS * 14} q4 5 8 0`, { fill: 'none', stroke: sk[3]!, stroke_width: 2.5 });
    torso = `M${150 - S} 268 Q150 256 ${150 + S} 268 Q${150 + T * 1.05} ${belly_cy - 30} ${150 + T} ${belly_cy + 10} ` + `Q${150 + T * 0.85} ${waist - 18 - bS * 20} 150 ${waist - 14 - bS * 22} Q${150 - T * 0.85} ${waist - 18 - bS * 20} ${150 - T} ${belly_cy + 10} Q${150 - T * 1.05} ${belly_cy - 30} ${150 - S} 268 Z`;
  }
  if (hide.has('top')) {
    o += P(torso, { fill: B(d + 'skin') });
    o += P(`M${150 - S * 0.62} 262 L${150 - S * 0.36} 262 Q150 312 ${150 + S * 0.36} 262 L${150 + S * 0.62} 262 Q${150 + S * 0.7} 300 ${150 + hw * 0.95} 330 L${150 + hw} ${waist + 6} Q150 ${waist + 11} ${150 - hw} ${waist + 6} L${150 - hw * 0.95} 330 Q${150 - S * 0.7} 300 ${150 - S * 0.62} 262 Z`, { fill: '#F2F2EE' });
  } else {
    o += P(torso, { fill: top_fill });
  }
  if ((f && u < 0.01 && b < 0.01) || (f && u > 0)) o += P(`M${150 - S + 8} 268 L${150 - S + 12} 248 M${150 + S - 8} 268 L${150 + S - 12} 248`, { fill: 'none', stroke: '#1A1A1E', stroke_width: 3 });
  for (const k of range(wash ? 0 : pyRound(bY * 6))) {
    const x = 150 + (rnd(k + 7) - 0.5) * 1.4 * T;
    o += E(x, 300 + rnd(k + 9) * (waist - 330), 9 + rnd(k) * 6, 6 + rnd(k + 1) * 4, { fill: '#6E5126', opacity: '.5' });
  }
  if (bY > 0.3 && !wash) o += E(150 - S + 6, 296, 10, 14, { fill: '#000', opacity: f2(bY * 0.25, 2) }) + E(150 + S - 6, 296, 10, 14, { fill: '#000', opacity: f2(bY * 0.25, 2) });

  if (!f && !hide.has('top')) {
    const k_open = Math.max(0.0, Math.min(1.0, u));
    for (const sg of [-1, 1]) {
      const X = (x: number): number => 150 + sg * x;
      const inner = 16 + bS * 26 + k_open * (S * 0.62 - 16);
      const hem_in = T * 0.98 - 18 - k_open * (T * 0.42);
      const panel = `M${X(S)} 262 Q${X(S + 6 + bS * 24)} 330 ${X(T * 0.98)} ${belly_cy + 30} L${X(hem_in)} ${belly_cy + 40} ` + `Q${X(inner + 2)} 330 ${X(inner)} 262 Z`;
      o += P(panel, { fill: B(d + 'vest') });
      for (const y of [296, 330, 364]) o += P(`M${X(S + 2)} ${y} Q${X((S + inner) / 2)} ${y + 6} ${X(inner)} ${y}`, { fill: 'none', stroke: '#AEB3BC', stroke_width: 2, opacity: '.8' });
    }
    if (bS < 0.3) o += P('M118 258 Q150 272 182 258 L184 268 Q150 284 116 268 Z', { fill: mix('#E6E8EC', '#B8B4A0', bY * 1.4) });
  }
  if (u > 0.2 && !f && !hide.has('top')) {
    for (const sg of [-1, 1]) {
      o += E(150 + sg * S * 0.4, 300, S * 0.3, 13, { fill: '#FFFFFF', opacity: f2(u * 0.1, 2), filter: B(d + 'b8') });
      o += E(150 + sg * S * 0.38, 322, S * 0.32, 7, { fill: '#000000', opacity: f2(u * 0.3, 2), filter: B(d + 'b4') });
    }
    o += E(150, 372, H * 0.5, 30, { fill: '#000000', opacity: f2(u * 0.1, 2), filter: B(d + 'b8') });
  }
  if (bH > 0.2) {
    for (const k of range(3)) o += P(`M${Math.min(150 + T + 10, 326) + k * 2} ${336 + k * 12} q5 -5 10 0 q5 5 10 0`, { fill: 'none', stroke: '#E08A3A', stroke_width: 2.4, stroke_linecap: 'round', opacity: f2(Math.min(1, bH * 1.2), 2) });
  }
  if (bY > 0.8) o += P(`M${150 - T * 0.6} ${waist - 30} l6 10 l6 -8 l6 10 l6 -8`, { fill: 'none', stroke: '#555', stroke_width: 2 });

  // ---------- arms ----------
  const poseEmpty = Object.keys(pose).length === 0;
  const crossed = f && b === 0 && poseEmpty;
  for (const k of Object.keys(HANDS)) delete HANDS[k];
  for (const k of Object.keys(REST)) delete REST[k];
  for (const sg of [-1, 1]) {
    const X = (x: number): number => 150 + sg * x;
    const ax = S + 2 + bS * 34;
    if (crossed) continue;
    const side = sg < 0 ? 'L' : 'R';
    REST[side] = [X(ax - 1 + bS * 10), 406, X(ax - 6)];
    const free = pose.arms?.[side] ?? null;
    const target = free ? ([0, 0, true] as [number, number, boolean, number?]) : side === 'L' ? pose.L : pose.R;
    if (target) {
      // The fourth number: how far the hand has got from hanging at his side (0) to the target (1, as poses.py draws it).
      const [gx, gy, front, at = 1] = target;
      const [tx, ty_] = at === 1 ? [gx, gy] : [X(ax + bS * 10) + (gx - X(ax + bS * 10)) * at, 406 + (gy - 406) * at];
      const m_ = !f ? u : u * 0.35;
      const [arm, hpos] = posedArm(sg, [X(ax - 9), 284], [tx, ty_], arm_w * 1.05 + 3, sk[1]!, sk[2]!, f || hide.has('top') ? null : '#1E1F24', m_, 9 + bS * 4, free);
      HANDS[side] = hpos;
      if (front) late += arm;
      else o += arm;
      continue;
    }
    const a = arm_w;
    const m = !f ? u : u * 0.35;
    let outer: Pt[] = [[ax + a * (0.35 + m * 0.25), 290], [ax + a * (0.62 + m * 0.35) + bS * 6, 308], [ax + a * (0.55 + m * 0.3) + bS * 8, 334], [ax + a * (0.42 + m * 0.05) + bS * 9, 356], [ax + a * (0.5 + m * 0.22) + bS * 10, 372], [ax + a * 0.32 + bS * 10, 398]];
    let inner: Pt[] = [[ax - a * 0.42 + bS * 10, 398], [ax - a * (0.5 + m * 0.12) + bS * 8, 374], [ax - a * 0.38 + bS * 6, 356], [ax - a * (0.5 + m * 0.2) + bS * 4, 334], [ax - a * 0.5, 300]];
    if (hide.has('top')) {
      outer = [[ax - a * 0.45, 262], [ax + a * 0.05, 262], [ax + a * (0.5 + m * 0.25), 274], [ax + a * (0.6 + m * 0.25), 292], ...outer.slice(1)];
      inner = [...inner, [ax - a * 0.75, 272]];
    }
    const pts = [...outer, ...inner];
    let dpath = `M${f2(X(pts[0]![0]), 1)} ${pts[0]![1]}`;
    for (const i of range(1, pts.length)) {
      const [x0, y0] = pts[i - 1]!;
      const [x1, y1] = pts[i]!;
      dpath += ` Q${f2(X(x0), 1)} ${y0} ${f2(X((x0 + x1) / 2), 1)} ${(y0 + y1) / 2}`;
    }
    dpath += ` L${f2(X(pts[pts.length - 1]![0]), 1)} ${pts[pts.length - 1]![1]} Z`;
    o += P(dpath, { fill: B(d + 'skinL') });
    if (m > 0.15) {
      o += E(X(ax + a * 0.2), 330, a * 0.32, 14, { fill: '#FFFFFF', opacity: f2(m * 0.22, 2), filter: B(d + 'b4') });
      o += P(`M${f2(X(ax - a * 0.1), 1)} 352 Q${f2(X(ax + a * 0.15), 1)} 356 ${f2(X(ax + a * 0.35), 1)} 352`, { fill: 'none', stroke: sk[3]!, stroke_width: 1.6, opacity: f2(m * 0.5, 2) });
    }
    if (!f && !hide.has('top')) o += P(`M${X(S - 4)} 264 Q${X(ax + a * 0.6 + m * 6)} 270 ${X(ax + a * (0.75 + m * 0.35) + bS * 8)} 306 L${X(ax - a * 0.55)} 310 Q${X(S - 6)} 288 ${X(S - 10)} 274 Z`, { fill: B(d + 'tee') });
    const hxp = X(ax + bS * 10);
    o += E(hxp, 406, 9 + bS * 4, 14, { fill: sk[1]! });
  }
  if ((crossed || (f && u > 0)) && poseEmpty) {
    o += P(`M${150 - S} 268 Q${150 - S - 16} 292 ${150 - S - 14} 330 L${150 - S + 2} 336 Q${150 - S + 2} 306 ${150 - S + 10} 286 Z`, { fill: B(d + 'skinL') });
    o += P(`M${150 + S} 268 Q${150 + S + 16} 292 ${150 + S + 14} 330 L${150 + S - 2} 336 Q${150 + S - 2} 306 ${150 + S - 10} 286 Z`, { fill: B(d + 'skinL') });
    o += P('M92 330 Q140 350 196 318 L204 334 Q148 368 98 346 Z', { fill: sk[1]! });
    o += P('M208 330 Q160 348 104 320 L98 334 Q150 366 202 346 Z', { fill: B(d + 'skin') });
    o += E(200, 338, 10, 9, { fill: sk[1]! });
  }

  // ---------- head ----------
  const fat = bS;
  const W = 60 + fat * 22;
  const chinY = 230 + fat * 14;
  const cw = (!f ? 20 + u * 3 : 15) + fat * 44;
  let h = mk('hair-back');
  const gw = Math.max(0.0, Math.min(1.0, (bY - 0.3) / 0.7));
  const wet = get(fxo, 'wet', 0.0);
  if (gw > 0 && (!f || parts !== null)) {
    let side_col = bald ? B(d + 'white') : hcol === null ? mix(hr[1]!, '#EDEDED', gw * 0.7) : mix(hr0[0]!, '#BDBDBD', 0.2);
    if (wet > 0) side_col = mix(bald ? '#EDEDED' : side_col, '#8C96A3', wet * 0.8);
    h += wildSides(W, d, side_col, 104 - gw * 4 + wet * 20, (0.45 + gw * 1.75) * (1 - 0.6 * wet));
  }
  if (bald && f && parts === null) {
    const k = 1 - 0.75 * wet;
    for (const sg of [-1, 1]) {
      const X0 = 150 + sg * (W - 6);
      const strand = `M${X0} 120 Q${X0 + sg * 34 * k} 220 ${X0 + sg * 22 * k} 330 Q${X0 + sg * 10 * k} 420 ${X0 + sg * 34 * k} 480 L${X0 + sg * 8 * k} 480 ` + `Q${X0 - sg * 12} 410 ${X0 - sg * 2} 320 Q${X0 + sg * 8 * k} 220 ${X0 - sg * 8} 150 Z`;
      h += P(strand, { fill: B(d + 'white') });
      if (wet > 0) {
        h += P(strand, { fill: '#7E8896', opacity: f2(wet * 0.75, 2) });
        for (const j of range(3)) h += E(X0 + sg * (12 + j * 8) * k, 488 + j * 9, 2.6, 4, { fill: '#8FD3FF', opacity: f2(wet * 0.9, 2) });
      }
      for (const kk of range(4)) {
        h += P(`M${X0 + sg * (kk * 4 - 2)} 160 Q${X0 + sg * (24 + kk * 3) * k} 260 ${X0 + sg * (12 + kk * 3) * k} 360 Q${X0 + sg * (8 + kk * 2) * k} 430 ${X0 + sg * (22 + kk * 3) * k} 472`, { fill: 'none', stroke: wet < 0.3 ? '#A9A9A9' : '#5E6774', stroke_width: 1.4, opacity: '.6' });
      }
    }
  }

  h += mk('head');
  h += E(150, 236, 20, 10, { fill: sk[3]!, opacity: '.3', filter: B(d + 'b4') });
  for (const sg of [-1, 1]) {
    const x = 150 + sg * (W + 1);
    h += E(x, 156, 10, 16, { fill: sk[1]! }) + P(`M${x - sg} 148 Q${x + sg * 4} 156 ${x} 166`, { fill: 'none', stroke: sk[2]!, stroke_width: 2.2, stroke_linecap: 'round' });
    if (f && bY < 0.5) h += C(x + sg, 178, 6, { fill: 'none', stroke: '#E7C36A', stroke_width: 2 });
  }
  const face = `M${150 - W} 140 C${150 - W} 86 ${150 - W * 0.5} 68 150 68 C${150 + W * 0.5} 68 ${150 + W} 86 ${150 + W} 140 ` + `C${150 + W} ${176 + fat * 30} ${150 + cw + 18} ${chinY - 16} 150 ${chinY} C${150 - cw - 18} ${chinY - 16} ${150 - W} ${176 + fat * 30} ${150 - W} 140 Z`;
  if (fat > 0.25) {
    const lw = cw * (0.42 + 0.28 * fat) + 4 * fat;
    h += P(`M${150 - lw} ${chinY - 20} C${150 - lw} ${chinY + 8 + fat * 20} ${150 - lw * 0.45} ${chinY + 14 + fat * 24} 150 ${chinY + 14 + fat * 24} C${150 + lw * 0.45} ${chinY + 14 + fat * 24} ${150 + lw} ${chinY + 8 + fat * 20} ${150 + lw} ${chinY - 20} Z`, { fill: B(d + 'skin') });
  }
  h += P(face, { fill: B(d + 'skin') });
  if (fat > 0.25) h += P(`M${150 - cw * 0.7} ${chinY - 2} Q150 ${chinY + 8} ${150 + cw * 0.7} ${chinY - 2}`, { fill: 'none', stroke: sk[3]!, stroke_width: 2, opacity: '.45' });
  h += E(150 - W * 0.4, 98, W * 0.55, 26, { fill: '#FFFFFF', opacity: '.3', filter: B(d + 'b8') });
  h += E(150 + W * 0.78, 160, W * 0.32, 56, { fill: '#2A2212', opacity: '.14', filter: B(d + 'b8') });
  h += E(150 - W * 0.55, 188, 16, 10, { fill: '#E07A66', opacity: '.26', filter: B(d + 'b4') }) + E(150 + W * 0.55, 188, 16, 10, { fill: '#E07A66', opacity: '.26', filter: B(d + 'b4') });
  h += E(150, chinY + 18, cw + 26, 12, { fill: '#2A2212', opacity: '.22', filter: B(d + 'b8') });
  h += P(`M${150 + W - 14} 120 Q${150 + W - 2} 170 ${150 + cw + 20} ${chinY - 14} Q${150 + W - 8} 172 ${150 + W - 18} 128 Z`, { fill: sk[3]!, opacity: '.35', filter: B(d + 'b8') });
  h += E(124, 104, 26, 14, { fill: '#FFFFFF', opacity: f2(0.28 + u * 0.15, 2), filter: B(d + 'b8') });
  if (u > 0.2) {
    h += E(108, 166, 12, 6, { fill: '#FFFFFF', opacity: f2(u * 0.3, 2), filter: B(d + 'b4') });
    h += E(192, 166, 12, 6, { fill: '#FFFFFF', opacity: f2(u * 0.3, 2), filter: B(d + 'b4') });
    h += P(`M${150 - W + 6} 176 Q${150 - cw - 10} ${chinY - 8} 150 ${chinY - 2} Q${150 + cw + 10} ${chinY - 8} ${150 + W - 6} 176`, { fill: 'none', stroke: sk[3]!, stroke_width: 3, opacity: f2(u * 0.35, 2), filter: B(d + 'b2') });
  }
  const blush = mix(dark_tone ? '#B0503A' : '#F08A7E', '#9C925E', Math.max(bH, bY));
  if (bH > 0.1) {
    const hol = dark_tone ? '#1A0E08' : sk[3]!;
    h += E(150 - W * 0.55, 196, 13, 18, { fill: hol, opacity: f2(bH * 0.55, 2), filter: B(d + 'b8') });
    h += E(150 + W * 0.55, 196, 13, 18, { fill: hol, opacity: f2(bH * 0.55, 2), filter: B(d + 'b8') });
    h += E(124, 152, 24, 18, { fill: '#4A3A4A', opacity: f2(bH * 0.35, 2), filter: B(d + 'b8') }) + E(176, 152, 24, 18, { fill: '#4A3A4A', opacity: f2(bH * 0.35, 2), filter: B(d + 'b8') });
  }
  h += E(150 - W * 0.55, 184, 15, 9, { fill: blush, opacity: f2(0.35 + u * 0.15, 2), filter: B(d + 'b4') });
  h += E(150 + W * 0.55, 184, 15, 9, { fill: blush, opacity: f2(0.35 + u * 0.15, 2), filter: B(d + 'b4') });
  if (!f && bY > 0.1) {
    for (const k of range(pyInt(bY * 40))) {
      const x = 150 + (rnd(k + 300) - 0.5) * (cw * 2 + 40);
      const y = chinY - 34 + rnd(k + 301) * 34;
      h += C(x, y, 1.1, { fill: '#3A3420', opacity: '.5' });
    }
  }
  h += mk('eyes');
  const _h0 = h;
  // eyes
  const lid = Math.max(bB * 0.9, bH * 0.45);
  const cross = bB < 0.2 ? 0 : Math.min(1, bB) * 7;
  for (const [cx, sg] of [[150 - 26, -1], [150 + 26, 1]] as const) {
    const cy = 154;
    let eyeP: string;
    let top_line: string;
    if (sg < 0) {
      eyeP = `M${cx - 18} ${cy} C${cx - 10} ${cy - 11} ${cx + 10} ${cy - 12} ${cx + 18} ${cy - 2} C${cx + 10} ${cy + 7} ${cx - 10} ${cy + 7} ${cx - 18} ${cy} Z`;
      top_line = `M${cx - 18} ${cy} C${cx - 10} ${cy - 11} ${cx + 10} ${cy - 12} ${cx + 18} ${cy - 2}`;
    } else {
      eyeP = `M${cx + 18} ${cy} C${cx + 10} ${cy - 11} ${cx - 10} ${cy - 12} ${cx - 18} ${cy - 2} C${cx - 10} ${cy + 7} ${cx + 10} ${cy + 7} ${cx + 18} ${cy} Z`;
      top_line = `M${cx + 18} ${cy} C${cx + 10} ${cy - 11} ${cx - 10} ${cy - 12} ${cx - 18} ${cy - 2}`;
    }
    if (hasParts) {
      h += keye(cx, cy, sg, parts!.ey ?? 0, f, d, sk);
      h += P(eyeP, { fill: '#E6D9A0', opacity: f2(Math.max(bY, bB) * 0.35, 2) });
      if (lid > 0.05) {
        const yl = cy - 14 + lid * 14;
        h += P(`M${cx - 20} ${cy + 1} C${cx - 10} ${yl - 2} ${cx + 10} ${yl - 2} ${cx + 20} ${cy - 1} L${cx + 20} ${cy - 17} L${cx - 20} ${cy - 17} Z`, { fill: sk[1]! });
        h += P(`M${cx - 19} ${cy} Q${cx} ${yl - 4} ${cx + 19} ${cy - 1}`, { fill: 'none', stroke: '#1F130B', stroke_width: 3, stroke_linecap: 'round' });
      }
      const bags = Math.max(bY, bH, bB) * 0.8;
      if (bags > 0.05) h += P(`M${cx - 14} ${cy + 13} Q${cx} ${cy + 20 + bags * 4} ${cx + 14} ${cy + 13}`, { fill: 'none', stroke: dark_tone ? '#1E1218' : '#6E5A7A', stroke_width: 2 + bags * 2, opacity: f2(0.3 + bags * 0.5, 2) });
      continue;
    }
    if (f && b < 0.3) h += E(cx, cy - 9, 20, 9, { fill: '#B07A62', opacity: '.35', filter: B(d + 'b4') });
    h += P(eyeP, { fill: mix('#FBFAF7', '#E6D9A0', Math.max(bY, bB) * 0.9) });
    const ix = cx - sg * cross;
    h += C(ix, cy - 1.5, 8.2, { fill: B(d + 'iris') }) + C(ix, cy - 1.5, 3.9, { fill: '#0D0705' });
    if (bB < 0.5) h += C(ix + 3, cy - 4.5, 2.4 + u * 0.6, { fill: '#FFFFFF' }) + C(ix - 3, cy + 3, 1.3, { fill: '#FFFFFF', opacity: '.8' });
    if (lid > 0.05) {
      const yl = cy - 14 + lid * 14;
      h += P(`M${cx - 19} ${cy + 1} C${cx - 10} ${yl - 2} ${cx + 10} ${yl - 2} ${cx + 19} ${cy - 1} L${cx + 19} ${cy - 16} L${cx - 19} ${cy - 16} Z`, { fill: sk[1]! });
      h += P(`M${cx - 19} ${cy} Q${cx} ${yl - 4} ${cx + 19} ${cy - 1}`, { fill: 'none', stroke: '#1F130B', stroke_width: 3, stroke_linecap: 'round' });
    } else {
      h += P(top_line, { fill: 'none', stroke: '#1F130B', stroke_width: !f ? 3.4 : 4.2, stroke_linecap: 'round' });
      if (f) {
        const wx = cx + sg * 18;
        h += P(`M${wx} ${sg > 0 ? cy - 2 : cy} l${sg * 7} -5`, { fill: 'none', stroke: '#1F130B', stroke_width: 3, stroke_linecap: 'round' });
      }
    }
    if (u > 0.5) h += P(`M${cx - 14} ${cy + 9} Q${cx} ${cy + 4} ${cx + 14} ${cy + 9}`, { fill: 'none', stroke: sk[2]!, stroke_width: 1.6, opacity: '.6' });
    const bags = Math.max(bY, bH, bB) * 0.8;
    if (bags > 0.05) h += P(`M${cx - 14} ${cy + 13} Q${cx} ${cy + 20 + bags * 4} ${cx + 14} ${cy + 13}`, { fill: 'none', stroke: dark_tone ? '#1E1218' : '#6E5A7A', stroke_width: 2 + bags * 2, opacity: f2(0.3 + bags * 0.5, 2) });
  }
  if (hide.has('eyes')) h = _h0;
  // brows
  h += mk('brows');
  const bc = !bald ? hr[2]! : '#CFCFCF';
  const tilt = bB * 8;
  if (hasParts) {
    const bcol = hcol !== null ? hr0[2]! : bc;
    h += G(kbrow(-1, parts!.br ?? 0, bcol, d), `rotate(${f2(tilt * 0.8, 1)} 142 126)`) + G(kbrow(1, parts!.br ?? 0, bcol, d), `rotate(${f2(-tilt * 0.8, 1)} 158 126)`);
  } else {
    h += P(`M${104} ${130 + tilt * 0.3} Q122 ${118 + tilt} 142 ${126 + tilt * 0.6} L142 ${130 + tilt * 0.6} Q122 ${124 + tilt} 104 ${134 + tilt * 0.3} Z`, { fill: bc });
    h += P(`M158 ${126 - tilt * 0.6} Q178 ${118 - tilt} 196 ${130 - tilt * 0.3} L196 ${134 - tilt * 0.3} Q178 ${124 - tilt} 158 ${130 - tilt * 0.6} Z`, { fill: bc });
  }
  const _hb = h;
  // nose
  h += mk('nose');
  if (hasParts) {
    h += knose(parts!.no ?? 0, sk, d, '#FFFFFF');
    h += E(150, 186, 8, 5, { fill: '#D06A5A', opacity: f2(Math.max(0, bY - 0.5) * 0.8, 2), filter: B(d + 'b2') });
  } else {
    h += P('M156 150 Q160 176 158 186', { fill: 'none', stroke: sk[3]!, stroke_width: 2, opacity: '.35', filter: B(d + 'b2') });
    h += E(150, 186, 9 + bS * 3, 6 + bS * 2, { fill: mix(sk[1]!, '#D06A5A', Math.max(0, bY - 0.5)) });
    h += E(150, 183, 4, 3, { fill: '#FFFFFF', opacity: '.35', filter: B(d + 'b2') });
    h += E(144, 189, 2.6, 1.7, { fill: sk[3]!, opacity: '.7' }) + E(156, 189, 2.6, 1.7, { fill: sk[3]!, opacity: '.7' });
  }
  const _hn = h;
  h += mk('mouth');
  const _h_m = h;
  // mouth
  const my = 206 + fat * 6;
  const open_mouth = bB >= 0.3 || bH >= 0.5 || bY >= 0.6;
  if (open_mouth) {
    const o_w = 18 + Math.max(bB, bH, bY) * 6;
    h += P(`M${150 - o_w} ${my - 2} Q150 ${my - 8} ${150 + o_w} ${my} Q${150 + o_w - 4} ${my + 22} 150 ${my + 24} Q${150 - o_w + 4} ${my + 22} ${150 - o_w} ${my - 2} Z`, { fill: '#3A1414' });
    const teeth: [number, number][] = [[-12, 8], [-3, 7], [6, 8]];
    teeth.forEach(([tx, th], k) => {
      if (get(fxo, 'teeth_missing', bY >= 0.8) && (k === 0 || k === 2)) return;
      const yel = get(fxo, 'yellow', bY);
      h += R(150 + tx, my - 4, 8, th, 1.5, { fill: mix('#F4F1E6', mix('#E2C44A', '#B8962A', yel), Math.min(1, yel * 2.5)) });
    });
    h += E(150, my + 16, 9, 4, { fill: '#B4506A' });
    if (bB > 0.45 || bH > 0.4) h += P(`M${150 + o_w - 6} ${my + 14} Q${150 + o_w - 2} ${my + 34} ${150 + o_w - 6} ${my + 48} Q${150 + o_w - 10} ${my + 54} ${150 + o_w - 6} ${my + 58}`, { fill: 'none', stroke: '#9FD8F2', stroke_width: 3.5, stroke_linecap: 'round' });
  } else if (u >= 0.3) {
    h += coolSmile(sk, f, d, my, u);
  } else {
    let lip = f ? '#D9707A' : '#B86E5E';
    if (b > 0) lip = mix(lip, '#8E7A5A', Math.max(bH, bY) * 2);
    const smile = u * 10 - b * 12;
    const up = `M134 ${my} Q142 ${my - 6} 150 ${my - 3} Q158 ${my - 6} 166 ${my} Q150 ${my + 4 - smile * 0.2} 134 ${my} Z`;
    const lo = `M135 ${my} Q150 ${my + 12} 165 ${my} Q150 ${my + 4} 135 ${my} Z`;
    h += P(up, { fill: lip }) + P(lo, { fill: f ? lip : '#C77E6A' });
    h += P(`M132 ${my - 1 + -smile * 0.3} Q134 ${my + 1} 136 ${my}`, { fill: 'none', stroke: sk[3]!, stroke_width: 1.4, opacity: '.5' });
    h += E(150, my + 6, 6, 2.2, { fill: '#FFFFFF', opacity: f ? '.45' : '.25', filter: B(d + 'b2') });
  }
  if (hide.has('mouth')) h = _h_m;
  if (opts.expr) {
    // A mood face replaces the neutral eyes, brows and mouth; the nose and the neglect marks stay (M4b).
    const ef = expression(opts.expr, f, d, sk, [bc, bc, bc, bc], 0, (y) => coolSmile(sk, f, d, y, 1));
    let em = ef + exprMouth(opts.expr, sk, f);
    const yel = get(fxo, 'yellow', bY);
    // Yellow teeth carry into every mood mouth until they heal.
    if (yel > 0) em = em.replaceAll('#FBFAF4', mix('#F4F1E6', mix('#E2C44A', '#B8962A', yel), Math.min(1, yel * 2.5)));
    if (get(fxo, 'teeth_missing', bY >= 0.8)) {
      // The two missing teeth stay missing in every mood.
      const gaps: Record<string, [number, number, number, number][]> = { Happy: [[140, 203, 5, 5.5], [155, 202.5, 5, 5.5]], Angry: [[141, 205, 5, 8], [155, 205, 5, 8]], Disgusted: [[155, 199, 4, 5]] };
      for (const [x, y_, w_, h_] of gaps[opts.expr] ?? []) em += R(x, y_, w_, h_, 1, { fill: '#3A1414' });
    }
    h = _h0 + _hn.slice(_hb.length) + G(em, `translate(0 ${f2(fat * (opts.expr !== 'Sleepy' && opts.expr !== 'Confused' ? 6 : 3), 1)})`);
  }
  // acne
  for (const k of range(pyRound(bY * 24 * get(fxo, 'acne', 1)))) {
    const x = 150 + (rnd(k + 100) - 0.5) * (W * 1.5);
    const y = 100 + rnd(k + 200) * (chinY - 120);
    if (x > 120 && x < 180 && y > 140 && y < 160) continue;
    const r = 2.2 + rnd(k + 50) * 1.6;
    if (dark_tone) h += C(x, y, r + 1.6, { fill: '#2A1410', opacity: '.45' }) + C(x, y, r, { fill: '#8E3A48' }) + C(x - 0.6, y - 0.6, r * 0.5, { fill: '#FFE9B8' });
    else h += C(x, y, r + 1.5, { fill: '#D9606A', opacity: '.45' }) + C(x, y, r, { fill: '#C8434E' }) + C(x - 0.6, y - 0.6, r * 0.45, { fill: '#FFF3C8' });
  }
  h += mk('hair');
  const _h_hr = h;
  // ---------- hair ----------
  const stub = get(fxo, 'stubble', true) && (!f || parts !== null) && bY > 0.55 && bY < 0.85;
  if (stub) {
    const k = (0.85 - bY) / 0.3;
    h += E(128, 86, 22, 10, { fill: '#FFFFFF', opacity: f2(0.45 * (1 - k), 2), filter: B(d + 'b4') });
    const scol = mix('#8E8E8E', hcol === null ? hr[2]! : hr0[1]!, Math.min(1, k * 1.2));
    h += P('M94 138 Q92 76 150 70 Q208 76 206 138 Q200 110 184 106 Q150 98 116 106 Q100 110 94 138 Z', { fill: scol, opacity: f2(0.12 + 0.35 * k, 2) });
    for (const i_ of range(pyInt(140 + k * 420))) {
      const ax = (rnd(i_ + 700) - 0.5) * 2;
      const ay = rnd(i_ + 900);
      const x = 150 + ax * 60;
      const top = 72 + ax * ax * 26;
      const y = top + ay * 52;
      if (y > 104 + ax * ax * 34) continue;
      const ln = 1.2 + k * 1.8;
      h += P(`M${f2(x, 1)} ${f2(y, 1)} l${f2(ax * 0.8, 1)} ${f2(-ln, 1)}`, { fill: 'none', stroke: scol, stroke_width: 1.3, stroke_linecap: 'round', opacity: f2(0.5 + 0.4 * k, 2) });
    }
  } else if (bald) {
    h += E(128, 86, 22, 10, { fill: '#FFFFFF', opacity: '.5', filter: B(d + 'b4') });
    if (f) {
      for (const sg of [-1, 1]) {
        const x0 = 150 + sg * W;
        h += P(`M${x0 - sg * 4} 104 Q${x0 + sg * 18} 120 ${x0 + sg * 14} 170 Q${x0 + sg * 4} 140 ${x0 - sg * 6} 128 Z`, { fill: B(d + 'white') });
      }
    }
  } else if (f) {
    const clump = bY > 0.3;
    h += P('M86 150 Q84 66 150 58 Q216 66 214 150 Q206 104 172 96 Q150 92 150 92 Q150 92 128 96 Q94 104 86 150 Z', { fill: B(d + 'hair') });
    let main: string;
    let main2: string;
    if (clump) {
      main = 'M150 60 Q96 62 88 152 L96 132 L100 158 L108 112 L116 134 L122 96 L134 108 L150 74 Z';
      main2 = 'M150 60 Q204 62 212 152 L204 132 L200 158 L192 112 L184 134 L178 96 L166 108 L150 74 Z';
    } else {
      main = 'M150 60 Q96 62 88 150 Q92 110 112 90 Q130 74 150 72 Z';
      main2 = 'M150 60 Q204 62 212 150 Q208 110 188 90 Q170 74 150 72 Z';
    }
    h += P(main, { fill: B(d + 'hair') }) + P(main2, { fill: B(d + 'hair') });
    h += P('M90 132 Q94 196 108 240 L98 244 Q84 196 86 138 Z', { fill: B(d + 'hair') }) + P('M210 132 Q206 196 192 240 L202 244 Q216 196 214 138 Z', { fill: B(d + 'hair') });
    const yl = 404 * hairlen;
    let fl = `M90 140 Q80 220 88 300 Q90 360 84 ${f2(yl, 0)} L106 ${f2(yl - 12, 0)} Q104 330 108 280 Q104 210 104 150 Z`;
    let fr = `M210 140 Q220 220 212 300 Q210 360 216 ${f2(yl, 0)} L194 ${f2(yl - 12, 0)} Q196 330 192 280 Q196 210 196 150 Z`;
    if (clump) {
      fl = 'M90 140 Q80 220 88 300 L80 360 L94 340 L92 380 L104 330 Q104 210 104 150 Z';
      fr = 'M210 140 Q220 220 212 300 L220 360 L206 340 L208 380 L196 330 Q196 210 196 150 Z';
    }
    h += P(fl, { fill: B(d + 'hair') }) + P(fr, { fill: B(d + 'hair') });
    for (const x of [94, 99, 206, 201]) h += P(`M${x} 170 Q${x < 150 ? x - 2 : x + 2} 260 ${x} 360`, { fill: 'none', stroke: hr[3]!, stroke_width: 2.2, opacity: '.55' });
    h += P('M120 78 Q134 68 148 66', { fill: 'none', stroke: '#FFFFFF', stroke_width: 3 + u * 2, stroke_linecap: 'round', opacity: f2(0.6 + u * 0.3, 2) });
    if (u > 0.3) h += P('M184 74 Q196 96 200 128', { fill: 'none', stroke: '#FFFFFF', stroke_width: 2.5, stroke_linecap: 'round', opacity: f2(u * 0.6, 2) });
  } else {
    let vol = 'M80 162 Q66 100 96 62 Q122 34 156 36 Q196 36 216 66 Q236 100 220 162 Q214 136 206 122 L94 122 Q86 136 80 162 Z';
    if (u > 0) vol = `M80 162 Q${64 - u * 4} 96 96 ${60 - u * 6} Q122 ${30 - u * 8} 156 ${32 - u * 8} Q196 ${32 - u * 6} 216 ${64 - u * 4} Q${238 + u * 4} 100 220 162 Q214 136 206 122 L94 122 Q86 136 80 162 Z`;
    h += P(vol, { fill: B(d + 'hairb') });
    const fr = bY > 0.3
      ? 'M90 154 Q92 100 128 82 Q150 76 172 82 Q208 100 210 154 L204 128 L198 150 L192 112 L184 140 L178 106 L168 132 L160 102 ' + 'L152 128 L144 100 L136 130 L128 104 L120 138 L112 110 L106 146 L100 120 Z'
      : 'M88 156 Q90 98 128 80 Q150 74 172 80 Q210 98 212 156 Q206 132 196 130 Q194 112 182 118 ' + 'Q178 100 166 110 Q160 96 152 108 Q146 96 138 110 Q128 100 122 118 Q110 112 106 130 Q94 132 88 156 Z';
    h += P(fr, { fill: B(d + 'hair') });
    for (const [x1, y1, x2, y2] of [[112, 86, 104, 126], [128, 80, 122, 116], [146, 78, 140, 108], [160, 80, 166, 108], [176, 84, 182, 116], [190, 92, 196, 128]] as const) {
      h += P(`M${x1} ${y1} Q${(x1 + x2) / 2 - 4} ${(y1 + y2) / 2} ${x2} ${y2}`, { fill: 'none', stroke: hr[3]!, stroke_width: 2.2, stroke_linecap: 'round', opacity: '.75' });
    }
    h += P('M108 58 Q130 44 156 44 M164 46 Q190 50 206 70', { fill: 'none', stroke: hr[3]!, stroke_width: 3 + u * 2, stroke_linecap: 'round', opacity: f2(0.7 + u * 0.3, 2) });
  }
  if (!bald && !stub && bY > 0.45) {
    const r = (bY - 0.45) / 0.4;
    h += E(150, 60 + r * 8, 10 + r * 34, 5 + r * 14, { fill: sk[0]! });
    h += E(146, 58 + r * 6, 6 + r * 12, 3 + r * 4, { fill: '#FFFFFF', opacity: '.35', filter: B(d + 'b2') });
  }
  if (bY > 0.1 && !bald && !stub) h += P('M112 70 Q128 58 144 58', { fill: 'none', stroke: '#F4F0C8', stroke_width: 2.4, stroke_linecap: 'round', opacity: f2(Math.min(0.8, bY * 1.5), 2) });
  if (!bald && !stub) h += E(150, 112, 50, 10, { fill: hr[2]!, opacity: '.25', filter: B(d + 'b8') });
  if (Math.max(bY, bF) > 0.25) h += P(`M${150 + W - 6} 104 q7 11 0 15 q-7 -4 0 -15 Z`, { fill: '#9FD8F2' });
  if (hide.has('hair')) h = _h_hr;
  h += '<!--endhair-->';
  // ---------- place head ----------
  const ty = bS * 26 + bB * 6 + 10;
  const rot = bS * 6 + bB * 3;
  const blushFx = get(fxo, 'blush', 0);
  if (blushFx > 0) {
    for (const cx of [108, 192]) h += E(cx, 192, 17, 10, { fill: '#FF7A9A', opacity: f2(blushFx * 0.55, 2), filter: B(d + 'b4') });
  }
  if (get(fxo, 'blink', false)) {
    for (const cx of [124, 176]) h += E(cx, 151, 21, 12, { fill: sk[1]! }) + P(`M${cx - 18} 153 Q${cx} 160 ${cx + 18} 153`, { fill: 'none', stroke: '#1F130B', stroke_width: 3.2, stroke_linecap: 'round' });
  }
  const hp = pose.head ?? [0, 0, 0];
  const [hdx, hdy, hrot] = [hp[0]!, hp[1]!, hp[2]!];
  const turn = hp.length > 3 ? hp[3]! : 0.0;
  const hlag = hp.length > 4 ? hp[4]! : 0.0;
  if (turn || hlag) {
    const i0 = _h0.length;
    const i1 = _h_hr.length;
    const sk_ = h.slice(0, i0);
    let face_ = h.slice(i0, i1);
    const rest_ = h.slice(i1);
    const fxs = 1 - 0.07 * Math.abs(turn);
    face_ = G(face_, `translate(${f2(150 + turn * 13, 1)} 0) scale(${f2(fxs, 3)} 1) translate(-150 0)`);
    const i2 = rest_.indexOf('<!--endhair-->');
    let hair_ = i2 >= 0 ? rest_.slice(0, i2) : rest_;
    let tail_ = i2 >= 0 ? rest_.slice(i2) : '';
    hair_ = G(hair_, `translate(${f2(turn * 5, 1)} 0) rotate(${f2(hlag, 1)} 150 60)`);
    tail_ = G(tail_, `translate(${f2(turn * 13, 1)} 0)`);
    h = sk_ + face_ + hair_ + tail_;
  }
  o += wrapEach(h, `translate(${f2(bS * 4 + hdx, 1)} ${f2(ty + hdy, 1)}) rotate(${f2(rot + hrot, 1)} 150 170)`);
  o += mk('fx');
  o += late;
  // ---------- flies, stink, sparkles ----------
  const nf = get(fxo, 'flies', pyRound(bY * 10));
  const spots: Pt[] = [[58, 90], [246, 62], [250, 360], [56, 520], [40, 250], [262, 200], [100, 40], [210, 30], [34, 400], [270, 480]];
  for (const k of range(nf)) {
    const [x, y] = spots[k]!;
    o += fly(x, y, k);
  }
  for (const k of range(n_smell)) {
    const xs = [40, 260, 30, 270, 50, 250][k]!;
    const ys = [420, 420, 300, 300, 200, 200][k]!;
    o += stink(xs, ys, 4 + bY * 2, 0.5 + bY * 0.4);
  }
  for (const k of range(pyRound(u * 8))) {
    const xs = [52, 248, 40, 262, 70, 232, 30, 270][k]!;
    const ys = [90, 70, 240, 260, 470, 450, 360, 160][k]!;
    o += sparkle(xs, ys, 6 + rnd(k) * 6, k % 2 ? '#FFE680' : '#FFFFFF');
  }
  return [o, defs];
}
