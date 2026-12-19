import { drawBase } from '@grumani/config';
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

export function samStateOf(view: CareView, mood?: Mood): SamState {
  const l = view.look;
  return {
    base: drawBase(view.look.base),
    day: view.sam.day,
    id: `home${view.groupId.slice(0, 6)}`,
    look: { style: l.style, hcol: l.hcol, tone: l.tone, ecol: l.ecol, top: l.top, bottom: l.bottom, shoes: l.shoes, ey: l.ey, br: l.br, no: l.no, mo: l.mo },
    wearing: { hat: l.hat, accs: l.acc === 'None' ? [] : [l.acc] },
    mood: mood ?? view.mood,
  };
}

