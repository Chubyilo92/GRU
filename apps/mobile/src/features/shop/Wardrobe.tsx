import { useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { fill, messages, nameOf, shopItem, type Outfit, type ShopSection, type Worn } from '@grumani/config';
import { clashOf, pronouns, sameOutfit, timeLeft, wornKey } from '@grumani/core';
import type { OwnedItem, ShopView } from '@grumani/api';
import { Button, colour, font, Notice, radius, space } from '@grumani/ui';
import { ItemTile, putOn, SamStage, STAGE } from '../../shared/itemArt';
import { LineIcon } from '../../shared/icons';
import { dressed } from '../../shared/scene';
import { useAppServices } from '../../shared/services';
import type { useShop } from '../../shared/shop';
import { BlackTag, Chips, Line } from './parts';
import { sectionChips } from './sections';

/**
 * The wardrobe (02 section 7; Grumani-wardrobe.png), M5: everything he owns to wear. Tap to try it on him, "Wear now"
 * to dress him: once a day for each person, then nobody changes him for 2 hours. What does not go with his hat is
 * greyed with the reason.
 */
type Section = Exclude<ShopSection, 'room'>;

const isOn = (o: Outfit, w: Worn): boolean => {
  const slot = shopItem(w.item)?.slot;
  const on = slot === 'acc' ? o.accs : slot && slot !== 'room' ? [o[slot]] : [];
  return on.some((x) => x !== null && x.item === w.item && x.colour === w.colour);
};

export function Wardrobe({ view, run, trying, onTry, section, onSection }: { view: ShopView; run: ReturnType<typeof useShop>['run']; trying: Outfit | null; onTry: (o: Outfit | null) => void; section: Section; onSection: (s: Section) => void }) {
  const { api, device } = useAppServices();
  const { width, height } = useWindowDimensions();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const t = messages.shop;
  const p = pronouns(view.base);
  const outfit = trying ?? view.outfit;
  const items = view.owned.filter((o) => shopItem(o.item)?.section === section);
  const card = Math.floor((width - space.lg * 2 - space.sm * 2) / 3);
  const stageH = Math.round(Math.min(height * 0.29, 252));
  const part = section === 'bottoms' ? 'full' : section === 'shoes' ? 'legs' : section === 'hats' || (section === 'accessories' && outfit.hat) ? 'head' : 'bust';
  const changed = !sameOutfit(outfit, view.outfit);
  const line = view.lock ? fill(t.lockedBy, { nickname: view.lock.by ?? messages.care.someone, time: timeLeft(view.lock.until, new Date(view.now)) }) : view.changedToday ? fill(t.changedTodayHim, p) : fill(t.onceADay, p);

  const wear = async () => {
    setBusy(true);
    setProblem(null);
    const r = await run(() => api.shopWear(view.groupId, outfit));
    setBusy(false);
    if (!r.ok) return setProblem(r.message);
    onTry(null);
    device.play?.('perfect');
    device.buzz?.('heavy');
  };
  /** Putting on a hat takes off what cannot go with it; an accessory that clashes cannot be tapped at all. */
  const tryOn = (w: Worn) => {
    device.buzz?.('light');
    setProblem(null);
    const next = putOn(outfit, w, true);
    const clean = { ...next, accs: next.accs.filter((a) => !clashOf(next.hat, a)) };
    onTry(sameOutfit(clean, view.outfit) ? null : clean);
  };

  return (
    <View testID="wardrobe" style={{ flex: 1, gap: space.sm + 2 }}>
      <ScrollView testID="wardrobe-scroll" stickyHeaderIndices={[]} contentContainerStyle={{ gap: space.sm + 2, paddingBottom: space.md }}>
        <View style={{ marginHorizontal: space.lg, height: stageH, borderRadius: 24, overflow: 'hidden', backgroundColor: STAGE }}>
          <SamStage testID="wardrobe-sam" part={part} width={width - space.lg * 2} height={stageH} state={{ ...dressed(view.base, view.look, outfit), day: Math.max(view.samDay, 10), id: 'ward' }} />
          <BlackTag testID="wardrobe-tag" text={changed ? t.trying : fill(t.wearing, p)} />
        </View>
        <View style={{ marginHorizontal: space.lg }}>
          <Line testID="wardrobe-line" grey={view.lock !== null || view.changedToday}>
            {line}
          </Line>
        </View>
        <Chips id="wardrobe" items={sectionChips(false) as { key: Section; label: string }[]} chosen={section} onPick={onSection} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: space.lg }}>
          {items.length === 0 ? <Text testID="wardrobe-empty" style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2, paddingVertical: space.lg }}>{t.nothingYet}</Text> : null}
          {items.map((o) => (
            <WardrobeCard key={wornKey(o)} view={view} owned={o} outfit={outfit} size={card} onPress={() => tryOn(o)} />
          ))}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md, gap: space.sm }}>
        {problem ? <Notice testID="wardrobe-problem" text={problem} /> : null}
        <Button testID="wear-now" label={t.wearNow} disabled={view.lock !== null || view.changedToday || !changed} busy={busy} onPress={() => void wear()} />
      </View>
    </View>
  );
}

function WardrobeCard({ view, owned, outfit, size, onPress }: { view: ShopView; owned: OwnedItem; outfit: Outfit; size: number; onPress: () => void }) {
  const t = messages.shop;
  const item = shopItem(owned.item)!;
  const on = isOn(outfit, owned);
  const clash = item.slot === 'acc' && !on ? clashOf(outfit.hat, owned) : null;
  const off = owned.locked || clash !== null;
  const under = owned.locked ? t.backWithPlus : clash ? fill(t.clash, { acc: clash.acc.toLowerCase(), hat: clash.hat.toLowerCase() }) : isOn(view.outfit, owned) ? t.wearingNow : owned.by === 'group' ? t.boughtByGroup : owned.nickname ? fill(t.boughtBy, { nickname: owned.nickname }) : t.owned;
  return (
    <Pressable testID={`wear-${owned.item}-${owned.colour}`} accessibilityRole="button" accessibilityLabel={nameOf(owned)} accessibilityState={{ selected: on, disabled: off }} disabled={off} onPress={onPress} style={{ width: size, backgroundColor: colour.white, borderRadius: radius.lg, padding: 6 }}>
      <ItemTile
        worn={owned}
        size={size - 12}
        base={view.base}
        look={view.look}
        selected={on}
        faded={off}
        tag={
          on ? (
            <View style={{ position: 'absolute', right: 6, top: 6, backgroundColor: colour.black, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 3 }}>
              <LineIcon name="check" size={11} weight={3.4} tint={colour.white} />
            </View>
          ) : null
        }
      />
      <Text style={{ fontFamily: font.semibold, fontSize: 12, color: off ? colour.grey.text3 : colour.black, marginTop: 6, marginHorizontal: 2 }}>{nameOf(owned)}</Text>
      <Text testID={`under-${owned.item}-${owned.colour}`} style={{ fontFamily: font.regular, fontSize: 11, color: off ? colour.grey.text3 : colour.grey.text2, marginHorizontal: 2, marginTop: 1 }}>
        {under}
      </Text>
    </Pressable>
  );
}
