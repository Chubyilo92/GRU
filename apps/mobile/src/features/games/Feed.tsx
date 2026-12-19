import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import { FOODS, foodSvg, type SamState } from '@grumani/avatar';
import { ArtSvg, SAM_ASPECT } from '@grumani/avatar/skia';
import { colour, font, radius } from '@grumani/ui';
import { SamLive } from '../../shared/samLive';
import { Chip, GameFrame, TimerPill } from './Frame';
import { seededRandom, useGameClock } from './clock';
import type { GameProps } from './types';

/**
 * Feed (GRUMANI 4, decided 13 Dec; Grumani-games.png 1 and 1b): food falls from the top; drag Sam left and right and
 * he catches it in his open mouth. One minute; in the last 20 seconds a "Faster" tag shows and more food falls at
 * once. Perfect: nothing dropped. Movement and timing follow animations/code/feed.py.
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
  // The first 40 seconds: one at a time. The last 20: two at once, falling faster.
  for (let i = 0; i < half; i++) drops.push({ i, x: 0.15 + rand() * 0.7, t0: 0.8 + (i * (calm - 3.2)) / half, fall: 2.8, food: FOODS[i % FOODS.length]! });
  for (let j = 0; j < half; j += 2) {
    const t0 = calm + 0.4 + (j * (g.feedFasterLastSeconds - 2.6)) / half;
    const a = 0.15 + rand() * 0.3;
    drops.push({ i: half + j, x: a, t0, fall: 1.9, food: FOODS[(j + 2) % FOODS.length]! });
    drops.push({ i: half + j + 1, x: a + 0.35 + rand() * 0.15, t0: t0 + 0.25, fall: 1.9, food: FOODS[(j + 3) % FOODS.length]! });
  }
  return drops;
}

export function FeedGame({ sam, width, height, room, ceiling, paused, onScored, onEnd, report, onClose, testSpeed = 1 }: GameProps) {
  const g = config.games;
  const t = messages.games;
  const drops = useMemo(() => makeDrops(sam.day + 7), [sam.day]);
  const [over, setOver] = useState(false);
  const clock = useGameClock(paused, !over) * testSpeed;
  const samH = height * 0.5;
  const samW = samH * SAM_ASPECT;
  const [samX, setSamX] = useState(width / 2);
  const startX = useRef(width / 2);
  const samXRef = useRef(width / 2);
  const result = useRef(new Map<number, boolean>());
  const [, force] = useState(0);
  const samTop = height - samH - 60;
  const mouthY = samTop + samH * 0.36;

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
        },
      }),
    [width, samW],
  );

  // Judge each piece as it reaches his mouth: caught if his mouth is under it.
  useEffect(() => {
    let changed = false;
    for (const d of drops) {
      if (result.current.has(d.i) || clock < d.t0 + d.fall) continue;
      const caught = Math.abs(d.x * width - samXRef.current) < samW * 0.3;
      result.current.set(d.i, caught);
      changed = true;
      onScored();
    }
    if (changed) force((n) => n + 1);
    if (!over && clock >= g.feedSeconds) {
      setOver(true);
      const caught = [...result.current.values()].filter(Boolean).length;
      onEnd({ score: { got: caught, of: g.feedPieces } });
    }
  }, [clock, drops, width, samW, onScored, onEnd, over, g.feedSeconds, g.feedPieces]);

  const caught = [...result.current.values()].filter(Boolean).length;
  const missed = result.current.size - caught;
  useEffect(() => {
    report({ score: { got: caught, of: g.feedPieces } });
  }, [caught, report, g.feedPieces]);
  const faster = clock >= g.feedSeconds - g.feedFasterLastSeconds;
  const near = drops.some((d) => !result.current.has(d.i) && clock > d.t0 + d.fall - 0.6 && Math.abs(d.x * width - samX) < samW * 0.5);
  const state: SamState = useMemo(() => ({ ...sam, mood: near ? 'starving' : caught > 0 ? 'happy' : sam.mood }), [sam, near, caught]);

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
        {drops.map((d) => {
          const k = (clock - d.t0) / d.fall;
          if (k < 0 || (result.current.get(d.i) === true && k >= 1)) return null;
          const y = -40 + k * (mouthY + 40);
          if (y > height + 40) return null;
          return (
            <View key={d.i} pointerEvents="none" style={{ position: 'absolute', left: d.x * width - 20, top: y - 20 }}>
              <ArtSvg svg={foodSvg(d.food)} width={40} height={40} />
            </View>
          );
        })}
        <View pointerEvents="none" style={{ position: 'absolute', left: samX - samW / 2, top: samTop }}>
          <SamLive state={state} height={samH} flies={0} smell={0} />
        </View>
        {/* The drag handle under him (Grumani-games.png 1). */}
        <View pointerEvents="none" style={{ position: 'absolute', left: samX - 22, top: height - 46, backgroundColor: colour.black, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4 }}>
          <Text style={{ fontFamily: font.bold, fontSize: 13, color: colour.white }}>‹ ›</Text>
        </View>
      </View>
    </GameFrame>
  );
}
