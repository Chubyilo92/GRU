import type { ComponentType } from 'react';
import type { JourneyType, RoomSpot, Worn } from '@grumani/config';
import type { DanceMove, SamState } from '@grumani/avatar';

/**
 * The room's public card (ARCHITECTURE-RULES 8b). The room is shared, not Grumani's: it shows **occupants**, and an
 * occupant is any companion, whatever its journey. This card is all the room ever reads about one: who it is, its
 * name, its journey, and how to draw it. Never needs, points, groups or care data.
 * A journey fills the card for its own companion (Grumani: `shared/samNow.ts`); the room only draws it.
 */
export interface OccupantCard {
  companionId: string;
  name: string;
  journeyType: JourneyType;
  drawing: OccupantDrawing;
}

/** How to draw an occupant now: the Sam engine's state (shared/avatar) and what moves around him. */
export interface OccupantDrawing {
  sam: SamState;
  flies: number;
  smell: number;
  sparkle: boolean;
  /** Standing still (asleep): no idle movement, and he says nothing. */
  still: boolean;
}

/** What sits in which spot of a room. */
export type RoomPlaced = Partial<Record<RoomSpot, Worn>>;

/** The room itself: which stage of the room picture (0 to 10), tidied or not, and what is placed in it. */
export interface RoomScene {
  roomId: string;
  stage: number;
  tidy: boolean;
  placed: RoomPlaced;
}

/**
 * What the room takes (features/room). The first occupant is the one who lives there; no visiting is built, so today
 * there is exactly one. Touching an occupant is only reported: what a stroke means (the caress) stays inside the
 * journey that owns him.
 */
export interface RoomProps {
  scene: RoomScene;
  occupants: readonly OccupantCard[];
  width: number;
  height: number;
  /** What he says now, and a fresh line when he is tapped. */
  line?: string | null;
  nextLine?: (last: string) => string;
  /** Strokes on his head, in seconds. */
  onStrokeStart?: () => void;
  onStroke?: (seconds: number) => void;
  /** Being stroked now: eyes closed, blush, leaning into the finger. */
  stroked?: boolean;
  /** The finger hint over his head, with its two lines. */
  hint?: { title: string; sub: string } | null;
  /** The hint words never start higher than this (the love meter sits above). */
  hintTop?: number;
  /** A little burst of hearts and a hop (a new number each time). */
  quarter?: number;
  /** Arms up, hops, a ring of hearts and `cheerLine` (a new number each time). */
  cheer?: number;
  cheerLine?: string;
  /** One dance move of the first occupant (a new `n` each time); the room only plays it. */
  dance?: { move: DanceMove; n: number } | null;
  /** The move he will do next: its pictures are painted ahead, so he starts at once. */
  danceNext?: DanceMove | null;
  buzz?: () => void;
  /** How often a stroke ticks (buzz), in milliseconds. */
  strokeTickMs?: number;
  testID?: string;
}
export type RoomComponent = ComponentType<RoomProps>;

/** A piece the room owns for a spot, as the Decorate tray shows it. */
export interface RoomPiece extends Worn {
  /** Greyed out, with this line under it (for example a piece that came with a subscription that ended). */
  locked?: boolean;
  under: string;
}
