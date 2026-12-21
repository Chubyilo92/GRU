/**
 * Playing Feed by numbers (owner, 19 Dec: "play around with it", "try to break it"): bots with a finger that moves
 * at a human speed, on a phone-sized screen, through a whole minute.
 */
import { config } from "@grumani/config";
import { contactOf, feedBonusPace, makeDrops, REACH, type Fate } from "./Feed";

const W = 393;
const H = 760;
const samH = H * 0.5;
const samTop = H - samH - 60;

function play(
  day: number,
  steer: (
    now: number,
    samX: number,
    pending: { x: number; y: number; due: number }[],
  ) => number,
  fingerSpeed = 1400,
  bonus = 0,
  seconds: number = config.games.feedSeconds,
) {
  const drops = makeDrops(day + 7, bonus);
  const mouthY = samTop + samH * 0.405;
  const yOf = (d: (typeof drops)[number], c: number) =>
    -40 + ((mouthY + 40) / d.fall) * (c - d.t0);
  let samX = W / 2;
  let ranFor = seconds;
  const fate = new Map<number, Fate>();
  const last = new Map<number, number>();
  const dt = 1 / 30;
  for (let c = 0; c <= seconds; c += dt) {
    if (
      bonus > 0 &&
      [...fate.entries()].some(
        ([i, f]) => i >= config.games.feedPieces && f !== "in",
      )
    ) {
      ranFor = c;
      break;
    }
    const pending = drops
      .filter((d) => !fate.has(d.i) && c >= d.t0 - 1)
      .map((d) => ({ x: d.x * W, y: yOf(d, c), due: d.t0 + d.fall }));
    const want = steer(c, samX, pending);
    const step = fingerSpeed * dt;
    samX += Math.max(-step, Math.min(step, want - samX));
    samX = Math.max(W * REACH[0], Math.min(W * REACH[1], samX));
    for (const d of drops) {
      if (fate.has(d.i) || c < d.t0) continue;
      const y = yOf(d, c);
      const f = contactOf(
        d.x * W,
        last.get(d.i) ?? -40,
        y,
        samX,
        samTop,
        samH,
        day,
      );
      last.set(d.i, y);
      if (f) fate.set(d.i, f);
    }
  }
  const counts: Record<string, number> = { ranFor };
  for (const f of fate.values()) counts[f] = (counts[f] ?? 0) + 1;
  return counts;
}

/** A careful player: always under the lowest piece still to come. */
const careful = (
  c: number,
  samX: number,
  p: { x: number; y: number; due: number }[],
) => {
  const next = p
    .filter((q) => q.due >= c - 0.15)
    .sort((a, b) => a.due - b.due)[0];
  return next ? next.x : samX;
};

describe("playing Feed (by numbers)", () => {
  it("a careful player with a normal finger can get every piece (perfect is possible)", () => {
    for (const day of [0, 3, 6, 10])
      expect(play(day, careful).in).toBe(config.games.feedPieces);
  });
  it("a slow finger still gets most of them in the calm part", () => {
    const r = play(0, careful, 500);
    expect(r.in ?? 0).toBeGreaterThan(config.games.feedPieces * 0.6);
  });
  it("standing still in the middle: only what drops on his mouth goes in, the rest bonks or falls", () => {
    const r = play(0, (_c, x) => x);
    expect(r.in ?? 0).toBeLessThan(10);
    expect(
      (r.head ?? 0) + (r.shoulder ?? 0) + (r.miss ?? 0) + (r.chin ?? 0),
    ).toBeGreaterThan(28);
  });
  it("wiggling wildly left and right never counts more than it should and never breaks", () => {
    const r = play(0, (c) => (Math.floor(c * 7) % 2 ? W * 0.9 : W * 0.1), 3000);
    const total = Object.entries(r)
      .filter(([k]) => k !== "ranFor")
      .reduce((a, [, b]) => a + b, 0);
    expect(total).toBeLessThanOrEqual(config.games.feedPieces);
    expect(r.in ?? 0).toBeLessThan(config.games.feedPieces);
  });

  it("the bonus run has no end of its own: a quick, careful finger lasts 10 minutes at the fastest pace (owner, 21 Dec)", () => {
    const r = play(0, careful, 1400, 1600, config.games.feedSeconds + 600);
    expect(
      (r.miss ?? 0) + (r.head ?? 0) + (r.chin ?? 0) + (r.shoulder ?? 0),
    ).toBe(0);
    expect(r.ranFor).toBeGreaterThanOrEqual(config.games.feedSeconds + 600 - 1);
  }, 120000);
  it("the bonus pace: faster every 20 seconds, then it holds at the fastest pace", () => {
    let prev = feedBonusPace(0);
    for (let t = 20; t < 400; t += 20) {
      const p = feedBonusPace(t);
      expect(p.gap).toBeLessThanOrEqual(prev.gap);
      expect(p.fall).toBeLessThanOrEqual(prev.fall);
      prev = p;
    }
    expect(prev).toMatchObject({
      gap: config.games.feedBonusGapMin,
      fall: config.games.feedBonusFallMin,
    });
    expect(feedBonusPace(40).gap).toBeLessThan(feedBonusPace(0).gap);
  });
  it("the bonus run: a perfect finger can keep going (it is always possible), and it ends at the first miss", () => {
    const r = play(0, careful, 1400, 80, 80);
    expect(
      (r.miss ?? 0) + (r.head ?? 0) + (r.chin ?? 0) + (r.shoulder ?? 0),
    ).toBe(0);
    expect(r.in ?? 0).toBeGreaterThan(config.games.feedPieces + 60);
    const still = play(0, (_c, x) => x, 1400, 80, 120);
    expect(still.ranFor).toBeLessThan(config.games.feedSeconds + 3);
  });
});
