/**
 * His raised arms (owner, 23 Dec: "the open arm movement is so unnatural"). The Python engine turns pieces cut out of
 * the hanging arm, which gives sharp elbows, no shoulder and tiny hands. Here a moved arm is drawn as one smooth limb
 * from the shoulder to the hand, wearing the same sleeve. Off for the reference drawings (`asDrawn`).
 */
import { fx } from './py';
import { C, E, P, R } from './svg';

type Pt = [number, number];
/** Degrees from hanging straight down, outwards and up: 90 is sideways, 180 is up. */
export interface ArmPose {
  upper: number;
  fore: number;
  /** The dance (M6d) adds a thumb out of a fist, a pointing finger and a finger gun (a pointing finger with the thumb up). */
  hand: 'open' | 'fist' | 'thumb' | 'point' | 'gun';
  /** The forearm as it is seen, 0 to 1: shorter while it points towards us (halfway up a curl). */
  seen?: number;
  /** Which side of the hand the thumb sticks out of, seen along the forearm: 1 or -1 (thumb and gun only). */
  thumb?: 1 | -1;
  /** A hand nearer to us is drawn bigger (1 is its own size). */
  near?: number;
}
export interface FittedPose {
  L?: ArmPose;
  R?: ArmPose;
  prop?: 'dumbbells' | 'binbag';
}
export const FITTED_POSES: Record<'celebrate' | 'gym' | 'rinse' | 'tidy' | 'wave', FittedPose> = {
  celebrate: { L: { upper: 138, fore: 152, hand: 'open' }, R: { upper: 142, fore: 156, hand: 'open' } },
  gym: { L: { upper: 26, fore: 172, hand: 'fist' }, R: { upper: 26, fore: 172, hand: 'fist' }, prop: 'dumbbells' },
  rinse: { L: { upper: 108, fore: 205, hand: 'open' }, R: { upper: 108, fore: 205, hand: 'open' } },
  tidy: { R: { upper: 20, fore: 8, hand: 'fist' }, prop: 'binbag' },
  wave: { R: { upper: 62, fore: 160, hand: 'open' } },
};

let POSED: FittedPose = {};
/** Set by outfit.dress before the top is drawn: the tops leave the sleeve of a moved arm to this file. */
export function setPosed(p: FittedPose, at = 1): void {
  // An elbow only bends one way: the forearm is never further out than the upper arm (`fore` >= `upper`), also on the way.
  const part = (a?: ArmPose): ArmPose | undefined => a && { ...a, upper: 3 + (a.upper - 3) * at, fore: 3 + (a.fore - 3) * at + 14 * Math.sin(Math.PI * Math.min(1, at)), ...(p.prop === 'dumbbells' ? { seen: 1 - 0.62 * Math.sin(Math.PI * Math.min(1, at)) } : {}) };
  POSED = at === 1 ? p : { ...p, L: part(p.L), R: part(p.R) };
}
/** Is this arm (-1 is the viewer's left) hanging at rest? */
export const rests = (sg: number): boolean => !(sg < 0 ? POSED.L : POSED.R);

interface Limb {
  pts: Pt[];
  /** distance from the shoulder at each point, 0 to 1 */
  at: number[];
  total: number;
  aw: number;
  sg: number;
  wrist: Pt;
  fore: number;
}
const UPPER = 62;
const FORE = 58;

function limb(a: ArmPose, sg: number, S: number, aw: number): Limb {
  const dir = (deg: number): Pt => [sg * Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
  const lift = Math.max(0, a.upper - 60) / 12; // the shoulder rises with the arm
  const A: Pt = [150 + sg * (S - 1 + aw * 0.1), 280 - lift];
  const [u, f] = [dir(a.upper), dir(a.fore)];
  const el: Pt = [A[0] + u[0] * UPPER, A[1] + u[1] * UPPER];
  const len = FORE * (a.seen ?? 1);
  const w: Pt = [el[0] + f[0] * len, el[1] + f[1] * len];
  const k = Math.min(len * 0.6, Math.abs(a.fore - a.upper) > 100 ? 14 : 20); // a soft bend; a tight one when the arm is folded
  const [p, q]: [Pt, Pt] = [[el[0] - u[0] * k, el[1] - u[1] * k], [el[0] + f[0] * k, el[1] + f[1] * k]];
  const pts: Pt[] = [];
  for (let i = 0; i < 8; i++) pts.push([A[0] + ((p[0] - A[0]) * i) / 8, A[1] + ((p[1] - A[1]) * i) / 8]);
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    pts.push([(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * el[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * el[1] + t * t * q[1]]);
  }
  for (let i = 0; i <= 8; i++) pts.push([q[0] + ((w[0] - q[0]) * i) / 8, q[1] + ((w[1] - q[1]) * i) / 8]);
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const total = at[at.length - 1]!;
  return { pts, at: at.map((x) => x / total), total, aw, sg, wrist: w, fore: a.fore };
}

/** Half the arm's width, from the shoulder (0) to the wrist (1). */
const half = (aw: number, t: number): number => {
  const stops: Pt[] = [[0, 0.68], [0.25, 0.62], [0.5, 0.54], [0.66, 0.55], [1, 0.4]];
  for (let i = 1; i < stops.length; i++) {
    const [[t0, r0], [t1, r1]] = [stops[i - 1]!, stops[i]!];
    if (t <= t1) return aw * (r0 + ((r1 - r0) * (t - t0)) / (t1 - t0)) + 0.8;
  }
  return aw * 0.4;
};

/** The place on the arm at `t`, `off` half-widths to one side (+1 is the outer/upper edge), and the way it runs. */
function spot(l: Limb, t: number, off: number, extra = 0): { p: Pt; ang: number } {
  let i = 1;
  while (i < l.at.length - 1 && l.at[i]! < t) i++;
  const [a, b] = [l.pts[i - 1]!, l.pts[i]!];
  const s = Math.max(0, Math.min(1, (t - l.at[i - 1]!) / (l.at[i]! - l.at[i - 1]!)));
  const [x, y] = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
  // The direction is averaged over the neighbours, so the edges stay smooth round the elbow.
  const [n0, n1] = [l.pts[Math.max(0, i - 2)]!, l.pts[Math.min(l.pts.length - 1, i + 1)]!];
  const len = Math.hypot(n1[0] - n0[0], n1[1] - n0[1]);
  const [dx, dy] = [(n1[0] - n0[0]) / len, (n1[1] - n0[1]) / len];
  const r = (half(l.aw, t) + extra) * off;
  return { p: [x + l.sg * dy * r, y - l.sg * dx * r], ang: (Math.atan2(dy, dx) * 180) / Math.PI };
}
const f1 = (p: Pt): string => `${fx(p[0], 1)} ${fx(p[1], 1)}`;

/** The outline of the arm between two places, wider by `e0` at the start and `e1` at the end. */
function outline(l: Limb, t0: number, t1: number, e0: number, e1: number, from = -1, to = 1): string {
  const n = Math.max(3, Math.round((t1 - t0) * 26));
  const a: string[] = [];
  const b: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    const e = e0 + ((e1 - e0) * i) / n;
    a.push(f1(spot(l, t, to, e).p));
    b.unshift(f1(spot(l, t, from, e).p));
  }
  const r = fx(half(l.aw, t0) + e0, 1);
  const cap = t0 === 0 && from === -1 && to === 1 ? ` A${r} ${r} 0 0 ${l.sg > 0 ? 1 : 0} ${a[0]}` : '';
  return `M${a.join(' L')} L${b.join(' L')}${cap} Z`;
}
const along = (l: Limb, t0: number, t1: number, off: number, extra: number): string =>
  'M' + Array.from({ length: 19 }, (_, i) => f1(spot(l, t0 + ((t1 - t0) * i) / 18, off, extra).p)).join(' L');
const across = (l: Limb, t: number, extra: number, w = 0.92): string => `M${f1(spot(l, t, w, extra).p)} L${f1(spot(l, t, -w, extra).p)}`;

const url = (id: string): string => `url(#${id})`;
type Sleeve = { long: boolean; fill: string; cuff?: string; more?: (l: Limb) => string };
const stripe = (l: Limb, off: number, t0 = 0.02, t1 = 0.94, stroke = '#FFFFFF', w = 3): string => P(along(l, t0, t1, off, 3), { fill: 'none', stroke, stroke_width: w });
/** Every top's sleeve, in the colours the top itself uses, so a dyed top gets dyed sleeves. */
const SLEEVES: Record<string, Sleeve> = {
  'White tee': { long: false, fill: 't' },
  'Graphic tee': { long: false, fill: 't' },
  'Crop top': { long: false, fill: '#F2A6B8' },
  'Puffer vest': { long: false, fill: 't' },
  'Football shirt': { long: false, fill: 'pr', cuff: '#1E1E22' },
  'Basketball jersey': { long: false, fill: 'pt' },
  Hoodie: { long: true, fill: 'h', cuff: '#6E737C' },
  'Zip hoodie': { long: true, fill: 'h', cuff: '#283252' },
  'Knit sweater': { long: true, fill: 'k', cuff: '#62202C' },
  'Open shirt': { long: true, fill: 'sh', cuff: '#C9CDD4' },
  'Denim jacket': { long: true, fill: 'dj', cuff: '#3E6496' },
  'Varsity jacket': { long: true, fill: 'vs', cuff: '#264D38' },
  'Puffer jacket': {
    long: true,
    fill: 'v',
    cuff: '#16161A',
    more: (l) => [0.18, 0.36, 0.54, 0.72].map((t) => P(across(l, t, 3), { fill: 'none', stroke: '#55575F', stroke_width: 2 })).join(''),
  },
  'Satin bomber jacket': {
    long: true,
    fill: 'pb',
    cuff: '#0E2A21',
    more: (l) => (l.sg < 0 ? P(outline(l, 0.16, 0.36, -2, -2, -0.55, 0.75), { fill: '#FF7A2F' }) + P(along(l, 0.255, 0.265, 0, 0).replace(/^.*$/, across(l, 0.26, -3, 0.6)), { fill: 'none', stroke: '#FFFFFF', stroke_width: 1.6 }) : stripe(l, 0.45, 0.06, 0.86, '#FF7A2F')),
  },
  'Leather biker jacket': { long: true, fill: 'pl', cuff: '#0C0C0F', more: (l) => P(across(l, 0.84, 3), { fill: 'none', stroke: '#C9CDD4', stroke_width: 2.2 }) },
  'Retro tracksuit jacket': { long: true, fill: 'pj', cuff: '#FFFFFF', more: (l) => stripe(l, 0.1) + stripe(l, 0.6) },
  'Shearling coat': {
    long: true,
    fill: 'pc',
    more: (l) => [-1, -0.5, 0, 0.5, 1].map((o, i) => C(...(spot(l, 0.95 + (i % 2) * 0.02, o, 3).p.map((v) => Math.round(v * 10) / 10) as Pt), 6, { fill: '#F7F1E6' })).join(''),
  },
};

/** The sleeves of the moved arms, dyed together with the top. */
export function sleeve(top: string, sg: number, S: number, aw: number, d: string): string {
  const s = SLEEVES[top];
  const a = sg < 0 ? POSED.L : POSED.R;
  if (!s || !a) return '';
  const l = limb(a, sg, S, aw);
  const fill = s.fill.startsWith('#') ? s.fill : url(`${d}sv${sg < 0 ? 'L' : 'R'}`);
  if (!s.long) return P(outline(l, 0, 0.3, 2.5, 5), { fill }) + (s.cuff ? P(outline(l, 0.25, 0.3, 4.3, 5.2), { fill: s.cuff }) : '');
  // Sleeves of another colour are sewn on at the edge of the body; the others run on into it.
  return P(outline(l, top === 'Varsity jacket' ? 0.03 : 0, 0.95, 3, 3.2), { fill }) + (s.more?.(l) ?? '') + (s.cuff ? P(outline(l, 0.9, 0.98, 3.8, 3.6), { fill: s.cuff }) : '');
}

/** Tops with an open front: the sleeve joins a half of the jacket, not the whole body. */
const HALVES = ['Zip hoodie', 'Puffer jacket', 'Open shirt', 'Denim jacket', 'Varsity jacket', 'Satin bomber jacket', 'Leather biker jacket', 'Retro tracksuit jacket'];
/**
 * The top's own shading carried on into the sleeve: the same gradient, laid over the body and not stretched over the
 * arm, so there is no seam at the shoulder. `defs` is the top's, already dyed.
 */
export function sleeveDefs(top: string, defs: string, S: number, d: string): string {
  const s = SLEEVES[top];
  if (!s || s.fill.startsWith('#')) return '';
  const m = new RegExp(`<linearGradient id="${d}${s.fill}"[^>]*>([\\s\\S]*?)</linearGradient>`).exec(defs);
  if (!m) return '';
  let o = '';
  for (const sg of [-1, 1]) {
    if (rests(sg)) continue;
    const half = HALVES.includes(top);
    const x = half ? (sg < 0 ? 150 - S - 5 : 160) : 150 - S - 3;
    const w = half ? S - 5 : 2 * S + 6;
    o += `<linearGradient id="${d}sv${sg < 0 ? 'L' : 'R'}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="1" gradientTransform="matrix(${fx(w, 1)} 0 0 156 ${fx(x, 1)} 250)">${m[1]}</linearGradient>`;
  }
  return o;
}

function hand(l: Limb, kind: ArmPose['hand'], sk: readonly string[], thumb: number = -l.sg, near = 1): string {
  const k = (0.86 + (l.aw - 15) * 0.012) * near;
  const turn = l.sg * (180 - l.fore);
  let o = '';
  if (kind === 'open') {
    // Palm to us, thumb towards his head, fingers a little apart.
    const finger = (x: number, a: number, len: number): string => P(`M${x} -14 L${fx(x + Math.sin((a * Math.PI) / 180) * len, 1)} ${fx(-14 - Math.cos((a * Math.PI) / 180) * len, 1)}`, { fill: 'none', stroke: sk[1]!, stroke_width: 5.4, stroke_linecap: 'round' });
    o += finger(-6.6, -15, 11) + finger(-2.2, -5, 14) + finger(2.4, 5, 13.5) + finger(6.8, 16, 10.5);
    o += P(`M${-l.sg * 6} -5 Q${-l.sg * 12} -8 ${-l.sg * 14.5} -15`, { fill: 'none', stroke: sk[1]!, stroke_width: 6, stroke_linecap: 'round' });
    o += P('M-7 3 Q-10.5 -8 -9.2 -15 Q0 -20 9.4 -15 Q10.5 -8 7 3 Z', { fill: sk[1]! });
    o += P(`M${-l.sg * 5} -5 Q${-l.sg * 1} -9 ${-l.sg * 2} -14 M-5 -13 Q1 -10 7 -13`, { fill: 'none', stroke: sk[2]!, stroke_width: 1.5, stroke_linecap: 'round', opacity: '.8' });
  } else if (kind === 'fist') {
    o += E(0, -7, 10, 10.5, { fill: sk[1]! });
    o += P('M-6 -13 L-6 -6 M-1.6 -14.5 L-1.6 -6 M3 -14 L3 -6', { fill: 'none', stroke: sk[2]!, stroke_width: 1.5, stroke_linecap: 'round' });
    o += P(`M${l.sg * 7} -9 Q${l.sg * 2} -2 ${-l.sg * 5} -3`, { fill: 'none', stroke: sk[2]!, stroke_width: 2.2, stroke_linecap: 'round' });
  } else {
    // The dance's hands (M6d): a fist with the thumb out to one side, the first finger out along the arm, or both.
    // They have a thin dark edge, so they still read in front of his face.
    const t = thumb;
    const dark = sk[3] ?? sk[2]!;
    const edge = (d: string, w: number): string => P(d, { fill: 'none', stroke: dark, stroke_width: w + 2, stroke_linecap: 'round', opacity: '.75' }) + P(d, { fill: 'none', stroke: sk[1]!, stroke_width: w, stroke_linecap: 'round' });
    const finger = `M${fx(t * 2.6, 1)} -12 L${fx(t * 2.6, 1)} -30`;
    if (kind !== 'thumb') o += edge(finger, 6.4);
    if (kind !== 'point') o += edge(kind === 'gun' ? `M${t * 5} -6 Q${t * 10} -9 ${t * 10.5} -20` : `M${t * 5} -7 Q${t * 12} -10 ${t * 18} -14`, 7.4);
    o += E(0, -7, 10, 10.5, { fill: sk[1]!, stroke: dark, stroke_width: 1.1, stroke_opacity: '.75' });
    if (kind !== 'thumb') o += P(`M${fx(t * 2.6, 1)} -11 L${fx(t * 2.6, 1)} -22`, { fill: 'none', stroke: sk[1]!, stroke_width: 6.4, stroke_linecap: 'round' });
    if (kind !== 'point') o += P(`M${t * 4} -6.5 L${t * 7} -8`, { fill: 'none', stroke: sk[1]!, stroke_width: 7.4, stroke_linecap: 'round' });
    // The knuckles of the fingers that stay curled.
    const curled = kind === 'thumb' ? [2.4, -2, -6.2] : [-2, -6.2];
    o += P(curled.map((x) => `M${fx(t * x, 1)} -13.5 L${fx(t * x, 1)} -6`).join(' '), { fill: 'none', stroke: sk[2]!, stroke_width: 1.5, stroke_linecap: 'round' });
  }
  return `<g transform="translate(${f1(l.wrist)}) rotate(${fx(turn, 1)}) scale(${fx(k * 1.08, 2)})">${o}</g>`;
}

function prop(kind: FittedPose['prop'], l: Limb): string {
  const [hx, hy] = [l.wrist[0] + l.sg * Math.sin((l.fore * Math.PI) / 180) * 7, l.wrist[1] + Math.cos((l.fore * Math.PI) / 180) * 7];
  const at = (s: string): string => `<g transform="translate(${fx(hx, 1)} ${fx(hy, 1)})">${s}</g>`;
  if (kind === 'dumbbells') {
    let o = R(-22, -4, 44, 8, 3, { fill: '#5C6068' });
    for (const x of [-30, 19]) o += R(x, -13, 11, 26, 3, { fill: '#2E3138' }) + R(x + 2, -11, 3, 22, 1.5, { fill: '#5C6068' });
    return at(o);
  }
  if (kind === 'binbag') {
    return at(P('M-5 2 Q-30 20 -34 62 Q-30 98 0 102 Q30 98 34 62 Q30 20 5 2 Z', { fill: '#2B2D33' }) + P('M-14 34 Q-20 56 -14 78 M8 26 Q18 46 16 66', { fill: 'none', stroke: '#4A4D55', stroke_width: 3, stroke_linecap: 'round' }) + P('M-7 -1 L-11 -11 M7 -1 L11 -11', { fill: 'none', stroke: '#2B2D33', stroke_width: 5, stroke_linecap: 'round' }));
  }
  return '';
}

/**
 * Both moved arms, on top of everything. `sleeves` and `watch` are already in their colours: [left, right] and the
 * watch's own drawing. 
 */
export function raisedArms(S: number, aw: number, d: string, sk: readonly string[], sleeves: [string, string], watchDyed: string | null): string {
  let o = '';
  for (const [i, sg] of [[0, -1], [1, 1]] as const) {
    const a = sg < 0 ? POSED.L : POSED.R;
    if (!a) continue;
    const l = limb(a, sg, S, aw);
    const from = sleeves[i] ? 0.12 : 0; // the sleeve covers his shoulder
    o += P(outline(l, from, 1, 0, 0), { fill: sk[1]! });
    o += P(outline(l, from, 1, 0, 0, -1, -0.35), { fill: sk[2]!, opacity: '.45' });
    if (POSED.prop) o += prop(POSED.prop, l);
    o += hand(l, a.hand, sk, a.thumb, a.near);
    o += sleeves[i];
    if (sg < 0 && watchDyed) {
      const w = spot(l, 0.93, 0);
      o += `<g transform="translate(${f1(w.p)}) rotate(${fx(w.ang - 90, 1)}) translate(${fx(-(150 - S - 8), 1)} -391)">${watchDyed}</g>`;
    }
  }
  return o;
}
