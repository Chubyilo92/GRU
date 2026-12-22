import { drawBase, drawnOutfit, type BuiltLook, type Outfit } from '@grumani/config';
import type { CareView } from '@grumani/api';
import type { Mood, SamState } from '@grumani/avatar';

/**
 * Sam and his room as Home and the mini-games draw them (M4b). The room pictures are the day's stage of
 * design/renderer/room.py (days 0 to 10, and the tidied version once the room job is done), made by
 * apps/mobile/scripts/make-rooms.py.
 */
/* eslint-disable @typescript-eslint/no-require-imports -- React Native bundles pictures through require */
const ROOMS: Record<string, number> = {
  '00': require('../../assets/rooms/room-00.webp'),
  '00-tidy': require('../../assets/rooms/room-00-tidy.webp'),
  '01': require('../../assets/rooms/room-01.webp'),
  '01-tidy': require('../../assets/rooms/room-01-tidy.webp'),
  '02': require('../../assets/rooms/room-02.webp'),
  '02-tidy': require('../../assets/rooms/room-02-tidy.webp'),
  '03': require('../../assets/rooms/room-03.webp'),
  '03-tidy': require('../../assets/rooms/room-03-tidy.webp'),
  '04': require('../../assets/rooms/room-04.webp'),
  '04-tidy': require('../../assets/rooms/room-04-tidy.webp'),
  '05': require('../../assets/rooms/room-05.webp'),
  '05-tidy': require('../../assets/rooms/room-05-tidy.webp'),
  '06': require('../../assets/rooms/room-06.webp'),
  '06-tidy': require('../../assets/rooms/room-06-tidy.webp'),
  '07': require('../../assets/rooms/room-07.webp'),
  '07-tidy': require('../../assets/rooms/room-07-tidy.webp'),
  '08': require('../../assets/rooms/room-08.webp'),
  '08-tidy': require('../../assets/rooms/room-08-tidy.webp'),
  '09': require('../../assets/rooms/room-09.webp'),
  '09-tidy': require('../../assets/rooms/room-09-tidy.webp'),
  '10': require('../../assets/rooms/room-10.webp'),
};
const ROOM_META = require('../../assets/rooms/rooms.json') as { ceiling: Record<string, string> };
/* eslint-enable @typescript-eslint/no-require-imports */

export function roomPicture(day: number, tidy: boolean): { source: number; ceiling: string } {
  const d = String(Math.max(0, Math.min(10, day))).padStart(2, '0');
  const k = d !== '10' && tidy ? `${d}-tidy` : d;
  return { source: ROOMS[k]!, ceiling: ROOM_META.ceiling[`day${Number(d)}`] ?? '#E9E4DA' };
}

/** Where Sam's feet go in the 600 x 600 room, and how tall his picture is there (build_home.py SAMH). */
export const FEET: readonly [number, number] = [345, 528];
export const SAM_UNITS = 330;

/** How he looks in an outfit from the wardrobe (M5); none yet: what the group chose when it built him. */
export function dressed(base: CareView['base'], l: BuiltLook, outfit: Outfit | null): Pick<SamState, 'base' | 'look' | 'wearing'> {
  const face = { tone: l.tone, ecol: l.ecol, ey: l.ey, br: l.br, no: l.no, mo: l.mo };
  if (!outfit) {
    return { base: drawBase(base), look: { style: l.style, hcol: l.hcol, top: l.top, bottom: l.bottom, shoes: l.shoes, ...face }, wearing: { hat: l.hat, accs: l.acc === 'None' ? [] : [l.acc] } };
  }
  const { style, hcol, ...worn } = drawnOutfit(outfit);
  return { base: drawBase(base), look: { style, hcol, top: worn.top, bottom: worn.bottom, shoes: worn.shoes, ...face }, wearing: { hat: worn.hat, accs: worn.accs, colours: worn.colours } };
}

export function samStateOf(view: CareView, mood?: Mood): SamState {
  return {
    ...dressed(view.base, view.look, view.outfit),
    day: view.sam.day,
    id: `home${view.groupId.slice(0, 6)}`,
    mood: mood ?? view.mood,
  };
}
