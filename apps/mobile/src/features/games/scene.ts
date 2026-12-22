import type { CareView } from '@grumani/api';
import { roomPicture, samStateOf } from '../../shared/scene';

/** The game's room: the day's room, tidied once the room job is done (every game uses one frame, GRUMANI 4). */
export function roomOf(view: CareView) {
  // Tidy once every tidy job is done (a big group's Tidy 2 too).
  const tidyJobs = view.jobs.filter((j) => j.kind === 'tidy' || j.kind === 'tidy_2');
  const tidy = tidyJobs.length > 0 && tidyJobs.every((j) => j.state === 'done' || j.state === 'rescued');
  return roomPicture(view.sam.day, tidy);
}

export const samOf = (view: CareView) => samStateOf(view);
