/** Face part options (eyes, brows, noses, mouths), ported from design/renderer/facekit.py. */
import { B, C, E, P, mix } from './svg';
import { range } from './py';

export function eye(cx: number, cy: number, sg: number, kind: number, f: boolean, d: string, sk: readonly string[]): string {
  let o = '';
  let w = 18;
  let hi = 11;
  let lo = 7;
  let outer_y = 0;
  let inner_y = -2;
  if (kind === 1) [hi, lo, w] = [14, 10, 17];
  if (kind === 2) [hi, lo] = [10, 7];
  if (kind === 3) [hi, lo, w] = [7, 5, 19];
  if (kind === 4) [outer_y, inner_y] = [-6, 1];
  if (kind === 5) [outer_y, inner_y] = [5, -2];
  const ox = cx + sg * w;
  const ix = cx - sg * w;
  const oy = cy + outer_y;
  const iy = cy + inner_y;
  const shape = `M${ix} ${iy} C${ix + sg * 8} ${cy - hi} ${ox - sg * 8} ${cy - hi} ${ox} ${oy} ` + `C${ox - sg * 8} ${cy + lo} ${ix + sg * 8} ${cy + lo} ${ix} ${iy} Z`;
  const top = `M${ix} ${iy} C${ix + sg * 8} ${cy - hi} ${ox - sg * 8} ${cy - hi} ${ox} ${oy}`;
  if (f) o += E(cx, cy - 9, 20, 9, { fill: '#B07A62', opacity: '.3', filter: B(d + 'b4') });
  o += P(shape, { fill: '#FBFAF7' });
  const r = kind !== 3 ? 8.2 : 7.4;
  const icy = cy - 1 + (kind === 2 ? 2 : 0);
  o += C(cx, icy, r, { fill: B(d + 'iris') }) + C(cx, icy, r * 0.48, { fill: '#0D0705' });
  o += C(cx + 3, icy - 3.5, 2.4, { fill: '#FFFFFF' }) + C(cx - 3, icy + 3, 1.3, { fill: '#FFFFFF', opacity: '.8' });
  if (kind === 2) {
    o += P(`M${ix - 1} ${iy} C${ix + sg * 8} ${cy - hi - 4} ${ox - sg * 8} ${cy - hi - 4} ${ox + sg * 1} ${oy} C${ox - sg * 8} ${cy - hi + 7} ${ix + sg * 8} ${cy - hi + 7} ${ix - 1} ${iy} Z`, { fill: sk[1]! });
    o += P(`M${ix} ${iy} C${ix + sg * 8} ${cy - hi + 6} ${ox - sg * 8} ${cy - hi + 6} ${ox} ${oy}`, { fill: 'none', stroke: '#1F130B', stroke_width: 3.4, stroke_linecap: 'round' });
  } else {
    o += P(top, { fill: 'none', stroke: '#1F130B', stroke_width: f ? 4 : 3.4, stroke_linecap: 'round' });
  }
  if (f) o += P(`M${ox} ${oy} l${sg * 7} -5`, { fill: 'none', stroke: '#1F130B', stroke_width: 3, stroke_linecap: 'round' });
  if (kind !== 3) o += P(`M${cx - 15} ${cy - hi - 3} Q${cx} ${cy - hi - 10} ${cx + 15} ${cy - hi - 3}`, { fill: 'none', stroke: sk[3]!, stroke_width: 1.4, opacity: '.55' });
  return o;
}

const BROW_PTS: Record<number, [[number, number], [number, number], [number, number], number]> = {
  0: [[104, 130], [122, 118], [142, 126], 4],
  1: [[104, 125], [122, 122], [142, 124], 4],
  2: [[102, 128], [122, 116], [143, 124], 7],
  3: [[106, 128], [120, 112], [140, 122], 2.4],
  4: [[104, 132], [126, 114], [142, 124], 4.5],
  5: [[102, 128], [122, 118], [144, 125], 8],
};

export function brow(sg: number, kind: number, col: string, d = ''): string {
  const X = (x: number): number => (sg < 0 ? x : 300 - x);
  const pts = BROW_PTS[kind];
  if (!pts) throw new Error(`no brow ${kind}`);
  const [[x0, y0], [x1, y1], [x2, y2], t] = pts;
  let p = `M${X(x0)} ${y0} Q${X(x1)} ${y1} ${X(x2)} ${y2} L${X(x2)} ${y2 + t} Q${X(x1)} ${y1 + t} ${X(x0)} ${y0 + t * 0.6} Z`;
  if (kind === 4) p = `M${X(x0)} ${y0} L${X(x1)} ${y1} L${X(x2)} ${y2} L${X(x2)} ${y2 + t} L${X(x1)} ${y1 + t} L${X(x0)} ${y0 + t * 0.6} Z`;
  let o = P(p, { fill: col });
  if (kind === 5) {
    o += P(`M${X(101)} ${y0 + 3} Q${X(122)} ${y1 - 3} ${X(145)} ${y2 + 1} L${X(145)} ${y2 + 9} Q${X(122)} ${y1 + 9} ${X(101)} ${y0 + 7} Z`, { fill: col, opacity: '.55', filter: B(d + 'b2') });
    for (const k of range(7)) {
      const x = X(106 + k * 5.5);
      o += P(`M${x} ${125 + Math.abs(k - 3) * 0.6} l${(sg < 0 ? -1 : 1) * 2.5} -3`, { fill: 'none', stroke: '#5A4434', stroke_width: 1.2, stroke_linecap: 'round', opacity: '.8' });
    }
  }
  return o;
}

export function nose(kind: number, sk: readonly string[], d: string, hl: string): string {
  let o = '';
  const side = (pth: string, op = '.35', w = 2): string => P(pth, { fill: 'none', stroke: sk[3]!, stroke_width: w, opacity: op, filter: B(d + 'b2') });
  if (kind === 0) {
    o += side('M156 150 Q160 176 158 186');
    o += E(150, 186, 9, 6, { fill: sk[1]! }) + E(150, 183, 4, 3, { fill: hl, opacity: '.35', filter: B(d + 'b2') });
    o += E(144, 189, 2.6, 1.7, { fill: sk[3]!, opacity: '.7' }) + E(156, 189, 2.6, 1.7, { fill: sk[3]!, opacity: '.7' });
  } else if (kind === 1) {
    o += side('M155 136 Q158 170 156 188', '.4');
    o += E(150, 188, 7, 5, { fill: sk[1]! }) + E(150, 172, 2.5, 12, { fill: hl, opacity: '.3', filter: B(d + 'b2') });
    o += E(145, 191, 2.2, 1.5, { fill: sk[3]!, opacity: '.7' }) + E(155, 191, 2.2, 1.5, { fill: sk[3]!, opacity: '.7' });
  } else if (kind === 2) {
    o += side('M157 150 Q162 176 162 186');
    o += E(150, 186, 13, 7, { fill: sk[1]! }) + E(150, 182, 5, 3, { fill: hl, opacity: '.35', filter: B(d + 'b2') });
    o += E(141, 189, 3.6, 2.2, { fill: sk[3]!, opacity: '.75' }) + E(159, 189, 3.6, 2.2, { fill: sk[3]!, opacity: '.75' });
    o += P('M136 186 Q138 192 143 192 M164 186 Q162 192 157 192', { fill: 'none', stroke: sk[3]!, stroke_width: 1.6, opacity: '.6' });
  } else if (kind === 3) {
    o += P('M153 128 Q166 150 158 164 Q162 180 156 192', { fill: 'none', stroke: sk[3]!, stroke_width: 3, opacity: '.55', filter: B(d + 'b2') });
    o += P('M147 128 Q140 150 144 164', { fill: 'none', stroke: sk[3]!, stroke_width: 2, opacity: '.25', filter: B(d + 'b2') });
    o += E(158, 158, 3, 6, { fill: hl, opacity: '.3', filter: B(d + 'b2') });
    o += E(150, 190, 8, 6, { fill: sk[1]! }) + E(145, 193, 2.4, 1.6, { fill: sk[3]!, opacity: '.7' }) + E(155, 193, 2.4, 1.6, { fill: sk[3]!, opacity: '.7' });
  } else if (kind === 4) {
    o += side('M156 152 Q158 172 157 180');
    o += E(150, 181, 9, 7, { fill: sk[1]! }) + E(151, 177, 4, 3, { fill: hl, opacity: '.4', filter: B(d + 'b2') });
    o += E(144, 185, 3, 2.4, { fill: sk[3]!, opacity: '.8' }) + E(156, 185, 3, 2.4, { fill: sk[3]!, opacity: '.8' });
  } else {
    o += side('M157 158 Q161 178 160 186', '.3');
    o += E(150, 187, 15, 7, { fill: sk[1]! }) + E(150, 183, 6, 3, { fill: hl, opacity: '.3', filter: B(d + 'b2') });
    o += E(140, 190, 4, 2.4, { fill: sk[3]!, opacity: '.75' }) + E(160, 190, 4, 2.4, { fill: sk[3]!, opacity: '.75' });
    o += P('M133 187 Q135 194 141 194 M167 187 Q165 194 159 194', { fill: 'none', stroke: sk[3]!, stroke_width: 1.8, opacity: '.6' });
  }
  return o;
}

export function mouth(kind: number, sk: readonly string[], f: boolean, d: string): string {
  const lip = mix(sk[2]!, '#C8606A', f ? 0.45 : 0.25);
  const lo_c = mix(lip, sk[1]!, 0.3);
  const my = 206;
  let o = '';
  const gloss = (y: number): string => E(150, y, 6, 2.2, { fill: '#FFFFFF', opacity: '.3', filter: B(d + 'b2') });
  if (kind === 0) {
    o += P(`M134 ${my} Q142 ${my - 6} 150 ${my - 3} Q158 ${my - 6} 166 ${my} Q150 ${my + 3} 134 ${my} Z`, { fill: lip });
    o += P(`M135 ${my} Q150 ${my + 12} 165 ${my} Q150 ${my + 4} 135 ${my} Z`, { fill: lo_c }) + gloss(my + 6);
  } else if (kind === 1) {
    o += P(`M131 ${my} Q141 ${my - 9} 150 ${my - 5} Q159 ${my - 9} 169 ${my} Q150 ${my + 3} 131 ${my} Z`, { fill: lip });
    o += P(`M132 ${my} Q150 ${my + 18} 168 ${my} Q150 ${my + 5} 132 ${my} Z`, { fill: lo_c }) + gloss(my + 9);
  } else if (kind === 2) {
    o += P(`M135 ${my} Q150 ${my - 3} 165 ${my} Q150 ${my + 1.5} 135 ${my} Z`, { fill: lip });
    o += P(`M136 ${my} Q150 ${my + 6} 164 ${my} Q150 ${my + 2} 136 ${my} Z`, { fill: lo_c });
  } else if (kind === 3) {
    o += P(`M128 ${my - 4} Q150 ${my + 2} 172 ${my - 4} Q150 ${my + 5} 128 ${my - 4} Z`, { fill: lip });
    o += P(`M130 ${my - 3} Q150 ${my + 14} 170 ${my - 3} Q150 ${my + 5} 130 ${my - 3} Z`, { fill: lo_c }) + gloss(my + 6);
    o += P(`M126 ${my - 8} q-3 3 -1 7 M174 ${my - 8} q3 3 1 7`, { fill: 'none', stroke: sk[3]!, stroke_width: 1.6, stroke_linecap: 'round', opacity: '.55' });
  } else if (kind === 4) {
    o += P(`M134 ${my} Q140 ${my - 6} 146 ${my - 7} L150 ${my - 3} L154 ${my - 7} Q160 ${my - 6} 166 ${my} Q150 ${my + 3} 134 ${my} Z`, { fill: lip });
    o += P(`M135 ${my} Q150 ${my + 13} 165 ${my} Q150 ${my + 4} 135 ${my} Z`, { fill: lo_c }) + gloss(my + 6);
  } else {
    o += P(`M134 ${my + 1} Q142 ${my - 5} 150 ${my - 3} Q158 ${my - 7} 167 ${my - 5} Q150 ${my + 3} 134 ${my + 1} Z`, { fill: lip });
    o += P(`M135 ${my + 1} Q150 ${my + 11} 166 ${my - 4} Q150 ${my + 4} 135 ${my + 1} Z`, { fill: lo_c }) + gloss(my + 5);
    o += P(`M168 ${my - 8} q3 2 2 6`, { fill: 'none', stroke: sk[3]!, stroke_width: 1.6, stroke_linecap: 'round', opacity: '.55' });
  }
  return o;
}
