import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Text, View, type LayoutChangeEvent } from 'react-native';
import { colour, font } from '@grumani/ui';

/**
 * How the app opens (owner, 16 Dec 2026).
 * - "first": the very first open. Animation A: "gr" pops in, "umani" slides out of it, the full stop drops and
 *   bounces, then the logo rises into the start screen's white pill while the screen fades in (about 2.2 s).
 * - "again": every later open. A still logo in the middle of a white screen, always in the same place, for at least
 *   OPENING.minStillMs while the app loads, then it fades away.
 * The phone's own start-up screen is plain white (app.json), so the logo is drawn in one place only and never jumps.
 * People who ask their phone to reduce motion always get the still logo.
 */
export const OPENING = {
  bigSize: 64,
  /** The start screen's logo: size 36 in a white pill 64 from the top, 48 high (StartScreen). */
  pillSize: 36,
  pillCentreY: 64 + 24,
  minStillMs: 1500,
  fadeMs: 250,
} as const;

const LETTER_SPACING = (size: number) => -size * 0.02;

export function Opening({ mode, ready, onDone }: { mode: 'first' | 'again'; ready: boolean; onDone: () => void }) {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((on) => live && setReduceMotion(on))
      .catch(() => live && setReduceMotion(false));
    return () => {
      live = false;
    };
  }, []);
  if (reduceMotion === null) return <View testID="opening" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colour.white }} />;
  return mode === 'first' && !reduceMotion ? <FirstOpening ready={ready} onDone={onDone} /> : <StillOpening ready={ready} onDone={onDone} />;
}

function Word({ size, children }: { size: number; children: React.ReactNode }) {
  return <Text style={{ fontFamily: font.display, fontSize: size, lineHeight: size * 1.25, letterSpacing: LETTER_SPACING(size), color: colour.black }}>{children}</Text>;
}

/** Every later open: the same still logo, then a fade. */
function StillOpening({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const fade = useRef(new Animated.Value(1)).current;
  const [minDone, setMinDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinDone(true), OPENING.minStillMs);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!ready || !minDone) return;
    Animated.timing(fade, { toValue: 0, duration: OPENING.fadeMs, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => onDone());
  }, [ready, minDone, fade, onDone]);
  const s = OPENING.bigSize;
  return (
    <Animated.View testID="opening-still" pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', opacity: fade }}>
      <Word size={s}>
        <Text style={{ color: colour.lime }}>gr</Text>umani<Text style={{ color: colour.lime }}>.</Text>
      </Word>
    </Animated.View>
  );
}

/** The very first open: animation A, landing on the start screen's logo pill. */
function FirstOpening({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const s = OPENING.bigSize;
  const [size, setSize] = useState<{ umani: number; height: number } | null>(null);
  const pop = useRef(new Animated.Value(0)).current; // "gr" 0 → 1
  const slide = useRef(new Animated.Value(0)).current; // "umani" width 0 → full
  const drop = useRef(new Animated.Value(0)).current; // the dot 0 → 1
  const rise = useRef(new Animated.Value(0)).current; // move to the pill 0 → 1
  const cover = useRef(new Animated.Value(1)).current; // the white sheet over the start screen
  const logoOpacity = useRef(new Animated.Value(1)).current;
  const started = useRef(false);

  // Safety net: if the word can never be measured (it always is on a phone), the app still opens.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      if (!started.current) onDone();
    }, 3000);
    return () => clearTimeout(t);
  }, [ready, onDone]);

  useEffect(() => {
    if (!size || !ready || started.current) return;
    started.current = true;
    Animated.sequence([
      Animated.timing(pop, { toValue: 1, duration: 420, easing: Easing.out(Easing.back(2.4)), useNativeDriver: false }),
      Animated.parallel([
        Animated.timing(slide, { toValue: 1, duration: 440, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
        Animated.sequence([Animated.delay(400), Animated.timing(drop, { toValue: 1, duration: 360, easing: Easing.bounce, useNativeDriver: false })]),
      ]),
      Animated.delay(320),
      Animated.parallel([
        Animated.timing(rise, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
        Animated.sequence([Animated.delay(520), Animated.timing(cover, { toValue: 0, duration: 190, easing: Easing.inOut(Easing.quad), useNativeDriver: false })]),
      ]),
      Animated.timing(logoOpacity, { toValue: 0, duration: 60, useNativeDriver: false }),
    ]).start(() => onDone());
  }, [size, ready, pop, slide, drop, rise, cover, logoOpacity, onDone]);

  const [frame, setFrame] = useState<{ height: number } | null>(null);
  const onFrame = (e: LayoutChangeEvent) => setFrame({ height: e.nativeEvent.layout.height });
  const smallScale = OPENING.pillSize / OPENING.bigSize;
  const travel = frame ? OPENING.pillCentreY - frame.height / 2 : 0;

  return (
    <View testID="opening-first" pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} onLayout={onFrame}>
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colour.white, opacity: cover }} />
      {/* Measures the full word once, invisibly, so "umani" can slide out to its real width. */}
      <View style={{ position: 'absolute', opacity: 0, flexDirection: 'row' }}>
        <View onLayout={(e) => setSize({ umani: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
          <Word size={s}>umani</Word>
        </View>
      </View>
      {size && frame ? (
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: frame.height / 2 - size.height / 2,
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'flex-start',
            opacity: logoOpacity,
            transform: [
              { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, travel] }) },
              { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [1, smallScale] }) },
            ],
          }}
        >
          <Animated.View style={{ opacity: pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }), transform: [{ scale: pop }] }}>
            <Text style={{ fontFamily: font.display, fontSize: s, lineHeight: s * 1.25, letterSpacing: LETTER_SPACING(s), color: colour.lime }}>gr</Text>
          </Animated.View>
          <Animated.View style={{ width: slide.interpolate({ inputRange: [0, 1], outputRange: [0, size.umani] }), overflow: 'hidden' }}>
            <Animated.View style={{ width: size.umani, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-size.umani * 0.35, 0] }) }] }}>
              <Word size={s}>umani</Word>
            </Animated.View>
          </Animated.View>
          <Animated.View
            style={{
              opacity: drop.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, 1, 1] }),
              transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-120, 0] }) }],
            }}
          >
            <Text style={{ fontFamily: font.display, fontSize: s, lineHeight: s * 1.25, letterSpacing: LETTER_SPACING(s), color: colour.lime }}>.</Text>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}
