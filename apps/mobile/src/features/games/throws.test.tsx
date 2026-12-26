import { config } from '@grumani/config';
import { binSweepMs, binTravel, shotOf } from './Tidy';
import { contactOf, makeDrops } from './Feed';
import { gymMarker, gymStep, gymTap, gymTouches } from './Gym';
import { washRound } from './Wash';
import { standing } from './scene';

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

describe('feed: food meets the first part of him it comes to (owner, 19 Dec)', () => {
  // A 400-point-tall Sam whose frame starts at 300; his frame is 262.5 wide, so his middle is at samX.
  const samTop = 300;
  const samH = 400;
  const samX = 200;
  const fall = (x: number, day = 0) => {
    for (let y = -40; y < 1200; y += 8) {
      const f = contactOf(x, y - 8, y, samX, samTop, samH, day);
      if (f) return f;
    }
    return null;
  };
  it('lined up with his mouth, it falls past his face into his mouth', () => {
    expect(fall(200)).toBe('in');
    expect(fall(200 + 262.5 * config.games.feedLipsHalf + 5)).toBe('in');
  });
  it('anywhere else on his head, it bonks off the top of his head', () => {
    expect(fall(240)).toBe('head');
    expect(fall(160)).toBe('head');
  });
  it('on his body beside his head, it bounces off his shoulder; past him, it drops to the floor', () => {
    expect(fall(100)).toBe('shoulder');
    expect(fall(310)).toBe('shoulder');
    expect(fall(20)).toBe('miss');
    expect(fall(390)).toBe('miss');
  });
  it('moving under it late: past the top of his head and lined up, he still gets it; moving away, it hits his chin', () => {
    // It has passed the top of his head while he stood to one side, then he slides under it.
    expect(contactOf(260, samTop + samH * 0.39, samTop + samH * 0.41, 260, samTop, samH, 0)).toBe('in');
    expect(contactOf(230, samTop + samH * 0.39, samTop + samH * 0.41, 200, samTop, samH, 0)).toBe('chin');
  });
  it('the food starts at once and every piece lands inside the minute', () => {
    const d = makeDrops(7, 0);
    expect(d).toHaveLength(config.games.feedPieces);
    expect(Math.min(...d.map((x) => x.t0))).toBeLessThan(0.5);
    expect(Math.max(...d.map((x) => x.t0 + x.fall))).toBeLessThan(config.games.feedSeconds);
  });
});

describe('gym: faster each rep, the green always the same (owner, 20 and 22 Dec)', () => {
  it('the first rep is the easiest, the last the hardest, and each is harder than the one before', () => {
    let prev = gymStep(0);
    expect(prev.sweepMs).toBe(config.games.gymSweepMs[0]);
    for (let r = 1; r < config.games.gymReps; r++) {
      const s = gymStep(r);
      expect(s.sweepMs).toBeLessThan(prev.sweepMs);
      expect(s.zone[1] - s.zone[0]).toBeCloseTo(config.games.gymZoneWidth);
      expect((s.zone[0] + s.zone[1]) / 2).toBeCloseTo(0.5);
      prev = s;
    }
    expect(prev.sweepMs).toBe(config.games.gymSweepMs[1]);
  });
});

describe('feed: 30 seconds, faster every 10 (owner, 21 Dec)', () => {
  it('each 5 seconds lands more food than the last, falling faster', () => {
    const d = makeDrops(3, 0);
    const g = config.games;
    const at = (x: (typeof d)[number]) => x.t0 + x.fall;
    let prevCount = 0;
    let prevFall = Infinity;
    for (let k = 0; k < g.feedPerStep.length; k++) {
      const inStep = d.filter((x) => at(x) >= k * g.feedStepSeconds && at(x) < (k + 1) * g.feedStepSeconds);
      expect(inStep.length).toBe(g.feedPerStep[k]);
      expect(inStep.length).toBeGreaterThan(prevCount);
      expect(inStep[0]!.fall).toBeLessThan(prevFall + 1e-9);
      prevCount = inStep.length;
      prevFall = inStep[0]!.fall;
    }
  });
});

describe('the bonus run gets harder in fixed steps (GRUMANI 4, decided 21 Dec)', () => {
  const g = config.games;
  it('feed: food carries on past 0:00 with no long gap, starting a little calmer', () => {
    const d = makeDrops(5, 40);
    const at = d.map((x) => x.t0 + x.fall);
    const round = at.slice(0, g.feedPieces);
    const run = at.slice(g.feedPieces);
    expect(run).toHaveLength(40);
    // The run starts a little calmer than the round's end (owner, 22 Dec), then speeds up.
    expect(run[0]! - round[round.length - 1]!).toBeCloseTo(g.feedBonusGapFirst);
    expect(d.slice(g.feedPieces).every((x) => x.bonus && x.fall <= g.feedBonusFallFirst)).toBe(true);
    expect(d[g.feedPieces]!.fall).toBe(g.feedBonusFallFirst);
  });
  it('gym: each bonus rep is a little quicker and narrower than the last, down to the minimums', () => {
    let prev = gymStep(g.gymReps - 1);
    for (let r = g.gymReps; r < g.gymReps + 40; r++) {
      const s = gymStep(r);
      expect(s.sweepMs).toBeLessThanOrEqual(prev.sweepMs);
      expect(s.zone[1] - s.zone[0]).toBeLessThanOrEqual(prev.zone[1] - prev.zone[0] + 1e-9);
      expect(s.sweepMs).toBeGreaterThanOrEqual(g.gymBonusSweepMin);
      expect(s.zone[1] - s.zone[0]).toBeCloseTo(g.gymZoneWidth);
      prev = s;
    }
    expect(prev.sweepMs).toBe(g.gymBonusSweepMin);
  });
  it('tidy: the bin slides from the first bonus basket, a little faster each basket, never faster than the limit', () => {
    expect(binSweepMs(0)).toBe(g.tidyBinSlideMs);
    for (let n = 1; n < 30; n++) expect(binSweepMs(n)).toBeLessThanOrEqual(binSweepMs(n - 1));
    expect(binSweepMs(100)).toBe(g.tidyBinSlideMinMs);
  });
  it('tidy: after "I\'m ready" the bin starts gently, then goes at its full speed (feedback, 24 Dec)', () => {
    const full = (0.1 * 1000) / binSweepMs(0);
    expect(binTravel(0, 0.1, 0)).toBeLessThan(full * 0.1);
    expect(binTravel(g.tidyBinEaseS, g.tidyBinEaseS + 0.1, 0)).toBeCloseTo(full);
    // The same way in one step or in many: a slow phone sees the bin in the same place.
    let sum = 0;
    for (let s = 0; s < 30; s++) sum += binTravel(s / 10, (s + 1) / 10, 0);
    expect(sum).toBeCloseTo(binTravel(0, 3, 0));
  });
  it('shower: fresh dirt in new places each round, 0.4 s less each time down to 4.5 s, and every round can be done in time', () => {
    let before = washRound(0, 4).spots;
    expect(washRound(0, 4).seconds).toBe(g.washBonusFirst);
    for (let n = 1; n < 20; n++) {
      const r = washRound(n, 4, before);
      expect(r.seconds).toBeCloseTo(Math.max(g.washBonusMin, g.washBonusFirst - g.washBonusStep * n));
      expect(r.spots).toHaveLength(g.washBonusSpots);
      for (const p of r.spots) expect(before.some((b) => b[0] === p[0] && b[1] === p[1])).toBe(false);
      before = r.spots;
    }
    // Round 6 still gives well over the scrubbing time (owner, 22 Dec: good players should reach 5 or 6).
    expect(washRound(5, 4).seconds).toBeGreaterThanOrEqual(g.washBonusSpots * g.washScrubSeconds + 2);
    // At the fastest a quick hand (scrubbing plus a moment between spots) still makes it.
    expect(g.washBonusSpots * g.washScrubSeconds + (g.washBonusSpots - 1) * 0.3).toBeLessThan(g.washBonusMin);
  });
});

describe('gym: the marker never jumps (owner, 21 Dec)', () => {
  it('it goes out and back smoothly, and a quicker sweep carries on from the same place in the same direction', () => {
    expect([0, 0.25, 1, 1.25, 2].map(gymMarker)).toEqual([0, 0.25, 1, 0.75, 0]);
    // Moving left at 0.7 when a lift makes it quicker: the next frame is a little further left, never a jump right.
    const phase = 1.3;
    const before = gymMarker(phase);
    const after = gymMarker(phase + 16 / gymStep(1).sweepMs);
    expect(after).toBeLessThan(before);
    expect(before - after).toBeLessThan(0.03);
  });
});

describe('gym: what you see is what counts (owner, 26 Dec: "it stopped inside and still tells me I lost")', () => {
  const g = config.games;
  it('ten thousand taps at every speed: stopped touching the green is always a good lift, stopped outside always a miss', () => {
    const wrong: string[] = [];
    let good = 0;
    for (let k = 0; k < 10_000; k++) {
      const { sweepMs, zone } = gymStep(k % 40);
      const barW = 280 + (k % 7) * 20;
      const phase = (k * 0.61803398875) % 2; // evenly all over the bar, both ways
      const r = gymTap(phase, sweepMs, zone, barW, g.gymTapGraceMs);
      if (r.good !== gymTouches(r.phase, zone, barW)) wrong.push(`${k}: ${phase}`);
      // On the green when tapped: always good, and it stops exactly there.
      if (gymTouches(phase, zone, barW) && (!r.good || Math.abs(r.phase - phase) > 1e-9)) wrong.push(`${k}: seen in the green, not counted`);
      if (r.good) good++;
    }
    expect(wrong).toEqual([]);
    expect(good).toBeGreaterThan(2000);
    expect(good).toBeLessThan(7000);
  });
});

describe('gym at every speed: a tap aimed at the green counts, even with the screen and thumb lagging (owner, 22 Dec)', () => {
  const g = config.games;
  it('the zone never shrinks, only the marker speeds up', () => {
    for (let rep = 0; rep < 40; rep++) expect(gymStep(rep).zone[1] - gymStep(rep).zone[0]).toBeCloseTo(g.gymZoneWidth);
    for (let rep = 1; rep < 40; rep++) expect(gymStep(rep).sweepMs).toBeLessThanOrEqual(gymStep(rep - 1).sweepMs);
  });
  it('every rep from the first to the fastest: aimed taps count with up to 100 ms of lag; clear misses do not', () => {
    const barW = 330;
    const wrong: string[] = [];
    for (let rep = 0; rep < 40; rep++) {
      const { sweepMs, zone } = gymStep(rep);
      // The player taps when they SEE the marker's middle in the green. What the phone shows and the thumb
      // together are up to 100 ms late.
      for (const seen of [zone[0] + 0.01, 0.5, zone[1] - 0.01]) {
        for (const lagMs of [0, 30, 60, 100]) {
          for (const goingRight of [true, false]) {
            const seenPhase = goingRight ? seen : 2 - seen;
            if (!gymTap(seenPhase + lagMs / sweepMs, sweepMs, zone, barW, g.gymTapGraceMs).good) wrong.push(`rep ${rep} seen ${seen} lag ${lagMs} ${goingRight ? 'right' : 'left'}`);
          }
        }
      }
      // Seen well before the green (a quarter of the bar away), it is a miss.
      if (gymTap(0.2, sweepMs, zone, barW, g.gymTapGraceMs).good) wrong.push(`rep ${rep}: an early tap counted`);
    }
    expect(wrong).toEqual([]);
  });
});

describe('he stands on the floor, never against the wall (owner, 26 Dec)', () => {
  it('gym: on every phone height his feet are on the floor and above the card', () => {
    for (let h = 560; h <= 1000; h += 20) {
      const covered = h - 24 - 181;
      const { feet, floor, roomScale } = standing(h, covered);
      expect(feet).toBeLessThan(covered);
      expect(feet - floor).toBeGreaterThan(h * 0.075);
      expect(roomScale).toBeLessThan(1.35);
    }
  });
});
