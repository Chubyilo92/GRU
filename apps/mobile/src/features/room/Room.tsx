import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Text, View } from 'react-native';
import { systemClock } from '@grumani/core';
import { heartSvg } from '@grumani/avatar';
import { ArtSvg } from '@grumani/avatar/skia';
import { colour, font, radius, space } from '@grumani/ui';
import type { RoomProps } from '../../shared/occupant';
import { ROOM_PAD, roomLayout } from '../../shared/roomLayout';
import { RoomView } from '../../shared/roomView';
import { SamLive } from '../../shared/samLive';
import { roomPicture } from '../../shared/scene';
import { useStillMotion } from '../../shared/stillMotion';

/**
 * A room with its occupants (ARCHITECTURE-RULES 8b). The room is shared, not Grumani's: it draws whoever is in it
 * from the public occupant card (id, name, journey, drawing state) and knows nothing about how he is looked after or by whom.
 * The picture is the stage of design/renderer/room.py (0 to 10, tidied or not), cut the way
 * design/screens/build_home.py cuts it; an occupant stands on the same floor spot at the same size on every screen.
 * He answers at once: tap him and he hops with a fresh line; a stroke on his head is reported to whoever owns him.
 * No visiting is built: the first occupant is the one who lives here, and today he is the only one.
 */
interface Heart {
  id: number;
  x: number;
  y: number;
  v: Animated.Value;
}

export function Room({ scene, occupants, width, height, line: said = null, nextLine, onStrokeStart, onStroke, stroked, hint, hintTop = 0, cheer = 0, cheerLine, quarter = 0, dance = null, danceNext = null, buzz, strokeTickMs = 200, testID }: RoomProps) {
  const L = roomLayout(width, height);
  const room = roomPicture(scene.stage, scene.tidy);
  const host = occupants[0];
  const [hop, setHop] = useState(0);
  const [line, setLine] = useState<string | null>(null);
  const shown = line ?? said;
  const [lean, setLean] = useState(0);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const heartId = useRef(0);
  const stroke = useRef({ active: false, moved: 0, lastAt: 0, lastBuzz: 0, lastHeart: 0, total: 0, dir: 0 });

  // The head: the top third of his drawing (he is stroked on his head, never through a button).
  const head = { x: L.samX + (L.samH * 420) / 640 * 0.28, y: L.samY + L.samH * 0.15, w: (L.samH * 420) / 640 * 0.44, h: L.samH * 0.3 };

  // The cheer (owner, 19 Dec): arms up, happy and blushing, two hops, a ring of hearts and a sweet line, about 2.5 s.
  const [cheering, setCheering] = useState(false);
  useEffect(() => {
    if (!cheer) return undefined;
    setCheering(true);
    setLine(cheerLine ?? null);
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
          if (now - s.lastBuzz > strokeTickMs || (dir !== 0 && dir !== s.dir && now - s.lastBuzz > 90)) {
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
            if (nextLine) setLine((l) => nextLine(l ?? said ?? ''));
          }
        },
        onPanResponderTerminate: () => {
          stroke.current.active = false;
          setLean(0);
        },
      }),
    [nextLine, said, head.x, head.y, onStroke, onStrokeStart, buzz],
  );

  const bubbleTop = Math.max(L.samY + L.samH * 0.05, ROOM_PAD + 80);
  // His bubble sits beside his head and never over it: to the right if there is room, else to the left.
  const headRight = head.x + head.w + 4;
  const bubbleRight = width - headRight - 10 >= 120;
  const bubbleW = Math.min(160, bubbleRight ? width - headRight - 10 : head.x - 14);
  return (
    <View testID={testID} style={{ width, height, overflow: 'hidden', backgroundColor: room.ceiling }}>
      <RoomView testID="home-room" day={scene.stage} tidy={scene.tidy} placed={scene.placed} left={L.offX} top={ROOM_PAD} size={L.imgW} />
      {host ? (
        <View style={{ position: 'absolute', left: L.samX, top: L.samY }} pointerEvents="none">
          <SamLive
            testID="home-sam"
            state={cheering ? { ...host.drawing.sam, mood: 'happy', pose: 'celebrate' } : stroked ? { ...host.drawing.sam, mood: 'happy' } : host.drawing.sam}
            height={L.samH}
            flies={host.drawing.flies}
            smell={host.drawing.smell}
            sparkle={host.drawing.sparkle}
            eyesClosed={stroked && !cheering}
            blush={stroked || cheering}
            lean={stroked ? lean : 0}
            hop={hop}
            idle={!host.drawing.still}
            dance={host.drawing.still || stroked || cheering ? null : dance}
            danceNext={danceNext}
          />
        </View>
      ) : null}
      {/* His speech bubble, to the right of his head (Grumani-home.png). */}
      {/* While the finger shows, its words take the bubble's place: two boxes there ran into each other (owner, 31 Dec). */}
      {shown && !hint && (!stroked || cheering) ? (
        <View testID="home-bubble" style={{ position: 'absolute', ...(bubbleRight ? { left: headRight } : { right: width - head.x + 4 }), top: bubbleTop, maxWidth: bubbleW, backgroundColor: colour.white, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm }}>
          <Text testID="home-line" style={{ fontFamily: font.medium, fontSize: 13, lineHeight: 17, color: colour.black }}>
            {host?.drawing.still ? '…' : shown}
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
      {hint ? <StrokeHint x={head.x + head.w / 2} y={head.y + head.h * 0.35} title={hint.title} sub={hint.sub} box={{ ...(bubbleRight ? { left: headRight } : { right: width - head.x + 4 }), top: Math.max(bubbleTop, hintTop), width: bubbleW }} /> : null}
      {/* The touch area: his head is for stroking, a tap anywhere on him is a hop. */}
      <View testID="sam-touch" accessibilityLabel={host?.name} {...responder.panHandlers} style={{ position: 'absolute', left: head.x, top: head.y, width: head.w, height: L.samH * 0.85 }} />
    </View>
  );
}

function StrokeHint({ x, y, title, sub, box }: { x: number; y: number; title: string; sub: string; box: { left?: number; right?: number; top: number; width: number } }) {
  // A finger rubbing his head left and right, a dashed path under it, and the words (owner, 19 Dec: clearer).
  // The words sit beside his head where his bubble goes, never above it: above, they slid under the love meter and
  // over his bubble when he stood tall (owner, 31 Dec).
  const v = useRef(new Animated.Value(0)).current;
  const still = useStillMotion();
  useEffect(() => {
    if (still) return undefined;
    const loop = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [v, still]);
  return (
    <>
      <View testID="stroke-hint-box" pointerEvents="none" style={{ position: 'absolute', ...(box.left !== undefined ? { left: box.left } : { right: box.right }), top: box.top, maxWidth: box.width, backgroundColor: colour.black, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm }}>
        <Text testID="stroke-hint" style={{ fontFamily: font.bold, fontSize: 14, color: colour.white }}>
          {title}
        </Text>
        <Text style={{ fontFamily: font.medium, fontSize: 12, lineHeight: 16, color: colour.lime, marginTop: 2 }}>{sub}</Text>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: x - 48, top: y - 34, width: 96, height: 46 }}>
        <View style={{ position: 'absolute', left: 4, right: 4, top: 8, height: 2, borderRadius: 1, borderWidth: 1, borderColor: colour.white, borderStyle: 'dashed' }} />
        <Animated.View style={{ position: 'absolute', left: 30, top: 0, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-28, 28] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '12deg'] }) }] }}>
          <ArtSvg svg={FINGER} width={36} height={46} />
        </Animated.View>
      </View>
    </>
  );
}

/** A pointing finger (white glove, black outline), tip at the top. */
const FINGER =
  '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46"><path d="M14 3c2.2 0 4 1.8 4 4v13l2-.6c1.6-.4 3.2.5 3.6 2.1l.1.4 1.6-.4c1.6-.4 3.2.5 3.6 2.1l.1.5c1.7-.3 3.3.8 3.6 2.5l.4 2.4c.6 3.8-.2 7.6-2.4 10.7L29 42H12.5l-6.9-9.6c-1-1.4-.7-3.4.7-4.4 1.3-.9 3-.7 4 .4l.7.8V7c0-2.2 1.8-4 4-4z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/><circle cx="14" cy="6" r="2.2" fill="#B8E62E"/></svg>';

