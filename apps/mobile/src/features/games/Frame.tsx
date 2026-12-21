import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, Image, Pressable, Text, View } from "react-native";
import { fill, messages } from "@grumani/config";
import { useAppServices } from "../../shared/services";
import { colour, font, radius, Sheet, space, Button } from "@grumani/ui";

/**
 * Every game uses one frame (GRUMANI 4; Grumani-games.png): Sam in his room, the close top left, the game's name in
 * the middle, a timer or count top right, and chips under it. The close asks "Leave the game?" (02 section 8b).
 */
export function GameFrame({
  room,
  ceiling,
  title,
  right,
  chips,
  onClose,
  dim,
  children,
  testID,
}: {
  room: number;
  ceiling: string;
  title: string;
  right?: ReactNode;
  chips?: ReactNode;
  onClose: () => void;
  dim?: boolean;
  children?: ReactNode;
  testID?: string;
}) {
  return (
    <View
      testID={testID}
      style={{ flex: 1, backgroundColor: ceiling, overflow: "hidden" }}
    >
      <Image
        source={room}
        resizeMode="cover"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          width: "100%",
          height: "100%",
          opacity: dim ? 0.7 : 1,
        }}
      />
      {children}
      <View
        style={{
          position: "absolute",
          left: space.lg,
          right: space.lg,
          top: space.md,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Pressable
          testID="game-close"
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          hitSlop={10}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: colour.white,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              fontFamily: font.semibold,
              fontSize: 18,
              color: colour.black,
              marginTop: -2,
            }}
          >
            ×
          </Text>
        </Pressable>
        <View
          style={{
            backgroundColor: colour.white,
            borderRadius: radius.pill,
            paddingHorizontal: space.md,
            paddingVertical: 6,
          }}
        >
          <Text
            testID="game-title"
            style={{ fontFamily: font.bold, fontSize: 14, color: colour.black }}
          >
            {title}
          </Text>
        </View>
        <View style={{ minWidth: 34, alignItems: "flex-end" }}>{right}</View>
      </View>
      {chips ? (
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: space.md + 44,
            flexDirection: "row",
            justifyContent: "center",
            gap: space.sm,
          }}
        >
          {chips}
        </View>
      ) : null}
    </View>
  );
}

export function Chip({
  text,
  tone = "white",
  testID,
}: {
  text: string;
  tone?: "white" | "lime" | "black";
  testID?: string;
}) {
  const bg =
    tone === "lime"
      ? colour.lime
      : tone === "black"
        ? colour.black
        : colour.white;
  const fg = tone === "black" ? colour.lime : colour.black;
  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <Text
        testID={testID}
        style={{ fontFamily: font.bold, fontSize: 12, color: fg }}
      >
        {text}
      </Text>
    </View>
  );
}

/** The top-right pill: a ring that empties with the time left, and the seconds. Red in the last 10 seconds (bonus rounds: the last 3). */
export function TimerPill({
  seconds,
  total,
  testID,
  lateAt = 10,
}: {
  seconds: number;
  total: number;
  testID?: string;
  lateAt?: number;
}) {
  const s = Math.max(0, Math.ceil(seconds));
  const late = s <= lateAt;
  const k = total > 0 ? Math.max(0, Math.min(1, seconds / total)) : 0;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: colour.white,
        borderRadius: radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 6,
      }}
    >
      <View
        style={{
          width: 14,
          height: 14,
          borderRadius: 7,
          borderWidth: 2.5,
          borderColor: late ? colour.red : colour.black,
          borderRightColor:
            k < 0.75 ? colour.grey.chip : late ? colour.red : colour.black,
          borderBottomColor:
            k < 0.5 ? colour.grey.chip : late ? colour.red : colour.black,
          borderLeftColor:
            k < 0.25 ? colour.grey.chip : late ? colour.red : colour.black,
        }}
      />
      <Text
        testID={testID}
        style={{
          fontFamily: font.bold,
          fontSize: 14,
          color: late ? colour.red : colour.black,
        }}
      >
        0:{String(s).padStart(2, "0")}
      </Text>
    </View>
  );
}

export function CountPill({ text, testID }: { text: string; testID?: string }) {
  return (
    <View
      style={{
        backgroundColor: colour.white,
        borderRadius: radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 6,
      }}
    >
      <Text
        testID={testID}
        style={{ fontFamily: font.bold, fontSize: 14, color: colour.black }}
      >
        {text}
      </Text>
    </View>
  );
}

/** "Leave the game?" (02 section 3.2): before the first scoring move the go is not used up; after it, the score counts. */
export function LeaveSheet({
  visible,
  scored,
  onKeep,
  onLeave,
}: {
  visible: boolean;
  scored: boolean;
  onKeep: () => void;
  onLeave: () => void;
}) {
  const t = messages.games;
  return (
    <Sheet
      visible={visible}
      title={t.leaveTitle}
      body={scored ? t.leaveCounts : t.leaveNotUsed}
      onDismiss={onKeep}
      testID="leave-sheet"
    >
      <Button testID="leave-keep" label={t.keepPlaying} onPress={onKeep} />
      <Button
        testID="leave-go"
        kind="secondary"
        label={t.leave}
        onPress={onLeave}
      />
    </Sheet>
  );
}

/**
 * The bonus run (GRUMANI 4, decided 21 Dec): when the round ends the game carries on until the first miss. This
 * banner drops in over the game for about a second and a half as the run starts, with a fanfare and a firm tap, so the
 * player knows the timer is gone and only a miss ends it.
 */
export function BonusBanner({
  width,
  y,
  testID = "bonus-banner",
}: {
  width: number;
  y: number;
  testID?: string;
}) {
  const { device } = useAppServices();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    device.play?.("fanfare");
    device.buzz?.("heavy");
    Animated.timing(v, {
      toValue: 1,
      duration: 1700,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  }, [v, device]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        width,
        top: y,
        alignItems: "center",
        opacity: v.interpolate({
          inputRange: [0, 0.08, 0.82, 1],
          outputRange: [0, 1, 1, 0],
        }),
        transform: [
          {
            scale: v.interpolate({
              inputRange: [0, 0.1, 0.18, 1],
              outputRange: [0.4, 1.15, 1, 1],
            }),
          },
        ],
      }}
    >
      <View
        style={{
          backgroundColor: colour.black,
          borderRadius: radius.lg,
          paddingHorizontal: space.xl,
          paddingVertical: space.md,
          alignItems: "center",
        }}
      >
        <Text
          testID={testID}
          style={{ fontFamily: font.display, fontSize: 34, color: colour.lime }}
        >
          {messages.games.bonusRun}
        </Text>
        <Text
          style={{
            fontFamily: font.semibold,
            fontSize: 14,
            color: colour.white,
          }}
        >
          {messages.games.bonusRunSub}
        </Text>
      </View>
    </Animated.View>
  );
}

/** The top-right pill during a bonus run: the whole score so far; it pops each time it goes up. */
export function RunPill({
  n,
  testID = "game-run",
}: {
  n: number;
  testID?: string;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    v.setValue(1);
    Animated.timing(v, {
      toValue: 0,
      duration: 260,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [n, v]);
  return (
    <Animated.View
      style={{
        backgroundColor: colour.black,
        borderRadius: radius.pill,
        paddingHorizontal: 12,
        paddingVertical: 6,
        transform: [
          {
            scale: v.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 1.25],
            }),
          },
        ],
      }}
    >
      <Text
        testID={testID}
        style={{ fontFamily: font.bold, fontSize: 14, color: colour.lime }}
      >
        {fill(messages.games.run, { n })}
      </Text>
    </Animated.View>
  );
}

/** "Beat 47" under the title before and during the game (or "Set the first record"); lime once the run passes it. */
export function BeatChip({
  best,
  now,
}: {
  best: number | null | undefined;
  now: number;
}) {
  if (best === undefined) return null;
  if (best !== null && now > best)
    return (
      <Chip text={messages.games.newRecord} tone="lime" testID="beat-chip" />
    );
  return (
    <Chip
      text={
        best === null || best <= 0
          ? messages.games.firstRecord
          : fill(messages.games.beat, { n: best })
      }
      tone="black"
      testID="beat-chip"
    />
  );
}

/**
 * The end of a run: the first miss. "Run over" stamps over the game for a moment (a bwomp and a tap) before the
 * reward, so the player sees what ended it.
 */
export function RunOver({ width, y }: { width: number; y: number }) {
  const { device } = useAppServices();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    device.play?.("wrong");
    device.buzz?.("medium");
    Animated.spring(v, {
      toValue: 1,
      useNativeDriver: true,
      speed: 16,
      bounciness: 12,
    }).start();
  }, [v, device]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        width,
        top: y,
        alignItems: "center",
        opacity: v,
        transform: [
          {
            scale: v.interpolate({ inputRange: [0, 1], outputRange: [1.6, 1] }),
          },
        ],
      }}
    >
      <View
        style={{
          backgroundColor: colour.white,
          borderRadius: radius.lg,
          paddingHorizontal: space.xl,
          paddingVertical: space.sm,
        }}
      >
        <Text
          testID="run-over"
          style={{
            fontFamily: font.display,
            fontSize: 28,
            color: colour.black,
          }}
        >
          {messages.games.runOver}
        </Text>
      </View>
    </Animated.View>
  );
}

/** How long "Run over" stays up before the reward. */
export const RUN_OVER_MS = 1100;
