import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import { dirtSvg, spongeSvg, sudsSvg, type SamState } from '@grumani/avatar';
import { ArtSvg, SAM_ASPECT } from '@grumani/avatar/skia';
import { SamLive } from '../../shared/samLive';
import { Chip, CountPill, GameFrame, TimerPill } from './Frame';
import { useGameClock } from './clock';
import type { GameProps } from './types';
import { systemClock } from '@grumani/core';

/**
 * Wash (GRUMANI 4, decided 13 Dec; Grumani-games.png 5, 5b, 5c): scrub every dirty spot with the sponge before the
 * timer ends; then the shower turns on by itself for about 2 seconds and rinses the suds and dirt off, and he comes
 * out clean (flies and smell gone); then the reward moment. Perfect: every spot. Movement follows
 * animations/code/wash_gary.py and wash_gina.py (the shower pose with the water, then clean).
 */
/** Where the dirty spots sit on him, in the 420 x 640 frame (face, chest, both sides, tummy, legs). */
const SPOTS: [number, number][] = [[188, 210], [240, 330], [160, 360], [262, 420], [200, 460], [236, 560]];
const SCRUB_SECONDS = 0.7;

export function WashGame({ sam, flies, smell, width, height, room, ceiling, paused, onScored, onEnd, report, onClose, testSpeed = 1 }: GameProps) {
  const g = config.games;
  const t = messages.games;
  const [phase, setPhase] = useState<'scrub' | 'rinse' | 'clean'>('scrub');
  const clock = useGameClock(paused, phase === 'scrub') * testSpeed;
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

  const clean = dirt.filter((d) => d <= 0).length;
  useEffect(() => {
    report({ score: { got: clean, of: g.washSpots } });
  }, [clean, report, g.washSpots]);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          last.current = systemClock.now().getTime();
          setFinger({ x: e.nativeEvent.locationX, y: e.nativeEvent.locationY });
        },
        onPanResponderMove: (e) => {
          const x = e.nativeEvent.locationX;
          const y = e.nativeEvent.locationY;
          setFinger({ x, y });
          const now = systemClock.now().getTime();
          const dt = Math.min(0.1, (now - last.current) / 1000) * testSpeed;
          last.current = now;
          const k = SPOTS.findIndex(([sx, sy], i) => dirtRef.current[i]! > 0 && Math.hypot(left + sx * scale - x, top + sy * scale - y) < 46 * scale + 18);
          setScrubbing(k >= 0 ? k : null);
          if (k < 0) return;
          if (!scored.current) {
            scored.current = true;
            onScored();
          }
          const next = [...dirtRef.current];
          next[k] = Math.max(0, next[k]! - dt / SCRUB_SECONDS);
          dirtRef.current = next;
          setDirt(next);
        },
        onPanResponderRelease: () => {
          setFinger(null);
          setScrubbing(null);
        },
      }),
    [left, top, scale, onScored, testSpeed],
  );

  // Every spot clean, or the time is up: the shower runs by itself, then he is clean.
  useEffect(() => {
    if (phase !== 'scrub') return;
    if (clean === g.washSpots || clock >= g.washSeconds) setPhase('rinse');
  }, [clean, clock, phase, g.washSpots, g.washSeconds]);
  useEffect(() => {
    if (phase === 'rinse') {
      const tm = setTimeout(() => setPhase('clean'), (g.rinseSeconds * 1000) / testSpeed);
      return () => clearTimeout(tm);
    }
    if (phase === 'clean') {
      const tm = setTimeout(() => onEnd({ score: { got: dirtRef.current.filter((d) => d <= 0).length, of: g.washSpots } }), 1600 / testSpeed);
      return () => clearTimeout(tm);
    }
    return undefined;
  }, [phase, onEnd, g.rinseSeconds, g.washSpots, testSpeed]);

  const state: SamState = useMemo(() => ({ ...sam, pose: phase === 'rinse' ? 'shower' : undefined, mood: phase === 'clean' ? 'happy' : sam.mood }), [sam, phase]);
  return (
    <GameFrame
      testID="game-wash"
      room={room}
      ceiling={ceiling}
      title={t.names.wash}
      onClose={onClose}
      right={phase === 'scrub' ? <TimerPill testID="game-timer" seconds={g.washSeconds - clock} total={g.washSeconds} /> : <CountPill text={phase === 'rinse' ? t.rinsing : t.washDone} />}
      chips={phase === 'scrub' ? <Chip text={fill(t.spots, { n: clean, total: g.washSpots })} testID="wash-spots" /> : null}
    >
      <View style={{ position: 'absolute', left, top }} pointerEvents="none">
        <SamLive state={state} height={samH} flies={phase === 'scrub' ? flies : 0} smell={phase === 'scrub' ? smell : 0} />
        {phase === 'scrub'
          ? SPOTS.map(([sx, sy], i) => (
              <View key={i} style={{ position: 'absolute', left: sx * scale - 20 * scale * 1.6, top: sy * scale - 15 * scale * 1.6, opacity: dirt[i]! }}>
                <ArtSvg svg={dirtSvg()} width={40 * scale * 1.6} height={30 * scale * 1.6} />
              </View>
            ))
          : null}
        {phase !== 'clean'
          ? SPOTS.map(([sx, sy], i) =>
              dirt[i]! < 1 && (phase === 'rinse' || dirt[i]! > 0 || scrubbing === i) ? (
                <View key={`s${i}`} style={{ position: 'absolute', left: sx * scale - 22, top: sy * scale - 16, opacity: phase === 'rinse' ? 0.6 : 1 }}>
                  <ArtSvg svg={sudsSvg()} width={44} height={32} />
                </View>
              ) : null,
            )
          : null}
      </View>
      {phase === 'scrub' ? <View testID="wash-area" style={{ position: 'absolute', left: 0, top: 0, width, height }} {...responder.panHandlers} /> : null}
      {finger && phase === 'scrub' ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: finger.x - 30, top: finger.y - 22 }}>
          <ArtSvg svg={spongeSvg()} width={60} height={42} />
        </View>
      ) : null}
      {phase === 'rinse' ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 40, alignItems: 'center' }}>
          <Chip text={t.sudsWashOff} />
        </View>
      ) : null}
      {phase === 'clean' ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 40, flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          <Chip text={t.fresh} tone="lime" />
          <Chip text={t.fliesGone} />
          <Chip text={t.smellGone} />
        </View>
      ) : null}
    </GameFrame>
  );
}
