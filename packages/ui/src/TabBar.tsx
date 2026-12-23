import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colour, font, space } from './tokens';

export interface TabItem {
  key: string;
  label: string;
}

/** The always-visible tab bar (02-SCREENS-AND-NAVIGATION: Home, Chat, Journey, Shop, Me). It lives outside every screen's error boundary. */
export function TabBar({ tabs, active, onSelect, icon }: { tabs: readonly TabItem[]; active: string; onSelect: (key: string) => void; /** The tab's line icon in this colour: black when active, grey when not (GRUMANI 1). */ icon?: (key: string, tint: string) => ReactNode }) {
  return (
    <View
      testID="tab-bar"
      accessibilityRole="tablist"
      style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: colour.grey.line, backgroundColor: colour.white, paddingTop: space.sm, paddingBottom: space.sm }}
    >
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            testID={`tab-${tab.key}`}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onSelect(tab.key)}
            style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: icon ? 2 : space.sm }}
          >
            {icon?.(tab.key, selected ? colour.black : colour.grey.text3)}
            <Text style={{ fontFamily: selected ? font.semibold : font.regular, fontSize: icon ? 11 : 12, color: selected ? colour.black : colour.grey.text3 }}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
