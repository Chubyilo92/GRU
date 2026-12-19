import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { coinSvg } from '@grumani/avatar';
import { ArtSvg } from '@grumani/avatar/skia';
import { colour, font, radius } from '@grumani/ui';
import { systemClock } from '@grumani/core';
import { useStillMotion } from './stillMotion';

/**
 * "Every reward feels good" (GRUMANI 4, M4b): coins stamped with a "g" pop out and arc into the wallet at the top,
 * one tick each, the wallet glows gold, jumps as each coin lands and its number counts up (never jumps). Shared by the reward moment of every
 * game and by the caress on Home. Every coin stands for points the person actually earned.
 */

/**
 * The wallet pill (Grumani-home.png top right): a gold coin and the points, counting up to `points`. Each time `bump`
 * changes (a coin landed) it jumps a little and its coin spins, so every coin visibly arrives somewhere.
 */
export function WalletPill({ points, glow, bump = 0, testID }: { points: number; glow?: boolean; bump?: number; testID?: string }) {
  const shown = useCountUp(points);
  const k = useRef(new Animated.Value(1)).current;
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!bump) return;
    k.setValue(1.22);
    Animated.spring(k, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 14 }).start();
    spin.setValue(0);
    Animated.timing(spin, { toValue: 1, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [bump, k, spin]);
  return (
    <Animated.View testID={testID} accessibilityLabel={`${points} points`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colour.white, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 2, borderColor: glow ? GOLD : colour.white, transform: [{ scale: k }] }}>
      <Animated.View style={{ transform: [{ rotateY: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <ArtSvg svg={coinSvg()} width={18} height={18} />
      </Animated.View>
      <Text testID={testID ? `${testID}-points` : undefined} style={{ fontFamily: font.bold, fontSize: 15, color: colour.black }}>
        {shown}
      </Text>
    </Animated.View>
  );
}

/** Reward colours: the coin's gold, used only in reward moments (never on buttons or screens). */
export const GOLD = '#F2B92C';
export const GOLD_LIGHT = '#FFE07A';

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
 * Coins from (x, y) to (toX, toY), one after another, each on its own curve with a little spin. `onCoin(i)` fires as
 * each lands (the caller adds that coin's points, clinks and bumps the wallet); `onDone` after the last.
 */
export function CoinBurst({ count, x, y, toX, toY, onCoin, onDone, gapMs = 70, size = 30 }: { count: number; x: number; y: number; toX: number; toY: number; onCoin?: (i: number) => void; onDone?: () => void; gapMs?: number; size?: number }) {
  const [coins] = useState<Coin[]>(() => Array.from({ length: count }, (_, i) => ({ id: i, v: new Animated.Value(0), dx: (i % 2 ? 1 : -1) * (24 + ((i * 37) % 60)) })));
  useEffect(() => {
    const fly = 700;
    const anims = coins.map((c, i) => Animated.sequence([Animated.delay(i * gapMs), Animated.timing(c.v, { toValue: 1, duration: fly, easing: Easing.in(Easing.quad), useNativeDriver: true })]));
    const timers = coins.map((_, i) => setTimeout(() => onCoin?.(i), i * gapMs + fly));
    Animated.parallel(anims).start(() => onDone?.());
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      {coins.map((c) => {
        // Out to the side and up first (a spray), then a sweeping curve into the wallet.
        const midX = c.dx * 1.4;
        const midY = -70 - (c.id % 3) * 18;
        return (
          <Animated.View
            key={c.id}
            style={{
              position: 'absolute',
              left: x - size / 2,
              top: y - size / 2,
              opacity: c.v.interpolate({ inputRange: [0, 0.04, 0.95, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { translateX: c.v.interpolate({ inputRange: [0, 0.3, 0.6, 1], outputRange: [0, midX, midX + (toX - x - midX) * 0.45, toX - x] }) },
                { translateY: c.v.interpolate({ inputRange: [0, 0.3, 0.6, 1], outputRange: [0, midY, midY + (toY - y - midY) * 0.3, toY - y] }) },
                { scale: c.v.interpolate({ inputRange: [0, 0.15, 0.3, 1], outputRange: [0.3, 1.35, 1.1, 0.55] }) },
                { rotateY: c.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${720 + (c.id % 3) * 180}deg`] }) },
              ],
            }}
          >
            <ArtSvg svg={coinSvg()} width={size} height={size} />
          </Animated.View>
        );
      })}
    </View>
  );
}

/** Slowly turning rays behind a reward (a gold sunburst; lime and gold for perfect). Draws nothing in still mode. */
export function Rays({ x, y, size, colours }: { x: number; y: number; size: number; colours: [string, string] }) {
  const v = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const still = useStillMotion();
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 10, bounciness: 8 }).start();
    if (still) return undefined;
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v, pop, still]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, opacity: 0.9, transform: [{ scale: pop }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
      <ArtSvg svg={raysSvg(colours[0], colours[1])} width={size} height={size} />
    </Animated.View>
  );
}

function raysSvg(a: string, b: string): string {
  const n = 16;
  let paths = '';
  for (let i = 0; i < n; i++) {
    const t0 = ((i - 0.32) / n) * Math.PI * 2;
    const t1 = ((i + 0.32) / n) * Math.PI * 2;
    paths += `<path d="M100 100 L${(100 + 100 * Math.cos(t0)).toFixed(1)} ${(100 + 100 * Math.sin(t0)).toFixed(1)} L${(100 + 100 * Math.cos(t1)).toFixed(1)} ${(100 + 100 * Math.sin(t1)).toFixed(1)}Z" fill="${i % 2 ? a : b}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><g opacity="0.85">${paths}</g><circle cx="100" cy="100" r="40" fill="${b}" opacity="0.9"/></svg>`;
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

