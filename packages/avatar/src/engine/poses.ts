/**
 * Key poses for the animations, ported from design/renderer/poses.py (M4b): posed arms and props, built on the old
 * engine (studio2.avatar), which draws Sam on days 0 to 6. Days 7 on use the parts engine's own poses
 * (outfit.ts poseArms, ported from outfit.py pose_arms).
 */
import { C, E, P, R, el } from './svg';
import { avatar, HANDS, REST, type AvatarOpts, type Pose } from './studio2';
import { fx as f2, pyRound, range } from './py';
import { pyf } from './extras';

export const POSE_NAMES = ['idle', 'wave', 'eat', 'shower', 'quiz', 'gym', 'tidy', 'reveal', 'celebrate', 'slump'] as const;
export type PoseName = (typeof POSE_NAMES)[number];

function lift(inner: string, dy: number): string {
  const m = /^(<rect[^>]*><\/rect>)(<ellipse[^>]*><\/ellipse>)/.exec(inner);
  if (!m || !dy) return inner;
  const sh = m[2]!.replace('rx="92.0"', `rx="${f2(92 - dy, 1)}"`);
  return m[1]! + sh + `<g transform="translate(0 ${-dy})">${inner.slice(m[0].length)}</g>`;
}

export function confetti(seed = 0): string {
  let o = '';
  const cols = ['#FF7AD9', '#7FD39B', '#78B8F0', '#F2C14E', '#FF8A5B'];
  for (const k of range(22)) {
    const x = 20 + (Math.sin(k * 7.3 + seed) * 0.5 + 0.5) * 260;
    const y = 20 + (Math.sin(k * 3.1 + seed * 2) * 0.5 + 0.5) * 300;
    const a = (k * 47) % 180;
    o += R(pyRound(x), pyRound(y), 8, 4, 1, { fill: cols[k % 5]!, transform: `rotate(${a} ${pyRound(x) + 4} ${pyRound(y) + 2})` });
  }
  return o;
}

export function burger(x: number, y: number): string {
  return (
    E(x, y - 8, 16, 8, { fill: '#D9A04A' }) +
    R(x - 17, y - 4, 34, 5, 2, { fill: '#5A3A20' }) +
    R(x - 16, y - 1, 32, 3, 1, { fill: '#7FC05A' }) +
    R(x - 15, y + 2, 30, 5, 2, { fill: '#E6B25A' }) +
    C(x - 6, y - 11, 1.2, { fill: '#FFF3C4' }) +
    C(x + 4, y - 12, 1.2, { fill: '#FFF3C4' })
  );
}

function thought(x: number, y: number): string {
  let o = C(x - 26, y + 40, 4, { fill: '#FFFFFF' }) + C(x - 16, y + 26, 7, { fill: '#FFFFFF' });
  o += E(x + 10, y, 34, 24, { fill: '#FFFFFF' });
  o += el('text', { x: x + 10, y: y + 9, 'text-anchor': 'middle', 'font-family': 'Fredoka, system-ui, sans-serif', 'font-weight': '700', 'font-size': '26', fill: '#5E7BEA' }, '7×8?');
  return o;
}

/** Returns [inner, defs]. name: idle, wave, eat, shower, quiz, gym, tidy, reveal, celebrate, slump. */
export function pose(g: string, level: number, s: string, name: PoseName, kw: AvatarOpts = {}, at = 1): [string, string] {
  const hy = Math.max(0, -level) * 32 + 10; // head sits lower when he is a wreck
  let p: Pose = {};
  let lifted = 0;
  let extra_back = '';
  let extra = '';
  if (name === 'wave') p = { R: [246, 160, true], head: [0, 0, 4] };
  else if (name === 'eat') p = { R: [168, 214 + hy, true] };
  else if (name === 'shower') p = { L: [100, 104 + hy, true], R: [200, 104 + hy, true], head: [0, 2, 0] };
  else if (name === 'quiz') p = { R: [172, 238 + hy, true], head: [0, 0, -6] };
  else if (name === 'gym') {
    // `at`: 0 the weights hang at his sides, 1 curled up (owner, 25 Dec: he always holds them). 1 is poses.py's drawing.
    // Hanging: his own standing drawing, with the weights in his hands.
    p = at <= 0 ? {} : { L: [116, 298, true, at], R: [184, 298, true, at] };
  }
  else if (name === 'tidy') p = { R: [232, 380, false] };
  else if (name === 'reveal') p = { L: [26, 270, true], R: [274, 270, true], head: [0, -2, 3] };
  else if (name === 'celebrate') {
    p = { L: [44, 150, true], R: [256, 150, true] };
    lifted = 26;
  } else if (name === 'slump') p = { head: [0, 8, 9] };
  const drawn = avatar(g, level, s, { ...kw, pose: p });
  let inner = drawn[0];
  const defs = drawn[1];
  const H = { ...HANDS };
  if (name === 'eat' && H.R) extra += `<g transform="translate(${f2(H.R[0] - 8, 0)} ${f2(H.R[1] - 10, 0)}) scale(1.7)">${burger(0, 0)}</g>`;
  if (name === 'shower') {
    extra_back += P('M150 0 L150 10', { fill: 'none', stroke: '#9CA1AA', stroke_width: 6 });
    extra += P('M118 14 Q150 0 182 14 L176 24 L124 24 Z', { fill: '#B9BDC4' });
    for (const k of range(9)) {
      const x = 112 + k * 9.5;
      extra += P(`M${f2(x, 0)} 30 L${f2(x - 4 + (k % 3) * 4, 0)} ${70 + (k % 4) * 10}`, { fill: 'none', stroke: '#8FD3FF', stroke_width: 2.4, stroke_linecap: 'round', stroke_dasharray: '8 8', opacity: '.85' });
    }
    for (const k of range(7)) extra += C(104 + k * 15, 58 + (k % 2) * 8, 7 + (k % 3) * 2, { fill: '#FFFFFF', opacity: '.9' }) + C(104 + k * 15 - 2, 56 + (k % 2) * 8, 2, { fill: '#CFEFFF' });
  }
  if (name === 'quiz') extra += thought(214, 48);
  const holds = name !== 'gym' ? [] : H.L ? [H.L, H.R!] : [REST.L!, REST.R!];
  if (holds.length) {
    for (const [x, y] of holds) {
      extra += R(pyRound(x) - 22, pyRound(y) - 3, 44, 6, 3, { fill: '#55575F' });
      extra += R(pyRound(x) - 26, pyRound(y) - 12, 10, 24, 3, { fill: '#2A2B30' }) + R(pyRound(x) + 16, pyRound(y) - 12, 10, 24, 3, { fill: '#2A2B30' });
      extra += E(pyf(x), pyf(y), 8, 9, { fill: '#000000', opacity: '.0' });
    }
  }
  if (name === 'tidy' && H.R) {
    const [x, y] = H.R;
    extra += P(`M${f2(x - 4, 0)} ${f2(y, 0)} Q${f2(x - 30, 0)} ${f2(y + 30, 0)} ${f2(x - 22, 0)} ${f2(y + 70, 0)} Q${f2(x, 0)} ${f2(y + 86, 0)} ${f2(x + 22, 0)} ${f2(y + 70, 0)} Q${f2(x + 30, 0)} ${f2(y + 30, 0)} ${f2(x + 4, 0)} ${f2(y, 0)} Z`, { fill: '#2A2B30' });
    extra += P(`M${f2(x - 6, 0)} ${f2(y + 2, 0)} l6 -10 l6 10`, { fill: 'none', stroke: '#2A2B30', stroke_width: 4 });
    extra += E(pyf(x - 8), pyf(y + 34), 5, 14, { fill: '#FFFFFF', opacity: '.15' });
  }
  if (name === 'reveal' || name === 'celebrate') extra += confetti(name === 'reveal' ? 3 : 7);
  if (name === 'slump') extra += P('M222 120 q8 -8 16 0 q8 8 16 0', { fill: 'none', stroke: '#5E7BEA', stroke_width: 3, stroke_linecap: 'round', opacity: '.7' });
  inner = lift(inner, lifted);
  const m = /^(<rect[^>]*><\/rect>)/.exec(inner);
  inner = m ? m[1]! + extra_back + inner.slice(m[0].length) + extra : extra_back + inner + extra;
  return [inner, defs];
}
