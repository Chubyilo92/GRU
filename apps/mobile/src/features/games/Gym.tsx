import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { systemClock } from '@grumani/core';
import { config, fill, messages } from '@grumani/config';
import type { SamState } from '@grumani/avatar';
import { SAM_ASPECT } from '@grumani/avatar/skia';
import { colour, font, radius, space } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { SamLive } from '../../shared/samLive';
import { useStillMotion } from '../../shared/stillMotion';
import { BeatChip, BonusBanner, Chip, CountPill, GameFrame, RUN_OVER_MS, RunOver, RunPill } from './Frame';
import type { GameProps } from './types';

/**
 * Gym (GRUMANI 4, decided 13 Dec; Grumani-games.png 3): a marker slides back and forth along a bar with a green zone in
 * the middle; tap the big "Lift" button when the marker is in the green and Sam does one rep. 8 reps. Perfect: all 8
 * in the green. He holds the dumbbells the whole time, hanging at his sides
 * between reps, and curls them up on each lift (owner, 25 Dec).
 */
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
  const u = ((phase % 2) + 2) % 2;
  return u <= 1 ? u : 2 - u;
}

/**
 * Was a tap in the green (pure, tested)? The phone shows the marker a moment after it is really there, and a thumb
 * lands a moment after the eye says "now", so the tap counts if the marker's middle was in the green at any point in
 * the last gymTapGraceMs (owner, 21 Dec: "it does not respond exactly when I tap").
 */
export function gymHit(phase: number, sweepMs: number, zone: readonly [number, number], barW: number): boolean {
  const grace = config.games.gymTapGraceMs;
  for (let back = 0; back <= grace; back += 10) {
    const pos = gymMarker(phase - back / sweepMs);
    const c = barW > 8 ? (pos * (barW - 8) + 4) / barW : pos;
    if (c >= zone[0] && c <= zone[1]) return true;
  }
  return false;
}

export function GymGame({ sam, width, height, room, ceiling, paused, onScored, onEnd, report, onClose, best }: GameProps) {
  const { device } = useAppServices();
  const g = config.games;
  const t = messages.games;
  const marker = useRef(new Animated.Value(0)).current;
  const still = useStillMotion();
  const [reps, setReps] = useState<boolean[]>([]);
  const [lifting, setLifting] = useState(false);
  const [flash, setFlash] = useState<'perfect' | null>(null);
  // The round is 8 reps; then the bonus run goes on until a rep misses the green (GRUMANI 4, decided 21 Dec).
  const bonus = reps.length >= g.gymReps;
  const over = bonus && reps.slice(g.gymReps).some((r) => !r);
  const { sweepMs: SWEEP_MS, zone: ZONE } = gymStep(reps.length);
  const [banner, setBanner] = useState(false);
  useEffect(() => {
    if (!bonus) return undefined;
    setBanner(true);
    const tm = setTimeout(() => setBanner(false), 1700);
    return () => clearTimeout(tm);
  }, [bonus]);

  // The marker's place in its back-and-forth (0 to 2: out and back), worked out from the clock, never from the last
  // frame drawn. The phone's own animation thread moves it (owner, 21 Dec: moved by the app's code it stuttered when
  // the phone was busy, stopping short and lurching, worst once it got fast). Each lift makes the sweep quicker and
  // the marker carries on from where it is, the way it was going.
  const base = useRef({ phase: 0, at: 0, running: false, sweep: SWEEP_MS });
  const phaseNow = () => {
    const b = base.current;
    return b.running ? b.phase + (systemClock.now().getTime() - b.at) / b.sweep : b.phase;
  };
  useEffect(() => {
    const p = ((phaseNow() % 2) + 2) % 2;
    const run = !(paused || over || still || banner);
    base.current = { phase: p, at: systemClock.now().getTime(), running: run, sweep: SWEEP_MS };
    marker.stopAnimation();
    marker.setValue(p);
    if (!run) return undefined;
    const anim = Animated.sequence([
      Animated.timing(marker, { toValue: 2, duration: (2 - p) * SWEEP_MS, easing: Easing.linear, useNativeDriver: true }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(marker, { toValue: 0, duration: 0, useNativeDriver: true }),
          Animated.timing(marker, { toValue: 2, duration: 2 * SWEEP_MS, easing: Easing.linear, useNativeDriver: true }),
        ]),
      ),
    ]);
    anim.start();
    return () => {
      // Where it got to stays where it is (the clock says), ready for the next start.
      base.current = { phase: ((phaseNow() % 2) + 2) % 2, at: systemClock.now().getTime(), running: false, sweep: SWEEP_MS };
      anim.stop();
    };
  }, [paused, over, marker, still, SWEEP_MS, banner]);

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

  const barW = width - space.lg * 4;
  // A lift is judged the instant the finger touches Lift (not when it comes off), and the next can come a quarter of a
  // second later even while Sam is still mid-rep, so a fast marker's next pass through the green is never blocked.
  const lockUntil = useRef(0);
  const lower = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lift = () => {
    // While "BONUS RUN" is up the bar waits (a tap there would be a rep nobody aimed).
    const now = systemClock.now().getTime();
    if (over || banner || now < lockUntil.current) return;
    lockUntil.current = now + config.games.gymTapLockMs;
    const good = gymHit(phaseNow(), SWEEP_MS, ZONE, barW);
    if (process.env.EXPO_PUBLIC_TEST_TOOLS === 'true') console.log(`GYM rep=${reps.length} judged=${gymMarker(phaseNow()).toFixed(3)} good=${good}`);
    onScored();
    device.buzz?.(good ? 'medium' : 'light');
    device.play?.(good ? 'correct' : 'rim');
    setReps((r) => [...r, good]);
    setLifting(true);
    setFlash(good ? 'perfect' : null);
    if (lower.current) clearTimeout(lower.current);
    lower.current = setTimeout(() => {
      setLifting(false);
      setFlash(null);
    }, 500);
  };

  const state: SamState = useMemo(() => ({ ...sam, pose: 'gym', armsAt: lifting ? 1 : 0, mood: lifting ? 'happy' : sam.mood }), [sam, lifting]);
  const samH = height * 0.5;
  return (
    <GameFrame
      testID="game-gym"
      room={room}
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
      <View pointerEvents="none" style={{ position: 'absolute', left: (width - samH * SAM_ASPECT) / 2, top: height * 0.12 }}>
        <SamLive state={state} height={samH} />
      </View>
      {banner && !over ? <BonusBanner width={width} y={height * 0.3} /> : null}
      {over && !paused ? <RunOver width={width} y={height * 0.3} /> : null}
      <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: space.xl, backgroundColor: colour.white, borderRadius: radius.lg + 6, padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {Array.from({ length: g.gymReps }, (_, i) => i + (bonus ? reps.length - g.gymReps + (over ? 0 : 1) : 0)).map((i) => (
            <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i < reps.length ? (reps[i] ? colour.lime : colour.black) : colour.grey.chip }} />
          ))}
        </View>
        <View testID="gym-bar" style={{ height: 34, borderRadius: radius.md, backgroundColor: colour.grey.chip, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: barW * ZONE[0], width: barW * (ZONE[1] - ZONE[0]), top: 0, bottom: 0, backgroundColor: colour.lime }} />
          <Animated.View style={{ position: 'absolute', top: 4, bottom: 4, width: 8, borderRadius: 4, backgroundColor: colour.black, left: 0, transform: [{ translateX: marker.interpolate({ inputRange: [0, 1, 2], outputRange: [0, barW - 8, 0] }) }] }} />
        </View>
        <Text style={{ textAlign: 'center', fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{t.liftHint}</Text>
        <Pressable testID="gym-lift" accessibilityRole="button" onPressIn={lift} style={{ backgroundColor: colour.black, borderRadius: radius.md, paddingVertical: 15, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.bold, fontSize: 17, color: colour.white }}>{t.lift}</Text>
        </Pressable>
      </View>
    </GameFrame>
  );
}
