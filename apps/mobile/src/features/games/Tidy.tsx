import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, PanResponder, Text, View } from "react-native";
import { config, fill, messages } from "@grumani/config";
import { binSvg, RUBBISH, rubbishSvg, type SamState } from "@grumani/avatar";
import { ArtSvg, SAM_ASPECT } from "@grumani/avatar/skia";
import { colour, font, radius, space } from "@grumani/ui";
import { useAppServices } from "../../shared/services";
import { SamLive } from "../../shared/samLive";
import { GOLD } from "../../shared/rewardFx";
import { useStillMotion } from "../../shared/stillMotion";
import {
  BeatChip,
  BonusBanner,
  Chip,
  CountPill,
  GameFrame,
  RUN_OVER_MS,
  RunOver,
  RunPill,
} from "./Frame";
import { useGameClock } from "./clock";
import type { GameProps } from "./types";

/**
 * Tidy (GRUMANI 4; owner, 19 Dec: "like basketball, throwing the trash"). One piece at a time waits at the bottom;
 * swipe up to throw it. The direction of the swipe aims, its length or speed is the power. It flies in an arc into the
 * room and drops in the bin (swish), bounces off the rim and in, or lands short or long and comes back to try again
 * (a miss). The bin stands somewhere new for each piece (a fixed pattern). Perfect: no misses.
 * The bonus run (owner, 21 Dec: from the very first game, no waiting for later days): after the 7, the bin starts
 * sliding side to side, slowly, and every basket makes it a little faster; the first miss ends the run.
 */

/** The bin's sweep time (ms, one side to the other) after `n` bonus baskets (pure, tested). */
export function binSweepMs(n: number): number {
  const g = config.games;
  return Math.max(g.tidyBinSlideMinMs, g.tidyBinSlideMs - g.tidyBinStepMs * n);
}

/** How far the sliding bin goes either side of the middle, as a share of the screen's width. */
export const BIN_SWING = 0.28;

const PIECE_W = 62;
const PIECE_H = 43;

export type ShotResult = "in" | "rim" | "short" | "long" | "wide";

/** Where a swipe sends a piece. `power` 1 lands at the bin's depth; `aim` is where it lands across. (Pure, tested.) */
export function shotOf(
  swipe: { dx: number; dy: number; vy: number },
  start: { x: number; y: number },
  binMouth: { x: number; y: number; half: number },
  height: number,
): { power: number; landX: number; landY: number; result: ShotResult } {
  const up = Math.max(1, -swipe.dy);
  const power = Math.max(up / (height * 0.28), -swipe.vy / 1.6);
  const depth = start.y - binMouth.y;
  const landY = start.y - power * depth;
  const landX = start.x + (swipe.dx / up) * (start.y - landY);
  const g = config.games;
  const off = Math.abs(power - 1);
  const across = Math.abs(landX - binMouth.x) / binMouth.half;
  let result: ShotResult;
  if (across > 1.25) result = "wide";
  else if (off <= g.tidyPowerIn && across <= 1) result = "in";
  else if (off <= g.tidyPowerRim && across <= 1.25) result = "rim";
  else result = power < 1 ? "short" : "long";
  return { power, landX, landY, result };
}

interface Shot {
  id: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
  result: ShotResult;
  v: Animated.Value;
}

export function TidyGame({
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
}: GameProps) {
  const { device } = useAppServices();
  const g = config.games;
  const t = messages.games;
  const still = useStillMotion();
  const start = { x: width / 2, y: height * 0.82 };
  const [cur, setCur] = useState(0);
  const [missed, setMissed] = useState(0);
  const [streak, setStreak] = useState(0);
  const [shot, setShot] = useState<Shot | null>(null);
  const [word, setWord] = useState<{
    id: number;
    text: string;
    good: boolean;
  } | null>(null);
  const [thrown, setThrown] = useState(false);
  const [hop, setHop] = useState(0);
  const ended = useRef(false);
  const drag = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const appear = useRef(new Animated.Value(1)).current;
  const wobble = useRef(new Animated.Value(0)).current;

  // The bin, further into the room (so a little smaller), standing where the pattern puts it for this piece.
  const binW = 78;
  const binH = 95;
  const offs = g.tidyBinOffsets;
  // The bonus run: after the round's 7 pieces are in.
  const bonus = cur >= g.tidyPieces;
  const bonusIn = Math.max(0, cur - g.tidyPieces);
  const [runOver, setRunOver] = useState(false);
  const [bannerOn, setBannerOn] = useState(false);
  const slideClock = useGameClock(
    paused || bannerOn || still,
    bonus && !runOver,
  );
  // The bin's place in its swing, advanced each tick at the speed for the baskets so far (so it never jumps).
  const swing = useRef({ p: 0, last: 0 });
  if (bonus && !still) {
    const dt = slideClock - swing.current.last;
    if (dt > 0) swing.current.p += (dt * 1000) / binSweepMs(bonusIn);
    swing.current.last = slideClock;
  }
  const binX = bonus
    ? width / 2 + Math.sin(Math.PI * swing.current.p) * BIN_SWING * width
    : width / 2 + (offs[cur % offs.length] ?? 0) * width;
  const binTop = height * 0.44;
  const mouth = { x: binX, y: binTop + 10, half: binW * 0.46 };
  const count = cur;

  // The round's score: pieces in first time. The run: those plus every bonus basket.
  const roundGot = Math.max(0, Math.min(count, g.tidyPieces) - missed);
  const run = roundGot + bonusIn;
  useEffect(() => {
    report(
      bonus
        ? { score: { got: roundGot, of: g.tidyPieces }, run }
        : { score: { got: roundGot, of: g.tidyPieces } },
    );
  }, [roundGot, run, bonus, report, g.tidyPieces]);
  useEffect(() => {
    if (!bonus) return undefined;
    setBannerOn(true);
    const tm = setTimeout(() => setBannerOn(false), 1600);
    return () => clearTimeout(tm);
  }, [bonus]);
  useEffect(() => {
    if (!runOver) return undefined;
    const tm = setTimeout(() => {
      if (ended.current) return;
      ended.current = true;
      onEnd({ score: { got: roundGot, of: g.tidyPieces }, run });
    }, RUN_OVER_MS + 300);
    return () => clearTimeout(tm);
  }, [runOver, roundGot, run, onEnd, g.tidyPieces]);

  const wordId = useRef(0);
  const say = (text: string, good: boolean) =>
    setWord({ id: ++wordId.current, text, good });

  const land = (s: Shot) => {
    if (s.result === "in" || s.result === "rim") {
      device.play?.("swish");
      device.buzz?.(s.result === "in" ? "medium" : "light");
      const n = streak + 1;
      setStreak(n);
      say(
        n >= 2
          ? fill(t.inARow, { n })
          : s.result === "rim"
            ? t.tidyRimIn
            : t.tidySwish,
        true,
      );
      setHop((h) => h + 1);
      wobble.setValue(1);
      Animated.spring(wobble, {
        toValue: 0,
        useNativeDriver: true,
        speed: 20,
        bounciness: 18,
      }).start();
      setShot(null);
      setCur((c) => c + 1);
      // The next piece pops up at your feet.
      appear.setValue(0);
      Animated.spring(appear, {
        toValue: 1,
        useNativeDriver: true,
        speed: 14,
        bounciness: 12,
      }).start();
    } else {
      device.play?.(s.result === "long" ? "rim" : "pop");
      device.buzz?.("light");
      setStreak(0);
      // In the round a miss comes back to try again; in the bonus run the first miss ends it.
      if (bonus) setRunOver(true);
      else setMissed((m) => m + 1);
      say(
        s.result === "short"
          ? t.tidyShort
          : s.result === "long"
            ? t.tidyLong
            : t.tidyWide,
        false,
      );
      // It rolls back to you to try again.
      Animated.timing(s.v, {
        toValue: 2,
        duration: 480,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: false,
      }).start(() => setShot(null));
    }
  };

  const throwIt = (gs: { dx: number; dy: number; vx: number; vy: number }) => {
    drag.setValue({ x: 0, y: 0 });
    if (-gs.dy < 24 && -gs.vy < 0.3) return; // a tap or a slide sideways: nothing thrown
    if (runOver || bannerOn) return;
    onScored();
    setThrown(true);
    device.play?.("whoosh");
    // A sliding bin is judged where it will be when the piece gets there (lead it, like a moving hoop).
    const flightS = (still ? 250 : 620) / 1000;
    const aimAt =
      bonus && !still
        ? {
            ...mouth,
            x:
              width / 2 +
              Math.sin(
                Math.PI *
                  (swing.current.p + (flightS * 1000) / binSweepMs(bonusIn)),
              ) *
                BIN_SWING *
                width,
          }
        : mouth;
    const s = shotOf(gs, start, aimAt, height);
    let to = { x: s.landX, y: s.landY };
    if (s.result === "in" || s.result === "rim")
      to = { x: aimAt.x, y: aimAt.y };
    else if (s.result === "long")
      to = { x: s.landX, y: Math.max(height * 0.2, s.landY) };
    const sh: Shot = {
      id: ++wordId.current,
      from: { x: start.x + gs.dx * 0.3, y: start.y + gs.dy * 0.3 },
      to,
      result: s.result,
      v: new Animated.Value(0),
    };
    setShot(sh);
    const dur = still ? 250 : 620;
    const anims: Animated.CompositeAnimation[] = [
      Animated.timing(sh.v, {
        toValue: 1,
        duration: dur,
        easing: Easing.linear,
        useNativeDriver: false,
      }),
    ];
    if (s.result === "rim")
      anims.push(
        Animated.timing(sh.v, {
          toValue: 1.35,
          duration: still ? 120 : 260,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }),
      );
    Animated.sequence(anims).start(() => land(sh));
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_e, gs) =>
          drag.setValue({ x: gs.dx * 0.3, y: gs.dy * 0.3 }),
        onPanResponderTerminationRequest: () => false,
        onPanResponderTerminate: (_e, gs) => throwIt(gs),
        onPanResponderRelease: (_e, gs) => throwIt(gs),
      }),
    // A new responder for every piece and bin position (throwIt reads them).
    [cur, width, height, streak, still, bonus, runOver, bannerOn, bonusIn],
  );

  const state: SamState = useMemo(
    () => ({
      ...sam,
      pose: "tidy" as const,
      mood: count > 0 ? "happy" : sam.mood,
    }),
    [sam, count],
  );
  const samH = height * 0.34;
  const samW = samH * SAM_ASPECT;
  const kind = (i: number) => RUBBISH[i % RUBBISH.length]!;
  // In the bonus run there is always another piece.
  const left = bonus ? (runOver ? 0 : 4) : g.tidyPieces - count;

  // The flight: an arc up and into the room, getting smaller with distance and spinning.
  const flight = (s: Shot) => {
    const peak = Math.min(s.from.y, s.to.y) - height * 0.2;
    const xs = [0, 0.25, 0.5, 0.75, 1].map(
      (k) => s.from.x + (s.to.x - s.from.x) * k,
    );
    const ys = [0, 0.25, 0.5, 0.75, 1].map(
      (k) =>
        (1 - k) * (1 - k) * s.from.y + 2 * (1 - k) * k * peak + k * k * s.to.y,
    );
    const inBin = s.result === "in" || s.result === "rim";
    // After landing: in the bin it drops inside; a miss rolls back to the start (1 to 2).
    const xIn = [0, 0.25, 0.5, 0.75, 1, 1.17, 1.35, 2];
    const back = (k: number, a: number, b: number) => a + (b - a) * k;
    const xOut = [
      ...xs,
      inBin
        ? s.to.x + (s.to.x >= binX ? 14 : -14)
        : back(0.17, s.to.x, start.x),
      inBin ? s.to.x : back(0.35, s.to.x, start.x),
      start.x,
    ];
    const yOut = [
      ...ys,
      inBin ? s.to.y - 34 : back(0.17, s.to.y, start.y),
      inBin ? s.to.y + 6 : back(0.35, s.to.y, start.y),
      start.y,
    ];
    return {
      left: s.v.interpolate({
        inputRange: xIn,
        outputRange: xOut.map((x) => x - PIECE_W / 2),
      }),
      top: s.v.interpolate({
        inputRange: xIn,
        outputRange: yOut.map((y) => y - PIECE_H / 2),
      }),
      transform: [
        {
          scale: s.v.interpolate({
            inputRange: [0, 1, 1.35, 2],
            outputRange: [1, 0.6, inBin ? 0.3 : 0.7, 1],
          }),
        },
        {
          rotate: s.v.interpolate({
            inputRange: [0, 1, 2],
            outputRange: ["0deg", "540deg", "900deg"],
          }),
        },
      ],
      opacity: inBin
        ? s.v.interpolate({
            inputRange: [0, 0.95, 1],
            outputRange: [1, 1, 0.9],
          })
        : 1,
    };
  };

  return (
    <GameFrame
      testID="game-tidy"
      room={room}
      ceiling={ceiling}
      title={t.names.tidy}
      onClose={onClose}
      right={
        bonus ? (
          <RunPill n={run} />
        ) : (
          <CountPill testID="tidy-count" text={`${count} / ${g.tidyPieces}`} />
        )
      }
      chips={
        bonus ? (
          <BeatChip best={best} now={run} />
        ) : (
          <>
            <Chip text={fill(t.missed, { n: missed })} testID="tidy-missed" />
            {!thrown ? <BeatChip best={best} now={0} /> : null}
          </>
        )
      }
    >
      {/* Sam at the side with his bin bag, cheering each one in. */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: space.sm - samW * 0.12,
          top: height * 0.5,
        }}
      >
        <SamLive state={state} height={samH} hop={hop} />
      </View>
      {/* The bin: it jumps to its next spot for each piece and wobbles when one drops in. */}
      <Animated.View
        testID="tidy-bin"
        pointerEvents="none"
        style={{
          position: "absolute",
          left: binX - binW / 2,
          top: binTop,
          transform: [
            {
              rotate: wobble.interpolate({
                inputRange: [0, 1],
                outputRange: ["0deg", "9deg"],
              }),
            },
            {
              scale: wobble.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.08],
              }),
            },
          ],
        }}
      >
        <View
          style={{
            position: "absolute",
            left: -6,
            right: -6,
            bottom: -6,
            height: 12,
            borderRadius: 6,
            backgroundColor: "rgba(17,17,17,0.18)",
          }}
        />
        <ArtSvg svg={binSvg()} width={binW} height={binH} />
      </Animated.View>
      {/* The pieces still to throw, in a little pile. */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          right: space.md,
          bottom: height * 0.06,
          flexDirection: "row-reverse",
          alignItems: "flex-end",
        }}
      >
        {Array.from({ length: Math.max(0, left - 1) }, (_, k) => (
          <View
            key={k}
            style={{
              marginLeft: -14,
              transform: [{ rotate: `${((k * 37) % 40) - 20}deg` }],
            }}
          >
            <ArtSvg
              svg={rubbishSvg(kind(count + 1 + k), count + 1 + k)}
              width={34}
              height={24}
            />
          </View>
        ))}
      </View>
      {/* The piece in your hand. */}
      {left > 0 && !shot ? (
        <Animated.View
          testID={`tidy-piece-${cur}`}
          accessible
          {...responder.panHandlers}
          style={{
            position: "absolute",
            left: start.x - PIECE_W / 2 - 20,
            top: start.y - PIECE_H / 2 - 20,
            width: PIECE_W + 40,
            height: PIECE_H + 40,
            alignItems: "center",
            justifyContent: "center",
            transform: [...drag.getTranslateTransform(), { scale: appear }],
          }}
        >
          <View
            style={{
              position: "absolute",
              width: PIECE_W + 26,
              height: PIECE_W + 26,
              borderRadius: (PIECE_W + 26) / 2,
              borderWidth: 2,
              borderColor: "rgba(255,255,255,0.8)",
              borderStyle: "dashed",
            }}
          />
          <ArtSvg
            svg={rubbishSvg(kind(cur), cur)}
            width={PIECE_W}
            height={PIECE_H}
          />
        </Animated.View>
      ) : null}
      {shot ? (
        <Animated.View
          pointerEvents="none"
          style={{ position: "absolute", ...flight(shot) }}
        >
          <ArtSvg
            svg={rubbishSvg(kind(cur), cur)}
            width={PIECE_W}
            height={PIECE_H}
          />
        </Animated.View>
      ) : null}
      {!thrown && left > 0 && !paused ? (
        <SwipeHint x={start.x} y={start.y} />
      ) : null}
      {word ? (
        <Word
          key={word.id}
          text={word.text}
          good={word.good}
          x={binX}
          y={binTop - 30}
        />
      ) : null}
      {bannerOn && !runOver ? (
        <BonusBanner width={width} y={height * 0.2} />
      ) : null}
      {runOver && !paused ? <RunOver width={width} y={height * 0.24} /> : null}
    </GameFrame>
  );
}

/** "Swipe up to throw it in the bin" with a finger sliding up from the piece, until the first throw. */
function SwipeHint({ x, y }: { x: number; y: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const still = useStillMotion();
  useEffect(() => {
    if (still) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(350),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, still]);
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: y - 150,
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
          testID="tidy-hint"
          style={{ fontFamily: font.bold, fontSize: 14, color: colour.white }}
        >
          {messages.games.tidyHint}
        </Text>
      </View>
      <Animated.View
        style={{
          position: "absolute",
          left: x - 14,
          top: 120,
          width: 28,
          height: 28,
          borderRadius: 14,
          backgroundColor: "rgba(255,255,255,0.85)",
          borderWidth: 2,
          borderColor: colour.black,
          opacity: v.interpolate({
            inputRange: [0, 0.15, 0.85, 1],
            outputRange: [0, 1, 1, 0],
          }),
          transform: [
            {
              translateY: v.interpolate({
                inputRange: [0, 1],
                outputRange: [40, -60],
              }),
            },
          ],
        }}
      />
    </View>
  );
}

/** A word that bursts out over the bin ("Swish!", "Too short") and floats away. */
export function Word({
  text,
  good,
  x,
  y,
}: {
  text: string;
  good: boolean;
  x: number;
  y: number;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 1000,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: x - 110,
        top: y - 24,
        width: 220,
        alignItems: "center",
        opacity: v.interpolate({
          inputRange: [0, 0.1, 0.75, 1],
          outputRange: [0, 1, 1, 0],
        }),
        transform: [
          {
            translateY: v.interpolate({
              inputRange: [0, 1],
              outputRange: [10, -40],
            }),
          },
          {
            scale: v.interpolate({
              inputRange: [0, 0.15, 0.3, 1],
              outputRange: [0.3, 1.3, 1, 1],
            }),
          },
        ],
      }}
    >
      <Text
        style={{
          fontFamily: font.display,
          fontSize: good ? 32 : 24,
          color: good ? GOLD : colour.white,
          textShadowColor: "rgba(17,17,17,0.75)",
          textShadowRadius: 6,
          textShadowOffset: { width: 0, height: 2 },
        }}
      >
        {text}
      </Text>
    </Animated.View>
  );
}
