/**
 * The parts-engine Sam (day 7 on): layered full body, face, glow-up and neglect, ported from design/renderer/outfit.py.
 * viewBox 0 0 300 640.
 *
 * M1a: the body, head, face parts, hair, glow-up, neglect (bad) and item-specific grime, tops, bottoms and shoes.
 * M1b: hats (faith headwear included), accessories, the clash rule, the 19 premium items (premium.ts) and
 * item colour variants (colours.ts). Poses and mood faces are not part of the engine yet (see DECISIONS);
 * asking for one throws, so nothing is ever drawn half-finished.
 */
import { FITTED_POSES, raisedArms, rests, setPosed, sleeve, sleeveDefs, type FittedPose } from './arms';
import { B, C, E, P, R, blur, lin, mix, rad, hex2 } from './svg';
import { type Marks, EYE_COLS, HAIR_COLS, LONG, PREMIUM_BOTTOMS, PREMIUM_SHOES, PREMIUM_TOPS, ROPES, TEXTURED, TONES, browCol } from './data';
import { brow, eye, mouth, nose } from './facekit';
import { hair } from './hairkit';
import { coolSmile, smellLines } from './studio2';
import * as premium from './premium';
import { expression, exprMouth, faith, hijab, pyf } from './extras';
import { dyed, recolor, recolor1 } from './colours';
import { mk } from './layers';
import { PyRandom, fx, pyInt, pyRound, pyRoundN, range } from './py';

export class NotPortedYet extends Error {}

const g3 = (d: string, name: string, c1: string, c2: string): string => lin(d + name, [[0, c1], [1, c2]], { x2: '1', y2: '1' });

export interface DressOpts {
  top?: string;
  bottom?: string;
  shoes?: string;
  hat?: string;
  acc?: string;
  style?: string | null;
  hcol?: number;
  ecol?: number;
  bg?: boolean;
  neg?: number;
  glow?: number;
  ey?: number;
  br?: number;
  no?: number;
  mo?: number;
  bad?: number;
  top_c?: string | null;
  bottom_c?: string | null;
  shoes_c?: string | null;
  hat_c?: string | null;
  acc_c?: string | null;
  /** a second accessory (GRUMANI.md: up to 2), drawn right after the first */
  acc2?: string;
  acc2_c?: string | null;
  expr?: string | null;
  /** M4b: arms turned at the shoulder and elbow, and a prop (outfit.py POSES). */
  pose?: OutfitPose | null;
  /** M4b: eyes closed for a blink (the old engine's blink, at the same eye places). Not in outfit.py. */
  blink?: boolean;
  /** internal: the body without the head extras, for cutting the posed arms (outfit.py _core) */
  _core?: boolean;
  /** days 7 to 9 of the path: counts that carry on from day 6 instead of following bad */
  marks?: Marks | null;
  /**
   * Off for the reference drawings only. On, clothes fit together (owner, 23 Dec): hair tucks under hats, narrow trousers
   * reach the shoes, boots go over them, and soft shadows stay on his skin. Not in outfit.py.
   */
  fit?: boolean;
  /** how far a moved arm has got: 0 hanging, 1 there (with `fit` only) */
  armsAt?: number;
  /** M6d, the dance: his arms at any angle, drawn as `pose`'s fitted arms are (with `fit` only; instead of `pose`). */
  arms?: FittedPose | null;
}

/** Where each closed hat ends on his forehead: above this line the hat covers all hair. */
const HAT_LINE: Record<string, number> = { 'Backwards cap': 110, Cap: 114, Beanie: 108, 'Bucket hat': 114, Durag: 110, 'Cowboy hat': 112, 'Fur trapper hat': 108, Beret: 102, Bandana: 110 };
/** Trousers narrow enough to go into a boot. */
const NARROW = ['Dark jeans', 'Joggers', 'Leather trousers'];
/** Shoes drawn over narrow trousers: they have a shaft, a sock or ears. */
const OVER_TROUSERS = ['Slides and socks', 'Boots', 'Platform boots', 'Cowboy boots', 'High-tops', 'Bunny slippers', 'Monster slippers', 'Chunky designer trainers'];
/** Shoes with a face: always in front of the trousers, or a wide leg cuts the face in half. */
const FACES = ['Bunny slippers', 'Monster slippers'];
/** Worn under a hat, not over it. */
const LIGHT_HATS = ['None', 'Headband', 'Kippah'];
/** The top of his hair in the middle, where the kippah sits. A bun or a puff stands behind it. */
const HAIR_TOP: Record<string, number> = { 'Fluffy curtain': 36, 'Buzz cut': 64, 'Side part': 56, Quiff: 27, 'Curly top': 45, Afro: 13, 'Short twists': 56, 'Locs fade': 39, 'High top fade': 6, 'Low taper': 60, 'Slicked back': 49, 'Crew cut': 59, Undercut: 49, 'French crop': 56, '360 waves': 62, Cornrows: 62, 'Shoulder length': 56, Bald: 68, Dreads: 52, Bob: 56, Pixie: 59, 'High ponytail': 60, Curls: 46, 'Wolf cut': 52, Lob: 56, 'Low ponytail': 60, 'Two plaits': 60, 'Low bun': 60, Shag: 52, 'Bantu knots': 46, 'Side swept': 55, Mohawk: 66, 'Man bun': 62, 'Top bun': 61, 'Space buns': 60, 'Afro puff': 62 };
const clipTo = (id: string, path: string): string => `<clipPath id="${id}"><path d="${path}"/></clipPath>`;
const clipped = (id: string, inner: string): string => (inner ? `<g clip-path="${B(id)}">${inner}</g>` : '');

let _NWX = 0;
let _AWX = 0; // extra arm width (chubby days): sleeves grow with the arms so the shoulders never poke out

export function dress(g: string, ti: number, s: string, opts: DressOpts = {}): [string, string] {
  const top = opts.top ?? 'White tee';
  const bottom = opts.bottom ?? 'Baggy grey jeans';
  const shoes = opts.shoes ?? 'White trainers';
  const hat = opts.hat ?? 'None';
  let acc = opts.acc ?? 'None';
  const hcol = opts.hcol ?? 1;
  const ecol = opts.ecol ?? 0;
  const bg = opts.bg ?? true;
  let neg = opts.neg ?? 0.0;
  const glow = opts.glow ?? 0.0;
  const [ey, br, no, mo] = [opts.ey ?? 0, opts.br ?? 0, opts.no ?? 0, opts.mo ?? 0];
  const bad = opts.bad ?? 0.0;
  const marks: Marks = opts.marks ?? {};
  const grime = marks.grime ?? true;
  const fit = opts.fit ?? false;
  const posed = Object.entries(OUTFIT_POSES).find(([, p]) => p.L === opts.pose?.L && p.R === opts.pose?.R && p.prop === opts.pose?.prop)?.[0] as keyof typeof FITTED_POSES | undefined;
  setPosed(fit && opts.arms ? opts.arms : fit && posed ? FITTED_POSES[posed] : {}, opts.arms ? 1 : (opts.armsAt ?? 1));
  const { top_c = null, bottom_c = null, shoes_c = null, hat_c = null, acc_c = null } = opts;

  let sk: string[] = [...TONES[ti]![1]];
  if (bad) {
    const _sal = (c: string): string => {
      const r_ = parseInt(c.slice(1, 3), 16);
      const g_ = parseInt(c.slice(3, 5), 16);
      const b_ = parseInt(c.slice(5, 7), 16);
      const L = 0.3 * r_ + 0.59 * g_ + 0.11 * b_;
      return '#' + [L * 1.03, L * 1.05, L * 0.66].map((v) => hex2(Math.min(255, v))).join('');
    };
    sk = sk.map((c) => mix(c, _sal(c), 0.85 * bad));
    neg = Math.max(neg, bad);
  }
  const gl = glow;
  const dark = ti >= 5;
  const hl = dark ? mix(sk[0]!, '#FFE2C0', 0.55) : '#FFFFFF';
  const blush = dark ? '#B0503A' : '#F08A7E';
  const f = g === 'f';
  const d = s;
  const hc = HAIR_COLS[hcol]![1];
  const ec = EYE_COLS[ecol]![1];
  const style = opts.style || (f ? 'Long straight' : g === 'm' ? 'Low taper' : 'Bob');
  let defs = blur(d + 'b2', 2, fit) + blur(d + 'b4', 4, fit) + blur(d + 'b8', 8, fit);
  defs += rad(d + 'skin', [[0, sk[0]!], [0.6, sk[1]!], [1, sk[2]!]], { cx: '40%', cy: '34%', r: '72%' });
  defs += lin(d + 'skinL', [[0, sk[1]!], [1, sk[2]!]], { x2: '1', y2: '0' });
  defs += lin(d + 'hair', [[0, hc[0]], [0.35, hc[1]], [1, hc[3]]]);
  defs += lin(d + 'hairb', [[0, hc[2]], [1, hc[3]]]);
  defs += rad(d + 'iris', [[0, ec[0]], [0.55, ec[1]], [1, ec[2]]], { cx: '40%', cy: '35%', r: '65%' });
  defs += lin(d + 'bg', [[0, '#D9DCE2'], [0.62, '#AEB2BB'], [0.62, '#C3C6CD'], [1, '#9EA2AA']]);
  const S = (g === 'm' ? 50 : f ? 44 : 47) + gl * (g === 'm' ? 6 : f ? 3 : 4) + bad * 66;
  const aw = 15 + gl * 0 + bad * 33;
  const Hh = (g === 'm' ? 46 : f ? 50 : 47) + bad * 40;
  const W = (g === 'm' ? 60 : f ? 57 : 58) + bad * 34;
  let o = mk('shadow') + (bg ? R(0, -40, 300, 700, 0, { fill: B(d + 'bg') }) : '');
  o += E(150, 622, 92, 12, { fill: '#000', opacity: '.28', filter: B(d + 'b8') });
  if (gl > 0.55) {
    o += E(150, 330, 124, 270, { fill: '#FFF6D8', opacity: fx((gl - 0.55) * 1.1, 2), filter: B(d + 'b14') });
    defs += blur(d + 'b14', 14);
  }
  const under = o;
  o = '';
  if (clashes(hat, acc)) acc = 'None';
  let [back_hair, front_hair] = hair(style, W, d, hc, fit);
  if (hat === 'Hijab' || hat === 'Turban') [back_hair, front_hair] = ['', '']; // all hair covered
  const hat_back = hat === 'Hijab' ? recolor1(hijab(W, 15, 230, d)[0], hat_c) : '';
  const line = HAT_LINE[hat];
  if (fit && line) {
    // Hair comes out from under the hat: what hangs at the back, and at the sides next to his face.
    const [Lh, Rh] = [150 - W, 150 + W];
    defs += clipTo(d + 'hb', `M${Lh - 2} ${line} C${Lh - 12} ${line + 8} ${Lh - 34} ${line + 26} ${Lh - 46} ${line + 90} V460 H${Rh + 46} V${line + 90} C${Rh + 34} ${line + 26} ${Rh + 12} ${line + 8} ${Rh + 2} ${line} Z`);
    defs += clipTo(d + 'hf', `M-20 ${line} H${Lh + 13} V150 H${Lh + 20} V460 H-20 Z M320 ${line} H${Rh - 13} V150 H${Rh - 20} V460 H320 Z`);
    back_hair = style.startsWith('Afro') ? '' : clipped(d + 'hb', back_hair);
    front_hair = style === 'Top bun' ? '' : clipped(d + 'hb', clipped(d + 'hf', front_hair)); // the bun's loose strand would hang alone
  } else if (fit && hat === 'Gold crown') {
    // The crown sits on his head: tall hair is pressed down inside it.
    defs += clipTo(d + 'hf', `M${150 - W - 40} 460 V130 Q${150 - W - 10} 58 150 56 Q${150 + W + 10} 58 ${150 + W + 40} 130 V460 Z`);
    front_hair = clipped(d + 'hf', front_hair);
  } else if (['Beanie', 'Bucket hat', 'Durag', 'Backwards cap', 'Cap'].includes(hat)) {
    front_hair = ''; // hair tucked under the hat; long back hair still shows
    if (['Afro', 'Curls', 'Afro puff', 'High top fade', 'Mohawk', 'Top bun', 'Space buns', 'Man bun', 'Half-up bun', 'Locs fade'].includes(style)) back_hair = '';
  }
  o += mk('hair-back') + back_hair + mk('hat-back') + hat_back;

  // ---------- skin legs (shown by shorts / skirt) ----------
  o += mk('legs');
  const bare_legs = ['Shorts', 'Mini skirt', 'Pleated tennis skirt'].includes(bottom);
  if (bare_legs) {
    const th = f ? 19 : 18;
    for (const sg of [-1, 1]) {
      const x = 150 + sg * 32;
      o += P(`M${x - th} 436 C${x - th - 1} 470 ${x - th + 4} 496 ${x - 12} 520 C${x - 14} 532 ${x - 15} 548 ${x - 14} 562 C${x - 12} 580 ${x - 10} 592 ${x - 9} 604 L${x + 9} 604 ` + `C${x + 10} 592 ${x + 12} 580 ${x + 14} 562 C${x + 15} 548 ${x + 14} 532 ${x + 12} 520 C${x + th - 4} 496 ${x + th + 1} 470 ${x + th} 436 Z`, { fill: B(d + 'skinL') });
      o += E(x - 4, 478, 5, 30, { fill: hl, opacity: '.2', filter: B(d + 'b4') });
      o += E(x, 523, 9, 4, { fill: sk[3]!, opacity: '.22', filter: B(d + 'b2') });
      o += E(x + sg * 8, 560, 4, 22, { fill: sk[3]!, opacity: '.16', filter: B(d + 'b4') });
      o += E(x - 4, 556, 4, 16, { fill: hl, opacity: '.16', filter: B(d + 'b4') });
    }
  }
  // ---------- shoes ----------
  const over = fit && ((bad < 0.15 && NARROW.includes(bottom) && OVER_TROUSERS.includes(shoes)) || FACES.includes(shoes));
  // Trousers that end above the shoe show his ankles, not a gap.
  if (fit && bottom === 'Parachute pants') for (const cx of [118, 182]) o += R(cx - 9, 580, 18, 30, 4, { fill: B(d + 'skinL') });
  const drawShoes = (): void => {
    o += mk('shoes');
    const defs_add: string[] = [];
    const [sl, sd] = dyed(shoes, [shoeLayer(shoes, d, defs_add, over), defs_add.join('')], shoes_c);
    o += sl;
    defs += sd;
    o += grime ? shoeGrime(shoes, neg, d) : '';
  };
  if (!over) drawShoes();
  // ---------- bottoms ----------
  o += mk('bottom');
  const defs_add2: string[] = [];
  {
    const [bl, bd] = recolor([bottomLayer(bottom, Hh, d, defs_add2, fit), defs_add2.join('')], bottom_c);
    o += bl;
    defs += bd;
  }
  o += grime ? bottomGrime(bottom, Hh, neg, d) : '';
  if (over) drawShoes();
  // ---------- arms (skin) ----------
  o += mk('skin');
  const _nw0 = (g === 'm' ? 20 : f ? 16 : 18) + gl * (g === 'm' ? 9 : 2) + bad * 34;
  const _sw = S + 1 + aw * 0.55;
  const [_wl, _wr] = [rests(-1) ? _sw : S - 1, rests(1) ? _sw : S - 1]; // no shoulder left behind by a moved arm
  const _t = `M${150 - _nw0 - 4} 252 C${150 - _nw0 - 24} 262 ${150 - _wl + 10} 266 ${150 - _wl} 290 C${150 - _wl - 4} 310 ${150 - S + 2} 330 ${150 - S + 4} 392 L${150 + S - 4} 392 C${150 + S - 2} 330 ${150 + _wr + 4} 310 ${150 + _wr} 290 C${150 + _wr - 10} 266 ${150 + _nw0 + 24} 262 ${150 + _nw0 + 4} 252 Z`;
  o += P(_t, { fill: B(d + 'skinL') });
  for (const sg of [-1, 1]) {
    if (!rests(sg)) continue;
    const o_ = 150 + sg * (S + 1 + aw);
    const i_ = 150 + sg * (S + 1);
    const bu = gl * (g === 'm' ? 4 : 3.4) + bad * 9;
    o += P(`M${fx(i_ - sg * aw * 0.55, 1)} 292 Q${fx(i_ - sg * aw * 0.2, 1)} 270 ${fx(i_ + sg * aw * 0.55, 1)} 273 Q${o_} 280 ${o_} 306 Q${o_ + sg * (3 + bu)} 330 ${o_ + sg * bu * 0.3} 352 Q${o_ + sg * (1 + bu * 0.6)} 372 ${o_ - sg * (1 + bu * 0.4)} 398 L${i_ + sg * 5} 398 Q${i_ + sg * (1 - bu * 0.4)} 350 ${fx(i_ - sg * aw * 0.2, 1)} 310 Z`, { fill: B(d + 'skinL') });
    o += P(`M${fx(i_ - sg * aw * 0.3, 1)} 300 Q${fx(i_ + sg * aw * 0.4, 1)} 288 ${o_ + sg * 1} 300`, { fill: 'none', stroke: sk[3]!, stroke_width: 1.6, opacity: '.25', filter: B(d + 'b2') });
    if (gl > 0.2) o += E(150 + sg * (S + 1 + aw * 0.55), 330, aw * 0.22, 18, { fill: hl, opacity: fx(gl * 0.35, 2), filter: B(d + 'b4') });
    const hxp = 150 + sg * (S + 1 + aw / 2 + 1);
    o += E(hxp, 408, 9 + gl * 1.5, 14, { fill: sk[1]! });
    o += P(`M${hxp - sg * 5} 414 L${hxp - sg * 5} 421 M${hxp} 416 L${hxp} 423`, { fill: 'none', stroke: sk[2]!, stroke_width: 2, stroke_linecap: 'round' });
  }
  // ---------- neck under the top ----------
  const nw = (g === 'm' ? 20 : f ? 16 : 18) + gl * (g === 'm' ? 9 : 2) + bad * 34;
  const neck = `M${150 - nw} 206 L${150 - nw} 246 Q${150 - nw - 3} 260 ${150 - nw - 26} 270 L${150 + nw + 26} 270 Q${150 + nw + 3} 260 ${150 + nw} 246 L${150 + nw} 206 Z`;
  o += P(neck, { fill: B(d + 'skinL') });
  if (fit) defs += clipTo(d + 'nk', neck);
  const onNeck = (x: string): string => (fit ? clipped(d + 'nk', x) : x);
  o += onNeck(E(150, 230, nw + 2, 11, { fill: sk[3]!, opacity: '.45', filter: B(d + 'b4') }));
  for (const sg of [-1, 1]) o += P(`M${150 + sg * (nw - 5)} 236 Q${150 + sg * (nw - 9)} 252 ${150 + sg * 4} 266`, { fill: 'none', stroke: sk[3]!, stroke_width: 2.4, opacity: '.22', filter: B(d + 'b2') });
  // ---------- top ----------
  if (bad > 0.05 && bad <= 0.6) {
    const bw2 = Math.min(S * 0.82, Hh + 2);
    const top_y = 372;
    const low = 412 + bad * 100;
    const wt = S - 6;
    o += P(`M${150 - wt} 330 C${150 - wt} 350 ${150 - bw2 + 2} 360 ${150 - bw2} ${top_y + 4} C${150 - bw2 - 9} ${top_y + 30} ${150 - bw2 * 0.8} ${low} 150 ${low} ` + `C${150 + bw2 * 0.8} ${low} ${150 + bw2 + 9} ${top_y + 30} ${150 + bw2} ${top_y + 4} C${150 + bw2 - 2} 360 ${150 + wt} 350 ${150 + wt} 330 Z`, { fill: B(d + 'skinL') });
    o += E(150 - bw2 * 0.3, low - 26, bw2 * 0.38, 9, { fill: hl, opacity: '.16', filter: B(d + 'b8') });
    o += E(150, low - 14, 2.4, 3.6, { fill: sk[3]! });
    o += P(`M${150 - bw2 * 0.7} ${low - 6} Q150 ${low + 6} ${150 + bw2 * 0.7} ${low - 6}`, { fill: 'none', stroke: sk[3]!, stroke_width: 2.4, opacity: '.3', filter: B(d + 'b2') });
  }
  _AWX = Math.max(0, aw - 15);
  _NWX = _nw0 - (g === 'm' ? 20 : f ? 16 : 18);
  premium.setWidths(_AWX, _NWX);
  o += mk('top');
  const [tl, td, sL, sR] = dyed(top, [...topLayer(top, S, f, d, fit), sleeve(top, -1, S, aw, d), sleeve(top, 1, S, aw, d)], top_c) as [string, string, string, string];
  defs += sleeveDefs(top, td, S, d);
  const sleeves: [string, string] = [sL, sR];
  o += tl;
  defs += td;
  o += grime ? topGrime(top, S, f, neg, d) : '';
  if (bad > 0.6) {
    for (const sg of [-1, 1]) {
      o += E(150 + sg * S * 0.45, 326, S * 0.36, 26, { fill: '#000', opacity: fx(0.1 * bad, 2), filter: B(d + 'b8') });
      o += P(`M${150 + sg * S * 0.12} 336 Q${150 + sg * S * 0.45} 356 ${150 + sg * S * 0.8} 334`, { fill: 'none', stroke: '#000', stroke_width: 3, opacity: fx(0.13 * bad, 2), filter: B(d + 'b2') });
      o += E(150 + sg * (S - 8), 300, 16, 24, { fill: '#C9B35A', opacity: fx(0.35 * bad, 2), filter: B(d + 'b8') });
    }
  }
  if (bad > 0.6) {
    const by = 372 - bad * 14;
    const bw = Math.min(S * (0.86 + 0.2 * bad), Hh + 2);
    const drop = 26 + bad * 80;
    o += P(`M${150 - bw} ${by} Q${150 - bw - 6} ${by + drop * 0.7} ${150 - bw * 0.55} ${by + drop} Q150 ${by + drop + 10} ${150 + bw * 0.55} ${by + drop} Q${150 + bw + 6} ${by + drop * 0.7} ${150 + bw} ${by} Q150 ${by - 10} ${150 - bw} ${by} Z`, { fill: B(d + 'skin') });
    o += P(`M${150 - bw * 0.8} ${by + drop * 0.86} Q150 ${by + drop + 6} ${150 + bw * 0.8} ${by + drop * 0.86}`, { fill: 'none', stroke: sk[3]!, stroke_width: 3, opacity: '.45', filter: B(d + 'b2') });
    o += E(150 - bw * 0.35, by + drop * 0.35, bw * 0.3, drop * 0.22, { fill: hl, opacity: '.18', filter: B(d + 'b8') });
    o += E(150, by + drop * 0.55, 2.6, 4, { fill: sk[3]! });
    const rr_ = new PyRandom(5);
    for (const _ of range(grime ? pyRound(10 * bad) : 0)) {
      void _;
      const ex = pyRoundN(150 + rr_.uniform(-bw * 0.8, bw * 0.8), 1);
      const ey_ = pyRoundN(by + rr_.uniform(drop * 0.2, drop * 0.9), 1);
      const erx = pyRoundN(rr_.uniform(5, 10), 1);
      const ery = pyRoundN(rr_.uniform(3, 6), 1);
      o += E(ex, ey_, erx, ery, { fill: '#6E5A2E', opacity: '.45' });
    }
    o += P(`M${150 - bw} ${by} Q150 ${by - 12} ${150 + bw} ${by}`, { fill: 'none', stroke: '#000', stroke_width: 5, opacity: '.12', filter: B(d + 'b2') });
  }
  if (gl) o += E(150 - S * 0.45, 300, S * 0.3, 22, { fill: '#FFFFFF', opacity: fx(gl * 0.22, 2), filter: B(d + 'b8') });
  // ---------- head ----------
  o += mk('head');
  const chinY = 230 + bad * 14;
  const cw = (g === 'm' ? 20 : 15) + bad * 46;
  o += onNeck(E(150, 236, 20, 10, { fill: sk[3]!, opacity: '.3', filter: B(d + 'b4') }));
  for (const sg of [-1, 1]) {
    const x = 150 + sg * (W + 1);
    o += E(x, 156, 10, 16, { fill: sk[1]! }) + P(`M${x - sg} 148 Q${x + sg * 4} 156 ${x} 166`, { fill: 'none', stroke: sk[2]!, stroke_width: 2.2, stroke_linecap: 'round' });
  }
  if (bad > 0.25) {
    const dc = 6 + bad * 10;
    const fw = cw * 0.7;
    o += P(`M${150 - fw} ${chinY - 14} C${150 - fw} ${chinY + dc * 0.8} ${150 - fw * 0.4} ${chinY + dc} 150 ${chinY + dc} C${150 + fw * 0.4} ${chinY + dc} ${150 + fw} ${chinY + dc * 0.8} ${150 + fw} ${chinY - 14} Z`, { fill: B(d + 'skinL') });
  }
  const face = `M${150 - W} 140 C${150 - W} 86 ${150 - W * 0.5} 68 150 68 C${150 + W * 0.5} 68 ${150 + W} 86 ${150 + W} 140 ` + `C${150 + W} 176 ${150 + cw + 18} ${chinY - 16} 150 ${chinY} C${150 - cw - 18} ${chinY - 16} ${150 - W} 176 ${150 - W} 140 Z`;
  o += P(face, { fill: B(d + 'skin') });
  if (bad > 0.25) o += P(`M${150 - cw * 0.62} ${chinY - 3} Q150 ${chinY + 5} ${150 + cw * 0.62} ${chinY - 3}`, { fill: 'none', stroke: sk[3]!, stroke_width: 2.2, opacity: '.4', filter: B(d + 'b2') });
  const beforeShade = o;
  o = '';
  o += P(`M${150 + W - 14} 120 Q${150 + W - 2} 170 ${150 + cw + 20} ${chinY - 14} Q${150 + W - 8} 172 ${150 + W - 18} 128 Z`, { fill: sk[3]!, opacity: '.35', filter: B(d + 'b8') });
  o += E(124, 104, 26, 14, { fill: hl, opacity: dark ? '.45' : '.3', filter: B(d + 'b8') });
  o += E(150 - W * 0.55, 184, 15, 9, { fill: blush, opacity: '.3', filter: B(d + 'b4') });
  o += E(150 + W * 0.55, 184, 15, 9, { fill: blush, opacity: '.3', filter: B(d + 'b4') });
  if (gl > 0.15) {
    for (const sg of [-1, 1]) o += E(150 + sg * 42, 166, 12, 6, { fill: hl, opacity: fx(gl * 0.35, 2), filter: B(d + 'b4') });
    o += P(`M${150 - W + 6} 176 Q${150 - cw - 10} ${chinY - 8} 150 ${chinY - 2} Q${150 + cw + 10} ${chinY - 8} ${150 + W - 6} 176`, { fill: 'none', stroke: sk[3]!, stroke_width: 3, opacity: fx(gl * 0.3, 2), filter: B(d + 'b2') });
    o += E(150, 176, 3, 8, { fill: hl, opacity: fx(gl * 0.4, 2), filter: B(d + 'b2') });
  }
  if (fit) defs += clipTo(d + 'fc', face);
  o = beforeShade + (fit ? clipped(d + 'fc', o) : o);
  const bc = browCol(hcol, hc);
  if (opts.expr) {
    // A mood face (same eye and mouth places as days 0 to 6): replaces the eyes, brows and mouth; the nose stays.
    o += expression(opts.expr, f, d, sk, [bc, bc, bc, bc], 0, (y) => coolSmile(sk, f, d, y, 1)) + nose(no, sk, d, hl) + exprMouth(opts.expr, sk, f);
  } else {
    o += mk('eyes') + eye(124, 152, -1, ey, f, d, sk) + eye(176, 152, 1, ey, f, d, sk);
    o += mk('brows') + brow(-1, br, bc, d) + brow(1, br, bc, d);
    o += mk('nose') + nose(no, sk, d, hl);
    o += mk('mouth');
    if (bad > 0.55) o += badMouth(sk, d, bad);
    else o += gl >= 0.6 ? coolSmile(sk, f, d, 206, gl) : mouth(mo, sk, f, d);
  }
  if (opts.blink) {
    // The old engine's blink (studio2.avatar fx "blink"), at the same eye places.
    for (const cx of [124, 176]) o += E(cx, 151, 21, 12, { fill: sk[1]! }) + P(`M${cx - 18} 153 Q${cx} 160 ${cx + 18} 153`, { fill: 'none', stroke: '#1F130B', stroke_width: 3.2, stroke_linecap: 'round' });
  }
  if (bad) o += neglectFace(W, chinY, cw, sk, d, bad, marks.acne, marks.stubble);
  o += mk('hair-front') + front_hair;
  if (bad > 0.5 && style === 'Bald' && hat === 'None') o += wildSidesO(W, hc, d, bad, f);
  if (gl && hat === 'None') {
    if (style === 'Bald') o += E(128, 90, 18, 8, { fill: '#FFFFFF', opacity: fx(gl * 0.45, 2), filter: B(d + 'b4') });
    else if (LONG.has(style) || TEXTURED.has(style) || ROPES.has(style)) o += P('M114 78 Q132 66 154 66', { fill: 'none', stroke: '#FFFFFF', stroke_width: 3 + gl * 2, stroke_linecap: 'round', opacity: fx(gl * 0.45, 2), filter: B(d + 'b2') });
  }
  const acc2 = opts.acc2 ?? 'None';
  const worn = [dyed(acc, [accLayer(acc, W, S, d)], acc_c)[0]!, acc2 !== 'None' && !clashes(hat, acc2) ? dyed(acc2, [accLayer(acc2, W, S, d)], opts.acc2_c)[0]! : ''];
  let hatArt = recolor1(hatLayer(hat, W, d), hat_c);
  let under_hat = '';
  let watch: string | null = null;
  if (fit) {
    if (hat === 'Kippah') hatArt = `<g transform="translate(0 ${fx((HAIR_TOP[style] ?? 58) - 58, 1)})">${recolor1(fittedKippah(), hat_c)}</g>`;
    if (hat === 'Backwards cap') hatArt = hatArt.replace(/<path d="M130 112[^>]*><\/path>/, P('M129 113 Q150 82 171 113 Q150 103 129 113 Z', { fill: style === 'Bald' ? sk[1]! : hc[2] }));
    [acc, acc2].forEach((a, i) => {
      if (a === 'Watch' && !rests(-1)) {
        watch = worn[i]!; // it goes up with his arm
        worn[i] = '';
      }
      if (hat === 'Fur trapper hat' && a === 'Hoops') worn[i] = ''; // his ears are under the fur
      else if (hat === 'Fur trapper hat' && ['Glasses', 'Sunglasses', 'Heart sunglasses'].includes(a)) {
        // The arms of the glasses go under the fur.
        if (!defs.includes(`id="${d}gl"`)) defs += clipTo(d + 'gl', 'M100 120 H200 V200 H100 Z');
        worn[i] = clipped(d + 'gl', worn[i]!);
      } else if (a === 'Headphones' && !LIGHT_HATS.includes(hat)) {
        // The band goes under the hat; the cups stay on his ears.
        under_hat += clipped(d + 'hp', worn[i]!);
        worn[i] = clipped(d + 'hq', worn[i]!);
        if (!defs.includes(`id="${d}hp"`)) defs += clipTo(d + 'hp', `M-20 ${(HAT_LINE[hat] ?? 106) - 6} H320 V460 H-20 Z`) + clipTo(d + 'hq', 'M-20 127 H320 V460 H-20 Z');
      }
    });
  }
  o += mk('hat') + under_hat + hatArt;
  o += mk('acc') + worn[0]!;
  o += mk('acc2') + worn[1]!;
  o += mk('fx');
  if (bad) o += fliesAndSmell(bad, S, d, marks.flies, marks.smell);
  if (opts._core) return [o, defs];
  if ((opts.pose || opts.arms) && fit) {
    o += raisedArms(S, aw, d, sk, sleeves, watch);
  } else if (opts.pose) {
    // The arms are cut from a copy without hair, so long hair stays on the head and does not swing with the arms.
    const [src] = dress(g, ti, s, { top, bottom, shoes, hat: 'None', acc: 'None', style: 'Bald', hcol, ecol, fit, bg: false, neg, glow, ey, br, no, mo, top_c, bottom_c, shoes_c, bad, _core: true });
    const [posed, extra] = poseArms(o, opts.pose, S, aw, d, src);
    o = posed;
    defs += extra;
  }
  return [under + o, defs];
}

// ---------------- poses (M4b): cut each arm at the shoulder and elbow and turn it, so any top works ----------------
export interface OutfitPose {
  /** [upper arm degrees, forearm degrees]; L is the viewer's left arm. Positive turns clockwise on screen. */
  L?: [number, number];
  R?: [number, number];
  prop?: 'dumbbells' | 'binbag';
  /** filled in by the drawing: where each hand ended up */
  hands?: Record<'L' | 'R', [number, number]>;
}

function rot(px: number, py: number, cx: number, cy: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  const [dx, dy] = [px - cx, py - cy];
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
}

function poseArms(o: string, pose: OutfitPose, S: number, aw: number, d: string, src: string): [string, string] {
  let defs = '';
  let holes = '';
  let parts = '';
  const hands = {} as Record<'L' | 'R', [number, number]>;
  const [sy, ey_, hy] = [298, 352, 412]; // shoulder pivot, elbow, hand
  for (const [side, sg] of [['L', -1], ['R', 1]] as const) {
    const [up, fo] = pose[side] ?? [0, 0];
    const cx = 150 + sg * (S + 1 + aw / 2);
    const [x_in, x_out] = [150 + sg * (S + 1), 150 + sg * (S + aw + 30)];
    const [lo, hi] = [pyf(Math.min(x_in, x_out)), pyf(Math.max(x_in, x_out))];
    if (!(up || fo)) {
      hands[side] = [cx, hy];
      continue;
    }
    holes += `M${lo} ${sy} H${hi} V426 H${lo} Z `;
    const [cu, cf] = [`${d}cu${side}`, `${d}cf${side}`];
    defs += `<clipPath id="${cu}"><path d="M${lo} ${sy} H${hi} V${ey_} H${lo} Z"/></clipPath>`;
    defs += `<clipPath id="${cf}"><path d="M${lo} ${ey_ - 2} H${hi} V426 H${lo} Z"/></clipPath>`;
    const fore = `<g transform="rotate(${up} ${fx(cx, 1)} ${sy}) rotate(${fo} ${fx(cx, 1)} ${ey_})"><g clip-path="url(#${cf})">${src}</g></g>`;
    const upper = `<g transform="rotate(${up} ${fx(cx, 1)} ${sy})"><g clip-path="url(#${cu})">${src}</g></g>`;
    const joint = `<circle cx="${fx(cx, 1)}" cy="${ey_}" r="${fx(aw * 0.5 + 2, 1)}"/>`;
    defs += `<clipPath id="${cf}j">${joint}</clipPath>`;
    const elbow = `<g transform="rotate(${up} ${fx(cx, 1)} ${sy})"><g clip-path="url(#${cf}j)">${src}</g></g>`;
    parts += fore + upper + elbow;
    const [hx, hyy] = rot(cx, hy, cx, ey_, fo);
    hands[side] = rot(hx, hyy, cx, sy, up);
  }
  pose.hands = hands;
  if (!parts) return [o, defs];
  const body_clip = `${d}body`;
  defs += `<clipPath id="${body_clip}"><path clip-rule="evenodd" d="M-200 -200 H600 V900 H-200 Z ${holes}"/></clipPath>`;
  const shoulder = `${d}sh`;
  const caps = (['L', 'R'] as const)
    .map((side) => [side, side === 'L' ? -1 : 1] as const)
    .filter(([side]) => {
      const v = pose[side] ?? [0, 0];
      return !(v[0] === 0 && v[1] === 0);
    })
    .map(([, sg]) => `<circle cx="${fx(150 + sg * (S + 1 + aw / 2), 1)}" cy="${sy}" r="${fx(aw * 0.62 + 3, 1)}"/>`)
    .join('');
  defs += `<clipPath id="${shoulder}">${caps}</clipPath>`;
  const out = `<g clip-path="url(#${body_clip})">${o}</g>` + parts + `<g clip-path="url(#${shoulder})">${o}</g>`;
  return [out + props(pose, hands), defs];
}

function props(pose: OutfitPose, hands: Record<'L' | 'R', [number, number]>): string {
  let o = '';
  if (pose.prop === 'dumbbells') {
    for (const side of ['L', 'R'] as const) {
      const [x, y] = hands[side];
      o +=
        `<g transform="translate(${fx(x, 1)} ${fx(y, 1)}) rotate(0)"><rect x="-22" y="-4" width="44" height="8" rx="3" fill="#5C6068"/>` +
        '<rect x="-30" y="-13" width="11" height="26" rx="3" fill="#2E3138"/><rect x="19" y="-13" width="11" height="26" rx="3" fill="#2E3138"/>' +
        '<rect x="-28" y="-11" width="3" height="22" rx="1.5" fill="#5C6068"/><rect x="21" y="-11" width="3" height="22" rx="1.5" fill="#5C6068"/></g>';
    }
  }
  if (pose.prop === 'binbag') {
    const [x, y] = hands.R;
    o +=
      `<g transform="translate(${fx(x, 1)} ${fx(y - 4, 1)})"><path d="M-6 0 Q-30 18 -34 60 Q-30 96 0 100 Q30 96 34 60 Q30 18 6 0 Z" fill="#2B2D33"/>` +
      '<path d="M-6 0 Q-10 -10 0 -12 Q10 -10 6 0" fill="none" stroke="#2B2D33" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M-18 40 Q-22 70 -10 88" stroke="#4A4D55" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/></g>';
  }
  return o;
}

/** outfit.py POSES: the parts engine's poses (days 7 on). */
export const OUTFIT_POSES: Record<'celebrate' | 'gym' | 'rinse' | 'tidy' | 'wave', OutfitPose> = {
  celebrate: { L: [150, -25], R: [-150, 25] },
  gym: { L: [40, -150], R: [-40, 150], prop: 'dumbbells' },
  rinse: { L: [95, 85], R: [-95, -85] },
  tidy: { L: [0, 0], R: [-8, 0], prop: 'binbag' },
  wave: { L: [0, 0], R: [-150, -20] },
};

// ---------------- tops ----------------
function topLayer(kind: string, S: number, f: boolean, d: string, fit = false): [string, string] {
  if (PREMIUM_TOPS.includes(kind)) return premium.top(kind, S, f, d, fit);
  let defs = '';
  const waist = S - (f ? 6 : 2);
  const _nw = (f ? 16 : 20) + _NWX;
  const body = `M${150 - S - 1} 290 C${150 - S} 268 ${150 - _nw - 26} 256 ${150 - _nw - 4} 247 Q150 262 ${150 + _nw + 4} 247 C${150 + _nw + 26} 256 ${150 + S} 268 ${150 + S + 1} 290 ` + `L${150 + waist + 4} 396 Q150 406 ${150 - waist - 4} 396 Z`;
  const long_body = `M${150 - S - 2} 290 C${150 - S} 268 ${150 - _nw - 26} 256 ${150 - _nw - 4} 247 Q150 262 ${150 + _nw + 4} 247 C${150 + _nw + 26} 256 ${150 + S + 2} 268 ${150 + S + 3} 290 ` + `L${150 + waist + 10} 412 Q150 422 ${150 - waist - 10} 412 Z`;
  const short_sleeves = (fill: string): string => {
    let o = '';
    for (const sg of [-1, 1].filter(rests)) {
      const x = 150 + sg * S;
      o += P(`M${x - sg * 8} 258 C${x + sg * (10 + _AWX)} 258 ${x + sg * (19 + _AWX)} 272 ${x + sg * (20 + _AWX)} 304 L${x - sg * 2} 308 Q${x - sg * 6} 286 ${x - sg * 12} 274 Z`, { fill });
    }
    return o;
  };
  const long_sleeves = (fill: string, cuff: string): string => {
    let o = '';
    for (const sg of [-1, 1].filter(rests)) {
      const o_ = 150 + sg * (S + 19 + _AWX);
      const i_ = 150 + sg * (S - 2);
      o += P(`M${150 + sg * (S - 8)} 258 C${150 + sg * (S + 12 + _AWX)} 258 ${o_ + sg * 3} 276 ${o_ + sg * 2} 322 Q${o_ + sg * 3} 370 ${o_} 396 L${i_ + sg * 7} 396 Q${i_ + sg * 2} 350 ${i_} 300 Z`, { fill });
      o += R(sg < 0 ? Math.min(o_, i_ + sg * 7) - 1 : i_ + 7 - 1, 390, Math.abs(o_ - (i_ + sg * 7)) + 2, 10, 4, { fill: cuff });
    }
    return o;
  };
  const shine = (): string => E(132, 320, 12, 36, { fill: '#FFFFFF', opacity: '.3', filter: B(d + 'b8') }) + E(172, 340, 10, 40, { fill: '#000', opacity: '.12', filter: B(d + 'b8') });
  let o = '';
  if (kind === 'White tee' || kind === 'Graphic tee') {
    defs += g3(d, 't', '#F4F5F7', '#CDD1D8');
    o += P(body, { fill: B(d + 't') }) + short_sleeves(B(d + 't')) + shine();
    o += P('M130 262 Q150 276 170 262', { fill: 'none', stroke: '#B9BDC4', stroke_width: 4 });
    if (kind === 'Graphic tee') {
      o += C(150, 318, 22, { fill: '#FFC23A' }) + P('M138 322 Q150 336 162 322', { fill: 'none', stroke: '#1E1E22', stroke_width: 4, stroke_linecap: 'round' }) + C(142, 312, 3, { fill: '#1E1E22' }) + C(158, 312, 3, { fill: '#1E1E22' });
      o += R(126, 346, 48, 7, 3, { fill: '#1E1E22' });
    }
  } else if (kind === 'Tank top') {
    o += P(`M${150 - S + 10} 268 L${150 - S + 14} 252 L${150 - S + 20} 252 L${150 - S + 20} 280 Q150 300 ${150 + S - 20} 280 L${150 + S - 20} 252 L${150 + S - 14} 252 L${150 + S - 10} 268 L${150 + waist + 4} 396 Q150 406 ${150 - waist - 4} 396 Z`, { fill: '#1E1E22' });
    o += E(132, 330, 10, 34, { fill: '#FFFFFF', opacity: '.1', filter: B(d + 'b8') });
  } else if (kind === 'Hoodie' || kind === 'Zip hoodie') {
    const col: [string, string] = kind === 'Hoodie' ? ['#9EA3AC', '#6E737C'] : ['#3E4A6E', '#283252'];
    defs += g3(d, 'h', ...col);
    if (kind === 'Zip hoodie') {
      defs += g3(d, 't', '#F4F5F7', '#CDD1D8');
      o += P(body, { fill: B(d + 't') });
      for (const sg of [-1, 1]) {
        o += P(`M${150 + sg * (S + 1)} 290 Q${150 + sg * (S + 6)} 330 ${150 + sg * (waist + 10)} 412 L${150 + sg * 20} 416 Q${150 + sg * 16} 330 ${150 + sg * 14} 262 L${150 + sg * (_nw + 4)} 247 C${150 + sg * (_nw + 26)} 256 ${150 + sg * S} 268 ${150 + sg * (S + 1)} 290 Z`, { fill: B(d + 'h') });
      }
    } else {
      o += P(long_body, { fill: B(d + 'h') });
      o += P('M118 350 L182 350 L188 396 L112 396 Z', { fill: col[1], opacity: '.55' });
    }
    o += long_sleeves(B(d + 'h'), col[1]);
    o += P('M112 256 Q150 236 188 256 Q182 280 150 286 Q118 280 112 256 Z', { fill: col[1] });
    o += P('M140 280 L138 318 M160 280 L162 318', { fill: 'none', stroke: '#F4F4F4', stroke_width: 2.5, stroke_linecap: 'round' });
    o += shine();
  } else if (kind === 'Puffer vest' || kind === 'Puffer jacket') {
    let V: string;
    let line: string;
    if (kind === 'Puffer vest') {
      defs += g3(d, 't', '#2A2B30', '#121215') + g3(d, 'v', '#FFFFFF', '#D2D6DD');
      o += P(body, { fill: B(d + 't') }) + short_sleeves(B(d + 't'));
      [V, line] = [B(d + 'v'), '#AEB3BC'];
    } else {
      defs += g3(d, 'v', '#3A3B42', '#16161A');
      [V, line] = [B(d + 'v'), '#55575F'];
      o += long_sleeves(V, '#16161A');
      if (fit) o += R(143, 256, 14, 156, 2, { fill: '#121215' }); // the zip, not his bare chest
      for (const sg of [-1, 1].filter(rests)) {
        for (const y of [300, 330, 360]) o += P(`M${150 + sg * (S + 2)} ${y} Q${150 + sg * (S + 10)} ${y + 5} ${150 + sg * (S + 18)} ${y}`, { fill: 'none', stroke: line, stroke_width: 2 });
      }
    }
    for (const sg of [-1, 1]) {
      o += P(`M${150 + sg * (S + 1)} 290 Q${150 + sg * (S + 10)} 330 ${150 + sg * (waist + 12)} 410 L${150 + sg * 4} 414 Q${150 + sg * 4} 330 ${150 + sg * 6} 260 L${150 + sg * (_nw + 4)} 247 C${150 + sg * (_nw + 26)} 256 ${150 + sg * S} 268 ${150 + sg * (S + 1)} 290 Z`, { fill: V });
      for (const y of [296, 330, 364, 396]) o += P(`M${150 + sg * (S + 8)} ${y} Q${150 + sg * ((S + 8) / 2 + 3)} ${y + 6} ${150 + sg * 5} ${y}`, { fill: 'none', stroke: line, stroke_width: 2.2 });
    }
    if (kind === 'Puffer jacket') {
      o += P('M122 236 Q150 244 178 236 L184 266 Q150 278 116 266 Z', { fill: V });
      o += P('M122 236 Q150 244 178 236', { fill: 'none', stroke: line, stroke_width: 2 });
      o += P('M119 251 Q150 260 181 251', { fill: 'none', stroke: line, stroke_width: 2, opacity: '.8' });
      o += P('M150 242 L150 412', { fill: 'none', stroke: line, stroke_width: 2 });
      o += R(146, 244, 8, 12, 2, { fill: '#C9CDD4' });
    } else {
      o += P('M114 252 Q150 268 186 252 L188 268 Q150 286 112 268 Z', { fill: line });
      o += P('M150 270 L150 412', { fill: 'none', stroke: line, stroke_width: 2 });
    }
    o += E(126, 320, 10, 40, { fill: '#FFFFFF', opacity: '.3', filter: B(d + 'b8') });
  } else if (kind === 'Varsity jacket') {
    defs += g3(d, 't', '#F4F5F7', '#CDD1D8') + g3(d, 'vb', '#3F7A5A', '#264D38') + g3(d, 'vs', '#F2EBDD', '#CFC6B2');
    o += P(body, { fill: B(d + 't') });
    o += long_sleeves(B(d + 'vs'), '#264D38');
    for (const sg of [-1, 1]) {
      o += P(`M${150 + sg * (S + 1)} 290 Q${150 + sg * (S + 6)} 330 ${150 + sg * (waist + 10)} 408 L${150 + sg * 18} 410 Q${150 + sg * 14} 330 ${150 + sg * 12} 262 L${150 + sg * (_nw + 4)} 247 C${150 + sg * (_nw + 26)} 256 ${150 + sg * S} 268 ${150 + sg * (S + 1)} 290 Z`, { fill: B(d + 'vb') });
    }
    o += P(`M${150 - waist - 10} 398 L${150 - 18} 400 L${150 - 18} 410 L${150 - waist - 10} 408 Z M${150 + waist + 10} 398 L${150 + 18} 400 L${150 + 18} 410 L${150 + waist + 10} 408 Z`, { fill: '#F2EBDD' });
    o += P('M116 256 Q150 272 184 256 L186 266 Q150 284 114 266 Z', { fill: '#F2EBDD' });
    const sx = 150 + S - 18;
    const sy = 312;
    o += P(`M${sx} ${sy - 11} L${sx + 3} ${sy - 3} L${sx + 11} ${sy - 3} L${sx + 5} ${sy + 2} L${sx + 7} ${sy + 10} L${sx} ${sy + 5} L${sx - 7} ${sy + 10} L${sx - 5} ${sy + 2} L${sx - 11} ${sy - 3} L${sx - 3} ${sy - 3} Z`, { fill: '#F2EBDD' });
    for (const y of [300, 330, 360, 390]) o += C(130, y, 2.4, { fill: '#E2DCCB' });
    o += shine();
  } else if (kind === 'Knit sweater') {
    defs += g3(d, 'k', '#9A3A48', '#62202C');
    o += P(long_body, { fill: B(d + 'k') }) + long_sleeves(B(d + 'k'), '#62202C');
    o += P('M124 260 Q150 276 176 260', { fill: 'none', stroke: '#62202C', stroke_width: 6 });
    for (const x of range(112, 190, 9)) o += P(`M${x} 290 l0 110`, { fill: 'none', stroke: '#62202C', stroke_width: 1.6, opacity: '.5' });
    o += P('M104 404 L196 404', { fill: 'none', stroke: '#62202C', stroke_width: 7 });
    o += shine();
  } else if (kind === 'Crop top') {
    o += P(`M${150 - S - 1} 290 C${150 - S} 268 ${150 - _nw - 26} 256 ${150 - _nw - 4} 247 Q150 262 ${150 + _nw + 4} 247 C${150 + _nw + 26} 256 ${150 + S} 268 ${150 + S + 1} 290 L${150 + waist + 2} 330 Q150 338 ${150 - waist - 2} 330 Z`, { fill: '#F2A6B8' });
    o += short_sleeves('#F2A6B8');
    o += P(`M${150 - waist - 2} 330 Q150 338 ${150 + waist + 2} 330 L${150 + waist + 4} 396 Q150 406 ${150 - waist - 4} 396 Z`, { fill: B(d + 'skin') });
    o += P('M146 362 q4 5 8 0', { fill: 'none', stroke: '#000', stroke_width: 1.5, opacity: '.25' });
    o += P('M130 262 Q150 276 170 262', { fill: 'none', stroke: '#D98A9C', stroke_width: 4 });
  } else if (kind === 'Open shirt') {
    defs += g3(d, 't', '#2A2B30', '#121215') + g3(d, 'sh', '#FFFFFF', '#D9DCE2');
    o += P(body, { fill: B(d + 't') });
    o += long_sleeves(B(d + 'sh'), '#C9CDD4');
    for (const sg of [-1, 1]) {
      o += P(`M${150 + sg * (S + 1)} 290 Q${150 + sg * (S + 6)} 330 ${150 + sg * (waist + 8)} 404 L${150 + sg * 16} 406 Q${150 + sg * 12} 330 ${150 + sg * 10} 262 L${150 + sg * (_nw + 4)} 247 C${150 + sg * (_nw + 26)} 256 ${150 + sg * S} 268 ${150 + sg * (S + 1)} 290 Z`, { fill: B(d + 'sh') });
      o += P(`M${150 + sg * 10} 262 L${150 + sg * (_nw + 4)} 247 L${150 + sg * (_nw + 10)} 256 L${150 + sg * (30 + _NWX)} 276 Z`, { fill: '#E6E8EC' });
    }
  } else if (kind === 'Denim jacket') {
    defs += g3(d, 't', '#F4F5F7', '#CDD1D8') + g3(d, 'dj', '#6F95C2', '#3E6496');
    o += P(body, { fill: B(d + 't') });
    o += long_sleeves(B(d + 'dj'), '#3E6496');
    for (const sg of [-1, 1]) {
      o += P(`M${150 + sg * (S + 1)} 290 Q${150 + sg * (S + 6)} 330 ${150 + sg * (waist + 8)} 400 L${150 + sg * 16} 402 Q${150 + sg * 12} 330 ${150 + sg * 10} 262 L${150 + sg * (_nw + 4)} 247 C${150 + sg * (_nw + 26)} 256 ${150 + sg * S} 268 ${150 + sg * (S + 1)} 290 Z`, { fill: B(d + 'dj') });
      o += R(150 + sg * 30 - 10, 300, 20, 16, 3, { fill: 'none', stroke: '#E8C88A', stroke_width: 1.6 });
      o += P(`M${150 + sg * 10} 262 L${150 + sg * 28} 252 L${150 + sg * 32} 280 Z`, { fill: '#3E6496' });
    }
    o += P(`M${150 - waist - 8} 380 L${150 + waist + 8} 380`, { fill: 'none', stroke: '#E8C88A', stroke_width: 1.4, stroke_dasharray: '4 3' });
  }
  return [o, defs];
}

// ---------------- bottoms ----------------
function bottomLayer(kind: string, Hh: number, d: string, defs_out: string[], fit = false): string {
  if (PREMIUM_BOTTOMS.includes(kind)) return premium.bottom(kind, Hh, d, defs_out, fit);
  const jean = (c1: string, c2: string, c3: string, baggy = true): string => {
    defs_out.push(lin(d + 'j', [[0, c1], [0.5, c2], [1, c3]], { x2: '1', y2: '0' }));
    const H = Hh + (baggy ? 8 : 0);
    const pth = baggy
      ? `M${150 - H} 392 Q${150 - H - 6} 480 ${150 - H - 6} 560 Q${150 - H - 8} 592 ${150 - H - 4} 606 L147 606 Q147 540 148 452 L152 452 ` + `Q153 540 153 606 L${150 + H + 4} 606 Q${150 + H + 8} 592 ${150 + H + 6} 560 Q${150 + H + 6} 480 ${150 + H} 392 Z`
      : fit
        ? premium.narrowLegs(H)
        : `M${150 - H} 392 Q${150 - H - 2} 480 ${150 - H + 10} 590 L148 590 L149 452 L151 452 L152 590 L${150 + H - 10} 590 Q${150 + H + 2} 480 ${150 + H} 392 Z`;
    let o = P(pth, { fill: B(d + 'j') });
    o += E(150 - H / 2, 480, 12, 44, { fill: '#FFFFFF', opacity: '.22', filter: B(d + 'b8') });
    if (baggy || !fit) o += P('M150 452 L150 600', { fill: 'none', stroke: c3, stroke_width: 3, opacity: '.6' });
    if (baggy) {
      for (const y of [566, 580, 594]) o += P(`M${150 - H - 4} ${y} Q${150 - H / 2} ${y - 7} 147 ${y} M153 ${y} Q${150 + H / 2} ${y - 7} ${150 + H + 4} ${y}`, { fill: 'none', stroke: c3, stroke_width: 2, opacity: '.5' });
    }
    o += P(`M${150 - H + 2} 400 L${150 + H - 2} 400`, { fill: 'none', stroke: c3, stroke_width: 5 });
    return o;
  };
  if (kind === 'Baggy light jeans') return jean('#D4DEEA', '#A9B9CC', '#8597AE');
  if (kind === 'Baggy grey jeans') return jean('#B4B8BF', '#8F949C', '#6D727A');
  if (kind === 'Dark jeans') return jean('#4A5A7E', '#33405E', '#222C44', false);
  if (kind === 'Cargo pants') {
    let o = jean('#B9A882', '#9A8A66', '#7A6C4E');
    for (const sg of [-1, 1]) {
      o += R(150 + sg * (Hh + 2) - (sg > 0 ? 16 : 0), 470, 16, 30, 3, { fill: '#8A7A58' }) + P(`M${150 + sg * (Hh + 2) - (sg > 0 ? 16 : 0)} 476 l16 0`, { fill: 'none', stroke: '#6E6044', stroke_width: 2 });
    }
    return o;
  }
  if (kind === 'Joggers') {
    defs_out.push(lin(d + 'j', [[0, '#8E939C'], [0.5, '#777C85'], [1, '#5F646C']], { x2: '1', y2: '0' }));
    let o = P(fit ? premium.narrowLegs(Hh, 594) : `M${150 - Hh} 392 Q${150 - Hh - 4} 470 ${150 - Hh + 8} 560 L${150 - Hh + 12} 590 L148 590 L149 452 L151 452 L152 590 L${150 + Hh - 12} 590 L${150 + Hh - 8} 560 Q${150 + Hh + 4} 470 ${150 + Hh} 392 Z`, { fill: B(d + 'j') });
    if (fit) o += R(150 - Hh - 2, 588, Hh - 13, 17, 6, { fill: '#5F646C' }) + R(165, 588, Hh - 13, 17, 6, { fill: '#5F646C' });
    else o += R(150 - Hh + 10, 586, Hh - 12, 18, 6, { fill: '#5F646C' }) + R(152, 586, Hh - 12, 18, 6, { fill: '#5F646C' });
    o += P(`M${150 - Hh + 2} 400 L${150 + Hh - 2} 400`, { fill: 'none', stroke: '#5F646C', stroke_width: 6 });
    return o;
  }
  if (kind === 'Pink sweatpants') {
    defs_out.push(lin(d + 'j', [[0, '#F6C9D6'], [0.5, '#E9A9BC'], [1, '#D58BA2']], { x2: '1', y2: '0' }));
    const H = Hh + 8;
    let o = P(`M${150 - H} 392 Q${150 - H - 6} 480 ${150 - H - 4} 590 L147 590 L148 452 L152 452 L153 590 L${150 + H + 4} 590 Q${150 + H + 6} 480 ${150 + H} 392 Z`, { fill: B(d + 'j') });
    o += R(150 - H - 4, 584, H - 1, 18, 7, { fill: '#D58BA2' }) + R(153, 584, H - 1, 18, 7, { fill: '#D58BA2' });
    o += P('M140 404 L138 430 M160 404 L162 430', { fill: 'none', stroke: '#FFFFFF', stroke_width: 2.4 });
    o += P(`M${150 - H + 2} 400 L${150 + H - 2} 400`, { fill: 'none', stroke: '#D58BA2', stroke_width: 7 });
    return o;
  }
  if (kind === 'Shorts') {
    let o = P(`M${150 - Hh - 4} 392 L${150 - Hh - 10} 478 L147 478 L148 440 L152 440 L153 478 L${150 + Hh + 10} 478 L${150 + Hh + 4} 392 Z`, { fill: '#1E1E22' });
    o += P(`M${150 - Hh - 8} 470 L${150 - Hh + 28} 470 M${150 + Hh + 8} 470 L${150 + Hh - 28} 470`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 2.4 });
    return o;
  }
  if (kind === 'Mini skirt') {
    let o = P(`M${150 - Hh} 392 L${150 - Hh - 18} 470 Q150 480 ${150 + Hh + 18} 470 L${150 + Hh} 392 Z`, { fill: '#2E2E36' });
    for (const x of range(112, 192, 12)) o += P(`M${x} 400 L${x + (x - 150) * 0.35} 472`, { fill: 'none', stroke: '#16161A', stroke_width: 1.6, opacity: '.7' });
    return o;
  }
  return '';
}

// ---------------- shoes ----------------
function shoeLayer(kind: string, d: string, defs_out: string[], over = false): string {
  void d;
  void defs_out;
  if (PREMIUM_SHOES.includes(kind)) return premium.shoes(kind, d, defs_out);
  let o = '';
  for (const cx of [118, 182]) {
    if (kind === 'White trainers' || kind === 'Black trainers' || kind === 'Running shoes') {
      const [top_c, sole] = ({ 'White trainers': ['#FFFFFF', '#AEB2BA'], 'Black trainers': ['#2A2B30', '#F2F2F2'], 'Running shoes': ['#4A7FE0', '#F2F2F2'] } as Record<string, [string, string]>)[kind]!;
      o += E(cx, 624, 32, 9, { fill: sole }) + E(cx, 614, 30, 14, { fill: top_c });
      o += E(cx - 8, 608, 11, 5, { fill: '#FFFFFF', opacity: '.6' });
      if (kind === 'Running shoes') o += P(`M${cx - 18} 616 Q${cx} 606 ${cx + 20} 612`, { fill: 'none', stroke: '#FF8A3D', stroke_width: 4 });
    } else if (kind === 'High-tops') {
      o += E(cx, 624, 30, 9, { fill: '#F2F2F2' }) + P(`M${cx - 26} 620 L${cx - 22} 580 L${cx + 18} 580 L${cx + 28} 620 Z`, { fill: '#E8E8EC' });
      o += P(`M${cx - 22} 590 L${cx + 18} 590 M${cx - 22} 602 L${cx + 22} 602`, { fill: 'none', stroke: '#2A2B30', stroke_width: 2 });
      o += P(`M${cx - 4} 584 l6 0 M${cx - 4} 592 l6 0 M${cx - 4} 600 l6 0`, { fill: 'none', stroke: '#C8323C', stroke_width: 2 });
    } else if (kind === 'Slides and socks') {
      const w = over ? 17 : 13; // pulled up over the trouser leg, the sock is as wide as the leg
      o += R(cx - w, 560, w * 2, 52, 10, { fill: '#FFFFFF' }) + P(`M${cx - w} 572 L${cx + w} 572`, { fill: 'none', stroke: '#D0D3DA', stroke_width: 3 });
      o += E(cx, 614, 21, 10, { fill: '#FFFFFF' }) + E(cx, 624, 29, 7, { fill: '#2A2B30' });
      o += P(`M${cx - 23} 611 Q${cx} 599 ${cx + 23} 611 L${cx + 22} 617 Q${cx} 606 ${cx - 22} 617 Z`, { fill: '#2A2B30' });
    } else if (kind === 'Boots') {
      o += P(`M${cx - 20} 560 L${cx + 16} 560 L${cx + 18} 606 Q${cx + 34} 610 ${cx + 32} 624 L${cx - 24} 624 Z`, { fill: '#A0744A' });
      o += R(cx - 26, 618, 60, 8, 3, { fill: '#4A3424' }) + P(`M${cx - 20} 572 L${cx + 16} 572`, { fill: 'none', stroke: '#7A5634', stroke_width: 3 });
    } else if (kind === 'Bunny slippers') {
      o += E(cx, 614, 32, 16, { fill: '#F4F0EC' }) + E(cx - 10, 590, 6, 18, { fill: '#F4F0EC' }) + E(cx + 10, 590, 6, 18, { fill: '#F4F0EC' });
      o += E(cx - 10, 590, 3, 12, { fill: '#F2B8C4' }) + E(cx + 10, 590, 3, 12, { fill: '#F2B8C4' });
      o += C(cx - 7, 608, 2.4, { fill: '#2A2B30' }) + C(cx + 7, 608, 2.4, { fill: '#2A2B30' }) + E(cx, 616, 3, 2, { fill: '#F28CA0' });
    } else if (kind === 'Monster slippers') {
      for (const k of range(14)) {
        const a = (Math.PI * k) / 13;
        o += C(cx + Math.cos(a) * 26, 616 - Math.sin(a) * 12, 7, { fill: '#3D4FD0' });
      }
      o += E(cx, 616, 30, 13, { fill: '#3D4FD0' });
      for (const ex of [-10, 10]) o += C(cx + ex, 602, 7, { fill: '#FFFFFF' }) + C(cx + ex + 1, 603, 3.2, { fill: '#111' });
    }
  }
  return o;
}

// ================= clothing neglect (item-specific) =================
const _r = (k: number): number => {
  const x = Math.sin(k * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
let _SC = 1.0;
function blob(x: number, y: number, r: number, col: string, k = 0, op = '.8'): string {
  r = r * _SC;
  const pts: [number, number][] = [];
  for (const i of range(9)) {
    const a = (i / 9) * 2 * Math.PI;
    const rr = r * (0.7 + 0.5 * _r(k * 10 + i));
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8]);
  }
  const d = 'M' + pts.map(([px, py]) => `${fx(px, 1)} ${fx(py, 1)}`).join(' ') + ' Z';
  return P(d, { fill: col, opacity: op });
}
const drip = (x: number, y: number, ln: number, col: string): string => P(`M${x} ${y} q2 ${ln * 0.5} -1 ${ln}`, { fill: 'none', stroke: col, stroke_width: 3, stroke_linecap: 'round', opacity: '.75' });
function tear(x: number, y: number, w: number, inner = '#F2EEE6', k = 0): string {
  w = w * 1.5;
  const zig = range(6)
    .map((i) => `L${fx(x - w / 2 + (i * w) / 5, 1)} ${fx(y + (i % 2 ? 4 : -4) + _r(k + i) * 3, 1)}`)
    .join(' ');
  return P(`M${x - w / 2} ${y} ${zig} L${x + w / 2} ${y} Q${x} ${y + 10} ${x - w / 2} ${y} Z`, { fill: inner }) + P(`M${x - w / 2} ${y} ${zig}`, { fill: 'none', stroke: '#2A2A2A', stroke_width: 2, opacity: '.8' });
}
function feathers(x: number, y: number, n: number, k = 0): string {
  let o = '';
  for (const i of range(n)) {
    const a = -Math.PI / 2 + (_r(k + i) - 0.5) * 2.2;
    o += P(`M${x} ${y} q${fx(Math.cos(a) * 6, 1)} ${fx(Math.sin(a) * 10, 1)} ${fx(Math.cos(a) * 12, 1)} ${fx(Math.sin(a) * 14, 1)}`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 2.6, stroke_linecap: 'round' });
  }
  return o;
}
const [BROWN, KETCHUP, COFFEE, MUD, SWEAT, GREASE] = ['#7A5A2E', '#B8322A', '#5A3A1E', '#6A5233', '#C9B060', '#4A4030'];

function topGrime(kind: string, S: number, f: boolean, n: number, d: string): string {
  if (n <= 0) return '';
  _SC = 0.6 + n * 1.0;
  const waist = S - (f ? 6 : 2);
  let o = '';
  const big = n >= 0.9;
  if (kind === 'White tee' || kind === 'Graphic tee') {
    for (const sg of [-1, 1]) o += E(150 + sg * (S - 8), 300, 10 + n * 6, 14 + n * 8, { fill: SWEAT, opacity: fx(0.25 + n * 0.35, 2), filter: B(d + 'b4') });
    o += P('M130 264 Q150 278 170 264', { fill: 'none', stroke: SWEAT, stroke_width: 3 + n * 3, opacity: fx(0.3 + n * 0.4, 2) });
    o += blob(138, 340, 5 + n * 4, KETCHUP, 1) + drip(138, 344, 6 + n * 10, KETCHUP);
    if (n > 0.4) o += blob(166, 370, 6 + n * 5, BROWN, 2) + blob(124, 380, 4, COFFEE, 3);
    if (big) o += tear(160, 396, 18, mix('#F2EEE6', '#CFAE8C', 0.5), 4);
  } else if (kind === 'Tank top') {
    for (const sg of [-1, 1]) o += E(150 + sg * (S - 12), 300, 6, 18, { fill: '#FFFFFF', opacity: fx(0.15 + n * 0.35, 2), filter: B(d + 'b2') });
    for (const i of range(pyInt(n * 14))) o += C(130 + _r(i) * 40, 320 + _r(i + 5) * 60, 1.4, { fill: '#D9C79A', opacity: '.8' });
    if (big) o += P(`M${150 - waist} 396 Q150 420 ${150 + waist} 396`, { fill: '#1E1E22' });
  } else if (kind === 'Hoodie' || kind === 'Zip hoodie') {
    for (const sg of [-1, 1]) o += R(150 + sg * (S + 10) - 13, 388, 26, 12, 4, { fill: GREASE, opacity: fx(n * 0.6, 2) });
    o += blob(150, 370, 6 + n * 6, BROWN, 6) + blob(134, 330, 4 + n * 3, KETCHUP, 7);
    o += P('M140 300 L138 318 M160 300 L162 330', { fill: 'none', stroke: '#8A8478', stroke_width: 3, opacity: fx(n, 2) });
    for (const i of range(pyInt(n * 30))) o += C(110 + _r(i * 3) * 80, 290 + _r(i * 7) * 110, 1.3, { fill: '#FFFFFF', opacity: '.5' });
    if (big) o += tear(150 - S - 10, 344, 14, mix('#F2EEE6', '#CFAE8C', 0.5), 9);
  } else if (kind === 'Puffer vest' || kind === 'Puffer jacket') {
    o += blob(128, 344, 7 + n * 5, MUD, 11, '.55') + blob(176, 380, 6 + n * 4, MUD, 12, '.5');
    o += tear(124, 314, 10 + n * 6, '#FFFFFF', 13) + feathers(124, 312, pyInt(2 + n * 5), 14);
    if (n > 0.4) o += tear(178, 348, 12 + n * 6, '#FFFFFF', 15) + feathers(178, 346, pyInt(2 + n * 5), 16);
    if (big) o += feathers(150 + S + 6, 300, 6, 17) + feathers(150 - S - 6, 360, 5, 18);
  } else if (kind === 'Varsity jacket') {
    for (const sg of [-1, 1]) o += P(`M${150 + sg * (S + 6)} 300 Q${150 + sg * (S + 12)} 350 ${150 + sg * (S + 10)} 392`, { fill: 'none', stroke: '#A89A6E', stroke_width: 10, opacity: fx(n * 0.5, 2) });
    o += blob(150 - S - 8, 340, 6 + n * 4, KETCHUP, 21) + blob(150 + S + 8, 372, 5 + n * 4, COFFEE, 22);
    if (big) o += P(`M${150 + S - 26} 300 l14 -6 l2 10 Z`, { fill: '#F2EBDD' });
  } else if (kind === 'Knit sweater') {
    for (const i of range(pyInt(2 + n * 6))) {
      const x = 116 + _r(i * 4) * 68;
      const y = 300 + _r(i * 9) * 90;
      o += P(`M${x} ${y} q3 8 -1 14`, { fill: 'none', stroke: '#C46070', stroke_width: 1.8 });
    }
    o += C(166, 336, 3 + n * 5, { fill: '#1E0E12', opacity: '.8' });
    if (n > 0.4) o += C(128, 372, 3 + n * 4, { fill: '#1E0E12', opacity: '.8' });
    for (const i of range(pyInt(n * 16))) o += C(124 + _r(i) * 52, 300 + _r(i + 3) * 30, 1.4, { fill: '#D9C79A' });
    if (big) o += tear(150 + S + 8, 350, 12, '#1E0E12', 23);
  } else if (kind === 'Crop top') {
    o += blob(140, 300, 4 + n * 4, KETCHUP, 31);
    for (const sg of [-1, 1]) o += E(150 + sg * (S - 10), 296, 7, 10, { fill: SWEAT, opacity: fx(n * 0.5, 2), filter: B(d + 'b2') });
    o += E(150, 366, 22, 16, { fill: GREASE, opacity: fx(n * 0.25, 2), filter: B(d + 'b4') });
    for (const i of range(pyInt(n * 12))) o += C(130 + _r(i * 5) * 40, 344 + _r(i * 2) * 40, 1.2, { fill: '#5A4A2A', opacity: '.7' });
    if (big) o += P('M134 334 l6 6 M154 336 l5 -6', { fill: 'none', stroke: '#C46070', stroke_width: 2 });
  } else if (kind === 'Open shirt') {
    o += P('M124 262 L138 256 M176 262 L162 256', { fill: 'none', stroke: SWEAT, stroke_width: 4, opacity: fx(n * 0.7, 2) });
    for (const i of range(pyInt(2 + n * 5))) {
      const y = 300 + i * 18;
      o += P(`M${150 - S - 12} ${y} l6 4 l6 -4 l6 4`, { fill: 'none', stroke: '#AEB3BC', stroke_width: 1.4 });
    }
    o += blob(150 - S + 4, 350, 6 + n * 5, COFFEE, 41) + drip(150 - S + 4, 356, 8 + n * 8, COFFEE);
    if (big) o += P(`M${150 + S + 6} 300 l10 14`, { fill: 'none', stroke: '#555', stroke_width: 1.4 });
  } else if (kind === 'Denim jacket') {
    o += E(150 - S - 4, 392, 18, 8, { fill: MUD, opacity: fx(n * 0.6, 2), filter: B(d + 'b2') }) + E(150 + S + 4, 392, 18, 8, { fill: MUD, opacity: fx(n * 0.6, 2), filter: B(d + 'b2') });
    o += blob(150 + 30, 330, 5 + n * 4, GREASE, 51, '.6');
    for (const i of range(pyInt(n * 10))) {
      const x = 150 - S - 16 + i * 4;
      o += P(`M${x} 400 l1 ${fx(4 + _r(i) * 6, 1)}`, { fill: 'none', stroke: '#9AB4D6', stroke_width: 1.2 });
    }
  }
  return o;
}

function bottomGrime(kind: string, Hh: number, n: number, d: string): string {
  if (n <= 0) return '';
  _SC = 0.6 + n * 1.0;
  let o = '';
  const big = n >= 0.9;
  if (['Baggy light jeans', 'Baggy grey jeans', 'Dark jeans', 'Cargo pants', 'Joggers', 'Pink sweatpants'].includes(kind)) {
    for (const sg of [-1, 1]) {
      const x = 150 + (sg * Hh) / 2 + sg * 6;
      o += E(x, 500, 16, 14, { fill: MUD, opacity: fx(n * 0.45, 2), filter: B(d + 'b4') });
      o += E(x, 596, 26, 10, { fill: MUD, opacity: fx(n * 0.6, 2), filter: B(d + 'b2') });
    }
    const stain_col = kind !== 'Pink sweatpants' ? COFFEE : KETCHUP;
    o += blob(150 - Hh / 2, 440, 5 + n * 5, stain_col, 61, '.7');
    if (kind === 'Pink sweatpants') o += blob(150 + Hh / 2, 470, 6 + n * 6, COFFEE, 62, '.75') + drip(150 + Hh / 2, 476, 8 + n * 8, COFFEE);
    if (big && kind !== 'Joggers') o += tear(150 - Hh / 2 - 4, 504, 20, '#C98E6A', 63) + tear(150 + Hh / 2 + 4, 512, 16, '#C98E6A', 64);
    if (kind === 'Cargo pants' && n > 0.4) o += P(`M${150 - Hh - 2} 470 l14 6`, { fill: 'none', stroke: '#6E6044', stroke_width: 3 });
  } else if (kind === 'Shorts') {
    o += blob(136, 430, 5 + n * 4, BROWN, 71, '.7') + E(150, 450, 30, 10, { fill: SWEAT, opacity: fx(n * 0.2, 2), filter: B(d + 'b4') });
    for (const sg of [-1, 1]) o += E(150 + sg * 32, 560, 10, 20, { fill: MUD, opacity: fx(n * 0.4, 2), filter: B(d + 'b4') });
  } else if (kind === 'Mini skirt') {
    o += blob(140, 440, 5 + n * 4, '#C9B8A0', 81, '.6');
    for (const i of range(pyInt(n * 8))) {
      const x = 116 + i * 9;
      o += P(`M${x} 474 l1 ${fx(4 + _r(i) * 7, 1)}`, { fill: 'none', stroke: '#16161A', stroke_width: 1.4 });
    }
    for (const sg of [-1, 1]) o += E(150 + sg * 32, 560, 10, 24, { fill: MUD, opacity: fx(n * 0.4, 2), filter: B(d + 'b4') });
  }
  return o;
}

function shoeGrime(kind: string, n: number, d: string): string {
  if (n <= 0) return '';
  _SC = 0.6 + n * 1.0;
  let o = '';
  const big = n >= 0.9;
  for (const cx of [118, 182]) {
    if (kind === 'White trainers' || kind === 'Running shoes' || kind === 'High-tops') {
      o += E(cx, 620, 30, 8, { fill: MUD, opacity: fx(n * 0.7, 2) }) + E(cx + 6, 610, 14, 6, { fill: MUD, opacity: fx(n * 0.45, 2), filter: B(d + 'b2') });
      o += E(cx, 612, 26, 10, { fill: '#E8D8A0', opacity: fx(n * 0.35, 2) });
      if (big) o += P(`M${cx - 2} 600 q-14 10 -20 24 M${cx + 4} 600 q12 12 22 22`, { fill: 'none', stroke: kind !== 'High-tops' ? '#EEE' : '#2A2B30', stroke_width: 2 });
    } else if (kind === 'Black trainers') {
      o += E(cx, 620, 30, 8, { fill: '#C9B48A', opacity: fx(n * 0.6, 2) }) + E(cx - 6, 610, 12, 5, { fill: '#C9B48A', opacity: fx(n * 0.4, 2), filter: B(d + 'b2') });
    } else if (kind === 'Slides and socks') {
      o += R(cx - 13, 560, 26, 52, 10, { fill: '#8A7A5A', opacity: fx(n * 0.6, 2) });
      if (n > 0.4) o += C(cx - 4, 606, 4 + n * 3, { fill: '#C98E6A' });
      if (big) o += C(cx + 6, 590, 4, { fill: '#C98E6A' });
    } else if (kind === 'Boots') {
      o += P(`M${cx - 24} 624 L${cx + 32} 624 L${cx + 28} ${612 - n * 20} Q${cx} ${600 - n * 24} ${cx - 20} ${606 - n * 20} Z`, { fill: MUD, opacity: '.75' });
    } else if (kind === 'Bunny slippers') {
      o += E(cx, 614, 32, 16, { fill: '#8A8478', opacity: fx(n * 0.55, 2) });
      for (const i of range(pyInt(n * 10))) o += P(`M${cx - 24 + i * 5} 606 l2 -5`, { fill: 'none', stroke: '#6E6A60', stroke_width: 1.4 });
      if (n > 0.4) o += E(cx + 10, 600, 18, 5, { fill: '#F4F0EC' });
    } else if (kind === 'Monster slippers') {
      o += E(cx, 616, 30, 13, { fill: '#3A3F5A', opacity: fx(n * 0.5, 2) });
      if (n > 0.4) o += P(`M${cx + 10} 604 q4 10 2 18`, { fill: 'none', stroke: '#EEE', stroke_width: 1.4 }) + C(cx + 12, 624, 5, { fill: '#FFFFFF' });
    }
  }
  return o;
}

// ================= neglect (rock bottom) =================
/** Open, grumpy mouth with yellow teeth and two missing. */
function badMouth(sk: readonly string[], d: string, bad: number): string {
  void d;
  const my = 208;
  let o = P(`M134 ${my - 4} Q150 ${my - 9} 166 ${my - 4} Q164 ${my + 12} 150 ${my + 14} Q136 ${my + 12} 134 ${my - 4} Z`, { fill: '#4A1E22' });
  o += P(`M140 ${my + 8} Q150 ${my + 13} 160 ${my + 8} Q150 ${my + 11} 140 ${my + 8} Z`, { fill: '#C2566A', opacity: '.85' });
  const yel = mix('#F4F1E6', '#D9B84A', bad);
  [137, 143.5, 150, 156.5].forEach((x, k) => {
    if (k === 1 || k === 3) return;
    o += R(x, my - 5, 6, 7, 1.5, { fill: yel });
  });
  o += P(`M133 ${my - 5} Q150 ${my - 11} 167 ${my - 5}`, { fill: 'none', stroke: mix(sk[2]!, '#6A3A3A', 0.4), stroke_width: 2.4, stroke_linecap: 'round' });
  return o;
}

function neglectFace(W: number, chinY: number, cw: number, sk: readonly string[], d: string, bad: number, nAcne?: number, nStubble?: number): string {
  const rnd = new PyRandom(7);
  let o = '';
  for (const sg of [-1, 1]) o += E(150 + sg * 26, 168, 14, 5, { fill: '#6E5A7E', opacity: fx(0.35 * bad, 2), filter: B(d + 'b2') });
  for (const _ of range(nAcne ?? pyRound(16 * bad))) {
    void _;
    const x = 150 + rnd.uniform(-W * 0.75, W * 0.75);
    const y = rnd.uniform(110, chinY - 18);
    if (Math.abs(x - 150) < 16 && y > 140 && y < 200) continue;
    const cx = pyRoundN(x, 1);
    const cy = pyRoundN(y, 1);
    const r = pyRoundN(rnd.uniform(1.8, 3.2), 1);
    o += C(cx, cy, r, { fill: '#D4504C', opacity: '.8' });
    o += C(pyRoundN(x - 0.6, 1), pyRoundN(y - 0.7, 1), 0.8, { fill: '#FFD9D2', opacity: '.8' });
  }
  for (const _ of range(nStubble ?? pyRound(90 * bad))) {
    void _;
    rnd.uniform(0, 3.14159); // a: drawn and unused in outfit.py, kept so the sequence matches
    rnd.uniform(0.55, 1); // rr: likewise
    const y = chinY - 30 + rnd.uniform(0, 24);
    const half = (cw + 6) * (1 - Math.max(0, y - (chinY - 18)) / 30);
    const x = 150 + rnd.uniform(-half, half);
    o += C(pyRoundN(x, 1), pyRoundN(y, 1), 0.9, { fill: '#4A3A2C', opacity: '.55' });
  }
  o += E(150 + W * 0.62, 118, 3, 4.5, { fill: '#BFE3F2', opacity: fx(0.8 * bad, 2) });
  if (bad > 0.6) {
    const k = (bad - 0.6) / 0.4;
    for (const [, ex] of [[-1, 124], [1, 176]] as const) {
      const lid = 144 + 4 * k;
      o += P(`M${ex - 16} 146 Q${ex} 132 ${ex + 16} 146 Q${ex + 8} ${lid + 1} ${ex} ${lid + 2} Q${ex - 8} ${lid + 1} ${ex - 16} 146 Z`, { fill: sk[1]! });
      o += P(`M${ex - 16} 146 Q${ex - 8} ${lid + 1} ${ex} ${lid + 2} Q${ex + 8} ${lid + 1} ${ex + 16} 146`, { fill: 'none', stroke: sk[3]!, stroke_width: 2.2, opacity: '.85' });
    }
    o += P(`M162 214 Q165 ${226 + 10 * k} 163 ${236 + 16 * k}`, { fill: 'none', stroke: '#CFE6F2', stroke_width: 3.2, stroke_linecap: 'round', opacity: '.85' });
    o += C(163, 238 + 16 * k, 3.2, { fill: '#CFE6F2', opacity: '.85' });
    for (const sg of [-1, 1]) {
      for (const j of range(9)) {
        const x = 150 + sg * (14 + j * 3.4);
        const a = fx(sg * rnd.uniform(1, 4), 1);
        const b = fx(-rnd.uniform(4, 8), 1);
        o += P(`M${fx(x, 1)} ${fx(126 + j * 0.2, 1)} l${a} ${b}`, { fill: 'none', stroke: '#2A1E14', stroke_width: 1.6, stroke_linecap: 'round', opacity: '.8' });
      }
    }
  }
  return o;
}

/** outfit.wild_sides: bald on top; the side hair grows out and UP in big messy tapered tufts, greying. */
function wildSidesO(W: number, hc: readonly string[], d: string, bad: number, f: boolean): string {
  void d;
  void f;
  const rnd = new PyRandom(11);
  const light = mix(hc[1]!, '#F2F2F4', 0.92 * bad);
  const mid = mix(hc[2]!, '#D6D6DA', 0.85 * bad);
  const dark = mix(hc[3]!, '#A8A8AE', 0.7 * bad);
  let o = '';
  for (const sg of [-1, 1]) {
    const bx = 150 + sg * (W - 6);
    const tufts: [number, number, number, number][] = [];
    for (const k of range(15)) {
      const ang = -1.75 + k * 0.1 + rnd.uniform(-0.1, 0.1);
      const ln = (26 + 70 * bad) * (1.1 - Math.abs(k - 5) / 16) + rnd.uniform(-8, 12);
      const y0 = 112 + k * 3.2 + rnd.uniform(-2, 2);
      tufts.push([ln, ang, y0, k]);
    }
    for (const [ln, ang, y0, k] of [...tufts].sort((a, b) => -a[0] - -b[0])) {
      const wdt = 6 + rnd.uniform(0, 4);
      const x1 = bx + sg * ln * Math.cos(ang);
      const y1 = y0 + ln * Math.sin(ang);
      const bend = rnd.uniform(-0.45, 0.45);
      const cx = bx + sg * ln * 0.55 * Math.cos(ang + bend);
      const cy = y0 + ln * 0.55 * Math.sin(ang + bend);
      const nx = wdt * Math.abs(Math.sin(ang));
      const ny = wdt * Math.abs(Math.cos(ang));
      const col = [light, mid, light, dark][k % 4]!;
      o += P(`M${fx(bx - nx * sg, 1)} ${fx(y0 - ny, 1)} Q${fx(cx - nx * sg * 0.4, 1)} ${fx(cy - ny * 0.4, 1)} ${fx(x1, 1)} ${fx(y1, 1)} Q${fx(cx + nx * sg * 0.4, 1)} ${fx(cy + ny * 0.4, 1)} ${fx(bx + nx * sg, 1)} ${fx(y0 + ny, 1)} Z`, { fill: col });
    }
  }
  return o;
}

function fliesAndSmell(bad: number, S: number, d: string, nFlies?: number, nSmell?: number): string {
  void d;
  let o = '';
  const flies: [number, number][] = [[58, 96], [246, 132], [40, 300], [262, 350], [86, 470], [230, 520], [120, 60], [196, 250], [20, 420], [280, 470]];
  for (const [x, y] of flies.slice(0, nFlies ?? pyRound(10 * bad))) {
    o += P(`M${x - 7} ${y - 5} Q${x - 3} ${y - 13} ${x} ${y - 3} Q${x + 3} ${y - 13} ${x + 7} ${y - 5}`, { fill: '#DCE6F0', opacity: '.85' });
    o += E(x, y, 4.5, 3.5, { fill: '#1C1C20' });
  }
  const smells: [number, number][] = [[150 - S - 40, 330], [150 + S + 36, 300], [150 + S + 30, 430]];
  for (const [x, y] of smells.slice(0, nSmell ?? pyRound(3 * bad))) o += smellLines(x, y, 50, 2.2, '.7');
  return o;
}


// ---------------- clash rules: these pairs can't be worn together; the builder greys out the second item ----------------
export const CLASH: readonly (readonly [string, string])[] = [
  ['Cap', 'Headphones'], ['Backwards cap', 'Headphones'], ['Bucket hat', 'Headphones'],
  ['Hijab', 'Headphones'], ['Turban', 'Headphones'], ['Hijab', 'Hoops'],
];
export function clashes(hat: string, acc: string): boolean {
  return CLASH.some(([h, a]) => h === hat && a === acc);
}

// ---------------- hats ----------------
/** The kippah shaped to sit on his hair (58 is the top of the hair here). */
function fittedKippah(): string {
  return P('M116 68 Q120 44 150 43 Q180 44 184 68 Q150 54 116 68 Z', { fill: '#2C3E6E' }) + P('M117 67 Q150 53 183 67', { fill: 'none', stroke: '#E0C25A', stroke_width: 2.4, stroke_linecap: 'round' });
}
function hatLayer(kind: string, W: number, d: string): string {
  if (premium.HATS.includes(kind)) return premium.hat(kind, W, d);
  const [L, Rr] = [150 - W, 150 + W];
  let o = '';
  if (kind === 'Hijab') return hijab(W, 15, 230, d)[1];
  if (kind === 'Turban' || kind === 'Kippah') return faith(kind, W, 13, 230, d);
  if (kind === 'Backwards cap' || kind === 'Cap') {
    const [col, dk] = kind === 'Backwards cap' ? ['#2A2B30', '#141417'] : ['#C8323C', '#8E1F27'];
    o += P(`M${L - 4} 116 Q${L - 6} 50 150 44 Q${Rr + 6} 50 ${Rr + 4} 116 Q150 100 ${L - 4} 116 Z`, { fill: col });
    o += E(130, 62, 18, 8, { fill: '#FFFFFF', opacity: '.18', filter: B(d + 'b2') });
    if (kind === 'Cap') {
      o += P(`M${L - 6} 112 Q150 96 ${Rr + 6} 112 Q${Rr + 14} 128 ${Rr} 128 Q150 116 ${L} 128 Q${L - 14} 128 ${L - 6} 112 Z`, { fill: dk });
      o += C(150, 46, 4, { fill: dk });
    } else {
      o += P('M130 112 Q150 92 170 112 L166 116 Q150 102 134 116 Z', { fill: '#E6E8EC' });
      o += P(`M${L - 4} 116 Q150 100 ${Rr + 4} 116`, { fill: 'none', stroke: dk, stroke_width: 5 });
    }
  } else if (kind === 'Beanie') {
    o += P(`M${L - 6} 118 Q${L - 8} 36 150 30 Q${Rr + 8} 36 ${Rr + 6} 118 Z`, { fill: '#E2B64A' });
    o += R(L - 8, 100, 2 * W + 16, 22, 8, { fill: '#C99A30' });
    for (const x of range(pyInt(L) - 4, pyInt(Rr) + 6, 7)) o += P(`M${x} 102 l0 18`, { fill: 'none', stroke: '#A87E22', stroke_width: 1.6 });
    o += E(130, 56, 16, 8, { fill: '#FFFFFF', opacity: '.2', filter: B(d + 'b2') });
  } else if (kind === 'Bucket hat') {
    o += P(`M${L - 2} 110 Q${L} 48 150 44 Q${Rr} 48 ${Rr + 2} 110 Z`, { fill: '#E8E1CF' });
    o += P(`M${L - 22} 128 Q150 98 ${Rr + 22} 128 L${Rr + 8} 108 Q150 92 ${L - 8} 108 Z`, { fill: '#D8CFB8' });
    o += P(`M${L - 2} 106 Q150 94 ${Rr + 2} 106`, { fill: 'none', stroke: '#BCB19A', stroke_width: 4 });
  } else if (kind === 'Headband') {
    o += P(`M${L - 2} 104 Q150 76 ${Rr + 2} 104 L${Rr + 2} 116 Q150 88 ${L - 2} 116 Z`, { fill: '#1E1E22' });
  } else if (kind === 'Durag') {
    o += P(`M${L - 4} 118 Q${L - 8} 52 150 46 Q${Rr + 8} 52 ${Rr + 4} 118 Q150 104 ${L - 4} 118 Z`, { fill: '#2C2C7A' });
    o += E(134, 66, 20, 10, { fill: '#FFFFFF', opacity: '.25', filter: B(d + 'b2') });
    o += P(`M${Rr} 110 Q${Rr + 30} 160 ${Rr + 18} 240 L${Rr + 6} 236 Q${Rr + 14} 170 ${Rr - 6} 118 Z`, { fill: '#24246A' });
    o += P('M150 50 L150 104', { fill: 'none', stroke: '#1E1E5C', stroke_width: 2.4 });
  }
  return o;
}

// ---------------- accessories ----------------
function accLayer(kind: string, W: number, S: number, d: string): string {
  void d;
  if (premium.ACCS.includes(kind)) return premium.acc(kind, W, S, d);
  let o = '';
  if (kind === 'Glasses' || kind === 'Sunglasses') {
    const fill = kind === 'Glasses' ? 'none' : '#1A1A1E';
    const op = kind === 'Glasses' ? '1' : '.92';
    for (const cx of [124, 176]) {
      o += R(cx - 21, 138, 42, 30, 9, { fill, stroke: '#1E1E22', stroke_width: 3.4, opacity: op });
      if (kind === 'Sunglasses') o += P(`M${cx - 14} 146 l10 -4`, { fill: 'none', stroke: '#FFFFFF', stroke_width: 2.4, opacity: '.5' });
    }
    o += P('M145 150 Q150 146 155 150', { fill: 'none', stroke: '#1E1E22', stroke_width: 3 });
    o += P(`M103 148 L${150 - W} 146 M197 148 L${150 + W} 146`, { fill: 'none', stroke: '#1E1E22', stroke_width: 3 });
  } else if (kind === 'Headphones') {
    o += P(`M${150 - W - 6} 150 Q${150 - W - 12} 32 150 30 Q${150 + W + 12} 32 ${150 + W + 6} 150`, { fill: 'none', stroke: '#E8E8EC', stroke_width: 9 });
    for (const sg of [-1, 1]) o += R(150 + sg * (W + 4) - 13, 128, 26, 46, 12, { fill: '#F4F4F6', stroke: '#C9CCD2', stroke_width: 2 });
  } else if (kind === 'Gold chain') {
    o += P('M122 262 Q150 300 178 262', { fill: 'none', stroke: '#E7C04E', stroke_width: 5, stroke_dasharray: '5 2' });
    o += P('M126 266 Q150 296 174 266', { fill: 'none', stroke: '#C99A30', stroke_width: 1.4 });
  } else if (kind === 'Hoops') {
    for (const sg of [-1, 1]) o += C(150 + sg * (W + 2), 182, 10, { fill: 'none', stroke: '#E7C04E', stroke_width: 3 });
  } else if (kind === 'Watch') {
    o += R(150 - S - 20, 384, 24, 14, 4, { fill: '#1E1E22' }) + R(150 - S - 15, 386, 14, 10, 3, { fill: '#6FA8D6' });
  }
  return o;
}
