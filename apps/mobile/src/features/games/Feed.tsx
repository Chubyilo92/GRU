import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, PanResponder, Text, View } from "react-native";
import { config, fill, messages } from "@grumani/config";
import { FOODS, foodSvg, type SamState } from "@grumani/avatar";
import { ArtSvg, SAM_ASPECT } from "@grumani/avatar/skia";
import { colour, font, radius, space } from "@grumani/ui";
import { useAppServices } from "../../shared/services";
import { SamLive } from "../../shared/samLive";
import {
  BeatChip,
  BonusBanner,
  Chip,
  GameFrame,
  RUN_OVER_MS,
  RunOver,
  RunPill,
  TimerPill,
} from "./Frame";
import { seededRandom, useGameClock } from "./clock";
import { Word } from "./Tidy";
import type { GameProps } from "./types";

/**
 * Feed (GRUMANI 4, decided 13 Dec; owner, 19 Dec): food drops in front of Sam; slide him left and right so it drops
 * into his mouth. Only his mouth counts (about as wide as his lips): food that hits his face bounces off, food that
 * misses him falls to the floor. 30 seconds in three steps of 10, each faster ("Faster" flashes). Perfect: nothing
 * dropped. Then the bonus run: food keeps coming at the top speed until the first piece he does not catch (21 Dec).
 */
interface Drop {
  i: number;
  x: number;
  t0: number;
  fall: number;
  food: (typeof FOODS)[number];
  /** After the round: part of the bonus run. */
  bonus: boolean;
}

/**
 * The bonus run's pace after `seconds` of bonus (pure, tested; owner, 21 Dec): it starts at the round's top speed and
 * every feedBonusStepSeconds the food comes a little closer together and falls a little faster, until it reaches the
 * fastest pace a quick thumb can keep up with. From there it stays: a great run can go on for as long as the player
 * does (no time limit), and each step on the way is harder than the last.
 */
export function feedBonusPace(seconds: number): {
  gap: number;
  fall: number;
  step: number;
} {
  const g = config.games;
  const step = Math.floor(Math.max(0, seconds) / g.feedBonusStepSeconds);
  const gap0 =
    (g.feedStepSeconds - 0.9) / g.feedPerStep[g.feedPerStep.length - 1]!;
  return {
    gap: Math.max(g.feedBonusGapMin, gap0 * g.feedBonusGapEach ** step),
    fall: Math.max(
      g.feedBonusFallMin,
      g.feedFallLast * g.feedBonusFallEach ** step,
    ),
    step,
  };
}

/**
 * The food for one game (tested): the round's steps of 10 seconds, each landing more pieces than the last and
 * falling faster, then the bonus run's food, laid out ahead as the game goes on (it never runs out). Where a piece
 * falls is random but never further from the last one than a quick finger can move him in the time between (so a
 * perfect game, and an endless run, are always possible).
 */
export function makeFood(seed: number): {
  drops: Drop[];
  extendTo: (seconds: number) => void;
} {
  const g = config.games;
  const rand = seededRandom(seed);
  const drops: Drop[] = [];
  const steps = g.feedPerStep.length;
  let lastX = 0.5;
  let lastAt = 0;
  let i = 0;
  g.feedPerStep.forEach((count, k) => {
    const fall =
      g.feedFallFirst +
      ((g.feedFallLast - g.feedFallFirst) * k) / Math.max(1, steps - 1);
    const from = k * g.feedStepSeconds + 0.6;
    const gap = (g.feedStepSeconds - 0.9) / count;
    for (let j = 0; j < count; j++) {
      const at = from + (j + 1) * gap;
      // A finger moves him about 0.9 of the screen's width a second, comfortably.
      const reach = Math.max(0.12, (at - lastAt) * 0.9);
      const x = Math.min(0.8, Math.max(0.2, lastX + (rand() * 2 - 1) * reach));
      drops.push({
        i,
        x,
        t0: at - fall,
        fall,
        food: FOODS[i % FOODS.length]!,
        bonus: false,
      });
      lastX = x;
      lastAt = at;
      i++;
    }
  });
  // The bonus run: no gap at 0:00; the pace for each piece comes from when it lands.
  const roundEnd = lastAt;
  const extendTo = (seconds: number) => {
    while (lastAt < seconds) {
      const pace = feedBonusPace(lastAt - roundEnd);
      const at = lastAt + pace.gap;
      const reach = Math.max(0.12, pace.gap * 0.9);
      const x = Math.min(0.8, Math.max(0.2, lastX + (rand() * 2 - 1) * reach));
      drops.push({
        i,
        x,
        t0: at - pace.fall,
        fall: pace.fall,
        food: FOODS[i % FOODS.length]!,
        bonus: true,
      });
      lastX = x;
      lastAt = at;
      i++;
    }
  };
  return { drops, extendTo };
}

/** The round's food plus `bonus` pieces of the run (tests and simulations). */
export function makeDrops(seed: number, bonus = 0): Drop[] {
  const food = makeFood(seed);
  const round = food.drops.length;
  while (food.drops.length < round + bonus)
    food.extendTo(
      food.drops[food.drops.length - 1]!.t0 +
        food.drops[food.drops.length - 1]!.fall +
        0.01,
    );
  return food.drops.slice(0, round + bonus);
}

/**
 * Where Sam is, in shares of his 420 x 640 picture frame, measured on his drawings (days 0 to 6 at their fattest;
 * the parts engine from day 7 sits a little higher): the top of his head, his mouth, his shoulders, and how wide his
 * head and body are. Food meets the first part of him it comes to on the way down.
 */
export function bodyOf(day: number) {
  const late = day >= 7;
  return {
    headTop: late ? 0.16 : 0.18,
    mouth: late ? 0.37 : 0.405,
    shoulder: late ? 0.5 : 0.52,
    head: [0.29, 0.73] as const,
    body: late ? ([0.18, 0.82] as const) : ([0.06, 0.94] as const),
  };
}

/** How far left and right his middle can go, as shares of the screen width (every piece falls between 0.2 and 0.8). */
export const REACH = [0.15, 0.85] as const;

export type Fate = "in" | "head" | "chin" | "shoulder" | "miss";

/**
 * What a piece of food meets as it falls past height `yPrev` to `y` (pure, tested). `foodX` and `samX` (the middle of
 * his frame) in points; `samTop` and `samH` place his frame. Lined up with his mouth, it falls past his face into his
 * open mouth; anywhere else on his head it bonks off the top of his head (or his chin, if he moved under it late); on
 * his body it bounces off his shoulder; past him it drops to the floor. Returns null while it is still falling.
 */
export function contactOf(
  foodX: number,
  yPrev: number,
  y: number,
  samX: number,
  samTop: number,
  samH: number,
  day: number,
): Fate | null {
  const w = samH * (420 / 640);
  const b = bodyOf(day);
  const u = (foodX - (samX - w / 2)) / w;
  const lined = Math.abs(foodX - samX) <= w * config.games.feedLipsHalf + 6;
  const at = (k: number) => samTop + samH * k;
  const onHead = u >= b.head[0] && u <= b.head[1];
  const onBody = u >= b.body[0] && u <= b.body[1];
  if (onHead && !lined && yPrev < at(b.headTop) && y >= at(b.headTop))
    return "head";
  if (y >= at(b.mouth) && yPrev < at(b.mouth)) {
    if (lined) return "in";
    if (onHead) return "chin";
  }
  if (onBody && !onHead && yPrev < at(b.shoulder) && y >= at(b.shoulder))
    return "shoulder";
  if (y >= at(b.shoulder) + samH * 0.25) return "miss";
  return null;
}

export function FeedGame({
  sam,
  width,
  height,
  room,
  ceiling,
  paused,
  onScored,
  onEnd,
  report,
  onClose,
  best,
  testSpeed = 1,
}: GameProps) {
  const g = config.games;
  const t = messages.games;
  const { device } = useAppServices();
  // The food is laid out a few seconds ahead of the clock, for as long as the run lasts.
  const food = useMemo(() => makeFood(sam.day + 7), [sam.day]);
  const [over, setOver] = useState(false);
  // Once the minute is up nothing more is judged (a last tick could still count a piece after the score was sent).
  const ended = useRef(false);
  const clock = useGameClock(paused, !over) * testSpeed;
  food.extendTo(clock + 4);
  const drops = food.drops;
  const samH = height * 0.5;
  const samW = samH * SAM_ASPECT;
  const [samX, setSamX] = useState(width / 2);
  const startX = useRef(width / 2);
  const samXRef = useRef(width / 2);
  const result = useRef(
    new Map<
      number,
      { fate: Fate; at: number; x: number; y: number; samX: number }
    >(),
  );
  const lastY = useRef(new Map<number, number>());
  const [, force] = useState(0);
  const streak = useRef(0);
  const [word, setWord] = useState<{
    id: number;
    text: string;
    good: boolean;
  } | null>(null);
  const [moved, setMoved] = useState(false);
  const bite = useRef(new Animated.Value(0)).current;
  const chewUntil = useRef(-1);
  const winceUntil = useRef(-1);
  const samTop = height - samH - 60;
  const body = bodyOf(sam.day);
  const mouthY = samTop + samH * body.mouth;
  const floorY = height - 70;
  // Every piece falls at its own steady speed: from above the screen to his mouth's height in `fall` seconds.
  const yOf = (d: Drop, c: number) =>
    -40 + ((mouthY + 40) / d.fall) * (c - d.t0);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          startX.current = samXRef.current;
        },
        onPanResponderMove: (_e, gs) => {
          // His mouth can reach every piece: he may go partly off the side of the screen.
          const x = Math.max(
            width * REACH[0],
            Math.min(width * REACH[1], startX.current + gs.dx),
          );
          samXRef.current = x;
          setSamX(x);
          setMoved(true);
          // The first scoring move is the player's own (moving him), never food that fell while they had not started:
          // leaving before that keeps the go (02 section 3.2; found by the break-it journey).
          onScored();
        },
        // A second finger, a call or the system taking the touch: he simply stays where he is.
        onPanResponderTerminationRequest: () => false,
      }),
    [width, samW, onScored],
  );

  // Each piece meets the first part of him it comes to on the way down (contactOf).
  useEffect(() => {
    if (ended.current) return;
    let changed = false;
    for (const d of drops) {
      if (result.current.has(d.i) || clock < d.t0) continue;
      const y = yOf(d, clock);
      const prev = lastY.current.get(d.i) ?? -40;
      lastY.current.set(d.i, y);
      const fate = contactOf(
        d.x * width,
        prev,
        y,
        samXRef.current,
        samTop,
        samH,
        sam.day,
      );
      if (!fate) continue;
      const contactY =
        fate === "head"
          ? samTop + samH * body.headTop
          : fate === "shoulder"
            ? samTop + samH * body.shoulder
            : fate === "miss"
              ? y
              : mouthY;
      result.current.set(d.i, {
        fate,
        at: clock,
        x: d.x * width,
        y: contactY,
        samX: samXRef.current,
      });
      changed = true;
      if (fate === "in") {
        device.play?.("chomp");
        device.buzz?.("light");
        chewUntil.current = clock + 0.8;
        bite.setValue(1);
        Animated.timing(bite, {
          toValue: 0,
          duration: 260,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
        const n = ++streak.current;
        if (n === 1 || n % 3 === 0)
          setWord({
            id: d.i,
            text: n >= 3 ? fill(t.inARow, { n }) : t.feedYum,
            good: true,
          });
      } else {
        if (fate !== "miss") {
          device.play?.("pop");
          winceUntil.current = clock + 0.45;
        }
        streak.current = 0;
      }
    }
    if (changed) force((n) => n + 1);
    // The round ends at 0:00; the run goes on until the first bonus piece that is not caught (GRUMANI 4, 21 Dec).
    if (!over && clock >= g.feedSeconds) {
      const miss = [...result.current.entries()].some(
        ([i, r]) => i >= g.feedPieces && r.fate !== "in",
      );
      if (miss) {
        ended.current = true;
        setOver(true);
        const ins = [...result.current.entries()].filter(
          ([, r]) => r.fate === "in",
        );
        const got = ins.filter(([i]) => i < g.feedPieces).length;
        setTimeout(
          () => onEnd({ score: { got, of: g.feedPieces }, run: ins.length }),
          RUN_OVER_MS,
        );
      }
    }
  }, [
    clock,
    drops,
    width,
    samH,
    samTop,
    onEnd,
    over,
    g.feedSeconds,
    g.feedPieces,
    device,
    bite,
    t,
    sam.day,
    mouthY,
    body,
  ]);

  const caught = [...result.current.values()].filter(
    (r) => r.fate === "in",
  ).length;
  const roundCaught = [...result.current.entries()].filter(
    ([i, r]) => i < g.feedPieces && r.fate === "in",
  ).length;
  const missed = [...result.current.entries()].filter(
    ([i, r]) => i < g.feedPieces && r.fate !== "in",
  ).length;
  const bonus = clock >= g.feedSeconds;
  useEffect(() => {
    report({ score: { got: roundCaught, of: g.feedPieces }, run: caught });
  }, [caught, roundCaught, report, g.feedPieces]);
  // A "Faster" tag flashes for a moment at each new step (every 10 seconds), with a whoosh and a tap.
  // In the bonus run it flashes again at each speed step, until the fastest pace is reached.
  const bonusSeconds = clock - g.feedSeconds;
  const paceNow = feedBonusPace(bonusSeconds);
  const paceBefore = feedBonusPace(bonusSeconds - g.feedBonusStepSeconds);
  const bonusFaster =
    bonus &&
    paceNow.step > 0 &&
    bonusSeconds - paceNow.step * g.feedBonusStepSeconds < 1.4 &&
    paceNow.gap < paceBefore.gap;
  // (A whoosh and a tap at each step: the round's steps, then each bonus step that still speeds it up.)
  const step = bonus
    ? g.feedPerStep.length -
      1 +
      (paceNow.gap < paceBefore.gap ? paceNow.step : 0)
    : Math.min(g.feedPerStep.length - 1, Math.floor(clock / g.feedStepSeconds));
  const faster =
    (!bonus && step > 0 && clock - step * g.feedStepSeconds < 1.4) ||
    bonusFaster;
  const lastStep = useRef(0);
  useEffect(() => {
    if (step > lastStep.current) {
      lastStep.current = step;
      device.play?.("whoosh");
      device.buzz?.("medium");
    }
  }, [step, device]);
  // His mouth opens wide only for food that is lined up with it and close (owner: "if the positioning is right").
  const lined = drops.some((d) => {
    if (result.current.has(d.i) || clock < d.t0) return false;
    const y = yOf(d, clock);
    return (
      y > samTop - samH * 0.35 &&
      y < mouthY &&
      Math.abs(d.x * width - samX) <= samW * g.feedLipsHalf * 1.8 + 6
    );
  });
  const chewing = clock < chewUntil.current;
  const chewOpen =
    chewing && Math.floor((chewUntil.current - clock) / 0.13) % 2 === 0;
  const wince = clock < winceUntil.current;
  const mood: SamState["mood"] =
    lined || chewOpen
      ? "starving"
      : wince
        ? "confused"
        : chewing || caught > 0
          ? "happy"
          : sam.mood;
  const state: SamState = useMemo(() => ({ ...sam, mood }), [sam, mood]);

  return (
    <GameFrame
      testID="game-feed"
      room={room}
      ceiling={ceiling}
      title={t.names.feed}
      onClose={onClose}
      right={
        bonus ? (
          <RunPill n={caught} />
        ) : (
          <TimerPill
            testID="game-timer"
            seconds={g.feedSeconds - clock}
            total={g.feedSeconds}
          />
        )
      }
      chips={
        bonus ? (
          <>
            {faster ? (
              <Chip text={t.faster} tone="lime" testID="feed-faster" />
            ) : null}
            <BeatChip best={best} now={caught} />
          </>
        ) : (
          <>
            {faster ? (
              <Chip text={t.faster} tone="lime" testID="feed-faster" />
            ) : null}
            <Chip text={fill(t.caught, { n: caught })} testID="feed-caught" />
            <Chip text={fill(t.missed, { n: missed })} testID="feed-missed" />
            {clock < 3 ? <BeatChip best={best} now={0} /> : null}
          </>
        )
      }
    >
      <View
        style={{ position: "absolute", left: 0, top: 0, width, height }}
        {...responder.panHandlers}
        testID="feed-area"
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: samX - samW / 2,
            top: samTop,
            transform: [
              {
                translateY: bite.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 3],
                }),
              },
              {
                scaleY: bite.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 0.97],
                }),
              },
            ],
          }}
        >
          <SamLive state={state} height={samH} flies={0} smell={0} />
        </Animated.View>
        {/* The food, in front of him: falling, then in his mouth, bonking off him, or on the floor. */}
        {drops.map((d) => {
          if (clock < d.t0) return null;
          const r = result.current.get(d.i);
          const size = 44;
          let x = d.x * width;
          let y = yOf(d, clock);
          let scale = 1;
          let opacity = 1;
          let rot = (clock - d.t0) * 160;
          if (r) {
            const a = clock - r.at;
            if (r.fate === "in") {
              // Into his open mouth: it shrinks away between his lips while he chews.
              if (a > 0.16) return null;
              x = r.samX + (r.x - r.samX) * (1 - a / 0.16);
              y = r.y;
              scale = 1 - a / 0.16;
            } else if (r.fate === "miss") {
              // Past him to the floor, a little bounce, then it fades.
              const fallT = Math.max(
                0.01,
                (floorY - r.y) / ((mouthY + 40) / d.fall),
              );
              if (a > fallT + 0.6) return null;
              y =
                a < fallT
                  ? r.y + (floorY - r.y) * (a / fallT)
                  : floorY -
                    14 * Math.sin(Math.min(1, (a - fallT) / 0.25) * Math.PI);
              opacity = a < fallT + 0.3 ? 1 : 1 - (a - fallT - 0.3) / 0.3;
              rot = 160 * (clock - d.t0);
            } else {
              // A bonk: it bounces up and off to the side, away from the middle of him, and drops out of sight.
              if (a > 1.2) return null;
              const side = r.x < r.samX ? -1 : 1;
              const up = r.fate === "shoulder" ? 90 : 150;
              x = r.x + side * a * (r.fate === "shoulder" ? 140 : 180);
              y = r.y - up * a * 2 + 900 * a * a;
              rot = 160 * (r.at - d.t0) + a * 720 * side;
            }
          }
          if (y > height + 40 || y < -80) return null;
          return (
            <View
              key={d.i}
              pointerEvents="none"
              style={{
                position: "absolute",
                left: x - size / 2,
                top: y - size / 2,
                opacity,
                transform: [{ scale }, { rotate: `${rot}deg` }],
              }}
            >
              <ArtSvg svg={foodSvg(d.food)} width={size} height={size} />
            </View>
          );
        })}
        {/* Crumbs while he chews. */}
        {chewing
          ? [0, 1, 2, 3].map((c) => {
              const u = 0.8 - (chewUntil.current - clock);
              return (
                <View
                  key={c}
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    left: samX - 10 + c * 7,
                    top: mouthY + 10 + 120 * u * u + c * 3,
                    width: 5,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: "#D9A04A",
                    opacity: Math.max(0, 1 - u / 0.8),
                  }}
                />
              );
            })
          : null}
        {word ? (
          <Word
            key={word.id}
            text={word.text}
            good={word.good}
            x={samX}
            y={samTop - 10}
          />
        ) : null}
        {bonus && clock < g.feedSeconds + 1.8 ? (
          <BonusBanner width={width} y={height * 0.22} />
        ) : null}
        {over && !paused ? <RunOver width={width} y={height * 0.3} /> : null}
        {!moved && !paused && !over ? (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: samTop - 60,
              alignItems: "center",
            }}
          >
            <View
              style={{
                backgroundColor: colour.black,
                borderRadius: radius.md,
                paddingHorizontal: space.md,
                paddingVertical: 6,
              }}
            >
              <Text
                testID="feed-hint"
                style={{
                  fontFamily: font.bold,
                  fontSize: 14,
                  color: colour.white,
                }}
              >
                {t.feedHint}
              </Text>
            </View>
          </View>
        ) : null}
        {/* The drag handle under him (Grumani-games.png 1). */}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: samX - 22,
            top: height - 46,
            backgroundColor: colour.black,
            borderRadius: radius.pill,
            paddingHorizontal: 12,
            paddingVertical: 4,
          }}
        >
          <Text
            style={{ fontFamily: font.bold, fontSize: 13, color: colour.white }}
          >
            ‹ ›
          </Text>
        </View>
      </View>
    </GameFrame>
  );
}
