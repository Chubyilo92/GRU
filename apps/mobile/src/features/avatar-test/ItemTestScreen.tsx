import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { colour, font, radius, space } from '@grumani/ui';
import {
  ACCS, BOTTOMS, HATS, PREMIUM_ACCS, PREMIUM_ITEMS, PREMIUM_BOTTOMS, PREMIUM_HATS, PREMIUM_SHOES, PREMIUM_TOPS, SHOES, TOPS,
  type Base, type SamState, type Wearing,
} from '@grumani/avatar';
import { SamCanvas } from '@grumani/avatar/skia';

/**
 * M1b item test screen (development and preview builds only): every top, bottom, shoe, hat and accessory,
 * premium ones included, worn by Sam on either base. Day 30 is how the golden drawings show items; day 7 shows them
 * on the heavier recovery body (neglect 55%, as the golden tops do). A full page, so it has ‹ back top left (02 section 8b).
 */
export type Slot = 'top' | 'bottom' | 'shoes' | 'hat' | 'acc';
export interface ItemEntry {
  slot: Slot;
  name: string;
  premium: boolean;
}

const SECTIONS: [Slot, string, readonly string[], readonly string[]][] = [
  ['top', 'Tops', TOPS, PREMIUM_TOPS],
  ['bottom', 'Bottoms', BOTTOMS, PREMIUM_BOTTOMS],
  ['shoes', 'Shoes', SHOES, PREMIUM_SHOES],
  ['hat', 'Hats', HATS.filter((h) => h !== 'None'), PREMIUM_HATS],
  ['acc', 'Accessories', ACCS.filter((a) => a !== 'None'), PREMIUM_ACCS],
];

/** Every item, slot by slot: the 43 outfit.py items, then each slot's 22 new pieces; 32 of the 65 are Premium (GRUMANI.md section 7). */
export const ALL_ITEMS: ItemEntry[] = SECTIONS.flatMap(([slot, , std, prem]) => [
  ...std.map((name) => ({ slot, name, premium: PREMIUM_ITEMS.has(name) })),
  ...prem.map((name) => ({ slot, name, premium: true })),
]);

type Row = { kind: 'title'; key: string; title: string } | { kind: 'items'; key: string; items: ItemEntry[] };
const COLUMNS = 3;

export function itemRows(): Row[] {
  const rows: Row[] = [];
  for (const [slot, title] of SECTIONS) {
    const items = ALL_ITEMS.filter((i) => i.slot === slot);
    rows.push({ kind: 'title', key: `t-${slot}`, title: `${title} (${items.length})` });
    for (let i = 0; i < items.length; i += COLUMNS) rows.push({ kind: 'items', key: `${slot}-${i}`, items: items.slice(i, i + COLUMNS) });
  }
  return rows;
}

export function itemState(base: Base, day: 30 | 7, item: ItemEntry): SamState {
  const wearing: Wearing = item.slot === 'acc' ? { accs: [item.name] } : { [item.slot]: item.name };
  return day === 7 ? { base, day: 7, bad: 0.55, wearing } : { base, day: 30, wearing };
}

const testId = (i: ItemEntry): string => `item-${i.slot}-${i.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

export function ItemTestScreen({ onBack }: { onBack: () => void }) {
  const [base, setBase] = useState<Base>('m');
  const [day, setDay] = useState<30 | 7>(30);
  const { width } = useWindowDimensions();
  const rows = useMemo(itemRows, []);
  const tileW = Math.floor((width - space.xl * 2 - space.sm * (COLUMNS - 1)) / COLUMNS);
  const samH = Math.round(tileW / (420 / 640));

  const chip = (selected: boolean, label: string, onPress: () => void, id: string) => (
    <Pressable key={id} testID={id} accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={{ flex: 1, alignItems: 'center', paddingVertical: space.md, borderRadius: radius.pill, backgroundColor: selected ? colour.black : colour.grey.chip }}>
      <Text style={{ fontFamily: font.semibold, fontSize: 15, color: selected ? colour.white : colour.black }}>{label}</Text>
    </Pressable>
  );

  return (
    <View testID="item-test" style={{ flex: 1, backgroundColor: colour.white }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.sm }}>
        <Pressable testID="item-test-back" accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={12} style={{ paddingRight: space.md }}>
          <Text style={{ fontFamily: font.regular, fontSize: 30, lineHeight: 32, color: colour.black }}>‹</Text>
        </Pressable>
        <Text style={{ fontFamily: font.semibold, fontSize: 17, color: colour.black }}>Item test</Text>
      </View>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        initialNumToRender={6}
        windowSize={5}
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxl, gap: space.sm }}
        ListHeaderComponent={
          <View style={{ gap: space.sm, paddingBottom: space.sm }}>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {chip(base === 'm', 'Boy', () => setBase('m'), 'item-test-base-m')}
              {chip(base === 'f', 'Girl', () => setBase('f'), 'item-test-base-f')}
            </View>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {chip(day === 30, 'Day 30', () => setDay(30), 'item-test-day-30')}
              {chip(day === 7, 'Day 7', () => setDay(7), 'item-test-day-7')}
            </View>
            <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
              {`All ${ALL_ITEMS.length} items, each worn on its own. ${day === 7 ? 'Day 7 body with 55% neglect, as the golden tops.' : 'The day 30 look, as the golden drawings.'}`}
            </Text>
          </View>
        }
        renderItem={({ item: row }) =>
          row.kind === 'title' ? (
            <Text style={{ fontFamily: font.semibold, fontSize: 15, color: colour.black, paddingTop: space.md }}>{row.title}</Text>
          ) : (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {row.items.map((it) => (
                <View key={it.name} testID={testId(it)} style={{ width: tileW, alignItems: 'center', backgroundColor: colour.grey.bg, borderRadius: radius.md, paddingVertical: space.xs }}>
                  <SamCanvas state={itemState(base, day, it)} height={samH} />
                  <Text numberOfLines={2} style={{ fontFamily: font.medium, fontSize: 12, color: colour.black, textAlign: 'center', paddingHorizontal: space.xs }}>
                    {it.name}
                  </Text>
                  {it.premium ? <Text style={{ fontFamily: font.regular, fontSize: 11, color: colour.grey.text2 }}>Premium</Text> : null}
                </View>
              ))}
            </View>
          )
        }
      />
    </View>
  );
}
