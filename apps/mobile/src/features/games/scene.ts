import type { CareView } from '@grumani/api';

/** Where the floor begins in the room picture, from its top (design/renderer/room.py: the wall ends at 378 of 600). */
export const FLOOR_STARTS = 378 / 600;
/** How far onto the floor his feet are, of the screen's height: standing in the room, never against the wall. */
const ON_THE_FLOOR = 0.08;

/**
 * Where he stands when something covers the bottom of the screen from `coveredFrom` down (the gym's bar): his feet just
 * above it, and the room drawn a little larger when that is needed to have floor under them, so on every phone he
 * stands on the floor (owner, 26 Dec: "it looks like he's inside the wall"). Pure, tested.
 */
export function standing(height: number, coveredFrom: number): { feet: number; roomScale: number; floor: number } {
  const feet = Math.round(coveredFrom - 14);
  const wanted = feet / height - ON_THE_FLOOR;
  // The room keeps its bottom edge at the bottom of the screen; larger, its floor starts higher up.
  const roomScale = Math.max(1, (1 - wanted) / (1 - FLOOR_STARTS));
  return { feet, roomScale, floor: height * (1 - roomScale * (1 - FLOOR_STARTS)) };
}
import { roomPicture, samStateOf } from '../../shared/scene';

/** The game's room: the day's room, tidied once the room job is done (every game uses one frame, GRUMANI 4). */
export function roomOf(view: CareView) {
  // Tidy once every tidy job is done (a big group's Tidy 2 too).
  const tidyJobs = view.jobs.filter((j) => j.kind === 'tidy' || j.kind === 'tidy_2');
  const tidy = tidyJobs.length > 0 && tidyJobs.every((j) => j.state === 'done' || j.state === 'rescued');
  return roomPicture(view.sam.day, tidy);
}

export const samOf = (view: CareView) => samStateOf(view);
