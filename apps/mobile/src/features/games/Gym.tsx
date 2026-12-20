import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import type { SamState } from '@grumani/avatar';
import { SAM_ASPECT } from '@grumani/avatar/skia';
import { colour, font, radius, space } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { SamLive } from '../../shared/samLive';
import { useStillMotion } from '../../shared/stillMotion';
import { Chip, CountPill, GameFrame } from './Frame';
import type { GameProps } from './types';

/**
 * Gym (GRUMANI 4, decided 13 Dec; Grumani-games.png 3): a marker slides back and forth along a bar with a green zone in
 * the middle; tap the big "Lift" button when the marker is in the green and Sam does one rep. 8 reps. Perfect: all 8
 * in the green. Movement follows animations/code/gym.py (the dumbbell curl).
 */
/**
 * Rep `rep` (0 for the first): how long one sweep takes and where the green zone is (owner, 20 Dec: faster and
 * smaller progressively, a step each rep; pure, tested).
 */
export function gymStep(rep: number): { sweepMs: number; zone: [number, number] } {
  const g = config.games;
  const k = Math.max(0, Math.min(1, rep / Math.max(1, g.gymReps - 1)));
  const sweepMs = Math.round(g.gymSweepMs[0] + (g.gymSweepMs[1] - g.gymSweepMs[0]) * k);
  const w = g.gymZoneWidth[0] + (g.gymZoneWidth[1] - g.gymZoneWidth[0]) * k;
  return { sweepMs, zone: [0.5 - w / 2, 0.5 + w / 2] };
}

export function GymGame({ sam, width, height, room, ceiling, paused, onScored, onEnd, report, onClose }: GameProps) {
  const { device } = useAppServices();
  const g = config.games;
  const t = messages.games;
  const marker = useRef(new Animated.Value(0)).current;
  const still = useStillMotion();
  const at = useRef(0);
  const [reps, setReps] = useState<boolean[]>([]);
  const [lifting, setLifting] = useState(false);
  const [flash, setFlash] = useState<'perfect' | null>(null);
  const over = reps.length >= g.gymReps;
  const { sweepMs: SWEEP_MS, zone: ZONE } = gymStep(Math.min(reps.length, g.gymReps - 1));

  useEffect(() => {
    const id = marker.addListener(({ value }) => {
      at.current = value;
    });
    return () => marker.removeListener(id);
  }, [marker]);
  useEffect(() => {
    if (paused || over || still) {
      marker.stopAnimation();
      return undefined;
    }
    // Back and forth from wherever it is.
    const from = at.current;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(marker, { toValue: 1, duration: SWEEP_MS * (1 - from), easing: Easing.linear, useNativeDriver: false }),
        Animated.timing(marker, { toValue: 0, duration: SWEEP_MS, easing: Easing.linear, useNativeDriver: false }),
        Animated.timing(marker, { toValue: from, duration: SWEEP_MS * from, easing: Easing.linear, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [paused, over, marker, still, SWEEP_MS]);

  const inGreen = reps.filter(Boolean).length;
  useEffect(() => {
    report({ score: { got: inGreen, of: g.gymReps } });
  }, [inGreen, report, g.gymReps]);
  useEffect(() => {
    if (!over) return undefined;
    const tm = setTimeout(() => onEnd({ score: { got: inGreen, of: g.gymReps } }), 700);
    return () => clearTimeout(tm);
  }, [over, inGreen, onEnd, g.gymReps]);

  const barW = width - space.lg * 4;
  const lift = () => {
    if (over || lifting) return;
    // The middle of the marker, as a share of the bar (the marker is 8 points wide).
    const c = barW > 8 ? (at.current * (barW - 8) + 4) / barW : at.current;
    const good = c >= ZONE[0] && c <= ZONE[1];
    onScored();
    device.buzz?.(good ? 'medium' : 'light');
    device.play?.(good ? 'correct' : 'rim');
    setReps((r) => [...r, good]);
    setLifting(true);
    setFlash(good ? 'perfect' : null);
    setTimeout(() => {
      setLifting(false);
      setFlash(null);
    }, 500);
  };

  const state: SamState = useMemo(() => ({ ...sam, pose: lifting ? 'gym' : undefined, mood: lifting ? 'happy' : sam.mood }), [sam, lifting]);
  const samH = height * 0.5;
  return (
    <GameFrame
      testID="game-gym"
      room={room}
      ceiling={ceiling}
      title={t.names.gym}
      onClose={onClose}
      right={<CountPill testID="gym-reps" text={fill(t.repOf, { n: reps.length, total: g.gymReps })} />}
      chips={flash ? <Chip text={t.perfectLift} tone="lime" testID="gym-perfect" /> : null}
    >
      <View pointerEvents="none" style={{ position: 'absolute', left: (width - samH * SAM_ASPECT) / 2, top: height * 0.12 }}>
        <SamLive state={state} height={samH} />
      </View>
      <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: space.xl, backgroundColor: colour.white, borderRadius: radius.lg + 6, padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {Array.from({ length: g.gymReps }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i < reps.length ? (reps[i] ? colour.lime : colour.black) : colour.grey.chip }} />
          ))}
        </View>
        <View testID="gym-bar" style={{ height: 34, borderRadius: radius.md, backgroundColor: colour.grey.chip, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: barW * ZONE[0], width: barW * (ZONE[1] - ZONE[0]), top: 0, bottom: 0, backgroundColor: colour.lime }} />
          <Animated.View style={{ position: 'absolute', top: 4, bottom: 4, width: 8, borderRadius: 4, backgroundColor: colour.black, left: marker.interpolate({ inputRange: [0, 1], outputRange: [0, barW - 8] }) }} />
        </View>
        <Text style={{ textAlign: 'center', fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{t.liftHint}</Text>
        <Pressable testID="gym-lift" accessibilityRole="button" onPress={lift} style={{ backgroundColor: colour.black, borderRadius: radius.md, paddingVertical: 15, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.bold, fontSize: 17, color: colour.white }}>{t.lift}</Text>
        </Pressable>
      </View>
    </GameFrame>
  );
}
