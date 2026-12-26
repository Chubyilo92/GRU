import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, runOnUI, useAnimatedStyle, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { config, fill, messages } from '@grumani/config';
import type { SamState } from '@grumani/avatar';
import { SAM_ASPECT } from '@grumani/avatar/skia';
import { colour, font, radius, space } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { SamLive, useCurlReady } from '../../shared/samLive';
import { useStillMotion } from '../../shared/stillMotion';
import { BeatChip, BonusBanner, Chip, CountPill, GameFrame, RUN_OVER_MS, RunOver, RunPill } from './Frame';
import { standing } from './scene';
import type { GameProps } from './types';

/**
 * Gym (GRUMANI 4, decided 13 Dec; Grumani-games.png 3): a marker slides back and forth along a bar with a green zone in
 * the middle; tap the big "Lift" button when the marker is in the green and Sam does one rep. 8 reps. Perfect: all 8
 * in the green. He holds the dumbbells the whole time, hanging at his sides between reps, and curls them up on each
 * lift (owner, 25 Dec), also when the next lift comes before the last curl is over (owner, 26 Dec).
 */
/** The marker's width on the bar, in points. */
const MARKER_W = 8;

/**
 * Rep `rep` (0 for the first): how long one sweep takes and where the green zone is (owner, 20 Dec: faster and
 * smaller progressively, a step each rep; pure, tested).
 */
export function gymStep(rep: number): { sweepMs: number; zone: [number, number] } {
  const g = config.games;
  if (rep >= g.gymReps) {
    // The bonus run (21 Dec): each rep a little quicker and narrower than the last round rep, down to the minimums.
    const n = rep - g.gymReps + 1;
    const sweepMs = Math.max(g.gymBonusSweepMin, g.gymSweepMs[1] - g.gymBonusSweepStep * n);
    const w = g.gymZoneWidth;
    return { sweepMs, zone: [0.5 - w / 2, 0.5 + w / 2] };
  }
  const k = Math.max(0, Math.min(1, rep / Math.max(1, g.gymReps - 1)));
  const sweepMs = Math.round(g.gymSweepMs[0] + (g.gymSweepMs[1] - g.gymSweepMs[0]) * k);
  const w = g.gymZoneWidth;
  return { sweepMs, zone: [0.5 - w / 2, 0.5 + w / 2] };
}

/** Where the marker is (0 left, 1 right) at `phase` in its back-and-forth (0 to 2). Pure, tested. */
export function gymMarker(phase: number): number {
  'worklet';
  const u = ((phase % 2) + 2) % 2;
  return u <= 1 ? u : 2 - u;
}

/** Does the marker, as drawn, touch the green at this phase? What the eye sees is the rule. Pure, tested. */
export function gymTouches(phase: number, zone: readonly [number, number], barW: number): boolean {
  'worklet';
  const left = gymMarker(phase) * (barW - MARKER_W);
  return left + MARKER_W >= zone[0] * barW && left <= zone[1] * barW;
}

/**
 * One tap (pure, tested): was it in the green, and where does the marker stop? The screen shows the marker a moment
 * late and a thumb lands a moment after the eye says "now", so the last `graceMs` count too. The marker always stops
 * where the tap was judged: stopped touching the green is a good lift, stopped outside is a miss, never anything else
 * (owner, 26 Dec: "it shows me that it stopped inside and still tells me I lost").
 */
export function gymTap(phase: number, sweepMs: number, zone: readonly [number, number], barW: number, graceMs: number): { good: boolean; phase: number } {
  'worklet';
  for (let back = 0; back <= graceMs; back += 5) {
    const p = (((phase - back / sweepMs) % 2) + 2) % 2;
    if (gymTouches(p, zone, barW)) return { good: true, phase: p };
  }
  return { good: false, phase };
}

export function GymGame({ sam: latest, width, height, room, ceiling, paused, onScored, onEnd, report, onClose, best }: GameProps) {
  const { device } = useAppServices();
  // The day is read again every few seconds while playing: he is a new Sam only when something about him changed.
  const looks = JSON.stringify(latest);
  const sam = useMemo<SamState>(() => JSON.parse(looks) as SamState, [looks]);
  const g = config.games;
  const t = messages.games;
  const still = useStillMotion();
  const [reps, setReps] = useState<boolean[]>([]);
  const [flash, setFlash] = useState<'perfect' | null>(null);
  // The round is 8 reps; then the bonus run goes on until a rep misses the green (GRUMANI 4, decided 21 Dec).
  const bonus = reps.length >= g.gymReps;
  const over = bonus && reps.slice(g.gymReps).some((r) => !r);
  const { zone: ZONE } = gymStep(reps.length);
  const [banner, setBanner] = useState(false);
  useEffect(() => {
    if (!bonus) return undefined;
    setBanner(true);
    const tm = setTimeout(() => setBanner(false), 1700);
    return () => clearTimeout(tm);
  }, [bonus]);

  // The marker lives on the phone's drawing thread, and so does the tap (owner, 26 Dec). Before, the app's code worked
  // out from the clock where the marker should be while the phone drew it a little later, and a busy phone read the tap
  // late: the two drifted apart, so a lift seen in the green could count as a miss. Now there is one marker, moved once
  // per picture drawn, and a tap reads that same marker the instant the finger lands.
  const barW = width - space.lg * 4;
  const phase = useSharedValue(0); // 0 to 2: out and back
  const hold = useSharedValue(0); // ms it still stands where the last tap stopped it
  const moving = useSharedValue(false);
  const open = useSharedValue(false); // taps count
  const lifted = useSharedValue(0); // reps so far, known here before the app's code has caught up
  const told = useSharedValue(0); // reps whose mark is on the screen: the marker waits for it, so the two always agree
  useEffect(() => {
    told.value = reps.length;
  }, [reps.length, told]);
  // Sam's curl is drawn ahead of time, so nothing is being prepared while the player aims; the marker starts then.
  const ready = useCurlReady(sam, height * 0.5);
  const playing = ready && !(paused || over || banner);
  useEffect(() => {
    open.value = playing;
    moving.value = playing && !still;
  }, [playing, still, open, moving]);
  const sweeps = useMemo(() => Array.from({ length: g.gymReps + Math.ceil((g.gymSweepMs[1] - g.gymBonusSweepMin) / g.gymBonusSweepStep) + 1 }, (_, i) => gymStep(i).sweepMs), [g]);
  useFrameCallback((f) => {
    'worklet';
    if (!moving.value || told.value < lifted.value) return;
    // A picture that took very long to draw moves it no further than a tenth of a second: it never leaps.
    const dt = Math.min(100, f.timeSincePreviousFrame ?? 0);
    if (hold.value > 0) {
      hold.value -= dt;
      return;
    }
    phase.value = (phase.value + dt / sweeps[Math.min(lifted.value, sweeps.length - 1)]!) % 2;
  });
  const markerStyle = useAnimatedStyle(() => ({ transform: [{ translateX: gymMarker(phase.value) * (barW - MARKER_W) }] }));

  const inGreen = reps.slice(0, g.gymReps).filter(Boolean).length;
  const run = reps.filter(Boolean).length;
  useEffect(() => {
    report(bonus ? { score: { got: inGreen, of: g.gymReps }, run } : { score: { got: inGreen, of: g.gymReps } });
  }, [inGreen, run, bonus, report, g.gymReps]);
  useEffect(() => {
    if (!over) return undefined;
    const tm = setTimeout(() => onEnd({ score: { got: inGreen, of: g.gymReps }, run }), RUN_OVER_MS);
    return () => clearTimeout(tm);
  }, [over, inGreen, run, onEnd, g.gymReps]);

  const lower = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (lower.current && clearTimeout(lower.current)), []);
  /** What the player sees and hears of a lift that was just judged. */
  const onLift = useCallback(
    (good: boolean, at: number) => {
      if (process.env.EXPO_PUBLIC_TEST_TOOLS === 'true') console.log(`GYM judged=${gymMarker(at).toFixed(3)} good=${good}`);
      onScored();
      device.buzz?.(good ? 'medium' : 'light');
      device.play?.(good ? 'correct' : 'rim');
      setReps((r) => [...r, good]);
      setFlash(good ? 'perfect' : null);
      if (lower.current) clearTimeout(lower.current);
      lower.current = setTimeout(() => {
        setFlash(null);
      }, 550);
    },
    [device, onScored],
  );
  const zone0 = ZONE[0];
  const zone1 = ZONE[1];
  const grace = g.gymTapGraceMs;
  const stand = g.gymTapLockMs;
  const round = g.gymReps;
  // Judged the instant the finger touches Lift, on the same thread that moves the marker. It stands a quarter of a
  // second where it was judged, then carries on the way it was going.
  const tap = () => {
    'worklet';
    if (!open.value || hold.value > 0 || told.value < lifted.value) return;
    const r = gymTap(phase.value, sweeps[Math.min(lifted.value, sweeps.length - 1)]!, [zone0, zone1], barW, grace);
    phase.value = r.phase;
    if (moving.value) hold.value = stand;
    lifted.value += 1;
    // The round's last lift ("BONUS RUN" comes up) and the miss that ends the run: nothing more counts until then.
    if (lifted.value === round || (lifted.value > round && !r.good)) {
      open.value = false;
      moving.value = false;
    }
    runOnJS(onLift)(r.good, r.phase);
  };
  const press = useTapGesture({
    maxDuration: 60_000,
    onBegin: () => {
      'worklet';
      tap();
    },
  });

  const state: SamState = useMemo(() => ({ ...sam, pose: 'gym' }), [sam]);
  const samH = height * 0.5;
  // He stands on the floor, just above the bar's card, whatever the phone's height.
  const [cardH, setCardH] = useState(181);
  const { feet, roomScale } = standing(height, height - space.xl - cardH);
  const samTop = feet - samH;
  return (
    <GameFrame
      testID="game-gym"
      room={room}
      roomScale={roomScale}
      ceiling={ceiling}
      title={t.names.gym}
      onClose={onClose}
      right={bonus ? <RunPill n={run} /> : <CountPill testID="gym-reps" text={fill(t.repOf, { n: reps.length, total: g.gymReps })} />}
      chips={
        <>
          {flash ? <Chip text={t.perfectLift} tone="lime" testID="gym-perfect" /> : null}
          {bonus || reps.length === 0 ? <BeatChip best={best} now={bonus ? run : 0} /> : null}
        </>
      }
    >
      <View pointerEvents="none" style={{ position: 'absolute', left: (width - samH * SAM_ASPECT) / 2, top: samTop }}>
        <SamLive state={state} height={samH} curl={reps.length} />
      </View>
      {banner && !over ? <BonusBanner width={width} y={samTop + height * 0.18} /> : null}
      {over && !paused ? <RunOver width={width} y={samTop + height * 0.18} /> : null}
      <View onLayout={(e) => setCardH(e.nativeEvent.layout.height)} style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: space.xl, backgroundColor: colour.white, borderRadius: radius.lg + 6, padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {Array.from({ length: g.gymReps }, (_, i) => i + (bonus ? reps.length - g.gymReps + (over ? 0 : 1) : 0)).map((i) => (
            <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i < reps.length ? (reps[i] ? colour.lime : colour.black) : colour.grey.chip }} />
          ))}
        </View>
        <View testID="gym-bar" style={{ height: 34, borderRadius: radius.md, backgroundColor: colour.grey.chip, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: barW * ZONE[0], width: barW * (ZONE[1] - ZONE[0]), top: 0, bottom: 0, backgroundColor: colour.lime }} />
          <Animated.View testID="gym-marker" style={[{ position: 'absolute', top: 4, bottom: 4, width: MARKER_W, borderRadius: 4, backgroundColor: colour.black, left: 0 }, markerStyle]} />
        </View>
        <Text style={{ textAlign: 'center', fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{t.liftHint}</Text>
        <GestureDetector gesture={press}>
          <View
            testID="gym-lift"
            accessible
            accessibilityRole="button"
            accessibilityLabel={t.lift}
            onAccessibilityTap={() => runOnUI(tap)()}
            collapsable={false}
            style={{ backgroundColor: colour.black, borderRadius: radius.md, paddingVertical: 15, alignItems: 'center' }}
          >
            <Text style={{ fontFamily: font.bold, fontSize: 17, color: colour.white }}>{t.lift}</Text>
          </View>
        </GestureDetector>
      </View>
    </GameFrame>
  );
}
