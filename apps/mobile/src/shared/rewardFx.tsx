import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { coinSvg } from '@grumani/avatar';
import { ArtSvg } from '@grumani/avatar/skia';
import { colour, font, radius } from '@grumani/ui';
import { systemClock } from '@grumani/core';

/**
 * "Every reward feels good" (GRUMANI 4, M4b): coins stamped with a "g" pop out and arc into the wallet at the top,
 * one tick each, the wallet glows lime and its number counts up (never jumps). Shared by the reward moment of every
 * game and by the caress on Home. Every coin stands for points the person actually earned.
 */

/** The wallet pill (Grumani-home.png top right): a gold coin and the points, counting up to `points`. */
export function WalletPill({ points, glow, testID }: { points: number; glow?: boolean; testID?: string }) {
  const shown = useCountUp(points);
  return (
    <View testID={testID} accessibilityLabel={`${points} points`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colour.white, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 2, borderColor: glow ? colour.lime : colour.white }}>
      <ArtSvg svg={coinSvg()} width={18} height={18} />
      <Text testID={testID ? `${testID}-points` : undefined} style={{ fontFamily: font.bold, fontSize: 15, color: colour.black }}>
        {shown}
      </Text>
    </View>
  );
}

/** A number that rolls up (or down) to `target` over about half a second. */
export function useCountUp(target: number, ms = 600): number {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = systemClock.now().getTime();
    const a = from.current;
    if (a === target) return undefined;
    const t = setInterval(() => {
      const k = Math.min(1, (systemClock.now().getTime() - start) / ms);
      const v = Math.round(a + (target - a) * (1 - (1 - k) * (1 - k)));
      setShown(v);
      if (k >= 1) {
        clearInterval(t);
        from.current = target;
      }
    }, 30);
    return () => {
      clearInterval(t);
      from.current = target;
    };
  }, [target, ms]);
  return shown;
}

interface Coin {
  id: number;
  v: Animated.Value;
  dx: number;
}

/**
 * Coins from (x, y) to (toX, toY), one after another. `onCoin(i)` fires as each lands (a clink and a light tick,
 * a little higher than the last); `onDone` after the last.
 */
export function CoinBurst({ count, x, y, toX, toY, onCoin, onDone, gapMs = 90 }: { count: number; x: number; y: number; toX: number; toY: number; onCoin?: (i: number) => void; onDone?: () => void; gapMs?: number }) {
  const [coins] = useState<Coin[]>(() => Array.from({ length: count }, (_, i) => ({ id: i, v: new Animated.Value(0), dx: (i % 2 ? 1 : -1) * (14 + (i % 3) * 10) })));
  useEffect(() => {
    const anims = coins.map((c, i) =>
      Animated.sequence([Animated.delay(i * gapMs), Animated.timing(c.v, { toValue: 1, duration: 620, easing: Easing.inOut(Easing.quad), useNativeDriver: true })]),
    );
    const timers = coins.map((_, i) => setTimeout(() => onCoin?.(i), i * gapMs + 620));
    Animated.parallel(anims).start(() => onDone?.());
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      {coins.map((c) => (
        <Animated.View
          key={c.id}
          style={{
            position: 'absolute',
            left: x - 14,
            top: y - 14,
            opacity: c.v.interpolate({ inputRange: [0, 0.05, 0.92, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateX: c.v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, c.dx, toX - x] }) },
              { translateY: c.v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, -40, toY - y] }) },
              { scale: c.v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.4, 1.1, 0.7] }) },
            ],
          }}
        >
          <ArtSvg svg={coinSvg()} width={28} height={28} />
        </Animated.View>
      ))}
    </View>
  );
}

/** A number popping up and floating away ("+5"). */
export function PointsPop({ text, x, y, testID }: { text: string; x: number; y: number; testID?: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: x - 50, top: y - 20, width: 100, alignItems: 'center', opacity: v.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -50] }) }, { scale: v.interpolate({ inputRange: [0, 0.15, 0.3, 1], outputRange: [0.4, 1.25, 1, 1] }) }] }}
    >
      <Text testID={testID} style={{ fontFamily: font.display, fontSize: 30, color: colour.white, textShadowColor: 'rgba(17,17,17,0.5)', textShadowRadius: 6 }}>
        {text}
      </Text>
    </Animated.View>
  );
}

/** A pressable that squashes slightly and springs back (Finch feel, docs/build/M4b.md). */
export function useSquash() {
  const v = useRef(new Animated.Value(1)).current;
  return {
    style: { transform: [{ scale: v }] },
    onPressIn: () => Animated.spring(v, { toValue: 0.96, useNativeDriver: true, speed: 40, bounciness: 0 }).start(),
    onPressOut: () => Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 10 }).start(),
  };
}

