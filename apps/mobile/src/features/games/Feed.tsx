import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import { FOODS, foodSvg, type SamState } from '@grumani/avatar';
import { ArtSvg, SAM_ASPECT } from '@grumani/avatar/skia';
import { colour, font, radius, space } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { SamLive } from '../../shared/samLive';
import { Chip, GameFrame, TimerPill } from './Frame';
import { seededRandom, useGameClock } from './clock';
import { Word } from './Tidy';
import type { GameProps } from './types';

/**
 * Feed (GRUMANI 4, decided 13 Dec; owner, 19 Dec): food drops in front of Sam; slide him left and right so it drops
 * into his mouth. Only his mouth counts (about as wide as his lips): food that hits his face bounces off, food that
 * misses him falls to the floor. One minute; the food comes at once, and in the last 20 seconds a "Faster" tag shows
 * and two pieces come close together. Perfect: nothing dropped.
 */
interface Drop {
  i: number;
  x: number;
  t0: number;
  fall: number;
  food: (typeof FOODS)[number];
}

export function makeDrops(seed: number): Drop[] {
  const g = config.games;
  const rand = seededRandom(seed);
  const calm = g.feedSeconds - g.feedFasterLastSeconds;
  const drops: Drop[] = [];
  const half = g.feedPieces / 2;
  const lastCalm = calm - g.feedFallCalm - 0.4;
  for (let i = 0; i < half; i++) drops.push({ i, x: 0.18 + rand() * 0.64, t0: g.feedFirstAt + (i * (lastCalm - g.feedFirstAt)) / (half - 1), fall: g.feedFallCalm, food: FOODS[i % FOODS.length]! });
  const pairs = half / 2;
  for (let j = 0; j < pairs; j++) {
    const t0 = calm + 0.2 + (j * (g.feedFasterLastSeconds - g.feedFallFast - 1.2)) / pairs;
    const a = 0.18 + rand() * 0.3;
    drops.push({ i: half + 2 * j, x: a, t0, fall: g.feedFallFast, food: FOODS[(2 * j + 2) % FOODS.length]! });
    drops.push({ i: half + 2 * j + 1, x: Math.min(0.82, a + 0.22 + rand() * 0.2), t0: t0 + 0.55, fall: g.feedFallFast, food: FOODS[(2 * j + 3) % FOODS.length]! });
  }
  return drops;
}

/** Whether a piece landing at `foodX` goes in a mouth at `mouthX` (pure, tested). 'face': it hits him, not his mouth. */
export function biteOf(foodX: number, mouthX: number, samW: number): 'in' | 'face' | 'miss' {
  const d = Math.abs(foodX - mouthX);
  if (d <= samW * config.games.feedLipsHalf + 6) return 'in';
  if (d <= samW * 0.3) return 'face';
  return 'miss';
}

type Fate = 'in' | 'face' | 'miss';

export function FeedGame({ sam, width, height, room, ceiling, paused, onScored, onEnd, report, onClose, testSpeed = 1 }: GameProps) {
  const g = config.games;
  const t = messages.games;
  const { device } = useAppServices();
  const drops = useMemo(() => makeDrops(sam.day + 7), [sam.day]);
  const [over, setOver] = useState(false);
  const clock = useGameClock(paused, !over) * testSpeed;
  const samH = height * 0.5;
  const samW = samH * SAM_ASPECT;
  const [samX, setSamX] = useState(width / 2);
  const startX = useRef(width / 2);
  const samXRef = useRef(width / 2);
  const result = useRef(new Map<number, { fate: Fate; at: number; x: number }>());
  const [, force] = useState(0);
  const streak = useRef(0);
  const [word, setWord] = useState<{ id: number; text: string; good: boolean } | null>(null);
  const [chomp, setChomp] = useState(0);
  const [moved, setMoved] = useState(false);
  const bite = useRef(new Animated.Value(0)).current;
  const samTop = height - samH - 60;
  // His mouth: the middle of his drawing, 210 of its 640 units down (design/renderer: the mouth at y 206 to 212).
  const mouthY = samTop + samH * (212 / 640);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          startX.current = samXRef.current;
        },
        onPanResponderMove: (_e, gs) => {
          const x = Math.max(samW * 0.35, Math.min(width - samW * 0.35, startX.current + gs.dx));
          samXRef.current = x;
          setSamX(x);
          setMoved(true);
        },
      }),
    [width, samW],
  );

  // Judge each piece as it reaches his mouth.
  useEffect(() => {
    let changed = false;
    for (const d of drops) {
      if (result.current.has(d.i) || clock < d.t0 + d.fall) continue;
      const fate = biteOf(d.x * width, samXRef.current, samW);
      result.current.set(d.i, { fate, at: clock, x: samXRef.current });
      changed = true;
      onScored();
      if (fate === 'in') {
        device.play?.('chomp');
        device.buzz?.('light');
        setChomp((c) => c + 1);
        bite.setValue(1);
        Animated.timing(bite, { toValue: 0, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
        const n = ++streak.current;
        if (n === 1 || n % 3 === 0) setWord({ id: d.i, text: n >= 3 ? fill(t.inARow, { n }) : t.feedYum, good: true });
      } else {
        if (fate === 'face') device.play?.('pop');
        streak.current = 0;
      }
    }
    if (changed) force((n) => n + 1);
    if (!over && clock >= g.feedSeconds) {
      setOver(true);
      const got = [...result.current.values()].filter((r) => r.fate === 'in').length;
      onEnd({ score: { got, of: g.feedPieces } });
    }
  }, [clock, drops, width, samW, onScored, onEnd, over, g.feedSeconds, g.feedPieces, device, bite, t]);

  const caught = [...result.current.values()].filter((r) => r.fate === 'in').length;
  const missed = result.current.size - caught;
  useEffect(() => {
    report({ score: { got: caught, of: g.feedPieces } });
  }, [caught, report, g.feedPieces]);
  const faster = clock >= g.feedSeconds - g.feedFasterLastSeconds;
  // His mouth opens wide as food comes close above him.
  const near = drops.some((d) => !result.current.has(d.i) && clock > d.t0 + d.fall - 0.7 && Math.abs(d.x * width - samX) < samW * 0.45);
  const state: SamState = useMemo(() => ({ ...sam, mood: near ? 'starving' : chomp > 0 ? 'happy' : sam.mood }), [sam, near, chomp]);

  return (
    <GameFrame
      testID="game-feed"
      room={room}
      ceiling={ceiling}
      title={t.names.feed}
      onClose={onClose}
      right={<TimerPill testID="game-timer" seconds={g.feedSeconds - clock} total={g.feedSeconds} />}
      chips={
        <>
          {faster ? <Chip text={t.faster} tone="lime" testID="feed-faster" /> : null}
          <Chip text={fill(t.caught, { n: caught })} testID="feed-caught" />
          <Chip text={fill(t.missed, { n: missed })} testID="feed-missed" />
        </>
      }
    >
      <View style={{ position: 'absolute', left: 0, top: 0, width, height }} {...responder.panHandlers} testID="feed-area">
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: samX - samW / 2, top: samTop, transform: [{ scaleY: bite.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }) }, { scaleX: bite.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }] }}>
          <SamLive state={state} height={samH} flies={0} smell={0} />
        </Animated.View>
        {/* The food, in front of him: falling, then in his mouth, bouncing off his face, or on the floor. */}
        {drops.map((d) => {
          const k = (clock - d.t0) / d.fall;
          if (k < 0) return null;
          const r = result.current.get(d.i);
          const fx = d.x * width;
          const size = 44;
          let x = fx;
          let y = -40 + Math.min(1, k) * (mouthY + 40);
          let scale = 1;
          let opacity = 1;
          let rot = k * 200;
          if (r) {
            const a = clock - r.at;
            if (r.fate === 'in') {
              // Into his mouth: it shrinks away between his lips.
              if (a > 0.18) return null;
              x = r.x;
              scale = 1 - a / 0.18;
              y = mouthY;
            } else if (r.fate === 'face') {
              // Off his face: it pops up and away to the side, then drops out of sight.
              if (a > 1.1) return null;
              const side = fx < r.x ? -1 : 1;
              x = fx + side * a * 160;
              y = mouthY - 120 * a + 420 * a * a;
              rot = k * 200 + a * 600 * side;
            } else {
              // Past him to the floor, then it fades.
              if (a > 0.9) return null;
              y = mouthY + Math.min(1, a * 3) * (height - 70 - mouthY);
              opacity = a < 0.5 ? 1 : 1 - (a - 0.5) / 0.4;
              rot = 180;
            }
          }
          if (y > height + 40) return null;
          return (
            <View key={d.i} pointerEvents="none" style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, opacity, transform: [{ scale }, { rotate: `${rot}deg` }] }}>
              <ArtSvg svg={foodSvg(d.food)} width={size} height={size} />
            </View>
          );
        })}
        {word ? <Word key={word.id} text={word.text} good={word.good} x={samX} y={samTop - 10} /> : null}
        {!moved ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: samTop - 60, alignItems: 'center' }}>
            <View style={{ backgroundColor: colour.black, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: 6 }}>
              <Text testID="feed-hint" style={{ fontFamily: font.bold, fontSize: 14, color: colour.white }}>
                {t.feedHint}
              </Text>
            </View>
          </View>
        ) : null}
        {/* The drag handle under him (Grumani-games.png 1). */}
        <View pointerEvents="none" style={{ position: 'absolute', left: samX - 22, top: height - 46, backgroundColor: colour.black, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4 }}>
          <Text style={{ fontFamily: font.bold, fontSize: 13, color: colour.white }}>‹ ›</Text>
        </View>
      </View>
    </GameFrame>
  );
}
