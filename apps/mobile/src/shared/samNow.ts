import { config } from '@grumani/config';
import type { CareView } from '@grumani/api';
import type { OccupantCard, RoomScene } from './occupant';
import { samStateOf } from './scene';

/**
 * The one place that turns a Grumani's care view into what the outside may see of him (ARCHITECTURE-RULES 8b): the
 * public occupant card and his room. Everything that draws "Sam as he is now" starts here, so the room never reads
 * care data, and the version 1.1 widget can reuse the same function.
 */

/** Tidy once every tidy job of the day is done (a big group's Tidy 2 too). */
export function isTidy(view: CareView): boolean {
  const tidyJobs = view.jobs.filter((j) => j.kind === 'tidy' || j.kind === 'tidy_2');
  return tidyJobs.length > 0 && tidyJobs.every((j) => j.state === 'done' || j.state === 'rescued');
}

/**
 * Asleep: everyone is away, or it is before the jobs open (4am to 7am, "Sam's asleep"). A sleeping Sam stands still
 * and says nothing; he never asks for food under a card that says he is asleep (owner, 29 Dec).
 */
export function isAsleep(view: CareView): boolean {
  return view.sam.frozen || view.day.phase === 'early';
}

/** The Grumani as an occupant: id, name, journey and how to draw him now. Washed today: no flies, no smell. */
export function occupantOf(view: CareView): OccupantCard {
  const washed = view.needs.hygiene >= 1;
  return {
    companionId: view.groupId,
    name: view.name,
    journeyType: config.defaultJourneyType,
    drawing: { sam: samStateOf(view), flies: washed ? 0 : view.sam.flies, smell: washed ? 0 : view.sam.smellLines, sparkle: view.sparkle, still: isAsleep(view) },
  };
}

/** His room: the day's stage of the room picture, tidied or not, and what the group placed in it. */
export function roomSceneOf(view: CareView): RoomScene {
  return { roomId: view.groupId, stage: view.sam.day, tidy: isTidy(view), placed: view.room };
}

/**
 * Sam's latest picture and line, from one function. Home's room draws from it today; the version 1.1 widget reads the
 * same two things (decided 14 Dec: no widget in version 1).
 */
export function samNow(view: CareView): { occupant: OccupantCard; room: RoomScene; line: string } {
  return { occupant: occupantOf(view), room: roomSceneOf(view), line: isAsleep(view) ? '…' : view.line };
}
