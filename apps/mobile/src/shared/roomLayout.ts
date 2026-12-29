import { FEET, SAM_UNITS } from './scene';

/**
 * Where things sit in a room on the screen (design/screens/build_home.py). Home, Decorate and the room itself all
 * measure with this, so an occupant stands on the same floor spot at the same size everywhere.
 */
/** The room picture's size in room units (make-rooms.py: the whole 600 x 600 room). */
export const ROOM_W = 600;
export const ROOM_H = 600;
/** build_home.py PAD: the room runs up behind the status bar. */
export const ROOM_PAD = 30;
/** How much the panel over the room's bottom edge covers (Home: the panel starts 20 points above the room's end). */
export const ROOM_UNDER_PANEL = 20;
/** How far down the room must show above the panel, in room units: his feet (528) and a little floor (owner, 19 Dec:
 * "show more of the room"; the whole width shows, ceiling to floor). */
export const ROOM_SHOWN = 565;

/** The room's height on Home for a screen: tall enough to show the room to ROOM_SHOWN at the full width, at most 58%. */
export function roomHeightFor(width: number, height: number): number {
  return Math.round(Math.min(height * 0.58, ROOM_PAD + ROOM_UNDER_PANEL + (ROOM_SHOWN * width) / ROOM_W));
}

/**
 * Where things sit for a room of this size: scale `s` room units to points, the picture's offset, the occupant's box.
 * The whole width of the room shows; on a short screen it shrinks so his feet still show, and the sides are the
 * walls' colour.
 */
export function roomLayout(width: number, height: number) {
  const s = Math.min(width / ROOM_W, (height - ROOM_PAD - ROOM_UNDER_PANEL) / ROOM_SHOWN);
  const imgW = ROOM_W * s;
  const offX = (width - imgW) / 2;
  const samH = SAM_UNITS * s;
  const feetX = offX + FEET[0] * s;
  const feetY = ROOM_PAD + FEET[1] * s;
  return { s, imgW, imgH: ROOM_H * s, offX, samH, samX: feetX - (samH * 420) / 640 / 2, samY: feetY - samH, feetX, feetY };
}
