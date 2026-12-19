import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import { binSvg, RUBBISH, rubbishSvg, type SamState } from '@grumani/avatar';
import { ArtSvg, SAM_ASPECT } from '@grumani/avatar/skia';
import { colour, font } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { SamLive } from '../../shared/samLive';
import { Chip, CountPill, GameFrame } from './Frame';
import { seededRandom } from './clock';
import type { GameProps } from './types';

/**
 * Tidy (GRUMANI 4; Grumani-games.png 4): flick the rubbish into the bin. Perfect: no misses. A flick that does not
 * head for the bin is a miss and the piece lands back on the floor to try again. Movement follows
 * animations/code/tidy.py (Sam with the bin bag).
 */
interface Piece {
  i: number;
  x: number;
  y: number;
  kind: (typeof RUBBISH)[number];
  pos: Animated.ValueXY;
}

const PIECE_W = 48;
const PIECE_H = 33;

export function TidyGame({ sam, width, height, room, ceiling, onScored, onEnd, report, onClose }: GameProps) {
  const { device } = useAppServices();
  const g = config.games;
  const t = messages.games;
  const bin = { x: 26, y: height - 120, w: 64, h: 78 };
  const pieces = useMemo<Piece[]>(() => {
    const rand = seededRandom(sam.day + 31);
    return Array.from({ length: g.tidyPieces }, (_, i) => {
      const x = width * (0.3 + rand() * 0.6);
      const y = height * (0.62 + rand() * 0.25);
      return { i, x, y, kind: RUBBISH[i % RUBBISH.length]!, pos: new Animated.ValueXY({ x: 0, y: 0 }) };
    });
  }, [sam.day, width, height, g.tidyPieces]);
  const [binned, setBinned] = useState<Set<number>>(new Set());
  const [missed, setMissed] = useState(0);
  const [plus, setPlus] = useState(0);
  const ended = useRef(false);
  const count = binned.size;

  useEffect(() => {
    report({ score: { got: Math.max(0, count - missed), of: g.tidyPieces } });
  }, [count, missed, report, g.tidyPieces]);
  useEffect(() => {
    if (count < g.tidyPieces || ended.current) return undefined;
    ended.current = true;
    const tm = setTimeout(() => onEnd({ score: { got: Math.max(0, g.tidyPieces - missed), of: g.tidyPieces } }), 700);
    return () => clearTimeout(tm);
  }, [count, missed, onEnd, g.tidyPieces]);

  const responders = useMemo(
    () =>
      pieces.map((p) =>
        PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: () => true,
          onPanResponderMove: (_e, gs) => p.pos.setValue({ x: gs.dx, y: gs.dy }),
          // A flick is never handed to anything behind the piece mid-way (it would leave the piece hanging).
          onPanResponderTerminationRequest: () => false,
          onPanResponderTerminate: (_e, gs) => throwPiece(p, gs),
          onPanResponderRelease: (_e, gs) => throwPiece(p, gs),
        }),
      ),
    [pieces],
  );
  function throwPiece(p: (typeof pieces)[number], gs: { dx: number; dy: number; vx: number; vy: number }) {
    onScored();
    const fromX = p.x + gs.dx;
    const fromY = p.y + gs.dy;
    const toX = bin.x + bin.w / 2 - fromX;
    const toY = bin.y + bin.h / 3 - fromY;
    const speed = Math.hypot(gs.vx, gs.vy);
    const cos = speed > 0 ? (gs.vx * toX + gs.vy * toY) / (speed * Math.hypot(toX, toY)) : -1;
    const close = Math.hypot(toX, toY) < 60;
    if ((speed > 0.25 && cos > 0.6) || close) {
      // In the bin: it arcs over and drops in.
      device.buzz?.('light');
      setPlus((n) => n + 1);
      Animated.timing(p.pos, { toValue: { x: bin.x + bin.w / 2 - p.x, y: bin.y + bin.h / 3 - p.y }, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: false }).start(() =>
        setBinned((b) => new Set(b).add(p.i)),
      );
    } else {
      setMissed((m) => m + 1);
      Animated.spring(p.pos, { toValue: { x: 0, y: 0 }, useNativeDriver: false, bounciness: 10 }).start();
    }
  }

  const state: SamState = useMemo(() => ({ ...sam, pose: 'tidy' as const, mood: count > 0 ? 'happy' : sam.mood }), [sam, count]);
  const samH = height * 0.48;
  return (
    <GameFrame
      testID="game-tidy"
      room={room}
      ceiling={ceiling}
      title={t.names.tidy}
      onClose={onClose}
      right={<CountPill testID="tidy-count" text={`${count} / ${g.tidyPieces}`} />}
      chips={<Chip text={fill(t.missed, { n: missed })} testID="tidy-missed" />}
    >
      <View pointerEvents="none" style={{ position: 'absolute', left: (width - samH * SAM_ASPECT) / 2, top: height * 0.14 }}>
        <SamLive state={state} height={samH} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: bin.x, top: bin.y }}>
        <ArtSvg svg={binSvg()} width={bin.w} height={bin.h} />
      </View>
      {plus > 0 ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: bin.x + bin.w - 4, top: bin.y - 26, backgroundColor: colour.lime, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 }}>
          <Text style={{ fontFamily: font.bold, fontSize: 13, color: colour.black }}>+{plus}</Text>
        </View>
      ) : null}
      {pieces.map((p) =>
        binned.has(p.i) ? null : (
          <Animated.View
            key={p.i}
            testID={`tidy-piece-${p.i}`}
            accessible
            {...responders[p.i]!.panHandlers}
            style={{ position: 'absolute', left: p.x - PIECE_W / 2, top: p.y - PIECE_H / 2, width: PIECE_W + 20, height: PIECE_H + 20, alignItems: 'center', justifyContent: 'center', transform: p.pos.getTranslateTransform() }}
          >
            <ArtSvg svg={rubbishSvg(p.kind, p.i)} width={PIECE_W} height={PIECE_H} />
          </Animated.View>
        ),
      )}
    </GameFrame>
  );
}
