import type { CareView } from '@grumani/api';
import { roomPicture, samStateOf } from '../../shared/scene';

/** The game's room: the day's room, tidied once the room job is done (every game uses one frame, GRUMANI 4). */
export function roomOf(view: CareView) {
  const tidy = view.jobs.some((j) => j.kind === 'tidy' && (j.state === 'done' || j.state === 'rescued'));
  return roomPicture(view.sam.day, tidy);
}

export const samOf = (view: CareView) => samStateOf(view);
