import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { fill, messages } from '@grumani/config';
import { confettiSvg, coinSvg, type SamState } from '@grumani/avatar';
import { ArtSvg } from '@grumani/avatar/skia';
import { colour, font, radius, space } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { CoinBurst, WalletPill } from '../../shared/rewardFx';
import { SamLive } from '../../shared/samLive';

/**
 * The reward moment (GRUMANI 4 "Every reward feels good", decided 13 Dec; Grumani-reward.png), about 2 seconds, any
 * tap skips to the end:
 *  1. The stamp (perfect only, 0 to 0.6 s): the room dims, a lime spotlight behind Sam, he cheers (arms up),
 *     "PERFECT!" drops in and bounces, confetti in the app's colours. A bright chime, one firm tap.
 *  2. Coins to the wallet (0.6 to 1.8 s): coins pop out of Sam and arc into the wallet, a light tick each, the wallet
 *     glows lime and counts up.
 *  3. The summary (from 1.8 s): a card slides up with the title, the score, the points and "Nice".
 * Not perfect: no stamp and no spotlight, fewer coins, the same clinks and summary, with a hint. Forward only.
 */
export interface RewardProps {
  sam: SamState;
  width: number;
  height: number;
  perfect: boolean;
  /** Points that actually reached the wallet (0 at the daily max). */
  earned: number;
  walletBefore: number;
  title: string;
  scoreLine: string;
  hint: string;
  jobsLine: string;
  /** Daily max reached: celebrations still play, nothing is added. */
  capped: boolean;
  /** Something to say instead of the points (saved offline, too late). */
  note?: string | null;
  onNice: () => void;
}

export function Reward({ sam, width, height, perfect, earned, walletBefore, title, scoreLine, hint, jobsLine, capped, note, onNice }: RewardProps) {
  const { device } = useAppServices();
  const [beat, setBeat] = useState<1 | 2 | 3>(perfect ? 1 : 2);
  const [wallet, setWallet] = useState(walletBefore);
  const [glow, setGlow] = useState(false);
  const stamp = useRef(new Animated.Value(0)).current;
  const card = useRef(new Animated.Value(0)).current;
  const skipTo = (b: 3) => {
    setBeat(b);
    setWallet(walletBefore + earned);
  };

  useEffect(() => {
    if (perfect) {
      device.play?.('perfect');
      device.buzz?.('heavy');
      Animated.spring(stamp, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 14 }).start();
    } else {
      device.play?.('reward');
    }
    const t1 = perfect ? setTimeout(() => setBeat((b) => (b === 1 ? 2 : b)), 600) : null;
    const t2 = setTimeout(() => setBeat(3), 1800);
    return () => {
      if (t1) clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [perfect, device, stamp]);

  useEffect(() => {
    if (beat === 3) Animated.spring(card, { toValue: 1, useNativeDriver: true, speed: 12, bounciness: 6 }).start();
  }, [beat, card]);

  const coins = note || capped || earned <= 0 ? 0 : perfect ? 8 : 4;
  const samH = Math.min(height * 0.5, width * 1.2);
  const t = messages.games;
  return (
    <Pressable testID="reward" accessibilityLabel="Reward" onPress={() => skipTo(3)} style={{ position: 'absolute', left: 0, top: 0, width, height, backgroundColor: perfect ? 'rgba(17,17,17,0.55)' : 'rgba(17,17,17,0.25)' }}>
      {/* The lime spotlight behind him (perfect only). */}
      {perfect ? (
        <Animated.View style={{ position: 'absolute', left: width / 2 - width * 0.42, top: height * 0.2, width: width * 0.84, height: width * 0.84, borderRadius: width * 0.42, backgroundColor: colour.lime, transform: [{ scale: stamp }] }} />
      ) : null}
      <View style={{ position: 'absolute', left: (width - (samH * 420) / 640) / 2, top: height * 0.16 }}>
        <SamLive state={{ ...sam, pose: 'celebrate', mood: 'happy' }} height={samH} sparkle={perfect} />
      </View>
      {perfect && beat !== 3 ? (
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: height * 0.08, alignItems: 'center', opacity: stamp, transform: [{ translateY: stamp.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) }] }}>
          <Text testID="reward-perfect" style={{ fontFamily: font.display, fontSize: 52, color: colour.white }}>
            {t.perfectStamp}
          </Text>
          <View style={{ backgroundColor: colour.black, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 5 }}>
            <Text style={{ fontFamily: font.bold, fontSize: 14, color: colour.lime }}>{scoreLine}</Text>
          </View>
        </Animated.View>
      ) : null}
      {perfect && beat === 1 ? <Confetti width={width} height={height} /> : null}
      <View style={{ position: 'absolute', right: space.lg, top: space.md }}>
        <WalletPill testID="reward-wallet" points={wallet} glow={glow} />
      </View>
      {beat >= 2 && coins > 0 ? (
        <CoinBurst
          count={coins}
          x={width / 2}
          y={height * 0.4}
          toX={width - 50}
          toY={space.md + 16}
          onCoin={(i) => {
            device.buzz?.('light');
            setGlow(true);
            setWallet(walletBefore + Math.round(((i + 1) / coins) * earned));
          }}
          onDone={() => setGlow(false)}
        />
      ) : null}
      {beat === 3 ? (
        <Animated.View
          testID="reward-card"
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colour.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.xl, gap: space.sm, alignItems: 'center', transform: [{ translateY: card.interpolate({ inputRange: [0, 1], outputRange: [320, 0] }) }] }}
        >
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colour.grey.border }} />
          <Text testID="reward-title" style={{ fontFamily: font.display, fontSize: 26, color: colour.black, marginTop: space.sm }}>
            {title}
          </Text>
          <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{scoreLine}</Text>
          {note ? (
            <Text testID="reward-note" style={{ fontFamily: font.semibold, fontSize: 15, color: colour.black, textAlign: 'center', marginVertical: space.sm }}>
              {note}
            </Text>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <ArtSvg svg={coinSvg()} width={40} height={40} />
              <Text testID="reward-points" style={{ fontFamily: font.display, fontSize: 40, color: colour.black }}>
                +{earned}
              </Text>
            </View>
          )}
          {capped ? (
            <Text style={{ fontFamily: font.semibold, fontSize: 13, color: colour.grey.text2 }}>{t.dailyMax}</Text>
          ) : perfect ? (
            <View style={{ backgroundColor: colour.lime, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 4 }}>
              <Text style={{ fontFamily: font.bold, fontSize: 13, color: colour.black }}>{t.perfectBonus}</Text>
            </View>
          ) : (
            <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{hint}</Text>
          )}
          <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{jobsLine}</Text>
          <Pressable testID="reward-nice" accessibilityRole="button" onPress={onNice} style={{ alignSelf: 'stretch', marginTop: space.sm, backgroundColor: colour.black, borderRadius: radius.md, paddingVertical: 15, alignItems: 'center' }}>
            <Text style={{ fontFamily: font.bold, fontSize: 16, color: colour.white }}>{t.nice}</Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

const CONFETTI = [colour.black, colour.lime, colour.white, '#F2C14E'];
function Confetti({ width, height }: { width: number; height: number }) {
  const [pieces] = useState(() => Array.from({ length: 30 }, (_, k) => ({ k, a: Math.random() * Math.PI * 2, d: 80 + Math.random() * width * 0.45, v: new Animated.Value(0) })));
  useEffect(() => {
    Animated.parallel(pieces.map((p) => Animated.timing(p.v, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }))).start();
  }, [pieces]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height }}>
      {pieces.map((p) => (
        <Animated.View
          key={p.k}
          style={{
            position: 'absolute',
            left: width / 2,
            top: height * 0.42,
            opacity: p.v.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
            transform: [{ translateX: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(p.a) * p.d] }) }, { translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(p.a) * p.d + 40] }) }, { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(p.k * 47) % 360}deg`] }) }],
          }}
        >
          <ArtSvg svg={confettiSvg(CONFETTI[p.k % 4]!)} width={10} height={5} />
        </Animated.View>
      ))}
    </View>
  );
}

export const rewardWords = (game: keyof typeof messages.games.things, perfect: boolean, got: number, of: number) => {
  const t = messages.games;
  return {
    title: fill(perfect ? t.perfectTitle : t.goodTitle, { thing: t.things[game] }),
    scoreLine: fill(t.scoreLine[game], { got, of }),
    hint: t.hints[game],
  };
};
