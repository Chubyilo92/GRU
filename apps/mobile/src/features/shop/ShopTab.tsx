import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, FlatList, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { config, fill, messages, nameOf, ROOM_SPOTS, shopItem, shopItems, type Outfit, type RoomSpot, type ShopSection, type Worn } from '@grumani/config';
import { isNewTomorrow, potAvailable, priceOf, pronouns, todaysRail } from '@grumani/core';
import type { GroupSummary, ShopView } from '@grumani/api';
import { Button, colour, font, radius, space } from '@grumani/ui';
import { useCare } from '../../shared/care';
import { ItemTile, SamStage } from '../../shared/itemArt';
import { LineIcon } from '../../shared/icons';
import { useNavigation } from '../../shared/navigation';
import { WalletPill } from '../../shared/rewardFx';
import { dressed } from '../../shared/scene';
import { useShop } from '../../shared/shop';
import { useShopSeen } from '../../shared/shopNews';
import { SwitcherPill, SwitcherSheet } from '../../shared/switcher';
import { ItemPage } from './ItemPage';
import { BlackTag, Chips, Price } from './parts';
import { sectionChips } from './sections';
import { Wardrobe } from './Wardrobe';

/**
 * The Shop tab (02 section 7; Grumani-shop.png, -shop-more.png, -wardrobe.png), M5: Shop and Wardrobe, the person's
 * points and the pot, the seven sections, and every item's own page with the try-on. Before day 7 it shows what is
 * coming. Everything is shown on the group's own Grumani.
 */
type Spot = RoomSpot | 'all';

export function ShopTab({ group }: { group: GroupSummary }) {
  const nav = useNavigation();
  const { view, failed, refresh, run } = useShop(group.id);
  const care = useCare(group.id);
  // On Home's clock, which the dot goes by.
  useShopSeen(group.id, view?.open ? (care.view?.now ?? view.now) : null);
  const [switcher, setSwitcher] = useState(false);
  const [segment, setSegment] = useState<'shop' | 'wardrobe'>('shop');
  const [section, setSection] = useState<ShopSection>('tops');
  const [spot, setSpot] = useState<Spot>('all');
  const [open, setOpen] = useState<Worn | null>(null);
  /** The wardrobe's try-on, kept while the person looks around ("Wear now" on an item's page puts it here). */
  const [trying, setTrying] = useState<Outfit | null>(null);

  // Decorate's "Get more": the Room section, on that spot.
  const { shopSignal, takeShopPlace } = nav;
  useEffect(() => {
    const place = takeShopPlace?.();
    if (!place) return;
    setSegment('shop');
    setOpen(null);
    setSection(place.section);
    setSpot(place.spot ?? 'all');
  }, [shopSignal, takeShopPlace]);

  // Android's back on an item's page is its ‹ Shop (02 section 8b).
  useEffect(() => {
    if (!open) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(null);
      return true;
    });
    return () => sub.remove();
  }, [open]);

  if (!view) return <ShopSkeleton failed={failed} onRetry={() => void refresh()} />;
  if (open) {
    return (
      <ItemPage
        key={open.item}
        view={view}
        first={open}
        run={run}
        onBack={() => setOpen(null)}
        onWear={(outfit) => {
          setTrying(outfit);
          setSection(shopItem(open.item)?.section ?? 'tops');
          setOpen(null);
          setSegment('wardrobe');
        }}
      />
    );
  }
  return (
    <View testID="shop-tab" style={{ flex: 1, backgroundColor: colour.grey.bg, paddingTop: space.sm, gap: space.sm + 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg }}>
        {care.view ? <SwitcherPill view={care.view} onPress={() => setSwitcher(true)} /> : <View style={{ height: 36 }} />}
        <Pressable testID="shop-wallet-button" accessibilityRole="button" accessibilityLabel={messages.wallet.title} onPress={() => nav.open({ name: 'wallet', groupId: view.groupId })}>
          <WalletPill testID="shop-wallet" points={view.points} />
        </Pressable>
      </View>
      {view.open ? (
        <>
          <Segments chosen={segment} onPick={setSegment} />
          {segment === 'shop' ? (
            <Grid view={view} section={section} spot={spot} onSection={(s) => { setSection(s); setSpot('all'); }} onSpot={setSpot} onOpen={setOpen} />
          ) : (
            <Wardrobe view={view} run={run} trying={trying} onTry={setTrying} section={section === 'room' ? 'tops' : section} onSection={setSection} />
          )}
        </>
      ) : (
        <Closed view={view} />
      )}
      <SwitcherSheet visible={switcher} current={view.groupId} onClose={() => setSwitcher(false)} onPick={(id) => nav.choose?.(id)} />
    </View>
  );
}

function ShopSkeleton({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  return (
    <View testID="shop-skeleton" style={{ flex: 1, backgroundColor: colour.grey.bg, padding: space.lg, gap: space.md }}>
      <View style={{ height: 38, borderRadius: radius.md, backgroundColor: colour.grey.chip }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {Array.from({ length: 6 }, (_, k) => (
          <View key={k} style={{ width: '31%', height: 150, borderRadius: radius.lg, backgroundColor: colour.white }} />
        ))}
      </View>
      {failed ? (
        <View style={{ gap: space.sm }}>
          <Text style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>{config.resilience.errorTitle} That's on us.</Text>
          <Button testID="shop-retry" label={config.resilience.errorAction} kind="secondary" onPress={onRetry} />
        </View>
      ) : null}
    </View>
  );
}

/** Before day 7: his day-7 look, "Shop opens on day 7" and the person's points. */
function Closed({ view }: { view: ShopView }) {
  const { height } = useWindowDimensions();
  return (
    <ScrollView testID="shop-closed" contentContainerStyle={{ alignItems: 'center', padding: space.lg, gap: space.md }}>
      <SamStage part="full" width={280} height={Math.round(height * 0.4)} state={{ ...dressed(view.base, view.look, null), day: config.shop.opensOnDay, id: 'soon' }} testID="shop-closed-sam" />
      <Text style={{ fontFamily: font.display, fontSize: 24, color: colour.black, textAlign: 'center' }}>{messages.shop.opensOn}</Text>
      <Text testID="shop-closed-points" style={{ fontFamily: font.medium, fontSize: 15, color: colour.black }}>
        {messages.shop.yourPoints} <Text style={{ fontFamily: font.bold }}>{view.points}</Text>
      </Text>
      <Text style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2, textAlign: 'center' }}>{messages.shop.pointsWait}</Text>
    </ScrollView>
  );
}

/** Nobody has seen him yet: one line (Grumani-chat-more.png 7). */
export function ShopBeforeBirth({ name }: { name: string }) {
  return (
    <View testID="shop-before-birth" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, backgroundColor: colour.grey.bg }}>
      <Text style={{ fontFamily: font.display, fontSize: 24, color: colour.black, textAlign: 'center' }}>{fill(messages.shop.opensWhenBorn, { name })}</Text>
    </View>
  );
}

function Segments({ chosen, onPick }: { chosen: 'shop' | 'wardrobe'; onPick: (s: 'shop' | 'wardrobe') => void }) {
  return (
    <View style={{ flexDirection: 'row', marginHorizontal: space.lg, backgroundColor: colour.grey.line, borderRadius: radius.md, padding: 3 }}>
      {(['shop', 'wardrobe'] as const).map((s) => (
        <Pressable key={s} testID={`segment-${s}`} accessibilityRole="tab" accessibilityState={{ selected: s === chosen }} onPress={() => onPick(s)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, backgroundColor: s === chosen ? colour.white : 'transparent' }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 14, color: s === chosen ? colour.black : colour.grey.text2 }}>{s === 'shop' ? messages.shop.segShop : messages.shop.segWardrobe}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const SPOTS = [{ key: 'all' as Spot, label: messages.shop.allSpots }, ...ROOM_SPOTS.map((s) => ({ key: s as Spot, label: messages.shop.spots[s] }))];

function Grid({ view, section, spot, onSection, onSpot, onOpen }: { view: ShopView; section: ShopSection; spot: Spot; onSection: (s: ShopSection) => void; onSpot: (s: Spot) => void; onOpen: (w: Worn) => void }) {
  const { width } = useWindowDimensions();
  const t = messages.shop;
  const card = Math.floor((width - space.lg * 2 - space.sm * 2) / 3);
  const hold = view.pot.onHold;
  // Today's rail, this person's own (core todaysRail): 4 tiles for points to every Premium one, new colours every day.
  const { rack } = view;
  const person = rack?.person;
  const day = rack?.day;
  const here = useMemo(() => shopItems.filter((i) => i.section === section && (section !== 'room' || spot === 'all' || i.spot === spot)), [section, spot]);
  // Said only where it is true (hairstyles and marks are the same every day).
  const newTomorrow = useMemo(() => !!person && !!day && isNewTomorrow(here, person, day), [here, person, day]);
  const tiles = useMemo(() => {
    const rail = person && day ? todaysRail(here, person, day) : here.map((i) => ({ item: i.id, colour: 0 }));
    // The first tile of an item is `item-<id>` for the test robot, its other colours `item-<id>-<colour>`.
    const seen = new Set<string>();
    return rail.map((worn) => {
      const first = !seen.has(worn.item);
      seen.add(worn.item);
      return { worn, item: shopItem(worn.item)!, id: first ? worn.item : `${worn.item}-${worn.colour}` };
    });
  }, [here, person, day]);
  const status = useCallback(
    (worn: Worn, premium: boolean) => {
      const his = view.owned.find((o) => o.item === worn.item && o.colour === worn.colour);
      if (his) return his.locked ? ('locked' as const) : ('owned' as const);
      return premium ? ('premium' as const) : ('price' as const);
    },
    [view.owned],
  );
  return (
    <View style={{ flex: 1, gap: space.sm + 2 }}>
      <View testID="shop-points-row" style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: space.lg, backgroundColor: colour.white, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10 }}>
        <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.black }}>
          {t.yourPoints} <Text testID="shop-points" style={{ fontFamily: font.bold }}>{view.points}</Text>
        </Text>
        <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.black }}>
          {t.groupPot}{' '}
          <Text testID="shop-pot" style={{ fontFamily: font.bold }}>
            {hold > 0 ? fill(t.onHold, { pot: potAvailable(view.pot.points, hold), hold }) : view.pot.points}
          </Text>
        </Text>
      </View>
      <Chips id="section" items={sectionChips(true)} chosen={section} onPick={onSection} />
      {section === 'room' ? <Chips id="spot" items={SPOTS} chosen={spot} onPick={onSpot} /> : null}
      <FlatList
        key={`${section}-${spot}`}
        testID="shop-grid"
        style={{ flex: 1 }}
        data={tiles}
        keyExtractor={(t) => `${t.worn.item}:${t.worn.colour}`}
        numColumns={3}
        initialNumToRender={12}
        ListHeaderComponent={
          newTomorrow ? (
            <View testID="shop-new-tomorrow" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <LineIcon name="clock" size={15} />
              <Text style={{ fontFamily: font.semibold, fontSize: 13, color: colour.black }}>{t.newTomorrow}</Text>
            </View>
          ) : undefined
        }
        columnWrapperStyle={{ gap: space.sm, paddingHorizontal: space.lg }}
        contentContainerStyle={{ gap: space.sm, paddingBottom: space.xl }}
        renderItem={({ item: { worn, item, id } }) => {
          const s = status(worn, item.price === null);
          return (
            <Pressable testID={`item-${id}`} accessibilityRole="button" accessibilityLabel={nameOf(worn)} onPress={() => onOpen(worn)} style={{ width: card, backgroundColor: colour.white, borderRadius: radius.lg, padding: 6 }}>
              <ItemTile worn={worn} size={card - 12} base={view.base} look={view.look} premium={item.price === null} tag={item.price === null ? <BlackTag small text={t.premium} /> : null} />
              <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.black, marginTop: 6, marginHorizontal: 2 }}>{nameOf(worn)}</Text>
              <View style={{ marginTop: 2, marginHorizontal: 2, marginBottom: 2 }}>
                {s === 'owned' ? (
                  <Text testID={`owned-${id}`} style={{ fontFamily: font.semibold, fontSize: 11, color: colour.doneGreen, backgroundColor: colour.doneGreenTint }}>
                    {item.slot === 'room' ? fill(t.inRoom, pronouns(view.base)) : t.inWardrobe}
                  </Text>
                ) : s === 'price' ? (
                  <Price points={priceOf(item, view.owned.some((o) => o.item === item.id)) ?? 0} size={12} />
                ) : (
                  <Text style={{ fontFamily: font.semibold, fontSize: 11, color: colour.grey.text2 }}>{s === 'locked' ? t.backWithPlus : t.plusWord}</Text>
                )}
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
