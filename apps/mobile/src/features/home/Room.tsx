import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, PanResponder, Text, View } from 'react-native';
import { config, fill, messages, samLines } from '@grumani/config';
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
/** The room picture's size in room units (make-rooms.py: the whole 600 x 600 room), and where Sam's feet go. */
export const ROOM_W = 600;
export const ROOM_H = 600;
const FEET: [number, number] = [345, 528];
/** Sam's height in room units (build_home.py SAMH): his picture frame is this tall with its bottom on his spot. */
const SAM_UNITS = 330;
/** build_home.py PAD: the room runs up behind the status bar. */
export const ROOM_PAD = 30;
/** How much the panel over the room's bottom edge covers (HomeCare: the panel starts 20 points above the room's end). */
export const ROOM_UNDER_PANEL = 20;
/** How far down the room must show above the panel, in room units: his feet (528) and a little floor (owner, 19 Dec:
 * "show more of the room"; the whole width shows, ceiling to floor). */
export const ROOM_SHOWN = 565;

/** The room's height on Home for a screen: tall enough to show the room to ROOM_SHOWN at the full width, at most 58%. */
export function roomHeightFor(width: number, height: number): number {
  return Math.round(Math.min(height * 0.58, ROOM_PAD + ROOM_UNDER_PANEL + (ROOM_SHOWN * width) / ROOM_W));
}

/**
 * Where things sit for a room of this size: scale `s` room units to points, the picture's offset, Sam's box. The
 * whole width of the room shows; on a short screen it shrinks so his feet still show, and the sides are the walls'
 * colour.
 */
export function roomLayout(width: number, height: number) {
  const s = Math.min(width / ROOM_W, (height - ROOM_PAD - ROOM_UNDER_PANEL) / ROOM_SHOWN);
  const imgW = ROOM_W * s;
  const offX = (width - imgW) / 2;
  const samH = SAM_UNITS * s;
  const feetX = offX + FEET[0] * s;
  const feetY = ROOM_PAD + FEET[1] * s;
  return { s, imgW, imgH: ROOM_H * s, offX, samH, samX: feetX - (samH * 420) / 640 / 2, samY: feetY - samH, feetX, feetY };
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
  /** A quarter of the meter was just reached (a new number each time): a little burst of hearts and a hop. */
  quarter?: number;
  /** The love meter just filled: he throws his arms up, giggles, hops and says something sweet (a new number each time). */
  cheer?: number;
  buzz?: () => void;
  testID?: string;
}

export function Room({ view, width, height, onStrokeStart, onStroke, caressing, hint, cheer = 0, quarter = 0, buzz, testID }: RoomProps) {
  const L = roomLayout(width, height);
  // Tidy once every tidy job is done (a big group's Tidy 2 too).
  const tidyJobs = view.jobs.filter((j) => j.kind === 'tidy' || j.kind === 'tidy_2');
  const tidyDone = tidyJobs.length > 0 && tidyJobs.every((j) => j.state === 'done' || j.state === 'rescued');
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
  const head = { x: L.samX + (L.samH * 420) / 640 * 0.28, y: L.samY + L.samH * 0.15, w: (L.samH * 420) / 640 * 0.44, h: L.samH * 0.3 };

  // The cheer (owner, 19 Dec): arms up, happy and blushing, two hops, a ring of hearts and a sweet line, about 2.5 s.
  const [cheering, setCheering] = useState(false);
  useEffect(() => {
    if (!cheer) return undefined;
    setCheering(true);
    const lines = messages.today.caressLines;
    setLine(lines[cheer % lines.length] ?? null);
    setHop((n) => n + 1);
    const cx = head.x + head.w / 2;
    const cy = head.y + head.h * 0.4;
    for (let k = 0; k < 8; k++) addHeart(cx + Math.cos((k / 8) * Math.PI * 2) * head.w * 0.7, cy + Math.sin((k / 8) * Math.PI * 2) * head.h * 0.6);
    const t1 = setTimeout(() => setHop((n) => n + 1), 600);
    const t2 = setTimeout(() => setCheering(false), 2600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [cheer]);

  useEffect(() => {
    if (!quarter) return;
    const cx = head.x + head.w / 2;
    const cy = head.y + head.h * 0.3;
    for (let k = 0; k < 4; k++) addHeart(cx + (k - 1.5) * head.w * 0.3, cy - (k % 2) * 12);
    setHop((n) => n + 1);
  }, [quarter]);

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
          // A light tick all the way through the stroke (owner, 19 Dec: vibrations in between), and on each change of
          // direction; hearts floating out of his head.
          const dir = Math.sign(g.vx);
          if (now - s.lastBuzz > config.caress.tickMs || (dir !== 0 && dir !== s.dir && now - s.lastBuzz > 90)) {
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

  const bubbleTop = Math.max(L.samY + L.samH * 0.05, ROOM_PAD + 80);
  // His bubble sits beside his head and never over it: to the right if there is room, else to the left.
  const headRight = head.x + head.w + 4;
  const bubbleRight = width - headRight - 10 >= 120;
  const bubbleW = Math.min(160, bubbleRight ? width - headRight - 10 : head.x - 14);
  return (
    <View testID={testID} style={{ width, height, overflow: 'hidden', backgroundColor: room.ceiling }}>
      <Image testID="home-room" source={room.source} style={{ position: 'absolute', left: L.offX, top: ROOM_PAD, width: L.imgW, height: L.imgH }} resizeMode="stretch" />
      <View style={{ position: 'absolute', left: L.samX, top: L.samY }} pointerEvents="none">
        <SamLive
          testID="home-sam"
          state={cheering ? { ...samStateOf(view, 'happy'), pose: 'celebrate' } : samStateOf(view, caressing ? 'happy' : undefined)}
          height={L.samH}
          flies={washed ? 0 : view.sam.flies}
          smell={washed ? 0 : view.sam.smellLines}
          sparkle={view.sparkle}
          eyesClosed={caressing && !cheering}
          blush={caressing || cheering}
          lean={caressing ? lean : 0}
          hop={hop}
          idle={!view.sam.frozen}
        />
      </View>
      {/* His speech bubble, to the right of his head (Grumani-home.png). */}
      {shown && (!caressing || cheering) ? (
        <View testID="home-bubble" style={{ position: 'absolute', ...(bubbleRight ? { left: headRight } : { right: width - head.x + 4 }), top: bubbleTop, maxWidth: bubbleW, backgroundColor: colour.white, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm }}>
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
  // A finger rubbing his head left and right, a dashed path under it, and the words (owner, 19 Dec: clearer).
  const v = useRef(new Animated.Value(0)).current;
  const still = useStillMotion();
  useEffect(() => {
    if (still) return undefined;
    const loop = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [v, still]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - 110, top: y - 88, width: 220, alignItems: 'center' }}>
      <View style={{ backgroundColor: colour.black, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: 6, marginBottom: space.sm, alignItems: 'center' }}>
        <Text testID="stroke-hint" style={{ fontFamily: font.bold, fontSize: 14, color: colour.white }}>
          {fill(messages.today.strokeHint, name)}
        </Text>
        <Text style={{ fontFamily: font.medium, fontSize: 11, color: colour.lime, marginTop: 1 }}>{messages.today.strokeHintSub}</Text>
      </View>
      <View style={{ width: 96, height: 46 }}>
        <View style={{ position: 'absolute', left: 4, right: 4, top: 8, height: 2, borderRadius: 1, borderWidth: 1, borderColor: colour.white, borderStyle: 'dashed' }} />
        <Animated.View style={{ position: 'absolute', left: 30, top: 0, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-28, 28] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '12deg'] }) }] }}>
          <ArtSvg svg={FINGER} width={36} height={46} />
        </Animated.View>
      </View>
    </View>
  );
}

/** A pointing finger (white glove, black outline), tip at the top. */
const FINGER =
  '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46"><path d="M14 3c2.2 0 4 1.8 4 4v13l2-.6c1.6-.4 3.2.5 3.6 2.1l.1.4 1.6-.4c1.6-.4 3.2.5 3.6 2.1l.1.5c1.7-.3 3.3.8 3.6 2.5l.4 2.4c.6 3.8-.2 7.6-2.4 10.7L29 42H12.5l-6.9-9.6c-1-1.4-.7-3.4.7-4.4 1.3-.9 3-.7 4 .4l.7.8V7c0-2.2 1.8-4 4-4z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/><circle cx="14" cy="6" r="2.2" fill="#B8E62E"/></svg>';

export function LoveMeter({ value, done, pulse = 0, testID }: { value: number; done?: boolean; pulse?: number; testID?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  // It jumps a little at each quarter (owner, 19 Dec: make it rewarding).
  const k = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!pulse) return;
    k.setValue(1.08);
    Animated.spring(k, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 14 }).start();
  }, [pulse, k]);
  return (
    <Animated.View testID={testID} style={{ backgroundColor: colour.white, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm, gap: 6, transform: [{ scale: k }] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.black }}>{done ? messages.today.lovedToday : messages.today.loveMeter}</Text>
        <Text testID={testID ? `${testID}-pct` : undefined} style={{ fontFamily: font.semibold, fontSize: 12, color: colour.black }}>
          {pct}%
        </Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: colour.grey.chip, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 8, borderRadius: 4, backgroundColor: colour.lime }} />
      </View>
    </Animated.View>
  );
}
