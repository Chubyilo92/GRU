import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, PanResponder, View } from "react-native";
import { config, fill, messages } from "@grumani/config";
import {
  dirtSvg,
  sparkleSvg,
  spongeSvg,
  sudsSvg,
  type SamState,
} from "@grumani/avatar";
import { ArtSvg, SAM_ASPECT } from "@grumani/avatar/skia";
import { SamLive } from "../../shared/samLive";
import { useAppServices } from "../../shared/services";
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
  TimerPill,
} from "./Frame";
import { seededRandom, useGameClock } from "./clock";
import type { GameProps } from "./types";
import { systemClock } from "@grumani/core";

/**
 * Wash (GRUMANI 4, decided 13 Dec; Grumani-games.png 5, 5b, 5c): scrub every dirty spot with the sponge before the
 * timer ends; then the shower turns on by itself for about 2 seconds and rinses the suds and dirt off, and he comes
 * out clean (flies and smell gone); then the reward moment. Perfect: every spot. Movement follows
 * animations/code/wash_gary.py and wash_gina.py (the shower pose with the water, then clean).
 */
/** Where the dirty spots sit on him, in the 420 x 640 frame (face, chest, both sides, tummy, legs). */
const SPOTS: [number, number][] = [
  [188, 210],
  [240, 330],
  [160, 360],
  [262, 420],
  [200, 460],
  [236, 560],
];
/** More places on him for the bonus run's fresh dirt (face, both cheeks, chest, both arms, tummy, legs). */
const MORE: [number, number][] = [
  [150, 250],
  [262, 245],
  [210, 300],
  [170, 300],
  [150, 450],
  [282, 480],
  [180, 540],
  [250, 380],
  [205, 400],
  [262, 525],
  [215, 225],
  [140, 405],
];
const PLACES: [number, number][] = [...SPOTS, ...MORE];

/**
 * The bonus run's rounds (pure, tested): round n has fresh dirt in places the last round did not use, and fewer
 * seconds (washBonusSeconds, staying at the last), with washBonusSpots spots (GRUMANI 4, decided 21 Dec).
 */
export function washRound(
  n: number,
  seed: number,
  before: [number, number][] = [],
): { spots: [number, number][]; seconds: number } {
  const g = config.games;
  const seconds =
    g.washBonusSeconds[Math.min(n, g.washBonusSeconds.length - 1)]!;
  const count = g.washBonusSpots[Math.min(n, g.washBonusSpots.length - 1)]!;
  const rand = seededRandom(seed * 131 + n * 7919);
  const free = PLACES.filter(
    (p) => !before.some((b) => b[0] === p[0] && b[1] === p[1]),
  );
  const spots: [number, number][] = [];
  while (spots.length < count && free.length > 0)
    spots.push(free.splice(Math.floor(rand() * free.length), 1)[0]!);
  return { spots, seconds };
}
/** Seconds of rubbing to clean a spot (owner, 20 Dec: harder). */
const SCRUB_SECONDS = config.games.washScrubSeconds;

export function WashGame({
  sam,
  flies,
  smell,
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
  const [phase, setPhase] = useState<
    "scrub" | "rinse" | "clean" | "bonus" | "over"
  >("scrub");
  const clock =
    useGameClock(paused, phase === "scrub" || phase === "bonus") * testSpeed;
  // The bonus run: which round, where its dirt is, when it started, and every spot cleaned so far (round and run).
  const [bonusN, setBonusN] = useState(0);
  const [spots, setSpots] = useState<[number, number][]>(SPOTS);
  const spotsRef = useRef(spots);
  const roundAt = useRef(0);
  const [roundSeconds, setRoundSeconds] = useState<number>(g.washSeconds);
  const roundScore = useRef(0);
  const cleaned = useRef(0);
  const [bannerUntil, setBannerUntil] = useState(-1);
  const [between, setBetween] = useState(false);
  const clockRef = useRef(0);
  const nextRound = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (nextRound.current) clearTimeout(nextRound.current);
    },
    [],
  );
  clockRef.current = clock;
  const samH = height * 0.66;
  const samW = samH * SAM_ASPECT;
  const left = (width - samW) / 2;
  const top = height * 0.2;
  const scale = samH / 640;
  const [dirt, setDirt] = useState<number[]>(() => SPOTS.map(() => 1));
  const dirtRef = useRef(dirt);
  const [finger, setFinger] = useState<{ x: number; y: number } | null>(null);
  const [scrubbing, setScrubbing] = useState<number | null>(null);
  const last = useRef(0);
  const scored = useRef(false);
  const { device } = useAppServices();
  // The touch's place on the page minus the area's own place (locationX can be measured from another view on phones).
  const origin = useRef({ x: 0, y: 0 });
  const lastSqueak = useRef(0);
  const [flash, setFlash] = useState<{ id: number; i: number } | null>(null);

  const clean = dirt.filter((d) => d <= 0).length;
  const runNow = cleaned.current + (phase === "bonus" ? clean : 0);
  useEffect(() => {
    if (phase === "scrub") report({ score: { got: clean, of: g.washSpots } });
    else
      report({
        score: { got: roundScore.current, of: g.washSpots },
        run: runNow,
      });
  }, [clean, report, g.washSpots, phase, runNow]);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          last.current = systemClock.now().getTime();
          origin.current = {
            x: e.nativeEvent.pageX - e.nativeEvent.locationX,
            y: e.nativeEvent.pageY - e.nativeEvent.locationY,
          };
          setFinger({ x: e.nativeEvent.locationX, y: e.nativeEvent.locationY });
        },
        onPanResponderMove: (e) => {
          const x = e.nativeEvent.pageX - origin.current.x;
          const y = e.nativeEvent.pageY - origin.current.y;
          setFinger({ x, y });
          const now = systemClock.now().getTime();
          // Up to a quarter of a second per move: test tools send few, far-apart moves; a finger sends many.
          const dt = Math.min(0.25, (now - last.current) / 1000) * testSpeed;
          last.current = now;
          const k = spotsRef.current.findIndex(
            ([sx, sy], i) =>
              dirtRef.current[i]! > 0 &&
              Math.hypot(left + sx * scale - x, top + sy * scale - y) <
                38 * scale + 10,
          );
          setScrubbing(k >= 0 ? k : null);
          if (k < 0) return;
          if (!scored.current) {
            scored.current = true;
            onScored();
          }
          const next = [...dirtRef.current];
          next[k] = Math.max(0, next[k]! - dt / SCRUB_SECONDS);
          if (now - lastSqueak.current > 260) {
            lastSqueak.current = now;
            device.play?.("squeak");
          }
          if (next[k] === 0 && dirtRef.current[k]! > 0) {
            // A spot comes clean: a pop, a tap and a twinkle where it was.
            device.play?.("pop");
            device.buzz?.("light");
            setFlash({ id: now, i: k });
          }
          dirtRef.current = next;
          setDirt(next);
        },
        onPanResponderRelease: () => {
          setFinger(null);
          setScrubbing(null);
        },
      }),
    [left, top, scale, onScored, testSpeed, device],
  );

  // Every spot clean, or the time is up: the shower runs by itself, then he is clean.
  useEffect(() => {
    if (phase !== "scrub") return;
    if (clean === g.washSpots || clock >= g.washSeconds) {
      roundScore.current = clean;
      cleaned.current = clean;
      setPhase("rinse");
    }
  }, [clean, clock, phase, g.washSpots, g.washSeconds]);

  // The bonus run (GRUMANI 4, decided 21 Dec): fresh dirt in new places, one round at a time, each with fewer seconds,
  // until a round is not cleaned in time. Whatever the round scored, the run follows.
  const startRound = (n: number, before: [number, number][]) => {
    const r = washRound(n, sam.day + 3, before);
    spotsRef.current = r.spots;
    setSpots(r.spots);
    const fresh = r.spots.map(() => 1);
    dirtRef.current = fresh;
    setDirt(fresh);
    setRoundSeconds(r.seconds);
    roundAt.current = clockRef.current;
    setBonusN(n);
    setBetween(false);
  };
  useEffect(() => {
    if (phase !== "bonus" || between) return;
    if (clean === spots.length && spots.length > 0) {
      // Round cleaned: a twinkle and a ding, then the next one comes straight in.
      cleaned.current += clean;
      setBetween(true);
      device.play?.("correct");
      device.buzz?.("medium");
      const before = spots;
      const next = bonusN + 1;
      // Kept outside this effect (it runs every tick): only leaving the screen cancels it.
      nextRound.current = setTimeout(
        () => startRound(next, before),
        550 / testSpeed,
      );
      return undefined;
    }
    if (clock - roundAt.current >= roundSeconds) {
      cleaned.current += clean;
      setPhase("over");
    }
    return undefined;
  }, [
    phase,
    clean,
    clock,
    spots,
    between,
    bonusN,
    roundSeconds,
    device,
    testSpeed,
  ]);
  useEffect(() => {
    if (phase !== "over") return undefined;
    const tm = setTimeout(
      () =>
        onEnd({
          score: { got: roundScore.current, of: g.washSpots },
          run: cleaned.current,
        }),
      RUN_OVER_MS / testSpeed,
    );
    return () => clearTimeout(tm);
  }, [phase, onEnd, g.washSpots, testSpeed]);
  useEffect(() => {
    if (phase === "rinse") {
      device.play?.("whoosh");
      const tm = setTimeout(
        () => setPhase("clean"),
        (g.rinseSeconds * 1000) / testSpeed,
      );
      return () => clearTimeout(tm);
    }
    if (phase === "clean") {
      device.play?.("correct");
      // "BONUS RUN" drops in first; the first round's dirt and timer start as it lifts.
      const tm = setTimeout(() => {
        setBannerUntil(clockRef.current + 1.8);
        setSpots([]);
        spotsRef.current = [];
        setBetween(true);
        setPhase("bonus");
        nextRound.current = setTimeout(
          () => startRound(0, SPOTS),
          1400 / testSpeed,
        );
      }, 1600 / testSpeed);
      return () => clearTimeout(tm);
    }
    return undefined;
  }, [phase, g.rinseSeconds, testSpeed, device]);

  const state: SamState = useMemo(
    () => ({
      ...sam,
      pose: phase === "rinse" ? "shower" : undefined,
      mood:
        phase === "clean" || between
          ? "happy"
          : phase === "over"
            ? "confused"
            : sam.mood,
    }),
    [sam, phase, between],
  );
  return (
    <GameFrame
      testID="game-wash"
      room={room}
      ceiling={ceiling}
      title={t.names.wash}
      onClose={onClose}
      right={
        phase === "scrub" ? (
          <TimerPill
            testID="game-timer"
            seconds={g.washSeconds - clock}
            total={g.washSeconds}
          />
        ) : phase === "bonus" || phase === "over" ? (
          <RunPill n={runNow} />
        ) : (
          <CountPill text={phase === "rinse" ? t.rinsing : t.washDone} />
        )
      }
      chips={
        phase === "scrub" ? (
          <>
            <Chip
              text={fill(t.spots, { n: clean, total: g.washSpots })}
              testID="wash-spots"
            />
            {clock < 3 ? <BeatChip best={best} now={0} /> : null}
          </>
        ) : phase === "bonus" || phase === "over" ? (
          <>
            <TimerPill
              testID="wash-round-timer"
              lateAt={3}
              seconds={
                between
                  ? roundSeconds
                  : Math.max(0, roundSeconds - (clock - roundAt.current))
              }
              total={roundSeconds}
            />
            <BeatChip best={best} now={runNow} />
          </>
        ) : null
      }
    >
      <View style={{ position: "absolute", left, top }} pointerEvents="none">
        <SamLive
          state={state}
          height={samH}
          flies={phase === "scrub" ? flies : 0}
          smell={phase === "scrub" ? smell : 0}
        />
        {phase === "scrub" || phase === "bonus" || phase === "over"
          ? spots.map(([sx, sy], i) => (
              <View
                key={i}
                style={{
                  position: "absolute",
                  left: sx * scale - 20 * scale * 1.6,
                  top: sy * scale - 15 * scale * 1.6,
                  opacity: dirt[i]!,
                }}
              >
                <ArtSvg
                  svg={dirtSvg()}
                  width={40 * scale * 1.6}
                  height={30 * scale * 1.6}
                />
              </View>
            ))
          : null}
        {phase === "scrub" || phase === "rinse" || phase === "bonus"
          ? spots.map(([sx, sy], i) =>
              dirt[i]! < 1 &&
              (phase === "rinse" || dirt[i]! > 0 || scrubbing === i) ? (
                <View
                  key={`s${i}`}
                  style={{
                    position: "absolute",
                    left: sx * scale - 22,
                    top: sy * scale - 16,
                    opacity: phase === "rinse" ? 0.6 : 1,
                  }}
                >
                  <ArtSvg svg={sudsSvg()} width={44} height={32} />
                </View>
              ) : null,
            )
          : null}
      </View>
      {flash && (phase === "scrub" || phase === "bonus") && spots[flash.i] ? (
        <Twinkle
          key={flash.id}
          x={left + spots[flash.i]![0] * scale}
          y={top + spots[flash.i]![1] * scale}
        />
      ) : null}
      {phase === "rinse" ? <Shower width={width} height={height} /> : null}
      {phase === "bonus" && clock < bannerUntil ? (
        <BonusBanner width={width} y={height * 0.1} />
      ) : null}
      {phase === "over" && !paused ? (
        <RunOver width={width} y={height * 0.12} />
      ) : null}
      {phase === "scrub" || (phase === "bonus" && !between) ? (
        <View
          testID="wash-area"
          style={{ position: "absolute", left: 0, top: 0, width, height }}
          {...responder.panHandlers}
        />
      ) : null}
      {finger && (phase === "scrub" || phase === "bonus") ? (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: finger.x - 30,
            top: finger.y - 22,
          }}
        >
          <ArtSvg svg={spongeSvg()} width={60} height={42} />
        </View>
      ) : null}
      {phase === "rinse" ? (
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 40,
            alignItems: "center",
          }}
        >
          <Chip text={t.sudsWashOff} />
        </View>
      ) : null}
      {phase === "clean" ? (
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 40,
            flexDirection: "row",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <Chip text={t.fresh} tone="lime" />
          <Chip text={t.fliesGone} />
          <Chip text={t.smellGone} />
        </View>
      ) : null}
    </GameFrame>
  );
}

/** A twinkle where a spot came clean. */
function Twinkle({ x, y }: { x: number; y: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: x - 30,
        top: y - 30,
        opacity: v.interpolate({
          inputRange: [0, 0.2, 1],
          outputRange: [0, 1, 0],
        }),
        transform: [
          {
            scale: v.interpolate({
              inputRange: [0, 0.3, 1],
              outputRange: [0.3, 1.3, 0.9],
            }),
          },
          {
            rotate: v.interpolate({
              inputRange: [0, 1],
              outputRange: ["0deg", "90deg"],
            }),
          },
        ],
      }}
    >
      <ArtSvg svg={sparkleSvg("#FFFFFF")} width={60} height={60} />
    </Animated.View>
  );
}

/** The shower running: streaks of water falling over him while the suds wash off. */
function Shower({ width, height }: { width: number; height: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const still = useStillMotion();
  useEffect(() => {
    if (still) return undefined;
    const loop = Animated.loop(
      Animated.timing(v, {
        toValue: 1,
        duration: 520,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [v, still]);
  const streaks = Array.from({ length: 22 }, (_, k) => ({
    k,
    x: width * (0.22 + ((k * 37) % 56) / 100),
    len: 40 + ((k * 13) % 40),
    off: ((k * 29) % 100) / 100,
  }));
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width,
        height,
        overflow: "hidden",
      }}
    >
      {streaks.map((s) => (
        <Animated.View
          key={s.k}
          style={{
            position: "absolute",
            left: s.x,
            top: -s.len,
            width: 3,
            height: s.len,
            borderRadius: 2,
            backgroundColor: "rgba(160,210,255,0.75)",
            transform: [
              {
                translateY: v.interpolate({
                  inputRange: [0, 1],
                  outputRange: [s.off * height, s.off * height + height * 0.9],
                }),
              },
            ],
          }}
        />
      ))}
    </View>
  );
}
