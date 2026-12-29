import { config } from '@grumani/config';

/**
 * The winding path of the Journey tab, exactly as drawn (design/screens/build_journey.py): day 0 at the bottom, the
 * goal at the top, on the picture's 402 wide frame and scaled to the phone. Pure geometry, no drawing.
 */
export const PATH_FRAME = { width: 402, height: 600, goalCard: { width: 124, height: 170 } } as const;

export interface PathPoint {
  day: number;
  x: number;
  y: number;
}

export function pathPoints(width: number): PathPoint[] {
  const k = width / PATH_FRAME.width;
  return Array.from({ length: config.journey.goalDay + 1 }, (_, day) => ({ day, x: (190 + 100 * Math.sin(day * 0.42)) * k, y: (572 - day * 12.4) * k }));
}

/** The line through the first `upTo` + 1 steps, as an SVG path. */
export function pathLine(points: readonly PathPoint[], upTo: number = points.length - 1): string {
  return points
    .slice(0, upTo + 1)
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

/** How far from a step a touch still counts (on the picture's 402 wide frame). */
export const TOUCH_REACH = 30;

/** The step nearest to a touch, or null when the touch is further than `reach` from every step. */
export function nearestStep(points: readonly PathPoint[], x: number, y: number, reach: number): number | null {
  let best: number | null = null;
  let bestD = reach * reach;
  for (const p of points) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d <= bestD) {
      bestD = d;
      best = p.day;
    }
  }
  return best;
}
