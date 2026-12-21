import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, Text, View } from "react-native";
import { fill, messages } from "@grumani/config";
import { confettiSvg, coinSvg, type SamState } from "@grumani/avatar";
import { ArtSvg } from "@grumani/avatar/skia";
import { colour, font, radius, space } from "@grumani/ui";
import { systemClock } from "@grumani/core";
import { useAppServices } from "../../shared/services";
import {
  CoinBurst,
  GOLD,
  GOLD_LIGHT,
  Rays,
  WalletPill,
} from "../../shared/rewardFx";
import { SamLive } from "../../shared/samLive";

/**
 * The reward moment (GRUMANI 4 "Every reward feels good", decided 13 Dec; Grumani-reward.png), about 2 seconds, any
 * tap skips to the end:
 *  1. The stamp (perfect only, 0 to 0.6 s): the room dims, a lime spotlight behind Sam, he cheers (arms up),
 *     "PERFECT!" drops in and bounces, confetti in the app's colours. A bright chime, one firm tap.
 *  2. Coins to the wallet (0.6 to 1.8 s): coins pop out of Sam and arc into the wallet, a light tick each, the wallet
 *     glows lime and counts up.
 *  3. The summary (from 1.8 s): a card slides up with the title, the score, the points and "Nice".
 * Not perfect: no stamp and no spotlight, fewer coins, the same clinks and summary, with a hint. Forward only.
 * Owner, 19 Dec ("like the maker of Coin Master"): gold rays turn behind Sam, the points burst out as a big number,
 * one coin per point earned (up to 15) sprays out and curves into the wallet, which jumps and clinks as each lands.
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
  /** The whole score with the bonus run, as the server kept it (null: no run kept). */
  run?: number | null;
  /** This run broke the group's record (GRUMANI 4, decided 21 Dec): the big "NEW RECORD!" moment. */
  newRecord?: boolean;
  /** The group's record after this go. */
  record?: number | null;
  /** This run set the group's first record for the game (no big moment: nothing was broken). */
  firstRecord?: boolean;
  /** This person's own best in this game after this go, and whether this go beat their old one. */
  myBest?: number | null;
  newPersonal?: boolean;
  onNice: () => void;
}

export function Reward({
  sam,
  width,
  height,
  perfect: perfectRound,
  earned,
  walletBefore,
  title,
  scoreLine,
  hint,
  jobsLine,
  capped,
  note,
  run = null,
  newRecord = false,
  record = null,
  firstRecord = false,
  myBest = null,
  newPersonal = false,
  onNice,
}: RewardProps) {
  // A new record gets the big stamp moment too (lime spotlight, confetti), whatever the round scored.
  const perfect = perfectRound || newRecord;
  const { device } = useAppServices();
  const [beat, setBeat] = useState<1 | 2 | 3>(perfect ? 1 : 2);
  const [wallet, setWallet] = useState(walletBefore);
  const [glow, setGlow] = useState(false);
  const [bump, setBump] = useState(0);
  const big = useRef(new Animated.Value(0)).current;
  const stamp = useRef(new Animated.Value(0)).current;
  const card = useRef(new Animated.Value(0)).current;
  const skipTo = (b: 3) => {
    setBeat(b);
    setWallet(walletBefore + earned);
  };

  useEffect(() => {
    if (perfect) {
      device.play?.("perfect");
      device.buzz?.("heavy");
      Animated.spring(stamp, {
        toValue: 1,
        useNativeDriver: true,
        speed: 14,
        bounciness: 14,
      }).start();
    } else {
      device.play?.("reward");
    }
    Animated.sequence([
      Animated.delay(perfect ? 450 : 120),
      Animated.spring(big, {
        toValue: 1,
        useNativeDriver: true,
        speed: 12,
        bounciness: 16,
      }),
    ]).start();
    const t1 = perfect
      ? setTimeout(() => setBeat((b) => (b === 1 ? 2 : b)), 600)
      : null;
    const t2 = setTimeout(() => setBeat(3), 2300);
    return () => {
      if (t1) clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [perfect, device, stamp, big]);

  // Nice only answers once the card has been up a moment: a finger still hammering the game's button (Lift sits where
  // Nice appears) must not skip the reward (found by the break-it journey).
  const cardAt = useRef(0);
  useEffect(() => {
    if (beat !== 3) return;
    cardAt.current = systemClock.now().getTime();
    Animated.spring(card, {
      toValue: 1,
      useNativeDriver: true,
      speed: 12,
      bounciness: 6,
    }).start();
  }, [beat, card]);
  const nice = () => {
    if (systemClock.now().getTime() - cardAt.current < 700) return;
    onNice();
  };

  const coins = note || capped || earned <= 0 ? 0 : Math.min(15, earned);
  const samH = Math.min(height * 0.5, width * 1.2);
  const t = messages.games;
  return (
    <Pressable
      testID="reward"
      accessible={false}
      onPress={() => skipTo(3)}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width,
        height,
        backgroundColor: perfect
          ? "rgba(17,17,17,0.55)"
          : "rgba(17,17,17,0.25)",
      }}
    >
      {/* Gold rays turning behind him (lime and gold when perfect). */}
      <Rays
        x={width / 2}
        y={height * 0.16 + samH * 0.45}
        size={width * 1.25}
        colours={perfect ? [colour.lime, GOLD_LIGHT] : [GOLD, GOLD_LIGHT]}
      />
      {/* The lime spotlight behind him (perfect only). */}
      {perfect ? (
        <Animated.View
          style={{
            position: "absolute",
            left: width / 2 - width * 0.42,
            top: height * 0.2,
            width: width * 0.84,
            height: width * 0.84,
            borderRadius: width * 0.42,
            backgroundColor: colour.lime,
            opacity: 0.55,
            transform: [{ scale: stamp }],
          }}
        />
      ) : null}
      <View
        style={{
          position: "absolute",
          left: (width - (samH * 420) / 640) / 2,
          top: height * 0.16,
        }}
      >
        <SamLive
          state={{ ...sam, pose: "celebrate", mood: "happy" }}
          height={samH}
          sparkle={perfect}
        />
      </View>
      {beat !== 3 && !note && earned > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: height * 0.16 + samH * 0.62,
            alignItems: "center",
            opacity: big,
            transform: [
              {
                scale: big.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.2, 1],
                }),
              },
            ],
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              backgroundColor: colour.black,
              borderRadius: radius.pill,
              paddingHorizontal: 18,
              paddingVertical: 6,
              borderWidth: 3,
              borderColor: GOLD,
            }}
          >
            <ArtSvg svg={coinSvg()} width={34} height={34} />
            <Text
              style={{
                fontFamily: font.display,
                fontSize: 40,
                color: GOLD_LIGHT,
              }}
            >
              +{earned}
            </Text>
          </View>
        </Animated.View>
      ) : null}
      {perfect && beat !== 3 ? (
        <Animated.View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: height * 0.08,
            alignItems: "center",
            opacity: stamp,
            transform: [
              {
                translateY: stamp.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-60, 0],
                }),
              },
            ],
          }}
        >
          <Text
            testID={newRecord ? "reward-record" : "reward-perfect"}
            style={{
              fontFamily: font.display,
              fontSize: newRecord ? 44 : 52,
              color: colour.white,
            }}
          >
            {newRecord ? t.newRecord : t.perfectStamp}
          </Text>
          <View
            style={{
              backgroundColor: colour.black,
              borderRadius: radius.pill,
              paddingHorizontal: space.md,
              paddingVertical: 5,
            }}
          >
            <Text
              style={{
                fontFamily: font.bold,
                fontSize: 14,
                color: colour.lime,
              }}
            >
              {newRecord && run !== null
                ? fill(t.runLine, { n: run })
                : scoreLine}
            </Text>
          </View>
        </Animated.View>
      ) : null}
      {perfect && beat === 1 ? (
        <Confetti width={width} height={height} />
      ) : null}
      <View style={{ position: "absolute", right: space.lg, top: space.md }}>
        <WalletPill
          testID="reward-wallet"
          points={wallet}
          glow={glow}
          bump={bump}
        />
      </View>
      {beat >= 2 && coins > 0 ? (
        <CoinBurst
          count={coins}
          x={width / 2}
          y={height * 0.16 + samH * 0.62 + 24}
          toX={width - 50}
          toY={space.md + 16}
          onCoin={(i) => {
            if (i % 2 === 0 || i === coins - 1) device.play?.("coin");
            device.buzz?.("light");
            setGlow(true);
            setBump((b) => b + 1);
            setWallet(walletBefore + Math.round(((i + 1) / coins) * earned));
          }}
          onDone={() => setGlow(false)}
        />
      ) : null}
      {beat === 3 ? (
        <Animated.View
          testID="reward-card"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: colour.white,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: space.xl,
            paddingTop: space.md,
            paddingBottom: space.xl,
            gap: space.sm,
            alignItems: "center",
            transform: [
              {
                translateY: card.interpolate({
                  inputRange: [0, 1],
                  outputRange: [320, 0],
                }),
              },
            ],
          }}
        >
          <View
            style={{
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: colour.grey.border,
            }}
          />
          <Text
            testID="reward-title"
            style={{
              fontFamily: font.display,
              fontSize: 26,
              color: colour.black,
              marginTop: space.sm,
            }}
          >
            {title}
          </Text>
          <Text
            style={{
              fontFamily: font.regular,
              fontSize: 13,
              color: colour.grey.text2,
            }}
          >
            {scoreLine}
          </Text>
          {run !== null ? (
            <View
              testID="reward-run"
              style={{
                flexDirection: "row",
                gap: space.sm,
                alignItems: "center",
              }}
            >
              <View
                style={{
                  backgroundColor:
                    newRecord || newPersonal ? colour.lime : colour.black,
                  borderRadius: radius.pill,
                  paddingHorizontal: space.md,
                  paddingVertical: 4,
                }}
              >
                <Text
                  style={{
                    fontFamily: font.bold,
                    fontSize: 13,
                    color:
                      newRecord || newPersonal ? colour.black : colour.lime,
                  }}
                >
                  {fill(t.runLine, { n: run })}
                  {newRecord
                    ? ` · ${t.newRecord}`
                    : firstRecord
                      ? ` · ${t.firstRecordSet}`
                      : newPersonal
                        ? ` · ${t.personalBest}`
                        : ""}
                </Text>
              </View>
              {!newRecord && !firstRecord ? (
                <Text
                  testID="reward-bests"
                  style={{
                    fontFamily: font.semibold,
                    fontSize: 13,
                    color: colour.grey.text2,
                  }}
                >
                  {[
                    !newPersonal && myBest !== null
                      ? fill(t.yourBest, { n: myBest })
                      : null,
                    record !== null ? fill(t.recordLine, { n: record }) : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              ) : null}
            </View>
          ) : null}
          {note ? (
            <Text
              testID="reward-note"
              style={{
                fontFamily: font.semibold,
                fontSize: 15,
                color: colour.black,
                textAlign: "center",
                marginVertical: space.sm,
              }}
            >
              {note}
            </Text>
          ) : (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space.sm,
              }}
            >
              <ArtSvg svg={coinSvg()} width={40} height={40} />
              <Text
                testID="reward-points"
                style={{
                  fontFamily: font.display,
                  fontSize: 40,
                  color: colour.black,
                }}
              >
                +{earned}
              </Text>
            </View>
          )}
          {capped ? (
            <Text
              style={{
                fontFamily: font.semibold,
                fontSize: 13,
                color: colour.grey.text2,
              }}
            >
              {t.dailyMax}
            </Text>
          ) : perfectRound ? (
            <View
              style={{
                backgroundColor: colour.lime,
                borderRadius: radius.pill,
                paddingHorizontal: space.md,
                paddingVertical: 4,
              }}
            >
              <Text
                style={{
                  fontFamily: font.bold,
                  fontSize: 13,
                  color: colour.black,
                }}
              >
                {t.perfectBonus}
              </Text>
            </View>
          ) : (
            <Text
              style={{
                fontFamily: font.regular,
                fontSize: 13,
                color: colour.grey.text2,
              }}
            >
              {hint}
            </Text>
          )}
          <Text
            style={{
              fontFamily: font.regular,
              fontSize: 12,
              color: colour.grey.text2,
            }}
          >
            {jobsLine}
          </Text>
          <Pressable
            testID="reward-nice"
            accessibilityRole="button"
            onPress={nice}
            style={{
              alignSelf: "stretch",
              marginTop: space.sm,
              backgroundColor: colour.black,
              borderRadius: radius.md,
              paddingVertical: 15,
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontFamily: font.bold,
                fontSize: 16,
                color: colour.white,
              }}
            >
              {t.nice}
            </Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

const CONFETTI = [
  colour.lime,
  GOLD,
  "#FF5C8A",
  "#3FB6FF",
  colour.white,
  "#23C483",
];
function Confetti({ width, height }: { width: number; height: number }) {
  const [pieces] = useState(() =>
    Array.from({ length: 60 }, (_, k) => ({
      k,
      a: Math.random() * Math.PI * 2,
      d: 80 + Math.random() * width * 0.45,
      v: new Animated.Value(0),
    })),
  );
  useEffect(() => {
    Animated.parallel(
      pieces.map((p) =>
        Animated.timing(p.v, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ),
    ).start();
  }, [pieces]);
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", left: 0, top: 0, width, height }}
    >
      {pieces.map((p) => (
        <Animated.View
          key={p.k}
          style={{
            position: "absolute",
            left: width / 2,
            top: height * 0.42,
            opacity: p.v.interpolate({
              inputRange: [0, 0.8, 1],
              outputRange: [1, 1, 0],
            }),
            transform: [
              {
                translateX: p.v.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, Math.cos(p.a) * p.d],
                }),
              },
              {
                translateY: p.v.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, Math.sin(p.a) * p.d + 40],
                }),
              },
              {
                rotate: p.v.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0deg", `${(p.k * 47) % 360}deg`],
                }),
              },
            ],
          }}
        >
          <ArtSvg
            svg={confettiSvg(CONFETTI[p.k % CONFETTI.length]!)}
            width={12}
            height={6}
          />
        </Animated.View>
      ))}
    </View>
  );
}

export const rewardWords = (
  game: keyof typeof messages.games.things,
  perfect: boolean,
  got: number,
  of: number,
) => {
  const t = messages.games;
  return {
    title: fill(perfect ? t.perfectTitle : t.goodTitle, {
      thing: t.things[game],
    }),
    scoreLine: fill(t.scoreLine[game], { got, of }),
    hint: t.hints[game],
  };
};
