import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { ARM_FRAME_MS, BEAT_MS, danceArms, danceBody, danceMood, danceMs, dancePictures, danceSignMs, flySvg, smellSvg, sparkleSvg, type DanceArms, type DanceMove, type PoseName, type SamState } from '@grumani/avatar';
import { systemClock } from '@grumani/core';
import { ArtSvg, SamBlinkCanvas, SAM_ASPECT, holdSamPictures, paintSam } from '@grumani/avatar/skia';
import { useStillMotion } from './stillMotion';

/**
 * Sam alive (GRUMANI 10 "Always running", M4b): breathing (4 s), blinking (every 3 to 5 s), a slow weight shift,
 * flies circling him (never through his face; gone once washed), smell lines rising, and the sparkle all day after a
 * perfect score. The movement follows animations/code/idle.py, loops.py and kit.py: the body breathes from the feet,
 * arms stay close to the body, no head-turn idle. The drawing itself is renderSam (the golden-checked engine); only
 * whole pictures are swapped (the blink) and moved, so the phone never redraws Sam frame by frame.
 */
export interface SamLiveProps {
  state: SamState;
  height: number;
  /** How many flies and smell lines his day has (0 once washed). */
  flies?: number;
  smell?: number;
  /** A perfect score today: he sparkles for the rest of the day. */
  sparkle?: boolean;
  /** Eyes held closed (the caress). */
  eyesClosed?: boolean;
  /** Blushing (the caress). */
  blush?: boolean;
  /** Lean towards the finger, in degrees (the caress). */
  lean?: number;
  /** Changes every time he should react (a tap): a small hop. */
  hop?: number;
  /** The gym: changes every time he should do one curl (the reps so far). */
  curl?: number;
  /** Breathing, blinking and the weight shift (off for still before/after pictures). */
  idle?: boolean;
  /** One dance move (M6d): a new `n` each time he should do it. */
  dance?: { move: DanceMove; n: number } | null;
  /** The move he will do next (the job is done, its reward is still on the screen): painted ahead. */
  danceNext?: DanceMove | null;
  testID?: string;
}
/** Where the engine puts its flies and smell lines (studio2.avatar spots), in the 420 x 640 frame. */
const FLY_SPOTS: [number, number][] = [[118, 90], [306, 62], [310, 360], [116, 520], [100, 250], [322, 200], [160, 40], [270, 30], [94, 400], [330, 480]];
const SMELL_SPOTS: [number, number][] = [[100, 420], [320, 420], [90, 300], [330, 300], [110, 200], [310, 200]];
const SPARKLES: [number, number][] = Array.from({ length: 6 }, (_, k) => {
  const a = (k * 2 * Math.PI) / 6 + 0.4;
  return [210 + 170 * Math.cos(a) * 0.95, 300 + 280 * Math.sin(a) * 0.8] as [number, number];
});

function useLoop(ms: number, delay = 0, enabled = true): Animated.Value {
  const v = useRef(new Animated.Value(0)).current;
  const still = useStillMotion();
  useEffect(() => {
    if (!enabled || still) return undefined;
    const loop = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [v, ms, delay, enabled, still]);
  return v;
}

function Fly({ x, y, k, scale }: { x: number; y: number; k: number; scale: number }) {
  const t = useLoop(1800 + (k % 4) * 450, k * 90);
  const flap = useLoop(120, 0);
  const r = (10 + (k % 3) * 5) * scale;
  // A small loop around the fly's own spot (never across his face), as kit.py flies_smell does.
  const steps = 12;
  const input = Array.from({ length: steps + 1 }, (_, i) => i / steps);
  const dir = k % 2 ? 1 : -1;
  const tx = t.interpolate({ inputRange: input, outputRange: input.map((i) => Math.cos(dir * i * 2 * Math.PI + k) * r) });
  const ty = t.interpolate({ inputRange: input, outputRange: input.map((i) => Math.sin(dir * i * 2 * Math.PI + k) * r * 0.6) });
  const up = flap.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] });
  const w = 28 * scale * 0.9;
  const h = 22 * scale * 0.9;
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x * scale - w / 2, top: y * scale - h / 2, transform: [{ translateX: tx }, { translateY: ty }] }}>
      <Animated.View style={{ opacity: up }}>
        <ArtSvg svg={flySvg(0)} width={w} height={h} />
      </Animated.View>
      <Animated.View style={{ position: 'absolute', opacity: Animated.subtract(1, up) }}>
        <ArtSvg svg={flySvg(1)} width={w} height={h} />
      </Animated.View>
    </Animated.View>
  );
}

function Smell({ x, y, k, scale }: { x: number; y: number; k: number; scale: number }) {
  const t = useLoop(2400, k * 300);
  const w = 30 * scale * 1.3;
  const h = 66 * scale * 1.3;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x * scale - w / 2,
        top: y * scale - h,
        opacity: t.interpolate({ inputRange: [0, 0.2, 0.75, 1], outputRange: [0, 0.9, 0.6, 0] }),
        transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [8 * scale, -26 * scale] }) }],
      }}
    >
      <ArtSvg svg={smellSvg()} width={w} height={h} />
    </Animated.View>
  );
}

function Twinkle({ x, y, k, scale }: { x: number; y: number; k: number; scale: number }) {
  const t = useLoop(1600, k * 260);
  const s = 24 * scale * 1.2;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: x * scale - s / 2, top: y * scale - s / 2, opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 1, 0.35] }), transform: [{ scale: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 1.1, 0.6] }) }] }}
    >
      <ArtSvg svg={sparkleSvg(k % 2 ? '#FFE680' : '#FFFFFF')} width={s} height={s} />
    </Animated.View>
  );
}

/** His feet, from the middle of his picture (the 640-high frame): the dance turns and stretches him about them. */
const FEET = 632 - 320;

/** Poses he moves into from arms down, also when he appears in them. */
const LIFTS: PoseName[] = ['celebrate', 'reveal', 'wave'];
const UP = [0.2, 0.42, 0.64, 0.84, 0.97, 1.04, 1];
const PUMP = [0.95, 0.9, 0.95, 1.02, 0.95, 0.9, 0.95, 1];
const DOWN = [0.84, 0.64, 0.42, 0.2];
const FRAME_MS = 45;

/** One curl: up quickly, a moment at the top, down again (owner, 25 Dec: he holds the weights all the time). */
const CURL = [0.3, 0.62, 0.88, 1, 1, 1, 1, 0.78, 0.5, 0.22, 0];

/** The gym: the weights are always in his hands, hanging at his sides; every new `curl` number is one curl, from the
 * start, also when the last one is not over yet (owner, 26 Dec: "should be curling them when I click"). */
function useCurl(curl: number): number {
  const still = useStillMotion();
  const [now, setNow] = useState(0);
  const last = useRef(curl);
  useEffect(() => {
    if (last.current === curl) return undefined;
    last.current = curl;
    // Still pictures (the phone test tools): up, then down, with nothing in between.
    const frames = still ? [1, 0] : CURL;
    const every = still ? 450 : FRAME_MS;
    let from = systemClock.now().getTime();
    let top = still;
    setNow(frames[0]!);
    const tick = setInterval(() => {
      // By the clock: a busy phone leaves pictures out rather than curling in slow motion, but never the top.
      const k = Math.min(frames.length - 1, Math.floor((systemClock.now().getTime() - from) / every));
      if (!top && k >= CURL.indexOf(1)) {
        // The top starts now, however late: he is always seen getting there, then lowers them.
        top = true;
        from = systemClock.now().getTime() - CURL.indexOf(1) * every;
        setNow(1);
        return;
      }
      setNow(frames[k]!);
      if (k >= frames.length - 1) clearInterval(tick);
    }, every);
    return () => clearInterval(tick);
  }, [curl, still]);
  return now;
}

/** The picture of him with the weights `armsAt` of the way up, pleased while he lifts. One place, so a picture made
 * ahead is the one shown. */
const withWeights = (state: SamState, armsAt: number): SamState => ({ ...state, pose: 'gym', armsAt, noFlies: true, mood: armsAt > 0 ? 'happy' : state.mood });

/**
 * Paints the whole curl ahead of time, a picture at a time (true once done). Drawing one takes a phone a good moment;
 * made only when the player tapped, the lift came late or not at all.
 */
export function useCurlReady(sam: SamState, height: number, on = true, pause = 16): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => (on ? holdSamPictures() : undefined), [on]);
  useEffect(() => {
    if (!on) return undefined;
    const todo = [withWeights(sam, 0), { ...withWeights(sam, 0), blink: true }, ...[...new Set(CURL)].filter((at) => at > 0).map((at) => withWeights(sam, at))];
    const from = systemClock.now().getTime();
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      const s = todo.shift();
      if (!s) {
        if (process.env.EXPO_PUBLIC_TEST_TOOLS === 'true') console.log(`GYM curl painted in ${systemClock.now().getTime() - from} ms`);
        setReady(true);
        return;
      }
      paintSam(s, height);
      t = setTimeout(next, pause);
    };
    // He comes first: the pictures are painted after, a breath between each, so nothing holds up his own appearance
    // (on 26 Dec he was missing from the how-to-play card for a moment).
    t = setTimeout(next, pause > 16 ? 500 : 120);
    return () => clearTimeout(t);
  }, [sam, height, on, pause]);
  return ready;
}

/** He lifts his arms, cheers twice with them and lowers them again, instead of jumping between two pictures (day 7 on). */
function useArms(pose: PoseName | undefined, day: number): { pose?: PoseName; armsAt?: number; moving: boolean } {
  const still = useStillMotion();
  const moves = day >= 7 && !still;
  const [now, setNow] = useState<{ pose?: PoseName; at: number }>(() => ({ pose, at: moves && pose && LIFTS.includes(pose) ? UP[0]! : 1 }));
  const last = useRef<PoseName | undefined>(pose && LIFTS.includes(pose) ? undefined : pose);
  useEffect(() => {
    const before = last.current;
    last.current = pose;
    if (before === pose) return undefined;
    const lifted = pose && LIFTS.includes(pose) ? pose : undefined;
    const lowered = !pose && before && LIFTS.includes(before) ? before : undefined;
    if (!moves || (!lifted && !lowered)) {
      setNow({ pose, at: 1 });
      return undefined;
    }
    const frames = lifted ? [...UP, ...(lifted === 'celebrate' ? [...PUMP, ...PUMP] : [])].map((at) => ({ pose: lifted as PoseName | undefined, at })) : [...DOWN.map((at) => ({ pose: lowered, at })), { pose: undefined, at: 1 }];
    let k = 0;
    const tick = setInterval(() => {
      setNow(frames[k]!);
      if (++k >= frames.length) clearInterval(tick);
    }, FRAME_MS);
    return () => clearInterval(tick);
  }, [pose, moves]);
  if (!moves) return { pose, moving: false };
  return { pose: now.pose, ...(now.at !== 1 ? { armsAt: now.at } : {}), moving: now.at !== 1 };
}

/** The picture of him at one moment of a dance move. One place, so a picture painted ahead is the one shown. */
function dancing(state: SamState, move: DanceMove, arms: DanceArms | undefined): SamState {
  const { pose: _pose, armsAt: _armsAt, arms: _arms, ...rest } = state;
  return { ...rest, mood: danceMood(move), noFlies: true, ...(arms ? { arms } : {}) };
}

/** How the whole picture moves through a move, as numbers the drawing thread plays by itself (about 30 a second). */
function bodyTrack(move: DanceMove): { input: number[]; x: number[]; y: number[]; sx: number[]; sy: number[]; rot: string[]; ms: number } {
  const lead = 0.3 * BEAT_MS;
  const ms = danceMs(move) + 2 * lead;
  const n = Math.ceil(ms / 33);
  const t: ReturnType<typeof bodyTrack> = { input: [], x: [], y: [], sx: [], sy: [], rot: [], ms };
  for (let i = 0; i <= n; i++) {
    const b = danceBody(move, (i / n) * ms - lead);
    t.input.push(i / n);
    t.x.push(b.x);
    t.y.push(b.y);
    t.sx.push(b.sx);
    t.sy.push(b.sy);
    t.rot.push(`${b.rot.toFixed(3)}deg`);
  }
  return t;
}
const TRACKS = new Map<DanceMove, ReturnType<typeof bodyTrack>>();
const trackOf = (move: DanceMove): ReturnType<typeof bodyTrack> => TRACKS.get(move) ?? (TRACKS.set(move, bodyTrack(move)), TRACKS.get(move)!);

/** He starts his move within this long of Home showing him, painted ahead or not. */
const DANCE_WAIT_MS = 700;

/**
 * Paints the pictures of the move he will do next, one at a time with a breath between, while the reward is still on
 * the screen (a phone needs a good moment for each; on the first try, 30 Dec, he stood still for seconds before a move).
 */
function useDanceReady(move: DanceMove | null, state: SamState, height: number): void {
  const still = useStillMotion();
  const body = JSON.stringify([state.base, state.day, state.look, state.wearing]);
  const latest = useRef(state);
  latest.current = state;
  useEffect(() => {
    if (!move || still) return undefined;
    const release = holdSamPictures();
    const todo = [undefined, ...dancePictures(move, latest.current.day >= 7)];
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      const arms = todo.shift();
      paintSam(dancing(latest.current, move, arms), height);
      if (todo.length) t = setTimeout(next, 90);
    };
    t = setTimeout(next, 500);
    return () => {
      clearTimeout(t);
      release();
    };
  }, [move, still, body, height]);
}

/**
 * One dance move (M6d; owner, 29 Dec: "real movements", one move after each completed job). As with the curl, the
 * pictures of his arms are painted ahead, then swapped by the clock on the beat, while the whole picture dips, leans
 * and steps about the middle of his feet (packages/avatar/src/dance.ts says where he is at every moment; the films the
 * owner picked from asked the same function). His feet stay on the floor. With still pictures (the phone check) he
 * shows the move's best moment and stands again.
 */
function useDance(dance: SamLiveProps['dance'], state: SamState, height: number): { move: DanceMove | null; arms: DanceArms | undefined; v: Animated.Value } {
  const still = useStillMotion();
  const v = useRef(new Animated.Value(0)).current;
  const [now, setNow] = useState<{ move: DanceMove; arms: DanceArms | undefined } | null>(null);
  const last = useRef(dance?.n);
  const latest = useRef(state);
  latest.current = state;
  const parts = state.day >= 7;
  useEffect(() => {
    if (!dance || last.current === dance.n) return undefined;
    last.current = dance.n;
    const { move } = dance;
    if (still) {
      setNow({ move, arms: danceArms(move, danceSignMs(move), parts) });
      const t = setTimeout(() => setNow(null), 1500);
      return () => {
        clearTimeout(t);
        setNow(null);
      };
    }
    const hold = holdSamPictures();
    let held = true;
    const release = () => {
      if (held) hold();
      held = false;
    };
    const todo = [undefined, ...dancePictures(move, parts)];
    let timer: ReturnType<typeof setTimeout> | ReturnType<typeof setInterval>;
    let anim: Animated.CompositeAnimation | undefined;
    const start = () => {
      const track = trackOf(move);
      const lead = (track.ms - danceMs(move)) / 2;
      const from = systemClock.now().getTime() + lead;
      let key = '';
      v.setValue(0);
      anim = Animated.timing(v, { toValue: 1, duration: track.ms, easing: Easing.linear, useNativeDriver: true });
      anim.start();
      setNow({ move, arms: undefined });
      timer = setInterval(() => {
        // By the clock: a busy phone leaves a picture out, it never dances late or in slow motion.
        const ms = systemClock.now().getTime() - from;
        if (ms > danceMs(move) + lead) {
          clearInterval(timer as ReturnType<typeof setInterval>);
          setNow(null);
          release();
          return;
        }
        const arms = danceArms(move, ms, parts);
        const k = JSON.stringify(arms ?? 0);
        if (k === key) return;
        key = k;
        setNow({ move, arms });
      }, ARM_FRAME_MS / 3);
    };
    // What was not painted while the reward played is painted now, but he never waits long for it: a picture that is
    // not ready is drawn the ordinary way.
    const began = systemClock.now().getTime();
    const paint = () => {
      if (!todo.length || systemClock.now().getTime() - began > DANCE_WAIT_MS) return start();
      paintSam(dancing(latest.current, move, todo.shift()), height);
      timer = setTimeout(paint, 12);
    };
    timer = setTimeout(paint, 60);
    return () => {
      clearTimeout(timer as ReturnType<typeof setTimeout>);
      clearInterval(timer as ReturnType<typeof setInterval>);
      anim?.stop();
      v.setValue(0);
      setNow(null);
      release();
    };
  }, [dance, still, parts, height, v]);
  return { move: now?.move ?? null, arms: now?.arms, v };
}

export function SamLive({ state, height, flies = 0, smell = 0, sparkle, eyesClosed, blush, lean = 0, hop = 0, curl = 0, idle = true, dance = null, danceNext = null, testID }: SamLiveProps) {
  const width = height * SAM_ASPECT;
  const scale = height / 640;
  const oldEngine = state.day <= 6;
  const arms = useArms(state.pose, state.day);
  const gym = state.pose === 'gym';
  const up = useCurl(curl);
  useDanceReady(danceNext, state, height);
  const step = useDance(dance, state, height);
  const { pose, armsAt } = gym ? { pose: state.pose, armsAt: undefined } : arms;
  const moving = step.move !== null || (gym ? up !== 0 : arms.moving);
  // Days 0 to 6 blush with the old engine's own blush; from day 7 two soft cheeks are laid over the face.
  const drawn = useMemo<SamState>(() => (step.move ? dancing(state, step.move, step.arms) : gym ? withWeights(state, up) : { ...state, pose, ...(armsAt === undefined ? {} : { armsAt }), noFlies: true, ...(blush && oldEngine ? { blush: true } : {}) }), [state, pose, armsAt, blush, oldEngine, gym, up, step.move, step.arms]);
  const closed = useMemo<SamState>(() => (gym ? (up === 0 && idle ? { ...withWeights(state, 0), blink: true } : drawn) : { ...state, noFlies: true, blink: true, ...(blush && oldEngine ? { blush: true } : {}) }), [state, blush, oldEngine, gym, up, idle, drawn]);

  // Blinking every 3 to 5 seconds.
  const [blinking, setBlinking] = useState(false);
  const still = useStillMotion();
  useEffect(() => {
    if (!idle || still) return undefined;
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      t = setTimeout(() => {
        setBlinking(true);
        t = setTimeout(() => {
          setBlinking(false);
          next();
        }, 130);
      }, 3000 + Math.random() * 2000);
    };
    next();
    return () => clearTimeout(t);
  }, [idle, still]);

  // Breathing (4 s) from the feet, and a slow weight shift (7 s).
  const breath = useLoop(4000, 0, idle);
  const shift = useLoop(7000, 0, idle);
  const steps = [0, 0.25, 0.5, 0.75, 1];
  const sy = breath.interpolate({ inputRange: steps, outputRange: steps.map((i) => 1 + 0.012 * Math.sin(i * 2 * Math.PI)) });
  const syShift = breath.interpolate({ inputRange: steps, outputRange: steps.map((i) => (-0.012 * Math.sin(i * 2 * Math.PI) * height) / 2) });
  const rot = shift.interpolate({ inputRange: steps, outputRange: steps.map((i) => `${0.7 * Math.sin(i * 2 * Math.PI)}deg`) });
  const sway = shift.interpolate({ inputRange: steps, outputRange: steps.map((i) => 1.5 * scale * 3 * Math.sin(i * 2 * Math.PI)) });

  // A tap: a small hop with a squash on landing.
  const jump = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!hop) return;
    jump.setValue(0);
    Animated.timing(jump, { toValue: 1, duration: 520, easing: Easing.linear, useNativeDriver: true }).start();
  }, [hop, jump]);
  const hopY = jump.interpolate({ inputRange: [0, 0.15, 0.5, 0.8, 1], outputRange: [0, 4 * scale, -34 * scale, 0, 0] });
  const hopS = jump.interpolate({ inputRange: [0, 0.15, 0.5, 0.8, 0.9, 1], outputRange: [1, 0.96, 1.03, 1, 0.97, 1] });

  const leanV = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(leanV, { toValue: lean, useNativeDriver: true, speed: 8, bounciness: 6 }).start();
  }, [lean, leanV]);
  const leanDeg = leanV.interpolate({ inputRange: [-10, 10], outputRange: ['-10deg', '10deg'] });

  const track = step.move ? trackOf(step.move) : null;
  const eyesShut = eyesClosed || (blinking && !moving); // the eyes-shut picture is drawn for the arms' last place only
  // A new day or new clothes get a fresh canvas: a drawing swapped while the first one was still being put up (Home
  // painting its saved copy, then the server's) could be lost, leaving yesterday's Sam until the next blink. Moods and
  // blinks stay in the same canvas, so nothing flickers.
  const body = useMemo(() => JSON.stringify([state.base, state.day, state.look, state.wearing]), [state]);
  return (
    <View testID={testID} style={{ width, height }} pointerEvents="box-none">
      <Animated.View
        style={{
          width,
          height,
          transform: [{ translateY: Animated.add(syShift, hopY) }, { translateX: sway }, { scaleY: Animated.multiply(sy, hopS) }, { rotate: rot }, { rotate: leanDeg }],
        }}
      >
        {/* The dance moves the whole picture about the middle of his feet, so they stay on the floor. */}
        <Animated.View style={step.move && track ? { transform: [{ translateX: step.v.interpolate({ inputRange: track.input, outputRange: track.x.map((x) => x * scale) }) }, { translateY: step.v.interpolate({ inputRange: track.input, outputRange: track.y.map((y) => (y + FEET) * scale) }) }, { rotate: step.v.interpolate({ inputRange: track.input, outputRange: track.rot }) }, { scaleX: step.v.interpolate({ inputRange: track.input, outputRange: track.sx }) }, { scaleY: step.v.interpolate({ inputRange: track.input, outputRange: track.sy }) }, { translateY: -FEET * scale }] } : undefined}>
          <SamBlinkCanvas key={body} testID={testID ? `${testID}-sam` : undefined} state={drawn} shut={closed} eyesShut={!!eyesShut} height={height} />
        </Animated.View>
        {step.move ? <View testID="sam-dancing" accessibilityLabel={step.move} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: 2, height: 2 }} /> : null}
        {blush && !oldEngine
          ? [180, 240].map((cx) => (
              <View key={cx} pointerEvents="none" style={{ position: 'absolute', left: (cx - 16) * scale, top: (206 - 8) * scale, width: 32 * scale, height: 16 * scale, borderRadius: 16 * scale, backgroundColor: '#FF7A9A', opacity: 0.4 }} />
            ))
          : null}
      </Animated.View>
      {FLY_SPOTS.slice(0, Math.max(0, Math.min(10, flies))).map(([x, y], k) => (
        <Fly key={`f${k}`} x={x} y={y} k={k} scale={scale} />
      ))}
      {SMELL_SPOTS.slice(0, Math.max(0, Math.min(6, smell))).map(([x, y], k) => (
        <Smell key={`s${k}`} x={x} y={y} k={k} scale={scale} />
      ))}
      {sparkle ? SPARKLES.map(([x, y], k) => <Twinkle key={`t${k}`} x={x} y={y} k={k} scale={scale} />) : null}
    </View>
  );
}
