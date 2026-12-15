/**
 * Faith headwear, ported from design/renderer/extras.py (hijab and faith). The hijab covers the neck and
 * its fabric goes behind the shoulders, never over them (GRUMANI.md, character design).
 */
import { B, C, E, P, mix } from './svg';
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
