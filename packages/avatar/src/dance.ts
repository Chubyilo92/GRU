/**
 * Sam's dance moves (M6d; owner, 29 Dec: "copy a good hip hop dancer... not robotic dancing", one move after each
 * completed job). Four moves from the owner's video, about 128 beats a minute (docs/build/M6d-dance.md):
 *
 *   pump     bounce and fist pump: fists pump in turn, hands open wide on the accents
 *   point    low lean and point: heavy rocking side to side, hands low, then one arm thrown out, pointing
 *   hitch    hitchhiker: thumbs over one shoulder then the other with small side steps, then both thumbs tap the chest
 *   freeze   finish: a quick drop, then both hands snap up into finger guns across the eyes and hold
 *
 * His legs stay straight (owner, 29 Dec): the bounce is a dip of the whole body from the feet. Like every other
 * movement of his (samLive.tsx), a move is a few whole pictures of him (his arms in set places and the two steps
 * between each) swapped on the beat, and the picture itself moved: dipped, leaned and shifted, the feet staying
 * on the floor. `danceAt` is the one place that says where he is at any moment; the films and the phone both ask it.
 */
import type { ArmPose } from './engine/arms';
import type { DanceArms, Mood } from './sam';

export const DANCE_MOVES = ['pump', 'point', 'hitch', 'freeze'] as const;
export type DanceMove = (typeof DANCE_MOVES)[number];

/** One beat, in milliseconds (128 beats a minute). */
export const BEAT_MS = 60000 / 128;
/** A picture of his arms stays this long before the next one. */
export const ARM_FRAME_MS = 45;

type Hand = ArmPose['hand'];
const arm = (upper: number, fore: number, hand: Hand = 'fist', more: Partial<ArmPose> = {}): ArmPose => ({ upper, fore, hand, ...(hand === 'fist' || hand === 'open' ? {} : { near: 1.25 }), ...more });
/** Hanging at his sides (the engines' own resting arms are drawn when a move has not started or is over). */
const REST: Required<DanceArms> = { L: arm(3, 3), R: arm(3, 3) };
const mirror = (p: Required<DanceArms>): Required<DanceArms> => ({ L: { ...p.R, ...(p.R.thumb ? { thumb: -p.R.thumb as 1 | -1 } : {}) }, R: { ...p.L, ...(p.L.thumb ? { thumb: -p.L.thumb as 1 | -1 } : {}) } });

/** Where his arms can be. R is the arm on our right. `parts` is for day 7 on, where his head sits higher. */
function keys(parts: boolean): Record<string, Required<DanceArms>> {
  const pumpR = { L: arm(30, 112), R: arm(52, 182) };
  const lowR = { L: arm(8, 16), R: arm(24, 40) };
  const hitchR = { L: arm(50, 236, 'thumb', { thumb: 1 }), R: arm(76, 190, 'thumb', { thumb: 1 }) };
  const hitchRin = { L: arm(44, 226, 'thumb', { thumb: 1 }), R: arm(58, 204, 'thumb', { thumb: 1 }) };
  // Day 7 on his face is narrow: the hands sit at his cheeks, a little towards us, the fingers up to the corners of his eyes.
  const guns = parts ? { L: arm(140, 215, 'gun', { thumb: -1, seen: 0.6 }), R: arm(140, 215, 'gun', { thumb: 1, seen: 0.6 }) } : { L: arm(120, 245, 'gun', { thumb: -1 }), R: arm(120, 245, 'gun', { thumb: 1 }) };
  return {
    rest: REST,
    pumpR,
    pumpL: mirror(pumpR),
    // Days 0 to 6 he is wide: his arms stay nearer, inside his picture.
    open: parts ? { L: arm(84, 152, 'open'), R: arm(84, 152, 'open') } : { L: arm(66, 166, 'open'), R: arm(66, 166, 'open') },
    lowR,
    lowL: mirror(lowR),
    wind: { L: arm(20, 34), R: arm(34, 176) },
    point: { L: arm(14, 26), R: parts ? arm(58, 98, 'point', { thumb: -1, seen: 0.55, near: 1.5 }) : arm(30, 98, 'point', { thumb: -1, seen: 0.5, near: 1.4 }) },
    hitchR,
    hitchRin,
    hitchL: mirror(hitchR),
    hitchLin: mirror(hitchRin),
    chestOut: { L: arm(74, 196, 'thumb', { thumb: 1 }), R: arm(74, 196, 'thumb', { thumb: -1 }) },
    chestIn: { L: arm(52, 218, 'thumb', { thumb: 1 }), R: arm(52, 218, 'thumb', { thumb: -1 }) },
    drop: { L: arm(18, 62), R: arm(18, 62) },
    guns,
  };
}

/** Each move: how many beats it lasts, and where his arms are from which beat on (they get there ON the beat). */
const SCORE: Record<DanceMove, { beats: number; arms: [number, string][]; mood: Mood }> = {
  pump: { beats: 8, mood: 'happy', arms: [[0, 'pumpR'], [1, 'pumpL'], [2, 'pumpR'], [3, 'open'], [4, 'pumpL'], [5, 'pumpR'], [6, 'pumpL'], [7, 'open'], [8, 'rest']] },
  point: { beats: 8, mood: 'happy', arms: [[0, 'lowR'], [2, 'lowL'], [4, 'lowR'], [6, 'wind'], [7, 'point'], [8.6, 'rest']] },
  hitch: { beats: 8, mood: 'happy', arms: [[0, 'hitchR'], [0.5, 'hitchRin'], [1, 'hitchR'], [1.5, 'hitchRin'], [2, 'hitchL'], [2.5, 'hitchLin'], [3, 'hitchL'], [3.5, 'hitchLin'], [4, 'hitchR'], [4.5, 'hitchRin'], [5, 'hitchL'], [5.5, 'chestOut'], [6, 'chestIn'], [6.5, 'chestOut'], [7, 'chestIn'], [8, 'rest']] },
  freeze: { beats: 4, mood: 'happy', arms: [[0, 'drop'], [1, 'guns'], [4, 'rest']] },
};

/** How long a move plays, with the moment his arms come down again. */
export const danceMs = (move: DanceMove): number => Math.round((SCORE[move].arms[SCORE[move].arms.length - 1]![0] + 0.2) * BEAT_MS);

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const between = (a: ArmPose, b: ArmPose, t: number): ArmPose => {
  const to = t >= 0.5 ? b : a;
  const upper = Math.round(mix(a.upper, b.upper, t));
  return {
    upper,
    // An elbow only bends one way, also on the way (fit.test.ts).
    fore: Math.max(upper, Math.round(mix(a.fore, b.fore, t))),
    hand: to.hand,
    ...(to.thumb ? { thumb: to.thumb } : {}),
    ...(a.seen !== undefined || b.seen !== undefined ? { seen: Math.round(mix(a.seen ?? 1, b.seen ?? 1, t) * 100) / 100 } : {}),
    ...(a.near !== undefined || b.near !== undefined ? { near: Math.round(mix(a.near ?? 1, b.near ?? 1, t) * 100) / 100 } : {}),
  };
};
/** The two pictures on the way from one place to the next: most of the way there first, as a quick arm goes. */
const STEPS = [0.45, 0.82];

/** His arms at `ms` into a move; undefined while they hang (before the move, and once it is over). */
export function danceArms(move: DanceMove, ms: number, parts: boolean): DanceArms | undefined {
  const K = keys(parts);
  const score = SCORE[move].arms;
  // The pictures change every ARM_FRAME_MS; a place is reached on its beat, the two steps come just before it.
  const frame = Math.floor(ms / ARM_FRAME_MS);
  let now = 'rest';
  let next: string | undefined;
  let left = 0;
  for (let i = 0; i < score.length; i++) {
    const at = Math.round((score[i]![0] * BEAT_MS) / ARM_FRAME_MS);
    if (frame >= at) now = score[i]![1];
    else {
      next = score[i]![1];
      left = at - frame;
      break;
    }
  }
  // Before the first beat he is already on his way: the move starts with the two steps up.
  if (frame < 0) return undefined;
  // A small jab (the hitchhiker's thumbs, the taps on his chest) is one quick move: no pictures on the way.
  const far = (a: Required<DanceArms>, b: Required<DanceArms>): boolean => Math.max(Math.abs(a.L.upper - b.L.upper), Math.abs(a.L.fore - b.L.fore), Math.abs(a.R.upper - b.R.upper), Math.abs(a.R.fore - b.R.fore)) > 30;
  if (next && left <= STEPS.length && next !== now && far(K[now]!, K[next]!)) {
    const t = STEPS[STEPS.length - left]!;
    return { L: between(K[now]!.L, K[next]!.L, t), R: between(K[now]!.R, K[next]!.R, t) };
  }
  return now === 'rest' ? undefined : K[now];
}

/** Every different picture of his arms a move shows, so the phone can paint them ahead. */
export function dancePictures(move: DanceMove, parts: boolean): DanceArms[] {
  const seen = new Map<string, DanceArms>();
  for (let ms = 0; ms <= danceMs(move); ms += ARM_FRAME_MS) {
    const a = danceArms(move, ms, parts);
    if (a) seen.set(JSON.stringify(a), a);
  }
  return [...seen.values()];
}

/** How the whole picture of him is moved, in the 640-high frame, about the middle of his feet. */
export interface DanceBody {
  /** sideways and up (minus is up), in frame units */
  x: number;
  y: number;
  /** wider and taller: 1 is as drawn */
  sx: number;
  sy: number;
  /** leaning, in degrees (plus leans to our right) */
  rot: number;
}

const TAU = Math.PI * 2;
/** The bounce: down ON the beat, quickly, and up again more slowly. 0 standing, 1 lowest. */
const dip = (beat: number): number => {
  const p = (((beat % 1) + 1) % 1); // 0 on the beat
  const fall = 0.16; // he is already going down just before the beat
  const q = (p + fall) % 1;
  return q < fall * 2 ? Math.sin((q / (fall * 2)) * Math.PI) ** 1.2 : 0;
};
/** Smoothly from 0 to 1 between two beats, easing out with a small overshoot (a hit, then a settle). */
const hit = (beat: number, from: number, to: number): number => {
  const t = Math.max(0, Math.min(1, (beat - from) / (to - from)));
  const s = 1.55;
  const u = t - 1;
  return u * u * ((s + 1) * u + s) + 1;
};
const ease = (beat: number, from: number, to: number): number => {
  const t = Math.max(0, Math.min(1, (beat - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Where the whole of him is at `ms` into a move. Standing as drawn before it and after it. */
export function danceBody(move: DanceMove, ms: number): DanceBody {
  const b = ms / BEAT_MS;
  const total = danceMs(move) / BEAT_MS;
  const still: DanceBody = { x: 0, y: 0, sx: 1, sy: 1, rot: 0 };
  if (b <= -0.3 || b >= total + 0.3) return still;
  // He comes into the move and out of it smoothly.
  const on = ease(b, -0.3, 0.15) * (1 - ease(b, total - 0.35, total + 0.1));
  let d: number;
  let x = 0;
  let y = 0;
  let rot: number;
  let grow = 0;
  if (move === 'pump') {
    // A springy dip on every beat; he sways to the side of the fist that is up, a touch late (the body follows the arm).
    d = dip(b) * 0.9;
    rot = 3.2 * Math.sin((b - 0.12) * Math.PI + Math.PI / 2);
    x = 5 * Math.sin((b - 0.2) * Math.PI + Math.PI / 2);
    // The accents (beats 3 and 7): hands fly open, he pops up off the floor for a moment.
    for (const acc of [3, 7]) {
      const p = (b - acc) / 0.55;
      if (p > 0 && p < 1) {
        y -= 15 * Math.sin(p * Math.PI);
        grow += 0.03 * Math.sin(p * Math.PI);
        d *= 0.3;
      }
    }
  } else if (move === 'point') {
    // Low and heavy: he stays down and rocks slowly from side to side, two beats each way...
    const low = 1 - hit(b, 6.55, 7.05);
    d = (0.55 + 0.4 * dip(b)) * low + 0.25 * dip(b) * (1 - low);
    const rock = Math.sin((b - 0.15) * (Math.PI / 2) + Math.PI / 2);
    rot = 6 * rock * low;
    x = 9 * rock * low;
    // ...leans away to wind up (beat 6), then throws his arm out: up, forward and towards us.
    rot += -5 * ease(b, 5.8, 6.5) * (1 - hit(b, 6.6, 7.05)) + 4.5 * hit(b, 6.6, 7.05);
    x += 6 * hit(b, 6.6, 7.05);
    grow = 0.055 * hit(b, 6.6, 7.05);
  } else if (move === 'hitch') {
    // Upright, a light bounce, a small step to the side his thumbs point to; the thumbs jab on every beat.
    d = dip(b) * 0.55;
    const side = b < 2 ? 1 : b < 4 ? -1 : b < 5 ? 1 : b < 5.6 ? -1 : 0;
    const from = b < 2 ? 0 : b < 4 ? 2 : b < 5 ? 4 : b < 5.6 ? 5 : 5.6;
    const prev = from === 0 ? 0 : from === 2 ? 1 : from === 4 ? -1 : from === 5 ? 1 : -1;
    const go = hit(b, from - 0.2, from + 0.25);
    const s = prev + (side - prev) * go;
    x = 12 * s;
    rot = 3.5 * s;
    // The little step itself: his feet leave the floor for a moment as he changes side.
    const p = (b - (from - 0.2)) / 0.45;
    if (from > 0 && p > 0 && p < 1) y -= 7 * Math.sin(p * Math.PI);
    // The chest taps: a small proud lift on each.
    if (b >= 5.8) grow = 0.02 * dip(b + 0.5);
  } else {
    // The finish: a quick drop, then he snaps up tall and freezes. Nothing moves while he holds it.
    const drop = ease(b, -0.1, 0.55) * (1 - hit(b, 0.72, 1.0));
    d = 0.95 * drop;
    grow = 0.035 * hit(b, 0.72, 1.0);
    // The hit rings for a moment, then he is perfectly still.
    const ring = Math.max(0, b - 1);
    rot = 1.4 * Math.exp(-ring * 5) * Math.sin(ring * TAU * 2.2) * (b >= 1 ? 1 : 0);
  }
  d *= on;
  const sy = (1 - 0.075 * d) * (1 + grow * on);
  const sx = (1 + 0.03 * d) * (1 + grow * on);
  return { x: x * on, y: y * on, sx, sy, rot: rot * on };
}

/** The moment of a move that says it best (a still picture of it, for the phone check, which stands still). */
const SIGN: Record<DanceMove, number> = { pump: 3.1, point: 7.3, hitch: 1.05, freeze: 1.6 };
export const danceSignMs = (move: DanceMove): number => Math.round(SIGN[move] * BEAT_MS);

/** His face while he dances. */
export const danceMood = (move: DanceMove): Mood => SCORE[move].mood;
