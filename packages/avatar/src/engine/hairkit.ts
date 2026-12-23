/** Hair styles, hair neglect, the wild side tufts and bald regrowth, ported from design/renderer/hairkit.py. */
import { B, C, E, P, R, mix } from './svg';
import { LONG, ROPES, TEXTURED } from './data';
import { fx, pyInt, pyMod, radians, range } from './py';

/** hairkit._r: the repeatable "random" number for a seed k. */
export function _r(k: number): number {
  const x = Math.sin(k * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** hair(style, W, d, hc) -> [back, front]. Gradients: d+'hair' (hi->base->dark), d+'hairb' (mid->dark). */
export function hair(style: string, W: number, d: string, hc: readonly string[], fit = false): [string, string] {
  const [hi, base, mid, dark] = hc as [string, string, string, string];
  const H = B(d + 'hair');
  const Hb = B(d + 'hairb');
  const L = 150 - W;
  const Rr = 150 + W;
  let back = '';
  let front = '';
  const strand = (pth: string, w = 2.4, op = '.75'): string => P(pth, { fill: 'none', stroke: hi, stroke_width: w, stroke_linecap: 'round', opacity: op });
  // `fit`: the shadow under the hair is a skin shadow, so blue or pink hair does not stain his forehead.
  const shade = E(150, 110, 48, 9, { fill: fit ? '#2A170C' : dark, opacity: '.22', filter: B(d + 'b8') });
  if (style === 'Fluffy curtain') {
    front += P(`M${L - 8} 160 Q${L - 16} 100 ${L + 10} 64 Q122 34 156 36 Q196 36 ${Rr - 6} 66 Q${Rr + 18} 100 ${Rr + 8} 160 Q${Rr + 2} 136 ${Rr - 6} 122 L${L + 6} 122 Q${L - 2} 136 ${L - 8} 160 Z`, { fill: Hb });
    front += P(`M${L - 2} 156 Q${L} 98 128 80 Q150 74 172 80 Q${Rr} 98 ${Rr + 2} 156 Q${Rr - 4} 132 ${Rr - 14} 130 Q${Rr - 16} 112 182 118 ` + `Q178 100 166 110 Q160 96 152 108 Q146 96 138 110 Q128 100 122 118 Q110 112 ${L + 16} 130 Q${L + 4} 132 ${L - 2} 156 Z`, { fill: H });
    for (const [x1, y1, x2, y2] of [[112, 86, 104, 126], [128, 80, 122, 116], [146, 78, 140, 108], [160, 80, 166, 108], [176, 84, 182, 116], [190, 92, 196, 128]] as const) {
      front += strand(`M${x1} ${y1} Q${(x1 + x2) / 2 - 4} ${(y1 + y2) / 2} ${x2} ${y2}`, 2.2);
    }
    front += strand('M108 58 Q130 44 156 44 M164 46 Q190 50 206 70', 3, '.7');
  } else if (style === 'Buzz cut') {
    front += P(`M${L - 1} 140 Q${L - 4} 72 150 64 Q${Rr + 4} 72 ${Rr + 1} 140 Q${Rr - 4} 112 ${Rr - 12} 104 Q176 94 150 94 Q124 94 ${L + 12} 104 Q${L + 4} 112 ${L - 1} 140 Z`, { fill: H, opacity: '.88' });
    // `fit`: short hair scattered evenly at random; the drawing's own steps line the dots up in rows.
    for (const k of range(fit ? 260 : 70)) {
      const x = fit ? fx(92 + _r(k) * 116, 1) : 96 + ((k * 37) % 110);
      const y = fit ? fx(66 + _r(k + 500) * 38, 1) : 70 + ((k * 53) % 34);
      if (((Number(x) - 150) / (W - 2)) ** 2 + ((Number(y) - 104) / 38) ** 2 < 1 && Number(y) < (fit ? 94 : 100)) front += C(x, y, fit ? 0.7 : 1, { fill: dark, opacity: fit ? '.38' : '.5' });
    }
  } else if (style === 'Side part') {
    front += P(`M${L - 2} 142 Q${L - 8} 68 140 56 Q196 52 ${Rr + 4} 92 Q${Rr + 6} 116 ${Rr + 2} 142 Q${Rr - 4} 106 ${Rr - 16} 100 Q160 90 126 98 L120 72 Q106 90 ${L + 8} 112 Q${L + 2} 124 ${L - 2} 142 Z`, { fill: H });
    front += P('M121 60 L121 100', { fill: 'none', stroke: dark, stroke_width: 2, opacity: '.7' });
    front += strand('M126 70 Q160 58 196 78 M128 84 Q164 72 202 96 M112 74 Q100 90 96 112', 2.6);
  } else if (style === 'Quiff') {
    front += P(`M${L} 140 Q${L - 6} 84 108 64 Q126 22 168 20 Q${Rr + 6} 26 ${Rr + 2} 74 Q${Rr + 8} 104 ${Rr} 140 Q${Rr - 6} 108 ${Rr - 20} 100 Q170 92 150 94 Q128 92 112 102 Q${L + 8} 112 ${L} 140 Z`, { fill: H });
    front += strand('M118 66 Q134 30 168 26 M130 74 Q146 42 182 40 M150 80 Q166 54 196 60', 2.8);
    if (!fit) front += P(`M${L} 112 L${L} 140 M${Rr} 112 L${Rr} 140`, { fill: 'none', stroke: dark, stroke_width: 6, opacity: '.35' });
  } else if (style === 'Curly top') {
    front += P(`M${L - 1} 140 Q${L - 2} 110 ${L + 6} 96 L${Rr - 6} 96 Q${Rr + 2} 110 ${Rr + 1} 140 Q${Rr - 6} 120 ${Rr - 10} 110 L${L + 10} 110 Q${L + 6} 120 ${L - 1} 140 Z`, { fill: dark, opacity: '.75' });
    const pts = [[104, 92], [120, 80], [138, 72], [156, 70], [174, 74], [192, 84], [204, 98], [112, 70], [130, 60], [150, 56], [170, 58], [188, 66], [98, 104], [142, 86], [162, 86], [182, 96], [124, 96]] as const;
    pts.forEach(([x, y], k) => {
      front += C(x, y, 11 + (k % 3), { fill: H }) + P(`M${x - 6} ${y} q6 -8 12 0`, { fill: 'none', stroke: hi, stroke_width: 2, opacity: '.7' });
    });
  } else if (style === 'Afro') {
    back += E(150, 100, 96, 80, { fill: Hb });
    for (const k of range(26)) {
      const a = Math.PI * (0.9 + (k / 25) * 1.2);
      back += C(150 + Math.cos(a) * 94, 100 + Math.sin(a) * 78, 12, { fill: Hb });
    }
    front += P(`M${L - 4} 140 Q${L - 6} 92 ${L + 12} 84 Q150 74 ${Rr - 12} 84 Q${Rr + 6} 92 ${Rr + 4} 140 Q${Rr - 4} 112 ${Rr - 14} 104 Q176 96 150 96 Q124 96 ${L + 14} 104 Q${L + 4} 112 ${L - 4} 140 Z`, { fill: H });
    for (const k of range(40)) {
      const x = 70 + ((k * 41) % 160);
      const y = 30 + ((k * 29) % 90);
      back += P(`M${x} ${y} q4 -5 8 0`, { fill: 'none', stroke: hi, stroke_width: 1.6, opacity: '.5' });
    }
  } else if (style === 'Short twists') {
    back += P(`M${L - 8} 150 Q${L - 14} 70 150 56 Q${Rr + 14} 70 ${Rr + 8} 150 Z`, { fill: Hb });
    for (const k of range(15)) {
      const x = 92 + k * 8.4;
      const top = 62 + Math.abs(k - 7) * 2.5;
      const ln = 52 + (k % 3) * 6 - Math.abs(k - 7) * 1.5;
      front += R(x - 4.5, top, 9, ln, 4.5, { fill: H });
      for (const j of range(3)) front += P(`M${x - 4} ${top + 10 + j * 14} l8 -4`, { fill: 'none', stroke: dark, stroke_width: 1.4, opacity: '.6' });
    }
  } else if (style === 'Man bun') {
    front += P(`M${L - 1} 140 Q${L - 4} 70 150 62 Q${Rr + 4} 70 ${Rr + 1} 140 Q${Rr - 4} 110 ${Rr - 14} 100 Q176 92 150 92 Q124 92 ${L + 14} 100 Q${L + 4} 110 ${L - 1} 140 Z`, { fill: H });
    front += C(150, 50, 22, { fill: H }) + P('M134 64 Q150 72 166 64', { fill: 'none', stroke: dark, stroke_width: 4 });
    front += strand('M110 90 Q130 70 150 66 M190 90 Q170 70 150 66 M136 40 Q150 32 162 40', 2.4);
  } else if (style === 'Long straight') {
    back += P(`M${L - 12} 150 Q${L - 20} 70 150 58 Q${Rr + 20} 70 ${Rr + 12} 150 L${Rr + 16} 300 L${Rr + 18} 380 L${L - 18} 380 L${L - 16} 300 Z`, { fill: Hb });
    front += P(`M${L - 4} 150 Q${L - 6} 66 150 58 Q${Rr + 6} 66 ${Rr + 4} 150 Q${Rr - 4} 104 172 96 Q150 92 150 92 Q150 92 128 96 Q${L + 4} 104 ${L - 4} 150 Z`, { fill: H });
    front += P(`M${L - 6} 140 Q${L - 14} 240 ${L - 8} 380 L${L + 14} 380 Q${L + 8} 240 ${L + 8} 150 Z`, { fill: H }) + P(`M${Rr + 6} 140 Q${Rr + 14} 240 ${Rr + 8} 380 L${Rr - 14} 380 Q${Rr - 8} 240 ${Rr - 8} 150 Z`, { fill: H });
    front += P('M150 60 L150 92', { fill: 'none', stroke: dark, stroke_width: 2 });
    front += strand(`M${L - 2} 180 Q${L - 6} 280 ${L} 370 M${Rr + 2} 180 Q${Rr + 6} 280 ${Rr} 370 M120 74 Q136 64 148 64`, 2.4, '.6');
  } else if (style === 'Long waves') {
    back += P(`M${L - 14} 150 Q${L - 22} 70 150 58 Q${Rr + 22} 70 ${Rr + 14} 150 Q${Rr + 30} 200 ${Rr + 16} 250 Q${Rr + 34} 300 ${Rr + 18} 380 L${L - 18} 380 Q${L - 34} 300 ${L - 16} 250 Q${L - 30} 200 ${L - 14} 150 Z`, { fill: Hb });
    front += P(`M${L - 4} 150 Q${L - 6} 66 150 58 Q${Rr + 6} 66 ${Rr + 4} 150 Q${Rr - 6} 100 176 94 Q160 92 140 100 Q118 108 ${L + 6} 130 Q${L} 138 ${L - 4} 150 Z`, { fill: H });
    for (const sg of [-1, 1]) {
      const x0 = 150 + sg * (W + 4);
      front += P(`M${x0} 140 Q${x0 + sg * 22} 190 ${x0 + sg * 6} 240 Q${x0 + sg * 24} 290 ${x0 + sg * 8} 370 L${x0 - sg * 14} 370 Q${x0 + sg * 2} 290 ${x0 - sg * 14} 240 Q${x0 + sg * 2} 190 ${x0 - sg * 12} 150 Z`, { fill: H });
      front += strand(`M${x0} 170 Q${x0 + sg * 14} 200 ${x0 + sg * 2} 240 Q${x0 + sg * 16} 290 ${x0 + sg * 2} 360`, 2.2, '.6');
    }
  } else if (style === 'Bob') {
    back += P(`M${L - 12} 140 Q${L - 18} 64 150 56 Q${Rr + 18} 64 ${Rr + 12} 140 L${Rr + 16} 222 Q${Rr} 236 ${Rr - 14} 226 L${L + 14} 226 Q${L} 236 ${L - 16} 222 Z`, { fill: Hb });
    front += P(`M${L - 6} 140 Q${L - 10} 64 150 56 Q${Rr + 10} 64 ${Rr + 6} 140 Q${Rr - 4} 100 170 96 Q140 94 118 104 Q${L + 6} 116 ${L - 6} 140 Z`, { fill: H });
    front += P(`M${L - 8} 130 Q${L - 10} 190 ${L - 4} 228 L${L + 14} 226 Q${L + 6} 190 ${L + 6} 140 Z`, { fill: H }) + P(`M${Rr + 8} 130 Q${Rr + 10} 190 ${Rr + 4} 228 L${Rr - 14} 226 Q${Rr - 6} 190 ${Rr - 6} 140 Z`, { fill: H });
    front += strand('M120 74 Q146 62 176 70 M106 100 Q130 86 160 84', 2.6, '.7');
  } else if (style === 'Pixie') {
    front += P(`M${L - 2} 146 Q${L - 6} 66 150 58 Q${Rr + 6} 66 ${Rr + 2} 138 Q${Rr - 6} 108 ${Rr - 14} 104 Q190 120 168 116 Q140 112 118 122 Q104 128 ${L + 2} 140 Z`, { fill: H });
    front += strand('M110 84 Q140 66 176 72 M114 104 Q146 92 178 100 M182 76 Q198 90 202 108', 2.6);
  } else if (style === 'High ponytail') {
    back += P('M168 52 Q218 40 228 110 Q236 190 214 250 Q200 200 206 150 Q208 100 176 72 Z', { fill: Hb });
    front += P(`M${L - 1} 142 Q${L - 4} 68 150 60 Q${Rr + 4} 68 ${Rr + 1} 142 Q${Rr - 4} 108 ${Rr - 14} 100 Q176 92 150 92 Q124 92 ${L + 14} 100 Q${L + 4} 108 ${L - 1} 142 Z`, { fill: H });
    front += C(170, 58, 8, { fill: dark }) + strand('M112 92 Q132 70 168 60 M190 96 Q182 74 170 62', 2.4);
  } else if (style === 'Top bun') {
    front += P(`M${L - 1} 142 Q${L - 4} 70 150 62 Q${Rr + 4} 70 ${Rr + 1} 142 Q${Rr - 4} 108 ${Rr - 14} 100 Q176 92 150 92 Q124 92 ${L + 14} 100 Q${L + 4} 108 ${L - 1} 142 Z`, { fill: H });
    front += C(150, 40, 30, { fill: H }) + C(138, 34, 14, { fill: H }) + C(164, 36, 15, { fill: H });
    front += strand('M128 36 Q150 18 172 34 M134 52 Q150 44 168 52', 2.4) + P('M130 66 Q150 74 170 66', { fill: 'none', stroke: dark, stroke_width: 4 });
    front += P(`M${L + 2} 130 Q${L - 6} 160 ${L + 2} 190`, { fill: 'none', stroke: base, stroke_width: 2.2, opacity: '.8' });
  } else if (style === 'Box braids') {
    back += P(`M${L - 12} 150 Q${L - 20} 70 150 58 Q${Rr + 20} 70 ${Rr + 12} 150 L${Rr + 18} 380 L${L - 18} 380 Z`, { fill: Hb });
    front += P(`M${L - 4} 150 Q${L - 6} 66 150 58 Q${Rr + 6} 66 ${Rr + 4} 150 Q${Rr - 4} 104 172 96 Q150 90 128 96 Q${L + 4} 104 ${L - 4} 150 Z`, { fill: H });
    for (const k of range(8)) front += P(`M${116 + k * 9.5} 64 L${112 + k * 10} 96`, { fill: 'none', stroke: dark, stroke_width: 1.5, opacity: '.6' });
    for (const sg of [-1, 1]) {
      for (const j of range(3)) {
        const x = 150 + sg * (W - 2 + j * 7);
        front += P(`M${x} 140 L${x + sg * (4 + j * 2)} 380`, { fill: 'none', stroke: H, stroke_width: 7, stroke_linecap: 'round' });
        for (const yy of range(150, 380, 12)) {
          const xx = x + (sg * (4 + j * 2) * (yy - 140)) / 240;
          front += P(`M${xx - 3} ${yy} l3 4 l3 -4`, { fill: 'none', stroke: dark, stroke_width: 1.2, opacity: '.7' });
        }
      }
    }
  } else if (style === 'Curls') {
    back += P(`M${L - 26} 150 Q${L - 34} 60 150 46 Q${Rr + 34} 60 ${Rr + 26} 150 Q${Rr + 40} 230 ${Rr + 22} 300 L${L - 22} 300 Q${L - 40} 230 ${L - 26} 150 Z`, { fill: Hb });
    for (const k of range(34)) {
      const x = 70 + ((k * 47) % 160);
      const y = 50 + ((k * 31) % 240);
      if (x > 104 && x < 196 && y > 96 && y < 240) continue;
      if (fit && y < 100 && ((x - 150) / 80) ** 2 + ((y - 128) / 84) ** 2 > 1) continue; // no loose curl beside his head
      back += C(x, y, 16, { fill: Hb }) + P(`M${x - 7} ${y + 2} q7 -9 14 0`, { fill: 'none', stroke: mid, stroke_width: 2, opacity: '.8' });
    }
    front += P(`M${L - 6} 146 Q${L - 10} 64 150 54 Q${Rr + 10} 64 ${Rr + 6} 146 Q${Rr - 2} 104 176 98 Q150 92 124 98 Q${L + 2} 104 ${L - 6} 146 Z`, { fill: H });
    for (const [x, y] of [[116, 82], [134, 72], [152, 68], [170, 72], [186, 82]] as const) {
      front += C(x, y, 12, { fill: H }) + P(`M${x - 6} ${y + 2} q6 -8 12 0`, { fill: 'none', stroke: hi, stroke_width: 1.8, opacity: '.7' });
    }
  } else if (['Locs fade', 'High top fade', 'Low taper', 'Mohawk'].includes(style)) {
    front += P(`M${L - 1} 146 Q${L - 3} 100 ${L + 10} 86 L${L + 16} 120 Q${L + 6} 124 ${L - 1} 146 Z`, { fill: dark, opacity: '.38' });
    front += P(`M${Rr + 1} 146 Q${Rr + 3} 100 ${Rr - 10} 86 L${Rr - 16} 120 Q${Rr - 6} 124 ${Rr + 1} 146 Z`, { fill: dark, opacity: '.38' });
    if (style === 'Locs fade') {
      front += P(`M${L + 8} 106 Q${L + 4} 66 150 56 Q${Rr - 4} 66 ${Rr - 8} 106 Q176 96 150 96 Q124 96 ${L + 8} 106 Z`, { fill: Hb });
      const locs = [[108, 66, 96, 118], [118, 58, 108, 112], [130, 52, 122, 108], [142, 50, 138, 106], [156, 50, 160, 106], [168, 52, 178, 108], [180, 58, 192, 112], [190, 66, 204, 118], [124, 46, 104, 92], [176, 46, 196, 92], [150, 44, 150, 100], [136, 44, 120, 98], [164, 44, 180, 98]] as const;
      for (const [x0, y0, x1, y1] of locs) {
        const pth = `M${x0} ${y0} Q${x0 + (x1 - x0) * 0.2} ${y0 - 16} ${x0 + (x1 - x0) * 0.6} ${y0 + (y1 - y0) * 0.35} T${x1} ${y1}`;
        front += P(pth, { fill: 'none', stroke: H, stroke_width: 10, stroke_linecap: 'round' });
        front += P(pth, { fill: 'none', stroke: dark, stroke_width: 10, stroke_dasharray: '1.5 5', stroke_linecap: 'butt', opacity: '.4' });
        front += P(pth, { fill: 'none', stroke: hi, stroke_width: 2, stroke_linecap: 'round', opacity: '.35' });
      }
    } else if (style === 'High top fade') {
      front += P(`M${L + 10} 104 L${L + 4} 18 Q${L + 6} 6 120 6 L180 6 Q${Rr - 6} 6 ${Rr - 4} 18 L${Rr - 10} 104 Q176 96 150 96 Q124 96 ${L + 10} 104 Z`, { fill: H });
      for (const k of range(90)) {
        const x = 100 + ((k * 37) % 100);
        const y = 12 + ((k * 53) % 86);
        front += C(x, y, 1.4, { fill: k % 3 ? hi : dark, opacity: '.45' });
      }
      front += P(`M${L + 4} 18 L${Rr - 4} 18`, { fill: 'none', stroke: hi, stroke_width: 2, opacity: '.5' });
    } else if (style === 'Low taper') {
      front += P(`M${L + 4} 120 Q${L} 68 150 60 Q${Rr} 68 ${Rr - 4} 120 Q${Rr - 8} 104 ${Rr - 16} 98 L${L + 16} 98 Q${L + 8} 104 ${L + 4} 120 Z`, { fill: H });
      for (const k of range(8)) front += P(`M${110 + k * 11} 70 q2 12 -2 24`, { fill: 'none', stroke: hi, stroke_width: 1.8, opacity: '.6' });
      front += P(`M${L + 16} 98 L${Rr - 16} 98`, { fill: 'none', stroke: dark, stroke_width: 2.2 });
    } else {
      front += P('M126 102 L124 56 L132 62 L132 30 L140 40 L146 14 L152 34 L160 20 L162 44 L170 36 L168 62 L176 58 L174 102 Q150 94 126 102 Z', { fill: H });
      for (const k of range(7)) front += P(`M${132 + k * 6} 98 L${134 + k * 5} ${48 + Math.abs(k - 3) * 6}`, { fill: 'none', stroke: hi, stroke_width: 1.6, opacity: '.6' });
      for (const k of range(50)) {
        const x = 96 + ((k * 37) % 110);
        const y = 70 + ((k * 53) % 40);
        if (!(x > 130 && x < 170)) front += C(x, y, 0.9, { fill: dark, opacity: '.45' });
      }
    }
  } else if (style === 'Curtain bangs') {
    back += P(`M${L - 12} 150 Q${L - 20} 70 150 58 Q${Rr + 20} 70 ${Rr + 12} 150 L${Rr + 16} 300 L${Rr + 18} 380 L${L - 18} 380 L${L - 16} 300 Z`, { fill: Hb });
    front += P(`M${L - 4} 150 Q${L - 6} 66 150 58 Q${Rr + 6} 66 ${Rr + 4} 150 Q${Rr - 2} 118 ${Rr - 12} 104 Q176 92 152 96 Q150 92 148 96 Q124 92 ${L + 12} 104 Q${L + 2} 118 ${L - 4} 150 Z`, { fill: H });
    front += P(`M150 92 Q126 96 ${L + 14} 116 Q${L + 4} 134 ${L + 2} 160 L${L - 6} 150 Q${L - 2} 110 150 92 Z`, { fill: H }) + P(`M150 92 Q174 96 ${Rr - 14} 116 Q${Rr - 4} 134 ${Rr - 2} 160 L${Rr + 6} 150 Q${Rr + 2} 110 150 92 Z`, { fill: H });
    front += P(`M${L - 6} 140 Q${L - 14} 240 ${L - 8} 380 L${L + 14} 380 Q${L + 8} 240 ${L + 8} 150 Z`, { fill: H }) + P(`M${Rr + 6} 140 Q${Rr + 14} 240 ${Rr + 8} 380 L${Rr - 14} 380 Q${Rr - 8} 240 ${Rr - 8} 150 Z`, { fill: H });
    front += strand('M146 96 Q124 104 112 128 M154 96 Q176 104 188 128 M120 74 Q136 64 148 64', 2.4, '.7');
  } else if (style === 'Space buns') {
    front += P(`M${L - 1} 142 Q${L - 4} 68 150 60 Q${Rr + 4} 68 ${Rr + 1} 142 Q${Rr - 4} 108 ${Rr - 14} 100 Q176 92 150 92 Q124 92 ${L + 14} 100 Q${L + 4} 108 ${L - 1} 142 Z`, { fill: H });
    for (const x of [104, 196]) {
      front += C(x, 52, 24, { fill: H }) + P(`M${x - 14} 48 Q${x} 34 ${x + 14} 48 M${x - 12} 60 Q${x} 50 ${x + 12} 60`, { fill: 'none', stroke: hi, stroke_width: 2.2, opacity: '.7' });
    }
    front += P('M150 60 L150 92', { fill: 'none', stroke: dark, stroke_width: 2 });
  } else if (style === 'Wolf cut') {
    back += P(`M${L - 18} 150 Q${L - 24} 64 150 52 Q${Rr + 24} 64 ${Rr + 18} 150 L${Rr + 22} 200 L${Rr + 8} 196 L${Rr + 20} 250 L${Rr} 236 L${Rr + 6} 280 L${L - 6} 280 L${L} 236 L${L - 20} 250 L${L - 8} 196 L${L - 22} 200 Z`, { fill: Hb });
    front += P(`M${L - 10} 150 Q${L - 14} 62 150 54 Q${Rr + 14} 62 ${Rr + 10} 150 L${Rr} 128 L${Rr - 6} 112 L${Rr - 14} 120 L${Rr - 18} 100 L176 116 L168 98 L158 114 L150 96 L140 116 L132 98 L122 118 L114 100 L${L + 14} 120 L${L + 6} 112 L${L} 128 Z`, { fill: H });
    front += strand('M112 66 Q136 56 160 58 M170 60 Q190 66 204 84 M100 96 Q92 120 94 150', 2.6, '.7');
  } else if (style === 'Afro puff') {
    back += C(150, 36, 50, { fill: Hb });
    for (const k of range(18)) {
      const a = (Math.PI * 2 * k) / 18;
      back += C(150 + Math.cos(a) * 46, 36 + Math.sin(a) * 46, 10, { fill: Hb });
    }
    for (const k of range(24)) {
      const x = 110 + ((k * 37) % 80);
      const y = 0 + ((k * 29) % 70);
      back += P(`M${x} ${y} q4 -5 8 0`, { fill: 'none', stroke: hi, stroke_width: 1.6, opacity: '.55' });
    }
    front += P(`M${L - 1} 142 Q${L - 4} 74 150 66 Q${Rr + 4} 74 ${Rr + 1} 142 Q${Rr - 4} 108 ${Rr - 14} 100 Q176 92 150 92 Q124 92 ${L + 14} 100 Q${L + 4} 108 ${L - 1} 142 Z`, { fill: H });
    front += P('M112 74 Q150 60 188 74', { fill: 'none', stroke: dark, stroke_width: 5 });
    front += strand('M116 92 Q136 78 150 76 M184 92 Q164 78 150 76', 2.2);
  } else if (['Slicked back', 'Crew cut', 'Undercut', 'French crop', '360 waves', 'Cornrows', 'Bald'].includes(style)) {
    const fade = (op: string): string =>
      P(`M${L - 1} 146 Q${L - 3} 100 ${L + 10} 86 L${L + 16} 120 Q${L + 6} 124 ${L - 1} 146 Z`, { fill: dark, opacity: op }) +
      P(`M${Rr + 1} 146 Q${Rr + 3} 100 ${Rr - 10} 86 L${Rr - 16} 120 Q${Rr - 6} 124 ${Rr + 1} 146 Z`, { fill: dark, opacity: op });
    const cap = `M${L - 1} 140 Q${L - 4} 70 150 62 Q${Rr + 4} 70 ${Rr + 1} 140 Q${Rr - 4} 110 ${Rr - 14} 100 Q176 92 150 92 Q124 92 ${L + 14} 100 Q${L + 4} 110 ${L - 1} 140 Z`;
    if (style === 'Slicked back') {
      front += P(`M${L - 2} 140 Q${L - 6} 60 150 48 Q${Rr + 6} 60 ${Rr + 2} 140 Q${Rr - 4} 108 ${Rr - 14} 98 Q176 90 150 90 Q124 90 ${L + 14} 98 Q${L + 4} 108 ${L - 2} 140 Z`, { fill: H });
      for (const k of range(7)) front += P(`M${112 + k * 12} 94 Q${116 + k * 11} 66 ${124 + k * 9} 52`, { fill: 'none', stroke: hi, stroke_width: 2, opacity: '.6' });
      front += E(132, 64, 16, 6, { fill: '#FFFFFF', opacity: '.3', filter: B(d + 'b2') });
    } else if (style === 'Crew cut') {
      front += fade('.35');
      front += P(`M${L + 6} 110 Q${L + 2} 66 150 58 Q${Rr - 2} 66 ${Rr - 6} 110 Q${Rr - 12} 100 176 98 Q160 92 150 96 Q138 92 124 98 Q${L + 12} 100 ${L + 6} 110 Z`, { fill: H });
      for (const k of range(9)) front += P(`M${112 + k * 9.5} 70 l-1 22`, { fill: 'none', stroke: hi, stroke_width: 1.6, opacity: '.55' });
    } else if (style === 'Undercut') {
      front += fade('.45');
      front += P(`M${L + 8} 112 Q${L} 58 140 48 Q${Rr + 6} 46 ${Rr + 4} 92 Q${Rr} 110 ${Rr - 6} 120 Q${Rr - 12} 100 186 94 Q160 86 132 96 Q${L + 18} 102 ${L + 8} 112 Z`, { fill: H });
      front += strand('M112 76 Q150 52 196 70 M120 90 Q160 68 204 92 M132 58 Q160 50 188 58', 2.6);
    } else if (style === 'French crop') {
      front += fade('.35');
      front += P(`M${L + 6} 116 Q${L + 2} 64 150 56 Q${Rr - 2} 64 ${Rr - 6} 116 L${Rr - 10} 110 L${L + 10} 110 Z`, { fill: H });
      front += P(`M${L + 10} 110 L${Rr - 10} 110`, { fill: 'none', stroke: dark, stroke_width: 3 });
      for (const k of range(10)) front += P(`M${108 + k * 9.5} 66 l-2 40`, { fill: 'none', stroke: hi, stroke_width: 1.6, opacity: '.55' });
    } else if (style === '360 waves') {
      front += P(cap, { fill: H, opacity: '.92' });
      for (const r of range(6)) front += P(`M${150 - 14 - r * 9} ${98 - r * 2} Q150 ${58 - r * 2 + r * 6} ${150 + 14 + r * 9} ${98 - r * 2}`, { fill: 'none', stroke: hi, stroke_width: 1.8, opacity: '.45' });
    } else if (style === 'Cornrows') {
      front += P(cap, { fill: dark, opacity: '.75' });
      for (const k of range(7)) {
        const x0 = 112 + k * 12.5;
        const pth = `M${x0} 98 Q${150 + (x0 - 150) * 1.02} 78 ${150 + (x0 - 150) * 0.7} 70`;
        front += P(pth, { fill: 'none', stroke: H, stroke_width: 7, stroke_linecap: 'butt' });
        front += P(pth, { fill: 'none', stroke: dark, stroke_width: 7, stroke_dasharray: '2 4', opacity: '.5' });
      }
    } else {
      front += E(128, 86, 22, 10, { fill: '#FFFFFF', opacity: '.35', filter: B(d + 'b4') });
      front += P(cap, { fill: dark, opacity: '.08' });
    }
    return [back, front];
  } else if (style === 'Shoulder length') {
    back += P(`M${L - 12} 150 Q${L - 18} 66 150 56 Q${Rr + 18} 66 ${Rr + 12} 150 L${Rr + 14} 250 L${L - 14} 250 Z`, { fill: Hb });
    front += P(`M${L - 4} 150 Q${L - 8} 62 150 56 Q${Rr + 8} 62 ${Rr + 4} 150 Q${Rr - 4} 104 172 96 Q150 92 150 92 Q150 92 128 96 Q${L + 4} 104 ${L - 4} 150 Z`, { fill: H });
    front += P(`M${L - 6} 140 Q${L - 12} 200 ${L - 6} 252 L${L + 12} 250 Q${L + 8} 200 ${L + 8} 150 Z`, { fill: H }) + P(`M${Rr + 6} 140 Q${Rr + 12} 200 ${Rr + 6} 252 L${Rr - 12} 250 Q${Rr - 8} 200 ${Rr - 8} 150 Z`, { fill: H });
    front += P('M150 58 L150 92', { fill: 'none', stroke: dark, stroke_width: 2 }) + strand('M120 70 Q136 62 148 62 M180 70 Q164 62 152 62', 2.4);
  } else if (style === 'Lob') {
    back += P(`M${L - 12} 140 Q${L - 18} 64 150 56 Q${Rr + 18} 64 ${Rr + 12} 140 L${Rr + 16} 262 L${L - 16} 262 Z`, { fill: Hb });
    front += P(`M${L - 6} 140 Q${L - 10} 64 150 56 Q${Rr + 10} 64 ${Rr + 6} 140 Q${Rr - 4} 100 168 96 Q140 94 118 104 Q${L + 6} 116 ${L - 6} 140 Z`, { fill: H });
    front += P(`M${L - 8} 130 Q${L - 12} 200 ${L - 6} 262 L${L + 12} 260 Q${L + 6} 200 ${L + 6} 140 Z`, { fill: H }) + P(`M${Rr + 8} 130 Q${Rr + 12} 200 ${Rr + 6} 262 L${Rr - 12} 260 Q${Rr - 6} 200 ${Rr - 6} 140 Z`, { fill: H });
    front += P('M124 58 L122 98', { fill: 'none', stroke: dark, stroke_width: 2 }) + strand('M128 66 Q160 60 190 80 M104 110 Q98 180 104 250', 2.4, '.6');
  } else if (style === 'Low ponytail') {
    front += P(`M${L - 1} 142 Q${L - 4} 68 150 60 Q${Rr + 4} 68 ${Rr + 1} 142 Q${Rr - 4} 108 ${Rr - 14} 100 Q176 92 150 92 Q124 92 ${L + 14} 100 Q${L + 4} 108 ${L - 1} 142 Z`, { fill: H });
    front += P(`M${Rr - 2} 170 Q${Rr + 22} 200 ${Rr + 8} 260 Q${Rr} 300 ${Rr + 10} 340 Q${Rr - 10} 300 ${Rr - 8} 260 Q${Rr - 2} 220 ${Rr - 12} 186 Z`, { fill: H });
    front += C(Rr - 4, 176, 6, { fill: dark }) + strand(`M${Rr + 4} 200 Q${Rr + 10} 260 ${Rr + 4} 320 M112 92 Q132 70 168 64`, 2.2);
  } else if (style === 'Half-up') {
    back += P(`M${L - 12} 150 Q${L - 20} 70 150 58 Q${Rr + 20} 70 ${Rr + 12} 150 L${Rr + 16} 300 L${Rr + 18} 380 L${L - 18} 380 L${L - 16} 300 Z`, { fill: Hb });
    front += P(`M${L - 4} 150 Q${L - 6} 66 150 58 Q${Rr + 6} 66 ${Rr + 4} 150 Q${Rr - 4} 104 172 96 Q150 92 128 96 Q${L + 4} 104 ${L - 4} 150 Z`, { fill: H });
    front += P(`M${L - 6} 150 Q${L - 14} 240 ${L - 8} 380 L${L + 14} 380 Q${L + 8} 240 ${L + 8} 160 Z`, { fill: H }) + P(`M${Rr + 6} 150 Q${Rr + 14} 240 ${Rr + 8} 380 L${Rr - 14} 380 Q${Rr - 8} 240 ${Rr - 8} 160 Z`, { fill: H });
    front += strand('M110 98 Q130 70 150 62 M190 98 Q170 70 150 62', 2.4);
  } else if (style === 'Two plaits') {
    front += P(`M${L - 1} 142 Q${L - 4} 68 150 60 Q${Rr + 4} 68 ${Rr + 1} 142 Q${Rr - 4} 108 ${Rr - 14} 100 Q176 92 150 92 Q124 92 ${L + 14} 100 Q${L + 4} 108 ${L - 1} 142 Z`, { fill: H });
    front += P('M150 60 L150 92', { fill: 'none', stroke: dark, stroke_width: 2 });
    for (const sg of [-1, 1]) {
      const x0 = 150 + sg * (W + 2);
      for (const k of range(11)) {
        const y = 160 + k * 18;
        front += E(x0 + sg * (k * 0.6), y, 11 - k * 0.3, 11, { fill: H }) + P(`M${x0 + sg * (k * 0.6) - 8} ${y - 4} q8 8 16 0`, { fill: 'none', stroke: dark, stroke_width: 1.4, opacity: '.6' });
      }
      front += C(x0 + sg * 7, 362, 5, { fill: '#E05A7A' });
    }
  } else if (style === 'Low bun') {
    back += E(150, 232, 34, 14, { fill: Hb });
    front += P(`M${L - 1} 142 Q${L - 4} 68 150 60 Q${Rr + 4} 68 ${Rr + 1} 142 Q${Rr - 4} 108 ${Rr - 14} 100 Q176 92 150 92 Q124 92 ${L + 14} 100 Q${L + 4} 108 ${L - 1} 142 Z`, { fill: H });
    front += P('M150 60 L150 92', { fill: 'none', stroke: dark, stroke_width: 2 }) + strand('M120 70 Q136 62 148 62 M180 70 Q164 62 152 62', 2.4);
  } else if (style === 'Shag') {
    back += P(`M${L - 16} 150 Q${L - 22} 62 150 52 Q${Rr + 22} 62 ${Rr + 16} 150 L${Rr + 18} 210 L${Rr + 4} 204 L${Rr + 12} 244 L${L - 12} 244 L${L - 4} 204 L${L - 18} 210 Z`, { fill: Hb });
    front += P(`M${L - 8} 150 Q${L - 12} 60 150 52 Q${Rr + 12} 60 ${Rr + 8} 150 Q${Rr} 116 ${Rr - 10} 108 L184 122 L176 104 L164 118 L156 100 L150 116 L144 100 L136 118 L124 104 L116 122 L${L + 10} 108 Q${L} 116 ${L - 8} 150 Z`, { fill: H });
    front += strand('M104 96 Q94 130 98 170 M196 96 Q206 130 202 170 M118 66 Q146 56 174 64', 2.4, '.7');
  } else if (style === 'Bantu knots') {
    front += P(`M${L - 1} 142 Q${L - 4} 70 150 62 Q${Rr + 4} 70 ${Rr + 1} 142 Q${Rr - 4} 108 ${Rr - 14} 100 Q176 92 150 92 Q124 92 ${L + 14} 100 Q${L + 4} 108 ${L - 1} 142 Z`, { fill: dark, opacity: '.7' });
    for (const [x, y] of [[108, 86], [130, 68], [150, 58], [170, 68], [192, 86], [118, 104], [182, 104], [150, 82]] as const) {
      front += C(x, y, 12, { fill: H }) + P(`M${x - 6} ${y} a6 6 0 1 1 6 6 a3 3 0 1 1 -3 -3`, { fill: 'none', stroke: dark, stroke_width: 1.6, opacity: '.7' });
    }
  } else if (style === 'Side swept') {
    back += P(`M${L - 10} 150 Q${L - 18} 70 150 58 Q${Rr + 26} 70 ${Rr + 22} 150 L${Rr + 28} 300 L${Rr + 26} 380 L${L - 6} 380 L${L - 12} 300 Z`, { fill: Hb });
    front += P(`M${L - 4} 150 Q${L - 8} 64 126 56 Q${Rr + 14} 60 ${Rr + 8} 150 Q${Rr} 110 180 100 Q150 92 118 112 Q${L + 4} 124 ${L - 4} 150 Z`, { fill: H });
    front += P(`M${Rr + 4} 130 Q${Rr + 24} 230 ${Rr + 16} 380 L${Rr - 8} 380 Q${Rr} 230 ${Rr - 10} 150 Z`, { fill: H });
    front += P('M118 58 L116 104', { fill: 'none', stroke: dark, stroke_width: 2 }) + strand(`M124 64 Q170 64 204 100 M${Rr + 8} 170 Q${Rr + 18} 260 ${Rr + 12} 370`, 2.4, '.7');
  } else if (style === 'Dreads') {
    back += P(`M${L - 14} 150 Q${L - 20} 62 150 52 Q${Rr + 20} 62 ${Rr + 14} 150 L${Rr + 20} 320 L${L - 20} 320 Z`, { fill: Hb });
    for (const k of range(10)) {
      const x = L - 16 + (k * (2 * W + 32)) / 9;
      back += P(`M${fx(x, 0)} 150 Q${fx(x + 4, 0)} 240 ${fx(x - 2, 0)} 324`, { fill: 'none', stroke: dark, stroke_width: 3, opacity: '.5' });
    }
    front += P(`M${L - 6} 140 Q${L - 10} 64 150 56 Q${Rr + 10} 64 ${Rr + 6} 140 Q${Rr - 4} 104 172 96 Q150 92 128 96 Q${L + 4} 104 ${L - 6} 140 Z`, { fill: H });
    for (const sg of [-1, 1]) {
      for (const j of range(3)) {
        const x0 = 150 + sg * (W - 10 + j * 9);
        const pth = `M${x0} ${100 + j * 6} Q${x0 + sg * (10 + j * 4)} 200 ${x0 + sg * (4 + j * 5)} ${300 + j * 8}`;
        front += P(pth, { fill: 'none', stroke: H, stroke_width: 11, stroke_linecap: 'round' });
        front += P(pth, { fill: 'none', stroke: dark, stroke_width: 11, stroke_dasharray: '1.5 6', opacity: '.45' });
      }
    }
    for (const x of [118, 134, 150, 166, 182]) {
      const pth = `M${x} 62 Q${x + (x - 150) * 0.4} 76 ${x + (x - 150) * 0.6} 98`;
      front += P(pth, { fill: 'none', stroke: H, stroke_width: 10, stroke_linecap: 'round' }) + P(pth, { fill: 'none', stroke: dark, stroke_width: 10, stroke_dasharray: '1.5 6', opacity: '.45' });
    }
  } else if (style === 'Half-up bun') {
    back += P(`M${L - 14} 150 Q${L - 20} 66 150 56 Q${Rr + 20} 66 ${Rr + 14} 150 Q${Rr + 24} 210 ${Rr + 12} 270 Q${Rr + 20} 300 ${Rr + 8} 320 L${L - 8} 320 Q${L - 20} 300 ${L - 12} 270 Q${L - 24} 210 ${L - 14} 150 Z`, { fill: Hb });
    front += P(`M${L - 4} 146 Q${L - 8} 66 150 58 Q${Rr + 8} 66 ${Rr + 4} 146 Q${Rr - 4} 108 ${Rr - 14} 100 Q176 92 150 92 Q124 92 ${L + 14} 100 Q${L + 4} 108 ${L - 4} 146 Z`, { fill: H });
    for (const sg of [-1, 1]) {
      const x0 = 150 + sg * (W + 2);
      front += P(`M${x0} 140 Q${x0 + sg * 18} 200 ${x0 + sg * 6} 250 Q${x0 + sg * 16} 280 ${x0 + sg * 4} 310 L${x0 - sg * 12} 300 Q${x0} 270 ${x0 - sg * 10} 240 Q${x0 + sg * 2} 200 ${x0 - sg * 10} 150 Z`, { fill: H });
      front += strand(`M${x0} 170 Q${x0 + sg * 12} 210 ${x0 + sg * 2} 250 Q${x0 + sg * 10} 280 ${x0} 300`, 2.2, '.6');
    }
    front += C(150, 44, 20, { fill: H }) + P('M136 58 Q150 64 164 58', { fill: 'none', stroke: dark, stroke_width: 4 });
    front += strand('M110 96 Q130 70 148 60 M190 96 Q170 70 152 60 M140 36 Q150 28 160 36', 2.4);
  }
  return [back, front + (style !== 'Afro' ? shade : '')];
}

/** Overlay that turns any style greasy, frizzy and thin before day 30. */
export function hairNeglect(style: string, W: number, d: string, n: number, hc: readonly string[], sk: readonly string[]): string {
  let o = '';
  const L = 150 - W;
  const Rr = 150 + W;
  o += P(`M${L + 18} 74 Q${L + 40} 60 ${L + 62} 60 M${Rr - 50} 62 Q${Rr - 30} 66 ${Rr - 14} 80`, { fill: 'none', stroke: '#F4F0C8', stroke_width: 2.6, stroke_linecap: 'round', opacity: fx(Math.min(0.8, n * 1.3), 2) });
  if (LONG.has(style)) {
    for (const k of range(pyInt(n * 14))) {
      const sg = k % 2 ? -1 : 1;
      const x = 150 + sg * (W + 4 + _r(k) * 10);
      const y = 130 + _r(k + 7) * 200;
      o += P(`M${x} ${y} q${fx(sg * (6 + _r(k + 3) * 10), 1)} ${fx(-6 + _r(k + 4) * 12, 1)} ${fx(sg * (10 + _r(k + 5) * 12), 1)} ${fx(4 + _r(k + 6) * 10, 1)}`, { fill: 'none', stroke: hc[2]!, stroke_width: 1.6, opacity: '.9' });
    }
  } else if (TEXTURED.has(style)) {
    for (const k of range(pyInt(n * 26))) {
      const a = _r(k) * 3.14;
      const x = 150 + Math.cos(a + 3.14) * (W + 30);
      const y = 96 - Math.sin(a) * 60;
      o += P(`M${fx(x, 0)} ${fx(y, 0)} l${fx((_r(k + 2) - 0.5) * 14, 1)} ${fx(-(4 + _r(k + 3) * 8), 1)}`, { fill: 'none', stroke: hc[2]!, stroke_width: 1.4, opacity: '.8' });
    }
    for (const k of range(pyInt(n * 20))) o += C(110 + _r(k * 3) * 80, 60 + _r(k * 5) * 50, 1.3, { fill: '#EFE9D6', opacity: '.9' });
  } else if (ROPES.has(style)) {
    for (const k of range(pyInt(n * 30))) {
      const x = L - 10 + _r(k * 7) * (2 * W + 20);
      const y = 60 + _r(k * 11) * 260;
      o += P(`M${fx(x, 0)} ${fx(y, 0)} l${fx((_r(k) - 0.5) * 8, 1)} ${fx(-(3 + _r(k + 1) * 5), 1)}`, { fill: 'none', stroke: hc[2]!, stroke_width: 1.2, opacity: '.7' });
    }
    for (const k of range(pyInt(n * 12))) o += C(L + _r(k * 13) * 2 * W, 70 + _r(k * 17) * 200, 1.4, { fill: '#EFE9D6', opacity: '.9' });
  } else {
    for (const k of range(pyInt(n * 16))) o += C(110 + _r(k * 3) * 80, 66 + _r(k * 5) * 30, 1.2, { fill: '#EFE9D6', opacity: '.9' });
  }
  if (n > 0.45 && style !== 'Bald' && style !== 'Buzz cut') {
    const r = (n - 0.45) / 0.55;
    o += E(150, 62 + r * 4, 8 + r * 26, 4 + r * 10, { fill: sk[0]!, opacity: '.95' });
    o += E(146, 60 + r * 4, 5 + r * 10, 2 + r * 3, { fill: '#FFFFFF', opacity: '.3', filter: B(d + 'b2') });
  }
  return o;
}

/** Mad-scientist side hair: messy frizzy clumps on each side of a bald head, tufts shooting out and up. */
export function wildSides(W: number, d: string, fill: string, top = 100, scale = 1.0): string {
  const rr = (k: number): number => pyMod(Math.sin(k * 12.9898 + 78.233) * 43758.5453, 1);
  let o = '';
  for (const sg of [-1, 1]) {
    const x0 = 150 + sg * (W - 2);
    const cx = x0 + sg * 4;
    const cy = top + 32;
    const n = 13;
    const tips: [number, number, number][] = [];
    const valleys: [number, number][] = [];
    for (const k of range(n)) {
      const t = radians(-84 + k * (170 / (n - 1)) + (rr(k + sg) - 0.5) * 10);
      const up = Math.max(0, -Math.sin(t));
      const r_tip = (34 + rr(k * 3 + sg) * 22 + up * 16 - Math.max(0, Math.sin(t)) * 10) * scale;
      tips.push([cx + sg * Math.cos(t) * r_tip, cy + Math.sin(t) * r_tip * 1.1, t]);
      const tv = t + radians(170 / (n - 1) / 2);
      const r_v = (22 + rr(k * 5 + 2 * sg) * 8) * scale;
      valleys.push([cx + sg * Math.cos(tv) * r_v, cy + Math.sin(tv) * r_v * 1.1]);
    }
    let path = `M${fx(x0, 1)} ${fx(cy - 40, 1)} `;
    for (const k of range(n)) {
      const [tx, ty] = tips[k]!;
      path += `Q${fx((tx + cx) / 2 + sg * 2, 1)} ${fx((ty + cy) / 2 + 6, 1)} ${fx(tx, 1)} ${fx(ty - 4, 1)} `;
      const [vx, vy] = valleys[k]!;
      path += `Q${fx((tx + vx) / 2, 1)} ${fx((ty + vy) / 2 - 2, 1)} ${fx(vx, 1)} ${fx(vy, 1)} `;
    }
    path += `L${fx(x0, 1)} ${fx(cy + 52, 1)} Z`;
    o += P(path, { fill });
    o += P(path, { fill: 'none', stroke: '#B5B5B5', stroke_width: 1.1, opacity: '.8' });
    for (const k of range(n)) {
      const [tx, ty] = tips[k]!;
      o += P(`M${fx((tx + cx) / 2, 1)} ${fx((ty + cy) / 2, 1)} q${fx(sg * 6, 1)} ${fx(-4 - rr(k) * 4, 1)} ${fx((tx - (tx + cx) / 2) * 0.8, 1)} ${fx((ty - (ty + cy) / 2) * 0.8 - 3, 1)}`, { fill: 'none', stroke: '#A0A0A0', stroke_width: 1.1, opacity: '.55' });
      if (k % 3 === 1) {
        o += P(`M${fx(tx, 1)} ${fx(ty - 4, 1)} q${fx(sg * (4 + rr(k + 9) * 6), 1)} ${fx(-6 - rr(k + 4) * 6, 1)} ${fx(sg * (8 + rr(k + 7) * 6), 1)} ${fx(-2 + rr(k + 3) * 4, 1)}`, { fill: 'none', stroke: '#CFCFCF', stroke_width: 1.2, stroke_linecap: 'round' });
      }
    }
  }
  return o;
}

/** Dirty, patchy regrowth on the sides of a bald head under neglect; long white sides at day 30. */
export function baldGrowth(W: number, d: string, b: number, hc: readonly string[], g = 'f'): string {
  let o = '';
  if (b >= 0.99 && g !== 'f') return '';
  if (b >= 0.99) {
    for (const sg of [-1, 1]) {
      const X0 = 150 + sg * (W - 4);
      o += P(`M${X0} 104 Q${X0 + sg * 30} 200 ${X0 + sg * 18} 300 Q${X0 + sg * 8} 360 ${X0 + sg * 26} 400 L${X0 + sg * 4} 400 ` + `Q${X0 - sg * 10} 350 ${X0 - sg * 2} 290 Q${X0 + sg * 6} 200 ${X0 - sg * 8} 130 Z`, { fill: '#EDEDED' });
      for (const k of range(4)) {
        o += P(`M${X0 + sg * (k * 4 - 2)} 140 Q${X0 + sg * (22 + k * 3)} 220 ${X0 + sg * (10 + k * 3)} 300 Q${X0 + sg * (6 + k * 2)} 350 ${X0 + sg * (20 + k * 3)} 392`, { fill: 'none', stroke: '#A9A9A9', stroke_width: 1.4, opacity: '.6' });
      }
    }
    return o;
  }
  const col = mix(hc[2]!, '#4A4128', 0.6);
  for (const sg of [-1, 1]) {
    const cx = 150 + sg * (W + 1);
    o += E(cx - sg * 4, 122, 8, 26, { fill: '#5A4A2A', opacity: fx(b * 0.4, 2), filter: B(d + 'b4') });
    for (const k of range(pyInt(b * 80))) {
      const x = cx + sg * (_r(k * 3 + sg) - 0.65) * 14;
      const y = 92 + _r(k * 7 + sg * 5) * 56;
      const ln = 3 + b * 10 * _r(k + 11);
      const ang = (_r(k + 2) - 0.5) * 1.6;
      o += P(`M${fx(x, 1)} ${fx(y, 1)} l${fx(Math.sin(ang) * ln, 1)} ${fx(-Math.cos(ang) * ln * 0.6 + ln * 0.4, 1)}`, { fill: 'none', stroke: col, stroke_width: 1.3, stroke_linecap: 'round', opacity: '.85' });
    }
    for (const k of range(pyInt(b * 7))) {
      const x = cx + sg * 2;
      const y = 96 + k * 7;
      o += P(`M${x} ${y} q${sg * (6 + b * 10)} ${3 + b * 4} ${sg * (4 + b * 12)} ${8 + b * 10}`, { fill: 'none', stroke: col, stroke_width: 1.5, opacity: '.85' });
    }
  }
  o += E(140, 82, 20, 7, { fill: '#F2EBC0', opacity: fx(0.15 + b * 0.3, 2), filter: B(d + 'b2') });
  return o;
}
