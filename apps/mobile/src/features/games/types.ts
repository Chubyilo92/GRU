import type { SamState } from '@grumani/avatar';

/** What a game hands back: its score (the brain quiz is scored on the server from its quizId). */
export interface GameResult {
  score?: { got: number; of: number };
  quizId?: string;
}

/** Every game gets the same things from the game screen (M4b). */
export interface GameProps {
  groupId: string;
  kind: string;
  sam: SamState;
  /** The Grumani's name (for Sam's lines). */
  name: string;
  /** His flies and smell lines today (gone once washed). */
  flies: number;
  smell: number;
  width: number;
  height: number;
  room: number;
  ceiling: string;
  /** "Leave the game?" is open: the game's clock stops. */
  paused: boolean;
  /** The first scoring move happened: leaving now counts the score so far (02 section 3.2). */
  onScored: () => void;
  /** The game is over. */
  onEnd: (result: GameResult) => void;
  /** The score so far, kept up to date for "Leave" after the first scoring move. */
  report: (result: GameResult) => void;
  /** The close top left. */
  onClose: () => void;
  /** Tests only: the clock runs this many times faster. */
  testSpeed?: number;
}
