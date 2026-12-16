import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, View, type LayoutChangeEvent } from 'react-native';
import { colour, Logo, LOGO_PICTURES, logoMetrics } from '@grumani/ui';

/**
 * How the app opens (owner, 16 Dec 2026).
 * - "first": the very first open. Animation A: "gr" pops in, "umani" slides out of it, the full stop drops and
 *   bounces, then the logo rises into the start screen's white pill while the screen fades in (about 2.2 s).
 * - "again": every later open. The still logo in the middle of a white screen, always in the same place, for at least
 *   OPENING.minStillMs while the app loads, then it fades away.
 * The phone's own start-up screen is plain white (app.json), so the logo is drawn in one place only and never jumps.
 * People who ask their phone to reduce motion always get the still logo.
 * The logo is the outlined picture (owner, option 2); the animation stacks its three pieces, drawn on the same canvas.
 */
export const OPENING = {
  bigSize: 64,
  /** The start screen's logo: size 36 in a white pill 64 from the top with 4 of padding (StartScreen). */
  pillSize: 36,
  pillTop: 64,
  pillPadding: 4,
  minStillMs: 1500,
  /** The opening layer is removed after this, whatever happens to the animation (AppFlow). */
  hardStopMs: 4000,
  fadeMs: 250,
} as const;

const FULL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none' } as const;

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
  if (reduceMotion === null) return <View testID="opening" style={{ ...FULL, backgroundColor: colour.white }} />;
  return mode === 'first' && !reduceMotion ? <FirstOpening ready={ready} onDone={onDone} /> : <StillOpening ready={ready} onDone={onDone} />;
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
  return (
    <Animated.View testID="opening-still" pointerEvents="none" style={{ ...FULL, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', opacity: fade }}>
      <Logo size={OPENING.bigSize} />
    </Animated.View>
  );
}

/** The very first open: animation A, landing on the start screen's logo pill. */
function FirstOpening({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const m = logoMetrics(OPENING.bigSize);
  const grW = m.umaniStart;
  const umW = m.umaniEnd - m.umaniStart;
  const dotW = m.width - m.umaniEnd;
  const pop = useRef(new Animated.Value(0)).current; // "gr" 0 → 1
  const slide = useRef(new Animated.Value(0)).current; // "umani" revealed 0 → 1
  const drop = useRef(new Animated.Value(0)).current; // the full stop 0 → 1
  const rise = useRef(new Animated.Value(0)).current; // up into the pill 0 → 1
  const cover = useRef(new Animated.Value(1)).current; // the white sheet over the start screen
  const logoOpacity = useRef(new Animated.Value(1)).current;
  const started = useRef(false);
  const [frame, setFrame] = useState<{ width: number; height: number } | null>(null);
  const onFrame = (e: LayoutChangeEvent) => setFrame({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });

  // Safety net: if the screen is never measured (it always is on a phone), the app still opens.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      if (!started.current) onDone();
    }, 3000);
    return () => clearTimeout(t);
  }, [ready, onDone]);

  useEffect(() => {
    if (!frame || !ready || started.current) return;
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
  }, [frame, ready, pop, slide, drop, rise, cover, logoOpacity, onDone]);

  const small = logoMetrics(OPENING.pillSize);
  const pillCentreY = OPENING.pillTop + OPENING.pillPadding + small.height / 2;

  return (
    <View testID="opening-first" pointerEvents="none" style={FULL} onLayout={onFrame}>
      <Animated.View style={{ ...FULL, backgroundColor: colour.white, opacity: cover }} />
      {frame ? (
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: frame.height / 2 - m.height / 2,
            height: m.height,
            opacity: logoOpacity,
            transform: [
              { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, pillCentreY - frame.height / 2] }) },
              { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [1, OPENING.pillSize / OPENING.bigSize] }) },
            ],
          }}
        >
          {/* The logo canvas slides so the part shown so far stays in the middle of the screen. */}
          <Animated.View
            style={{
              position: 'absolute',
              top: 0,
              width: m.width,
              height: m.height,
              left: Animated.subtract(
                frame.width / 2,
                Animated.add(Animated.add(grW / 2, Animated.multiply(slide, umW / 2)), drop.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, dotW / 2, dotW / 2] })),
              ),
            }}
          >
            <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: grW, height: m.height, overflow: 'visible', opacity: pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }), transform: [{ scale: pop }] }}>
              <Image source={LOGO_PICTURES.gr} style={{ position: 'absolute', left: 0, top: 0, width: m.width, height: m.height }} />
            </Animated.View>
            <Animated.View style={{ position: 'absolute', left: m.umaniStart, top: 0, height: m.height, width: Animated.multiply(slide, umW + 2), overflow: 'hidden' }}>
              <Animated.View style={{ position: 'absolute', top: 0, left: -m.umaniStart, width: m.width, height: m.height, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-umW * 0.35, 0] }) }] }}>
                <Image source={LOGO_PICTURES.umani} style={{ width: m.width, height: m.height }} />
              </Animated.View>
            </Animated.View>
            <Animated.View
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: m.width,
                height: m.height,
                opacity: drop.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, 1, 1] }),
                transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-120, 0] }) }],
              }}
            >
              <Image source={LOGO_PICTURES.dot} style={{ width: m.width, height: m.height }} />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}
