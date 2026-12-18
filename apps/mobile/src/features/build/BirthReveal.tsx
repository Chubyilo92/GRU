import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { messages } from '@grumani/config';
import type { BuildView } from '@grumani/api';
import { SamCanvas } from '@grumani/avatar/skia';
import { colour, font, radius, space } from '@grumani/ui';
import { stateOf } from './SamViews';
import { say } from './words';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- React Native bundles pictures through require
const ROOM = require('../../../assets/rooms/room-messy.webp') as number;

const t = messages.build;

/**
 * The birth (01 screen 9, screens 1 and 2), played as one sequence after the approved birth reveal
 * (animations/videos/Grumani-birth-reveal.mp4, behaviour and timing only; the look follows design/screens):
 * the goal card turns in, "This is [name]. This is what you built together." stays for its reading time
 * (GRUMANI 10: 1.5 s + 0.3 s a word), the card shrinks into the corner, the messy room comes up and rock-bottom
 * Sam drops in, lands with a squash, a puff of dust and a shake, then "…but he's born at rock bottom." Day 0.
 * Any tap skips to the end; a tap at the end goes on (forward only). No "Nobody picked…" lines (owner, 18 Dec).
 */
export const BIRTH_TIMING = {
  turnMs: 800,
  /** When the goal card starts to shrink, after the first line's reading time. */
  shrinkAtMs(words: number) {
    return 900 + Math.round((1.5 + 0.3 * words) * 1000);
  },
  shrinkMs: 600,
  dropMs: 450,
  landMs: 600,
} as const;

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

export function BirthReveal({ view, onDone }: { view: BuildView; onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const look = view.birth!.look;
  const lineOne = say(t.revealOne, view);
  const lineTwo = say(t.revealTwo, view);
  const [ended, setEnded] = useState(false);

  // Layout: the words at the top, the stage under them.
  const stageTop = 200;
  const stageH = Math.max(320, height - stageTop - 56);
  const cardW = width - space.xl * 2;
  const cardH = Math.min(stageH, cardW * 1.45);
  const samH = Math.min(stageH * 0.92, width * 1.3);
  const thumb = 0.3;
  const toX = width - space.lg - (cardW * thumb) / 2 - width / 2;
  const toY = -(cardH / 2) + (cardH * thumb) / 2 - (stageH - cardH) / 2;

  const v = useRef({
    turn: new Animated.Value(0),
    lineOne: new Animated.Value(0),
    shrink: new Animated.Value(0),
    room: new Animated.Value(0),
    drop: new Animated.Value(0),
    squash: new Animated.Value(0),
    dust: new Animated.Value(0),
    shake: new Animated.Value(0),
    lineTwo: new Animated.Value(0),
    tap: new Animated.Value(0),
  }).current;
  const anim = useRef<Animated.CompositeAnimation | null>(null);

  const finish = () => {
    anim.current?.stop();
    v.turn.setValue(1);
    v.lineOne.setValue(0);
    v.shrink.setValue(1);
    v.room.setValue(1);
    v.drop.setValue(1);
    v.squash.setValue(0);
    v.dust.setValue(1);
    v.shake.setValue(0);
    v.lineTwo.setValue(1);
    v.tap.setValue(1);
    setEnded(true);
  };

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    const native = { useNativeDriver: true } as const;
    const shrinkAt = BIRTH_TIMING.shrinkAtMs(words(lineOne));
    const dropAt = shrinkAt + 300;
    const landAt = dropAt + BIRTH_TIMING.dropMs;
    const at = (ms: number, a: Animated.CompositeAnimation) => Animated.sequence([Animated.delay(ms), a]);
    anim.current = Animated.parallel([
      Animated.timing(v.turn, { toValue: 1, duration: BIRTH_TIMING.turnMs, easing: ease, ...native }),
      at(600, Animated.timing(v.lineOne, { toValue: 1, duration: 300, ...native })),
      at(shrinkAt - 250, Animated.timing(v.lineOne, { toValue: 0, duration: 250, ...native })),
      at(shrinkAt, Animated.timing(v.shrink, { toValue: 1, duration: BIRTH_TIMING.shrinkMs, easing: Easing.inOut(Easing.cubic), ...native })),
      at(shrinkAt + 100, Animated.timing(v.room, { toValue: 1, duration: 500, ...native })),
      at(dropAt, Animated.timing(v.drop, { toValue: 1, duration: BIRTH_TIMING.dropMs, easing: Easing.in(Easing.quad), ...native })),
      // The landing: squashed flat for a moment, then wobbling back (the reference's damped bounce).
      at(
        landAt,
        Animated.sequence([
          Animated.timing(v.squash, { toValue: 1, duration: 70, ...native }),
          Animated.spring(v.squash, { toValue: 0, friction: 4, tension: 160, ...native }),
        ]),
      ),
      at(landAt, Animated.timing(v.dust, { toValue: 1, duration: BIRTH_TIMING.landMs, easing: ease, ...native })),
      at(
        landAt,
        Animated.sequence([
          Animated.timing(v.shake, { toValue: 1, duration: 50, ...native }),
          Animated.timing(v.shake, { toValue: -1, duration: 70, ...native }),
          Animated.timing(v.shake, { toValue: 0.6, duration: 70, ...native }),
          Animated.timing(v.shake, { toValue: -0.3, duration: 70, ...native }),
          Animated.timing(v.shake, { toValue: 0, duration: 60, ...native }),
        ]),
      ),
      at(landAt + 350, Animated.timing(v.lineTwo, { toValue: 1, duration: 300, ...native })),
      at(landAt + 350 + Math.round((1.5 + 0.3 * words(lineTwo)) * 1000), Animated.timing(v.tap, { toValue: 1, duration: 300, ...native })),
    ]);
    anim.current.start(({ finished }) => {
      if (finished) setEnded(true);
    });
    return () => anim.current?.stop();
    // The sequence plays once, when the screen opens.
  }, []);

  const feetY = stageTop + (stageH + samH) / 2 - 18;
  const dustPuffs = [-1, 1].flatMap((side) => [0, 1, 2].map((j) => ({ side, j })));

  return (
    <Pressable
      testID={ended ? 'reveal-2' : 'reveal-1'}
      accessibilityRole="button"
      accessibilityLabel={ended ? lineTwo : lineOne}
      accessibilityHint={t.tapToContinue}
      onPress={() => (ended ? onDone() : finish())}
      style={{ flex: 1, backgroundColor: colour.grey.bg, overflow: 'hidden' }}
    >
      <Animated.View style={{ flex: 1, transform: [{ translateX: v.shake.interpolate({ inputRange: [-1, 1], outputRange: [-9, 9] }) }] }}>
        <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: v.room }}>
          <Image source={ROOM} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
        </Animated.View>

        {/* The words */}
        <View style={{ position: 'absolute', top: space.xxl * 2, left: space.xl, right: space.xl, alignItems: 'center' }}>
          <Animated.Text style={{ position: 'absolute', top: 36, left: 0, right: 0, textAlign: 'center', fontFamily: font.bold, fontSize: 28, color: colour.black, opacity: v.lineOne }}>{lineOne}</Animated.Text>
          <Animated.View style={{ alignItems: 'center', gap: space.md, opacity: v.lineTwo }}>
            <View style={{ backgroundColor: colour.white, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.black }}>{t.day0}</Text>
            </View>
            <Text style={{ textAlign: 'center', fontFamily: font.bold, fontSize: 28, color: colour.white, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 }}>{lineTwo}</Text>
          </Animated.View>
        </View>

        {/* Rock bottom: drops in from above and lands with a squash */}
        <Animated.View
          style={{
            position: 'absolute',
            top: stageTop,
            left: 0,
            right: 0,
            height: stageH,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: v.drop.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, 1, 1] }),
            transform: [
              { translateY: v.drop.interpolate({ inputRange: [0, 1], outputRange: [-height, 0] }) },
              { translateY: v.squash.interpolate({ inputRange: [0, 1], outputRange: [0, samH * 0.08] }) },
              { scaleY: v.squash.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.08, 1, 0.84] }) },
              { scaleX: v.squash.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.95, 1, 1.12] }) },
            ],
          }}
        >
          <SamCanvas testID="reveal-day0-sam" state={stateOf(look, 0, 'd0')} height={samH} />
        </Animated.View>

        {/* Dust on landing */}
        {dustPuffs.map(({ side, j }) => (
          <Animated.View
            key={`${side}${j}`}
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: feetY - j * 10,
              left: width / 2 - 20,
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: '#B9A98A',
              opacity: v.dust.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 0.55, 0] }),
              transform: [
                { translateX: v.dust.interpolate({ inputRange: [0, 1], outputRange: [side * (60 + j * 26), side * (150 + j * 40)] }) },
                { scale: v.dust.interpolate({ inputRange: [0, 1], outputRange: [0.6 + j * 0.15, 1.6 + j * 0.3] }) },
              ],
            }}
          />
        ))}

        {/* The goal card: turns in, then shrinks into the corner and stays there beside him */}
        <Animated.View
          style={{
            position: 'absolute',
            top: stageTop + (stageH - cardH) / 2,
            left: space.xl,
            width: cardW,
            height: cardH,
            borderRadius: radius.lg + 4,
            backgroundColor: colour.limeTint,
            borderWidth: 2,
            borderColor: colour.white,
            alignItems: 'center',
            justifyContent: 'flex-end',
            overflow: 'hidden',
            opacity: v.turn.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 1] }),
            transform: [
              { translateX: v.shrink.interpolate({ inputRange: [0, 1], outputRange: [0, toX] }) },
              { translateY: v.shrink.interpolate({ inputRange: [0, 1], outputRange: [0, toY] }) },
              { scale: v.shrink.interpolate({ inputRange: [0, 1], outputRange: [1, thumb] }) },
              { perspective: 800 },
              { rotateY: v.turn.interpolate({ inputRange: [0, 1], outputRange: ['90deg', '0deg'] }) },
            ],
          }}
        >
          <SamCanvas testID="reveal-goal-sam" state={stateOf(look, 30, 'goal')} height={cardH * 0.9} />
          <View style={{ position: 'absolute', top: space.md, left: space.md, backgroundColor: colour.black, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.lime }}>{t.yourGoal}</Text>
          </View>
        </Animated.View>

        <Animated.Text style={{ position: 'absolute', bottom: space.xl, left: 0, right: 0, textAlign: 'center', fontFamily: font.semibold, fontSize: 13, color: colour.white, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4, opacity: v.tap }}>
          {t.tapToContinue}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}
