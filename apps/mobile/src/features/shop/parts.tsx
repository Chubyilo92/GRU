import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { coinSvg } from '@grumani/avatar';
import { ArtSvg } from '@grumani/avatar/skia';
import { colour, font, radius, space } from '@grumani/ui';

/** The small pieces the shop's pictures repeat: the coin and a price, the category chips, the black tag. */
export function Price({ points, size = 13, testID }: { points: number; size?: number; testID?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.35 }}>
      <ArtSvg svg={coinSvg()} width={size * 1.05} height={size * 1.05} />
      <Text testID={testID} style={{ fontFamily: size > 16 ? font.bold : font.semibold, fontSize: size, color: size > 16 ? colour.black : colour.grey.text2 }}>
        {points}
      </Text>
    </View>
  );
}

export function Chips<K extends string>({ items, chosen, onPick, id }: { items: readonly { key: K; label: string }[]; chosen: K; onPick: (k: K) => void; id: string }) {
  // The chosen chip is always in sight (Decorate's "Get more" opens Room, the last one).
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const [places, setPlaces] = useState<Partial<Record<K, number>>>({});
  const at = places[chosen];
  useEffect(() => {
    if (at !== undefined) list.current?.scrollTo({ x: Math.max(0, at - 60), animated: true });
  }, [at, chosen]);
  return (
    <ScrollView ref={list} horizontal testID={`${id}-chips`} showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg }}>
      {items.map((c) => {
        const on = c.key === chosen;
        return (
          <Pressable key={c.key} testID={`${id}-${c.key}`} accessibilityRole="button" accessibilityState={{ selected: on }} onLayout={(e) => { const x = e.nativeEvent.layout.x; setPlaces((p) => (p[c.key] === x ? p : { ...p, [c.key]: x })); }} onPress={() => onPick(c.key)} style={{ backgroundColor: on ? colour.black : colour.grey.chip, borderRadius: radius.pill, paddingHorizontal: space.lg, paddingVertical: 9 }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 14, color: on ? colour.white : colour.grey.text2 }}>{c.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function BlackTag({ text, small, testID }: { text: string; small?: boolean; testID?: string }) {
  return (
    <View style={{ position: 'absolute', left: small ? 5 : 12, top: small ? 5 : 12, backgroundColor: colour.black, borderRadius: radius.sm, paddingHorizontal: small ? 6 : 10, paddingVertical: small ? 3 : 6 }}>
      <Text testID={testID} style={{ fontFamily: font.bold, fontSize: small ? 9 : 12, color: colour.white }}>
        {text}
      </Text>
    </View>
  );
}

export function Line({ children, testID, grey }: { children: ReactNode; testID?: string; grey?: boolean }) {
  return (
    <View style={{ backgroundColor: grey ? colour.grey.chip : colour.white, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10 }}>
      <Text testID={testID} style={{ fontFamily: font.medium, fontSize: 13, color: colour.black }}>
        {children}
      </Text>
    </View>
  );
}
