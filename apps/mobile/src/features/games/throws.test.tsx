import { config } from '@grumani/config';
import { shotOf } from './Tidy';
import { biteOf, makeDrops } from './Feed';

const H = 800;
const start = { x: 200, y: H * 0.82 };
const mouth = { x: 200, y: H * 0.44 + 10, half: 36 };

describe('tidy: a basketball-style throw (owner, 19 Dec)', () => {
  it('a swipe straight up of the right length goes in', () => {
    expect(shotOf({ dx: 0, dy: -H * 0.28, vy: 0 }, start, mouth, H).result).toBe('in');
  });
  it('too gentle falls short, too hard flies long, a little off bounces off the rim and in', () => {
    expect(shotOf({ dx: 0, dy: -H * 0.12, vy: 0 }, start, mouth, H).result).toBe('short');
    expect(shotOf({ dx: 0, dy: -H * 0.5, vy: 0 }, start, mouth, H).result).toBe('long');
    expect(shotOf({ dx: 0, dy: -H * 0.28 * (1 + (config.games.tidyPowerIn + config.games.tidyPowerRim) / 2), vy: 0 }, start, mouth, H).result).toBe('rim');
  });
  it('a quick flick counts its speed as power', () => {
    expect(shotOf({ dx: 0, dy: -60, vy: -1.6 }, start, mouth, H).result).toBe('in');
  });
  it('aiming to the side lands to the side', () => {
    expect(shotOf({ dx: 120, dy: -H * 0.28, vy: 0 }, start, mouth, H).result).toBe('wide');
    const offBin = { ...mouth, x: 200 + 0.16 * 400 };
    const dx = (0.16 * 400) / 1.143;
    expect(shotOf({ dx, dy: -H * 0.28, vy: 0 }, start, offBin, H).result).toBe('in');
  });
});

describe('feed: only his mouth counts (owner, 19 Dec)', () => {
  it('in his mouth, off his face, or past him', () => {
    expect(biteOf(200, 200, 280)).toBe('in');
    expect(biteOf(200 + 280 * config.games.feedLipsHalf + 5, 200, 280)).toBe('in');
    expect(biteOf(240, 200, 280)).toBe('face');
    expect(biteOf(320, 200, 280)).toBe('miss');
  });
  it('the food starts at once and every piece lands inside the minute', () => {
    const d = makeDrops(7);
    expect(d).toHaveLength(config.games.feedPieces);
    expect(Math.min(...d.map((x) => x.t0))).toBeLessThan(0.5);
    expect(Math.max(...d.map((x) => x.t0 + x.fall))).toBeLessThan(config.games.feedSeconds);
  });
});
