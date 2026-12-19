/**
 * Small drawings that move around Sam on the phone (M4b): his flies, smell lines and sparkle, the caress hearts and
 * the reward coins. Each is a tiny standalone SVG. The flies are animations/code/kit.py fly_svg, the smell lines are
 * the engine's own standard lines (studio2 smellLines), the sparkle is kit.py sparkles; the heart and the coin follow
 * the caress and reward videos (animations/videos/Grumani-caress.mp4, design/screens/Grumani-reward.png).
 */
import { smellLines } from './engine/studio2';

const doc = (w: number, h: number, inner: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${inner}</svg>`;

/** One fly, wings up (`flap` 0) or down (1), facing right. 28 x 22. */
export function flySvg(flap: 0 | 1): string {
  const w = flap ? 3.5 : 6.5;
  return doc(
    28,
    22,
    `<g transform="translate(14 11) scale(1.4)"><ellipse cx="-1" cy="-4" rx="5.5" ry="${w / 2}" fill="#E8F4FF" opacity=".9" stroke="#8a8a8a" stroke-width=".6"/>` +
      `<ellipse cx="-1" cy="4" rx="5.5" ry="${w / 2}" fill="#E8F4FF" opacity=".9" stroke="#8a8a8a" stroke-width=".6"/><ellipse cx="0" cy="0" rx="6" ry="4" fill="#1d1d1d"/><circle cx="5" cy="0" r="2.6" fill="#111"/></g>`,
  );
}

/** The standard three wavy smell lines (GRUMANI 2, decided 15 Dec). 30 x 66. */
export function smellSvg(): string {
  return doc(30, 66, smellLines(15, 63, 60, 2.6, '.85'));
}

/** A four-point twinkle (the sparkle after a perfect score). 24 x 24. */
export function sparkleSvg(col = '#FFE680'): string {
  return doc(24, 24, `<path d="M12 1 Q12 12 23 12 Q12 12 12 23 Q12 12 1 12 Q12 12 12 1 Z" fill="${col}"/>`);
}

/** A heart (the caress). 24 x 22. */
export function heartSvg(col = '#FF5A7A'): string {
  return doc(24, 22, `<path d="M12 21 C4 15 1 11 1 7 C1 3.7 3.6 1 6.8 1 C9 1 10.8 2.2 12 4 C13.2 2.2 15 1 17.2 1 C20.4 1 23 3.7 23 7 C23 11 20 15 12 21 Z" fill="${col}"/><ellipse cx="7" cy="6" rx="2.6" ry="1.6" fill="#FFFFFF" opacity=".45"/>`);
}

/** A gold coin stamped with a "g" (GRUMANI 4 "Every reward feels good"). 32 x 32. */
export function coinSvg(): string {
  return doc(
    32,
    32,
    '<circle cx="16" cy="16" r="15" fill="#E8A417"/><circle cx="16" cy="15" r="13" fill="#F5C33B"/><circle cx="16" cy="15" r="10" fill="none" stroke="#E8A417" stroke-width="1.6"/>' +
      '<text x="16" y="20" text-anchor="middle" font-family="Archivo Black, sans-serif" font-size="13" fill="#C98A10">g</text><ellipse cx="11" cy="9" rx="4" ry="2" fill="#FFFFFF" opacity=".45"/>',
  );
}

/** A confetti piece in the app's colours (black, lime, white, gold). 10 x 5. */
export function confettiSvg(col: string): string {
  return doc(10, 5, `<rect x="0" y="0" width="10" height="5" rx="1" fill="${col}"/>`);
}

/** Food that falls in the Feed game (Grumani-games.png 1 and 1b): burger (poses.py burger), apple, pizza, banana, broccoli, doughnut. 40 x 40. */
export const FOODS = ['burger', 'apple', 'pizza', 'banana', 'broccoli', 'donut'] as const;
export function foodSvg(kind: (typeof FOODS)[number]): string {
  const body: Record<(typeof FOODS)[number], string> = {
    burger:
      '<ellipse cx="20" cy="15" rx="15" ry="8" fill="#D9A04A"/><rect x="4" y="19" width="32" height="5" rx="2" fill="#5A3A20"/><rect x="5" y="23" width="30" height="3" rx="1" fill="#7FC05A"/><rect x="6" y="26" width="28" height="6" rx="3" fill="#E6B25A"/><circle cx="14" cy="12" r="1.2" fill="#FFF3C4"/><circle cx="24" cy="11" r="1.2" fill="#FFF3C4"/>',
    apple: '<path d="M20 12 C10 6 4 14 6 24 C8 34 15 37 20 34 C25 37 32 34 34 24 C36 14 30 6 20 12 Z" fill="#D93A3A"/><path d="M20 12 Q21 6 25 4" fill="none" stroke="#5A3A20" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="25" cy="7" rx="4" ry="2" fill="#4E9A5A"/><ellipse cx="13" cy="18" rx="3" ry="5" fill="#FFFFFF" opacity=".35"/>',
    pizza: '<path d="M6 8 L34 8 L20 36 Z" fill="#F2C14E"/><path d="M6 8 L34 8 L33 12 L7 12 Z" fill="#C98A3A"/><circle cx="16" cy="16" r="3" fill="#C0392B"/><circle cx="24" cy="18" r="2.6" fill="#C0392B"/><circle cx="20" cy="26" r="2.4" fill="#C0392B"/>',
    banana: '<path d="M8 10 Q10 32 34 30 Q30 27 28 25 Q14 24 12 9 Z" fill="#F2D24A"/><path d="M8 10 L11 8" stroke="#5A3A20" stroke-width="2.4" stroke-linecap="round"/><path d="M34 30 L36 29" stroke="#5A3A20" stroke-width="2" stroke-linecap="round"/>',
    broccoli: '<rect x="17" y="22" width="6" height="14" rx="2" fill="#7FC05A"/><circle cx="13" cy="17" r="7" fill="#3E8A3E"/><circle cx="27" cy="17" r="7" fill="#3E8A3E"/><circle cx="20" cy="11" r="8" fill="#4E9A4E"/>',
    donut: '<circle cx="20" cy="20" r="15" fill="#D9A04A"/><circle cx="20" cy="19" r="13" fill="#F2A0C8"/><circle cx="20" cy="20" r="5" fill="#FFFFFF" opacity="0"/><circle cx="20" cy="20" r="5" fill="#D9A04A"/><rect x="11" y="12" width="4" height="1.6" rx=".8" fill="#FFFFFF"/><rect x="24" y="14" width="4" height="1.6" rx=".8" fill="#7FD3FF"/><rect x="15" y="26" width="4" height="1.6" rx=".8" fill="#F2C14E"/>',
  };
  return doc(40, 40, body[kind]);
}

/** Loose rubbish for the Tidy game, the same four kinds the room's mess draws (room.py): pizza box, can, clothes, peel. 44 x 30. */
export const RUBBISH = ['box', 'can', 'clothes', 'peel'] as const;
export function rubbishSvg(kind: (typeof RUBBISH)[number], k = 0): string {
  const can = ['#C8323C', '#3A7BD5', '#4E9A5A'][k % 3]!;
  const cloth = ['#6C7FD6', '#B9BFC9', '#2A2B30'][k % 3]!;
  const body: Record<(typeof RUBBISH)[number], string> = {
    box: '<path d="M2 26 L42 26 L37 16 L-3 16 Z" fill="#D9B57A" transform="translate(3 0)"/><circle cx="17" cy="21" r="2.6" fill="#C0392B"/>',
    can: `<rect x="16" y="6" width="12" height="20" rx="2" fill="${can}"/><rect x="16" y="9" width="12" height="2" fill="#FFFFFF" opacity=".5"/>`,
    clothes: `<ellipse cx="22" cy="20" rx="20" ry="8" fill="${cloth}"/><ellipse cx="29" cy="15" rx="11" ry="6" fill="#E6E3DC"/>`,
    peel: '<path d="M8 26 Q22 8 36 26 Q22 18 8 26 Z" fill="#E2C44A"/>',
  };
  return doc(44, 30, body[kind]);
}

/** The bin in the Tidy game. 46 x 56. */
export function binSvg(): string {
  return doc(46, 56, '<rect x="4" y="8" width="38" height="6" rx="3" fill="#2A2B30"/><rect x="18" y="2" width="10" height="6" rx="2" fill="#2A2B30"/><path d="M7 16 L39 16 L35 54 L11 54 Z" fill="#3A3B40"/><path d="M16 22 L17 48 M23 22 L23 48 M30 22 L29 48" stroke="#55575F" stroke-width="3" stroke-linecap="round"/>');
}

/** The sponge in the Wash game (Grumani-games.png 5). 48 x 34. */
export function spongeSvg(): string {
  return doc(48, 34, '<rect x="2" y="4" width="44" height="28" rx="7" fill="#F2D24A"/><rect x="2" y="4" width="44" height="9" rx="5" fill="#7FC05A"/><circle cx="14" cy="22" r="2" fill="#D9B23A"/><circle cx="26" cy="25" r="2.4" fill="#D9B23A"/><circle cx="36" cy="20" r="1.8" fill="#D9B23A"/>');
}

/** A dirty spot to scrub off Sam (the grime of the neglect drawings). 40 x 30. */
export function dirtSvg(): string {
  return doc(40, 30, '<ellipse cx="20" cy="15" rx="18" ry="12" fill="#6E5A3A" opacity=".75"/><ellipse cx="14" cy="12" rx="6" ry="4" fill="#4A3A1E" opacity=".6"/><circle cx="27" cy="18" r="3" fill="#4A3A1E" opacity=".5"/>');
}

/** Soap suds. 30 x 22. */
export function sudsSvg(): string {
  return doc(30, 22, '<circle cx="9" cy="13" r="7" fill="#FFFFFF" opacity=".95"/><circle cx="19" cy="9" r="8" fill="#FFFFFF" opacity=".95"/><circle cx="23" cy="16" r="5" fill="#FFFFFF" opacity=".95"/><circle cx="17" cy="7" r="2" fill="#CFEFFF"/>');
}
