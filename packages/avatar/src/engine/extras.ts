/**
 * Faith headwear, ported from design/renderer/extras.py (hijab and faith). The hijab covers the neck and
 * its fabric goes behind the shoulders, never over them (GRUMANI.md, character design).
 */
import { B, C, E, P, mix } from './svg';
import { browCol } from './data';
import { fx } from './py';

/** Wrapped hijab. Returns [back, front]: the front frames the face and wraps under the chin into the
 * collar; the back falls behind the shoulders (drawn before the body). */
export function hijab(W: number, cw: number, chinY: number, d: string, col = '#4E6E8E'): [string, string] {
  const [L, Rr] = [150 - W, 150 + W];
  const [dk, lt] = [mix(col, '#000000', 0.25), mix(col, '#FFFFFF', 0.18)];
  const back = P(`M${L - 12} 150 C${L - 16} 70 ${150 - W * 0.6} 42 150 42 C${150 + W * 0.6} 42 ${Rr + 16} 70 ${Rr + 12} 150 ` + `L${Rr - 2} 284 Q150 296 ${L + 2} 284 Z`, { fill: dk });
  const [px, py] = [150, chinY + 6];
  const outer = `M${L - 14} 150 C${L - 18} 66 ${150 - W * 0.62} 38 150 38 C${150 + W * 0.62} 38 ${Rr + 18} 66 ${Rr + 14} 150 ` + `C${Rr + 12} 196 ${Rr + 2} 226 ${150 + 34} 254 Q${150 + 30} 268 150 270 Q${150 - 30} 268 ${150 - 34} 254 ` + `C${L - 2} 226 ${L - 12} 196 ${L - 14} 150 Z`;
  const hole = `M${L + 3} 140 C${L + 3} 98 ${150 - W * 0.5} 90 150 90 C${150 + W * 0.5} 90 ${Rr - 3} 98 ${Rr - 3} 140 ` + `C${Rr - 4} 176 ${150 + cw + 14} ${chinY - 18} 150 ${chinY - 1} C${150 - cw - 14} ${chinY - 18} ${L + 4} 176 ${L + 3} 140 Z`;
  let o = P(outer + ' ' + hole, { fill: col, fill_rule: 'evenodd' });
  o += P(`M${L - 10} 140 C${L - 12} 70 ${150 - W * 0.5} 40 150 38 C${150 + W * 0.2} 40 ${150 + W * 0.6} 56 ${Rr - 2} 84`, { fill: 'none', stroke: lt, stroke_width: 10, opacity: '.35', filter: B(d + 'b8') });
  o += P(`M${Rr + 10} 120 C${Rr + 10} 180 ${Rr} 214 ${150 + 30} 246`, { fill: 'none', stroke: dk, stroke_width: 8, opacity: '.3', filter: B(d + 'b4') });
  o += E(150, chinY + 10, cw + 14, 9, { fill: dk, opacity: '.45', filter: B(d + 'b4') });
  for (const [ex, ey] of [[150 - 30, 262], [150 - 12, 268], [150 + 10, 268], [150 + 28, 260]] as const) {
    o += P(`M${px} ${py} Q${fx((px + ex) / 2 + (ex - px) * 0.15, 1)} ${fx((py + ey) / 2, 1)} ${ex} ${ey}`, { fill: 'none', stroke: dk, stroke_width: 1.8, opacity: '.45' });
  }
  const band = `M${Rr + 8} 200 C${Rr} 232 ${150 + 10} 240 ${150 - 30} 252 L${150 - 44} 268 C${150 - 4} 262 ${Rr} 250 ${Rr + 9} 212 Z`;
  o += P(band, { fill: mix(col, '#FFFFFF', 0.05) });
  o += P(`M${Rr + 8} 200 C${Rr} 232 ${150 + 10} 240 ${150 - 30} 252`, { fill: 'none', stroke: lt, stroke_width: 2, opacity: '.6' });
  o += P(`M${150 - 44} 268 C${150 - 4} 262 ${Rr} 250 ${Rr + 9} 212`, { fill: 'none', stroke: dk, stroke_width: 2.2, opacity: '.6' });
  o += P(`M${Rr + 4} 222 C${150 + 30} 246 ${150} 252 ${150 - 36} 260`, { fill: 'none', stroke: dk, stroke_width: 1.6, opacity: '.35' });
  o += P(`M${L + 3} 138 C${L + 3} 98 ${150 - W * 0.5} 90 150 90 C${150 + W * 0.5} 90 ${Rr - 3} 98 ${Rr - 3} 138`, { fill: 'none', stroke: '#1E1E24', stroke_width: 6 });
  o += C(px, py + 2, 2.6, { fill: '#E6E2D8' }) + C(px - 0.8, py + 1.2, 0.9, { fill: '#FFFFFF' });
  return [back, o];
}

export function faith(kind: string, W: number, cw: number, chinY: number, d: string): string {
  if (!kind) return '';
  const [L, Rr] = [150 - W, 150 + W];
  if (kind === 'Hijab') return hijab(W, cw, chinY, d)[1];
  if (kind === 'Turban') {
    let o = P(`M${L - 6} 128 Q${L - 14} 52 150 36 Q${Rr + 14} 52 ${Rr + 6} 128 Q150 98 ${L - 6} 128 Z`, { fill: '#E0A21C' });
    for (let k = 0; k < 4; k++) {
      const y = 112 - k * 18;
      o += P(`M${L - 4 + k * 5} ${y + 10} Q150 ${y - 14} ${Rr + 2 - k * 5} ${y - 4}`, { fill: 'none', stroke: '#B07A10', stroke_width: 2.6, opacity: '.85' });
    }
    o += P('M150 98 Q140 70 150 40 Q162 70 150 98 Z', { fill: '#C88A12', opacity: '.6' });
    o += E(124, 60, 20, 8, { fill: '#FFFFFF', opacity: '.25', filter: B(d + 'b2') });
    return o;
  }
  if (kind === 'Kippah') {
    let o = P('M118 66 Q150 40 182 66 Q150 58 118 66 Z', { fill: '#2C3E6E' });
    o += P('M120 64 Q150 46 180 64', { fill: 'none', stroke: '#E0C25A', stroke_width: 2 });
    return o;
  }
  return '';
}

// ---------------------------------------------------------------------------------------------------------------
// Sam's 8 mood faces (GRUMANI.md section 8), ported from design/renderer/extras.py (_eyeball, _brows, expression,
// expr_mouth) for M4b. A mood changes only the eyes, brows and mouth.
// ---------------------------------------------------------------------------------------------------------------

export const INK = '#1F130B';

/** Python's str() of a float: a whole number keeps its ".0" (Python prints 123.0 where JavaScript prints 123). */
export const pyf = (x: number): string => (Number.isInteger(x) ? `${x}.0` : String(x));

export const MOODS = ['Happy', 'Smug', 'Starving', 'Disgusted', 'Sleepy', 'Angry', 'Sad', 'Confused'] as const;
export type MoodFace = (typeof MOODS)[number];

function eyeball(cx: number, cy: number, d: string, sg: number, o: { look?: [number, number]; r?: number; top_cut?: number; bottom_cut?: number; sk: readonly string[]; white?: string }): string {
  const look = o.look ?? [0, 0];
  const r = o.r ?? 8.2;
  const top_cut = o.top_cut ?? 0;
  const bottom_cut = o.bottom_cut ?? 0;
  const sk = o.sk;
  const w = 18;
  let shape = `M${cx - w} ${cy} C${cx - 10} ${cy - 11} ${cx + 10} ${cy - 12} ${cx + w} ${cy - 2} C${cx + 10} ${cy + 7} ${cx - 10} ${cy + 7} ${cx - w} ${cy} Z`;
  if (sg > 0) shape = `M${cx + w} ${cy} C${cx + 10} ${cy - 11} ${cx - 10} ${cy - 12} ${cx - w} ${cy - 2} C${cx - 10} ${cy + 7} ${cx + 10} ${cy + 7} ${cx + w} ${cy} Z`;
  let out = P(shape, { fill: o.white ?? '#FBFAF7' });
  const [ix, iy] = [cx + look[0], cy - 1 + look[1]];
  out += C(ix, iy, r, { fill: B(d + 'iris') }) + C(ix, iy, r * 0.48, { fill: '#0D0705' }) + C(ix + 3, iy - 3.5, 2.4, { fill: '#FFFFFF' });
  if (top_cut) {
    out += P(`M${cx - w - 1} ${cy - 16} L${cx + w + 1} ${cy - 16} L${cx + w + 1} ${cy - 14 + top_cut} Q${cx} ${pyf(cy - 16 + top_cut * 1.25)} ${cx - w - 1} ${cy - 14 + top_cut} Z`, { fill: sk[1]! });
    out += P(`M${cx - w} ${cy - 14 + top_cut + (sg < 0 ? 2 : 0)} Q${cx} ${pyf(cy - 16 + top_cut * 1.25)} ${cx + w} ${cy - 14 + top_cut}`, { fill: 'none', stroke: INK, stroke_width: 3.4, stroke_linecap: 'round' });
  } else {
    const top = sg < 0 ? `M${cx - w} ${cy} C${cx - 10} ${cy - 11} ${cx + 10} ${cy - 12} ${cx + w} ${cy - 2}` : `M${cx + w} ${cy} C${cx + 10} ${cy - 11} ${cx - 10} ${cy - 12} ${cx - w} ${cy - 2}`;
    out += P(top, { fill: 'none', stroke: INK, stroke_width: 3.4, stroke_linecap: 'round' });
  }
  if (bottom_cut) {
    out += P(`M${cx - w - 1} ${cy + 12} L${cx + w + 1} ${cy + 12} L${cx + w + 1} ${cy + 8 - bottom_cut} Q${cx} ${cy + 2 - bottom_cut} ${cx - w - 1} ${cy + 8 - bottom_cut} Z`, { fill: sk[1]! });
    out += P(`M${cx - w + 3} ${cy + 7 - bottom_cut} Q${cx} ${cy + 1 - bottom_cut} ${cx + w - 3} ${cy + 7 - bottom_cut}`, { fill: 'none', stroke: sk[3]!, stroke_width: 1.6, opacity: '.7' });
  }
  return out;
}

/** l, r: [outer_y, peak_y, inner_y] for the viewer-left and viewer-right brows. */
export function brows(col: string, l: [number, number, number], r: [number, number, number], thick = 4): string {
  let out = '';
  for (const [[oy, py, iy], sg] of [[l, -1], [r, 1]] as const) {
    const [ox, px, ix] = [150 + sg * 46, 150 + sg * 28, 150 + sg * 8];
    out += P(`M${ox} ${oy} Q${px} ${py} ${ix} ${iy} L${ix} ${iy + thick} Q${px} ${py + thick} ${ox} ${pyf(oy + thick * 0.6)} Z`, { fill: col });
  }
  return out;
}

/** The eyes and brows (and any tears, Zs or question mark) of a mood. `smile` draws the Happy mouth (studio2.cool_smile). */
export function expression(kind: string, f: boolean, d: string, sk: readonly string[], hc: readonly string[], hcol: number, smile: (my: number) => string): string {
  const col = browCol(hcol, hc);
  let o = '';
  if (kind === 'Happy') {
    o += eyeball(124, 152, d, -1, { sk, bottom_cut: 3 }) + eyeball(176, 152, d, 1, { sk, bottom_cut: 3 });
    o += brows(col, [128, 114, 122], [128, 114, 122]);
    o += smile(206);
  } else if (kind === 'Smug') {
    o += eyeball(124, 152, d, -1, { sk, top_cut: 9, look: [4, 0] }) + eyeball(176, 152, d, 1, { sk, top_cut: 9, look: [4, 0] });
    o += brows(col, [130, 124, 128], [118, 104, 122]);
  } else if (kind === 'Sad') {
    o += eyeball(124, 152, d, -1, { sk, look: [0, 4] }) + eyeball(176, 152, d, 1, { sk, look: [0, 4] });
    o += brows(col, [134, 128, 114], [134, 128, 114]);
    o += P('M110 166 q-3 10 0 16 q3 -6 0 -16 Z', { fill: '#9FD8F2' });
  } else if (kind === 'Angry') {
    o += eyeball(124, 152, d, -1, { sk, top_cut: 7 }) + eyeball(176, 152, d, 1, { sk, top_cut: 7 });
    o += brows(col, [120, 126, 140], [120, 126, 140], 5);
    o += E(150, 120, 30, 10, { fill: '#D9443A', opacity: '.18', filter: B(d + 'b4') });
  } else if (kind === 'Disgusted') {
    o += eyeball(124, 152, d, -1, { sk, top_cut: 6, bottom_cut: 4 }) + eyeball(176, 152, d, 1, { sk, top_cut: 3 });
    o += brows(col, [126, 128, 136], [122, 114, 126]);
    o += P('M140 170 l6 3 M160 170 l-6 3', { fill: 'none', stroke: sk[3]!, stroke_width: 1.8, opacity: '.7' });
    o += P('M132 206 Q140 200 150 203 Q160 194 168 198 Q158 210 150 210 Q140 212 132 206 Z', { fill: '#5A2626' });
    o += P('M150 203 Q160 196 166 199 L164 202 Q158 199 150 205 Z', { fill: '#FBFAF4' });
    o += P('M132 206 Q140 199 150 202 Q160 192 169 197', { fill: 'none', stroke: mix(sk[2]!, '#C8606A', 0.4), stroke_width: 3, stroke_linecap: 'round' });
  } else if (kind === 'Starving') {
    o += eyeball(124, 150, d, -1, { sk, r: 11, look: [0, -1] }) + eyeball(176, 150, d, 1, { sk, r: 11, look: [0, -1] });
    o += C(124, 143, 1.8, { fill: '#FFFFFF' }) + C(176, 143, 1.8, { fill: '#FFFFFF' });
    o += brows(col, [128, 118, 112], [128, 118, 112]);
    o += P('M134 204 Q150 198 166 204 Q164 224 150 226 Q136 224 134 204 Z', { fill: '#3A1414' });
    o += P('M142 214 Q140 230 150 232 Q160 230 158 214 Z', { fill: '#E07A8C' });
    o += P('M162 222 Q166 238 162 250 Q158 256 162 260', { fill: 'none', stroke: '#9FD8F2', stroke_width: 3.5, stroke_linecap: 'round' });
  } else if (kind === 'Sleepy') {
    for (const cx of [124, 176]) o += P(`M${cx - 17} 152 Q${cx} 160 ${cx + 17} 152`, { fill: 'none', stroke: INK, stroke_width: 3.4, stroke_linecap: 'round' });
    o += brows(col, [130, 124, 128], [130, 124, 128]);
    o += E(150, 210, 7, 9, { fill: '#5A2626' });
    o += P('M196 96 l12 0 l-12 14 l12 0 M214 76 l9 0 l-9 10 l9 0', { fill: 'none', stroke: '#6A7A9A', stroke_width: 3, stroke_linecap: 'round', stroke_linejoin: 'round' });
  } else if (kind === 'Confused') {
    o += eyeball(124, 152, d, -1, { sk, look: [-5, -2] }) + eyeball(176, 152, d, 1, { sk, look: [-5, -2] });
    o += brows(col, [134, 128, 130], [120, 108, 124]);
    o += P('M206 70 q0 -12 10 -12 q10 0 10 10 q0 8 -9 10 l0 8', { fill: 'none', stroke: '#6A7A9A', stroke_width: 3.4, stroke_linecap: 'round' }) + C(217, 96, 2.4, { fill: '#6A7A9A' });
  }
  if (f && kind !== 'Sleepy') {
    for (const [cx, sg] of [[124, -1], [176, 1]] as const) o += P(`M${cx + sg * 18} ${150} l${sg * 7} -5`, { fill: 'none', stroke: INK, stroke_width: 3, stroke_linecap: 'round' });
  }
  return o;
}

/** The mouth of a mood (Happy's is in `expression`, the others draw none here). */
export function exprMouth(kind: string, sk: readonly string[], f: boolean): string {
  const lip = mix(sk[2]!, '#C8606A', f ? 0.45 : 0.25);
  if (kind === 'Smug') return P('M134 207 Q146 205 158 203 Q164 200 168 196 Q160 209 148 210 Q138 211 134 207 Z', { fill: lip }) + P('M168 196 q4 2 3 6', { fill: 'none', stroke: sk[3]!, stroke_width: 1.6, opacity: '.6' });
  if (kind === 'Sad') return P('M136 212 Q150 202 164 212 Q150 207 136 212 Z', { fill: lip }) + P('M136 212 Q150 203 164 212', { fill: 'none', stroke: mix(lip, '#000000', 0.45), stroke_width: 3, stroke_linecap: 'round' });
  if (kind === 'Angry')
    return (
      P('M132 208 Q150 202 168 208 L166 216 Q150 212 134 216 Z', { fill: '#5A2626' }) +
      P('M134 208 Q150 203 166 208 L165 213 Q150 209 135 213 Z', { fill: '#FBFAF4' }) +
      P('M140 208 l0 5 M146 206 l0 5 M152 206 l0 5 M158 207 l0 5', { fill: 'none', stroke: '#C9C4B6', stroke_width: 1 })
    );
  if (kind === 'Confused') return P('M134 207 Q141 202 148 207 Q155 212 166 204', { fill: 'none', stroke: mix(lip, '#000000', 0.4), stroke_width: 3.4, stroke_linecap: 'round' });
  return '';
}
