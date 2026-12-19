import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, PanResponder, Text, View } from 'react-native';
import { fill, messages, samLines } from '@grumani/config';
import { pronouns, systemClock } from '@grumani/core';
import type { CareView } from '@grumani/api';
import { heartSvg } from '@grumani/avatar';
import { ArtSvg } from '@grumani/avatar/skia';
import { colour, font, radius, space } from '@grumani/ui';
import { SamLive } from '../../shared/samLive';
import { roomPicture, samStateOf } from '../../shared/scene';
import { useStillMotion } from '../../shared/stillMotion';

export { samStateOf };

/**
 * Sam in his room, the top half of Home (GRUMANI 4 "Home is split in two"; Grumani-home.png). The room is the day's
 * stage of design/renderer/room.py (days 0 to 10, tidied once the room job is done), cut the way
 * design/screens/build_home.py cuts it. Sam stands on the same floor spot at the same size on every screen.
 * He answers everything at once: tap him and he hops with a fresh line; stroke his head and it is the caress.
 */
/** The room picture's size in room units (make-rooms.py: x 40 to 560, y 0 to 546), and where Sam's feet go. */
export const ROOM_W = 520;
export const ROOM_H = 546;
const FEET: [number, number] = [345 - 40, 528];
/** Sam's height in room units from head to feet (build_home.py SAMH), and his canvas: the drawing's frame is 640 high, he stands from 96 to 632. */
const SAM_UNITS = 330;
const SAM_FRAME = 640 / 536;
const FEET_IN_FRAME = 632 / 640;
/** build_home.py PAD: the room runs up behind the status bar. */
export const ROOM_PAD = 30;

/** Where things sit for a room of this size: scale `s` room units to points, the picture's offset, Sam's box. */
export function roomLayout(width: number, height: number) {
  const s = Math.max(width / ROOM_W, (height - ROOM_PAD) / ROOM_H);
  const imgW = ROOM_W * s;
  const offX = (width - imgW) / 2;
  const samH = SAM_UNITS * s * SAM_FRAME;
  const feetX = offX + FEET[0] * s;
  const feetY = ROOM_PAD + FEET[1] * s;
  return { s, imgW, imgH: ROOM_H * s, offX, samH, samX: feetX - (samH * 420) / 640 / 2, samY: feetY - samH * FEET_IN_FRAME, feetX, feetY };
}

/** A fresh line from his mood's pool (GRUMANI 8: about 20 per mood, never the same twice in a row). */
export function freshLine(view: CareView, last: string): string {
  const pool = (samLines.moods[view.mood] ?? []).filter((l) => l !== last && !l.includes('{who}'));
  const p = pronouns(view.base);
  const line = pool[Math.floor(Math.random() * pool.length)] ?? last;
  return fill(line, { name: view.name, ...p });
}

interface Heart {
  id: number;
  x: number;
  y: number;
  v: Animated.Value;
}

export interface RoomProps {
  view: CareView;
  width: number;
  height: number;
  /** Caress: strokes on his head (the server is told once the love meter is full). */
  onStrokeStart?: () => void;
  onStroke?: (seconds: number) => void;
  /** Caressing now: eyes closed, blush, leaning into the finger. */
  caressing?: boolean;
  /** Show the "Stroke his head" hint with a finger ring on his head. */
  hint?: boolean;
  buzz?: () => void;
  testID?: string;
}

export function Room({ view, width, height, onStrokeStart, onStroke, caressing, hint, buzz, testID }: RoomProps) {
  const L = roomLayout(width, height);
  const tidyDone = view.jobs.some((j) => j.kind === 'tidy' && (j.state === 'done' || j.state === 'rescued'));
  const room = roomPicture(view.sam.day, tidyDone);
  const washed = view.needs.hygiene >= 1;
  const [hop, setHop] = useState(0);
  const [line, setLine] = useState<string | null>(null);
  const shown = line ?? view.line;
  const [lean, setLean] = useState(0);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const heartId = useRef(0);
  const stroke = useRef({ active: false, moved: 0, lastAt: 0, lastBuzz: 0, lastHeart: 0, total: 0, dir: 0 });

  // The head: the top third of his drawing (the caress is stroking his head, never a button).
  const head = { x: L.samX + (L.samH * 420) / 640 * 0.28, y: L.samY + L.samH * 0.08, w: (L.samH * 420) / 640 * 0.44, h: L.samH * 0.3 };

  const addHeart = (x: number, y: number) => {
    const v = new Animated.Value(0);
    const id = ++heartId.current;
    setHearts((h) => [...h.slice(-11), { id, x, y, v }]);
    Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => setHearts((h) => h.filter((k) => k.id !== id)));
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          stroke.current = { active: true, moved: 0, lastAt: systemClock.now().getTime(), lastBuzz: 0, lastHeart: 0, total: 0, dir: 0 };
        },
        onPanResponderMove: (e, g) => {
          const s = stroke.current;
          const now = systemClock.now().getTime();
          const dist = Math.abs(g.vx) + Math.abs(g.vy);
          if (dist < 0.02) return;
          if (s.moved === 0) onStrokeStart?.();
          s.moved += 1;
          const dt = Math.min(0.12, (now - s.lastAt) / 1000);
          s.lastAt = now;
          s.total += dt;
          onStroke?.(dt);
          setLean(Math.max(-6, Math.min(6, g.dx / 12)));
          // A small buzz on each stroke (a change of direction), hearts floating out of his head.
          const dir = Math.sign(g.vx);
          if (dir !== 0 && dir !== s.dir && now - s.lastBuzz > 180) {
            s.lastBuzz = now;
            buzz?.();
          }
          s.dir = dir || s.dir;
          if (now - s.lastHeart > 220) {
            s.lastHeart = now;
            addHeart(e.nativeEvent.locationX + head.x, e.nativeEvent.locationY + head.y);
          }
        },
        onPanResponderRelease: () => {
          const s = stroke.current;
          s.active = false;
          setLean(0);
          // A tap (no stroke): he hops and says something new.
          if (s.moved < 3) {
            setHop((h) => h + 1);
            setLine((l) => freshLine(view, l ?? view.line));
          }
        },
        onPanResponderTerminate: () => {
          stroke.current.active = false;
          setLean(0);
        },
      }),
    [view, head.x, head.y, onStroke, onStrokeStart, buzz],
  );

  const bubbleTop = Math.max(L.samY + L.samH * 0.12, ROOM_PAD + 90);
  return (
    <View testID={testID} style={{ width, height, overflow: 'hidden', backgroundColor: room.ceiling }}>
      <Image testID="home-room" source={room.source} style={{ position: 'absolute', left: L.offX, top: ROOM_PAD, width: L.imgW, height: L.imgH }} resizeMode="stretch" />
      <View style={{ position: 'absolute', left: L.samX, top: L.samY }} pointerEvents="none">
        <SamLive
          testID="home-sam"
          state={samStateOf(view, caressing ? 'happy' : undefined)}
          height={L.samH}
          flies={washed ? 0 : view.sam.flies}
          smell={washed ? 0 : view.sam.smellLines}
          sparkle={view.sparkle}
          eyesClosed={caressing}
          blush={caressing}
          lean={caressing ? lean : 0}
          hop={hop}
          idle={!view.sam.frozen}
        />
      </View>
      {/* His speech bubble, to the right of his head (Grumani-home.png). */}
      {shown && !caressing ? (
        <View testID="home-bubble" style={{ position: 'absolute', right: 10, top: bubbleTop, maxWidth: Math.min(150, width * 0.36), backgroundColor: colour.white, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm }}>
          <Text testID="home-line" style={{ fontFamily: font.medium, fontSize: 13, lineHeight: 17, color: colour.black }}>
            {view.sam.frozen ? '…' : shown}
          </Text>
        </View>
      ) : null}
      {hearts.map((h) => (
        <Animated.View
          key={h.id}
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: h.x - 11,
            top: h.y - 10,
            opacity: h.v.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 0.8, 0] }),
            transform: [{ translateY: h.v.interpolate({ inputRange: [0, 1], outputRange: [0, -70] }) }, { translateX: h.v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, (h.id % 2 ? 1 : -1) * 10, 0] }) }, { scale: h.v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.5, 1.1, 0.9] }) }],
          }}
        >
          <ArtSvg svg={heartSvg(h.id % 3 === 0 ? '#FF3B5C' : '#FF7A9A')} width={22} height={20} />
        </Animated.View>
      ))}
      {hint ? <StrokeHint x={head.x + head.w / 2} y={head.y + head.h * 0.35} name={pronouns(view.base)} /> : null}
      {/* The touch area: his head is the caress, a tap anywhere on him is a hop. */}
      <View testID="sam-touch" accessibilityLabel={`${view.name}`} {...responder.panHandlers} style={{ position: 'absolute', left: head.x, top: head.y, width: head.w, height: L.samH * 0.85 }} />
    </View>
  );
}

function StrokeHint({ x, y, name }: { x: number; y: number; name: ReturnType<typeof pronouns> }) {
  const v = useRef(new Animated.Value(0)).current;
  const still = useStillMotion();
  useEffect(() => {
    if (still) return undefined;
    const loop = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 700, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [v, still]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - 80, top: y - 60, width: 160, alignItems: 'center' }}>
      <View style={{ backgroundColor: colour.black, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 6, marginBottom: space.sm }}>
        <Text testID="stroke-hint" style={{ fontFamily: font.semibold, fontSize: 13, color: colour.white }}>
          {fill(messages.today.strokeHint, name)}
        </Text>
      </View>
      <Animated.View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: colour.white, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-14, 14] }) }] }} />
    </View>
  );
}

/** The love meter (GRUMANI 4: it fills in about 10 seconds of stroking). */
export function LoveMeter({ value, testID }: { value: number; testID?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <View testID={testID} style={{ backgroundColor: colour.white, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm, gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.black }}>{messages.today.loveMeter}</Text>
        <Text testID={testID ? `${testID}-pct` : undefined} style={{ fontFamily: font.semibold, fontSize: 12, color: colour.black }}>
          {pct}%
        </Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: colour.grey.chip, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 8, borderRadius: 4, backgroundColor: colour.lime }} />
      </View>
    </View>
  );
}
