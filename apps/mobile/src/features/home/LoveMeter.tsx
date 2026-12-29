import { useEffect, useRef } from 'react';
import { Animated, Text, View } from 'react-native';
import { messages } from '@grumani/config';
import { colour, font, radius, space } from '@grumani/ui';

/** The love meter of the caress (Grumani's own care: it lives with Home, not in the shared room). */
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
