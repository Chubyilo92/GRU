import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { fill, messages, nameOf, shopItem, type Outfit, type Worn } from '@grumani/config';
import { chipInNeeded, clashOf, potAvailable, priceOf, pronouns, timeLeft } from '@grumani/core';
import type { ShopView } from '@grumani/api';
import { Button, colour, font, Notice, radius, Sheet, space } from '@grumani/ui';
import { partFor, PREMIUM_GOLD, putOn, SamStage, STAGE } from '../../shared/itemArt';
import { useNavigation } from '../../shared/navigation';
import { WalletPill } from '../../shared/rewardFx';
import { RoomView } from '../../shared/roomView';
import { dressed, FEET, SAM_UNITS } from '../../shared/scene';
import { useAppServices } from '../../shared/services';
import type { useShop } from '../../shared/shop';
import { StoreSheet, useStore, useStorePrices, type StoreProblem } from '../../shared/store';
import { BlackTag, Line, Price } from './parts';

/**
 * An item's page (02 section 7; Grumani-shop.png 3 to 8, -shop-need.png), M5: Sam tries it on, in today's
 * colour (owner, 23 Dec: nobody picks it), then
 * buy with your points or ask the group; a Premium one costs money or one of Grumani+'s 2 a week. Nothing is bought
 * until a button is pressed; ‹ Shop goes back to the grid.
 */
export function ItemPage({ view, first, run, onBack, onWear }: { view: ShopView; first: Worn; run: ReturnType<typeof useShop>['run']; onBack: () => void; onWear: (outfit: Outfit) => void }) {
  const { api, device } = useAppServices();
  const nav = useNavigation();
  const { width } = useWindowDimensions();
  const store = useStore();
  const prices = useStorePrices();
  const item = shopItem(first.item)!;
  const t = messages.shop;
  const p = pronouns(view.base);
  const his = view.owned.filter((o) => o.item === item.id);
  const colourNo = first.colour;
  const worn: Worn = first;
  const name = nameOf(worn);
  const mine = his.find((o) => o.colour === colourNo);
  const owned = mine && !mine.locked;
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [party, setParty] = useState(false);
  const [take, setTake] = useState(false);
  const [storeSays, setStoreSays] = useState<StoreProblem | null>(null);

  const price = priceOf(item, his.length > 0);
  const available = potAvailable(view.pot.points, view.pot.onHold);
  const chip = price === null ? 0 : chipInNeeded(price, available);
  const vote = view.vote?.state === 'open' ? view.vote : null;
  const now = useMemo(() => new Date(view.now), [view.now]);
  const room = item.slot === 'room';

  const celebrate = (_view?: ShopView, paid = false) => {
    // After a paid item only, never before it (owner, 30 Dec): it belongs to this Grumani.
    setSaid(`${fill(room ? t.boughtForRoom : t.bought, { item: name, ...p })}${paid ? `. ${fill(t.staysWith, { name: view.name })}` : ''}`);
    setParty(true);
    device.play?.('fanfare');
    device.buzz?.('heavy');
  };
  const act = async (name: string, action: () => Promise<ShopView>, then: (v: ShopView) => void) => {
    if (busy) return;
    setBusy(name);
    setProblem(null);
    setSaid(null);
    const r = await run(action);
    setBusy(null);
    if (r.ok) then(r.view);
    else setProblem(r.message);
  };
  const payWithMoney = async () => {
    if (busy) return;
    setBusy('money');
    setProblem(null);
    setSaid(null);
    setStoreSays(null);
    // Every view on the way goes through `run`, so the page, Home and the saved copy all follow.
    let end: Awaited<ReturnType<typeof store.buyItem>> | null = null;
    const r = await run(async () => {
      let last = view;
      end = await store.buyItem(view.groupId, worn, (v) => (last = v));
      return last;
    });
    setBusy(null);
    if (!r.ok) setProblem(r.message);
    else if (end === 'done') celebrate(undefined, true);
    else if (end && end !== 'cancelled') setStoreSays(end);
  };
  const seePlus = () => (view.plus.active ? setTake(true) : nav.open({ name: 'plus' }));

  // Swiping from the left edge goes back too (02 section 8b).
  const back = useRef(onBack);
  back.current = onBack;
  const edge = useRef(PanResponder.create({ onMoveShouldSetPanResponder: (_e, g) => g.dx > 12 && Math.abs(g.dy) < 20, onPanResponderRelease: (_e, g) => { if (g.dx > 60) back.current(); } })).current;

  const stage = Math.min(width - space.lg * 2, 420);
  const s = stage / 600;
  const samH = SAM_UNITS * s;
  // What he has on that clashes with this comes off for the try-on.
  const outfit = putOn(view.outfit, worn);
  const tried: Outfit = { ...outfit, hat: item.slot === 'acc' && clashOf(outfit.hat, worn) ? null : item.slot === 'hair' || item.slot === 'hairColour' ? null : outfit.hat, accs: outfit.accs.filter((a) => a.item === item.id || !clashOf(outfit.hat, a)) };
  const sam = { ...dressed(view.base, view.look, room ? view.outfit : tried), day: Math.max(view.samDay, 10), id: 'try', ...(party ? { mood: 'happy' as const, pose: 'celebrate' as const } : {}) };

  const plusFirst = !(view.plus.active && view.plus.left === 0);
  const plusRow = (
    <Pressable testID="item-plus" accessibilityRole="button" disabled={busy !== null || !plusFirst} onPress={seePlus} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: plusFirst ? colour.black : colour.white, borderRadius: radius.md, borderWidth: 1, borderColor: plusFirst ? colour.black : colour.grey.line, paddingHorizontal: space.lg, paddingVertical: 11 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: font.semibold, fontSize: 14, color: plusFirst ? colour.white : colour.black }}>{t.takePlus}</Text>
        <Text testID="item-plus-line" style={{ fontFamily: font.regular, fontSize: 12, color: plusFirst ? colour.grey.line : colour.grey.text2 }}>
          {!view.plus.active ? (prices.plusMonthly ? fill(t.takePlusLine, { price: prices.plusMonthly }) : t.takePlusLine.split(' · ')[0]!) : view.plus.left === 0 ? t.backMonday : fill(t.takePlusLeft, { left: view.plus.left, all: view.plus.perWeek })}
        </Text>
      </View>
      {plusFirst ? <Text style={{ fontFamily: font.regular, fontSize: 20, color: colour.white }}>›</Text> : null}
    </Pressable>
  );
  return (
    <View testID="item-page" style={{ flex: 1, backgroundColor: colour.grey.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingVertical: space.sm }}>
        <Pressable testID="item-back" accessibilityRole="button" accessibilityLabel={t.back} onPress={onBack} style={{ backgroundColor: colour.white, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9 }}>
          <Text style={{ fontFamily: font.bold, fontSize: 15, color: colour.black }}>‹  {t.back}</Text>
        </Pressable>
        <Pressable testID="item-wallet-button" accessibilityRole="button" accessibilityLabel={messages.wallet.title} onPress={() => nav.open({ name: 'wallet', groupId: view.groupId })}>
          <WalletPill testID="item-wallet" points={view.points} />
        </Pressable>
      </View>
      <ScrollView testID="item-scroll" contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.xl, gap: space.sm + 2 }}>
        <View testID="item-stage" style={{ alignSelf: 'center', width: stage, height: stage, borderRadius: 24, overflow: 'hidden', backgroundColor: STAGE, borderWidth: item.price === null ? 3 : 0, borderColor: PREMIUM_GOLD }}>
          {room ? (
            <>
              <RoomView testID="item-room" day={Math.max(view.samDay, 10)} tidy placed={{ ...view.room, [item.spot!]: worn }} size={stage} />
              <View pointerEvents="none" style={{ position: 'absolute', left: FEET[0] * s - (samH * 420) / 640 / 2, top: FEET[1] * s - samH }}>
                <SamStage part="full" width={(samH * 420) / 640} height={samH} state={sam} />
              </View>
            </>
          ) : (
            <SamStage testID="item-sam" part={party ? 'full' : partFor(item, view.base)} width={stage} height={stage} state={sam} />
          )}
          <BlackTag testID="item-tag" text={item.price === null ? t.premium : room ? fill(t.inHisRoom, p) : fill(t.onHim, { name: view.name })} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
          <Text testID="item-name" style={{ flex: 1, fontFamily: font.display, fontSize: 22, color: colour.black }}>
            {name}
          </Text>
          {owned ? null : price === null ? (prices.premiumItem ? <Text testID="item-money" style={{ fontFamily: font.bold, fontSize: 20, color: colour.black }}>{prices.premiumItem}</Text> : null) : <Price testID="item-price" points={price} size={20} />}
        </View>
        <Text testID="item-where" style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2, marginTop: -6 }}>
          {room ? t.spots[item.spot!] : t.sections[item.section]}
          {item.colours.length > 1 ? ` · ${item.colours[colourNo]!.name}` : ''}
          {item.price === null ? ` · ${t.premium}` : ''}
          {mine && mine.by !== 'starter' ? ` · ${mine.by === 'group' ? t.boughtByGroup : fill(t.boughtBy, { nickname: mine.nickname ?? messages.care.someone })}` : ''}
        </Text>
        {said ? <Line testID="item-said">{said}</Line> : null}
        {problem ? <Notice testID="item-problem" text={problem} /> : null}

        {owned ? (
          room ? (
            <Button testID="item-place" label={fill(t.placeNow, p)} busy={busy === 'place'} onPress={() => void act('place', () => api.shopPlace(view.groupId, item.spot!, worn), () => nav.home?.(view.groupId))} />
          ) : (
            <Button testID="item-wear" label={t.wearNow} onPress={() => onWear(tried)} />
          )
        ) : price !== null ? (
          <>
            <Button testID="item-buy" label={view.points >= price ? t.buyPoints : fill(t.needMore, { n: price - view.points })} disabled={view.points < price} busy={busy === 'buy'} onPress={() => void act('buy', () => api.shopBuy(view.groupId, worn), celebrate)} />
            <Button
              testID="item-ask"
              kind="secondary"
              label={chip > 0 && view.points >= chip ? fill(t.askChip, { n: chip }) : fill(t.ask, { n: available })}
              disabled={vote !== null || view.points < chip}
              busy={busy === 'ask'}
              onPress={() => void act('ask', () => api.shopAsk(view.groupId, worn, chip), (v) => (v.vote?.state === 'open' ? (setSaid(t.voteStarted), device.buzz?.('medium')) : celebrate()))}
            />
            {vote && !said ? <Line testID="item-vote-running">{fill(t.voteRunning, { item: nameOf(vote), time: timeLeft(vote.closesAt, now) })}</Line> : null}
          </>
        ) : (
          <>
            {/* No price until the store has answered, and nothing to buy before it has (owner, 30 Dec). */}
            {/* Owner, 30 Dec: Grumani+ is the highlighted one (black, on top) and Buy is plain text under it. Only when
                this week's two are used up (nothing to tap) does Buy go back to being the black button. */}
            {plusFirst ? plusRow : null}
            {plusFirst ? (
              <Pressable testID="item-buy-money" accessibilityRole="button" accessibilityState={{ disabled: !prices.premiumItem || busy !== null }} disabled={!prices.premiumItem || busy !== null} onPress={() => void payWithMoney()} style={{ alignItems: 'center', paddingVertical: 12, opacity: prices.premiumItem ? 1 : 0.4 }}>
                <Text style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black }}>{prices.premiumItem ? fill(t.buyMoney, { price: prices.premiumItem }) : t.buyMoney.split(' · ')[0]!}</Text>
              </Pressable>
            ) : (
              <Button testID="item-buy-money" label={prices.premiumItem ? fill(t.buyMoney, { price: prices.premiumItem }) : t.buyMoney.split(' · ')[0]!} disabled={!prices.premiumItem} busy={busy === 'money'} onPress={() => void payWithMoney()} />
            )}
            {plusFirst ? null : plusRow}
            {mine?.locked ? <Line grey testID="item-locked">{t.backWithPlus}</Line> : null}
          </>
        )}
      </ScrollView>
      <View {...edge.panHandlers} testID="item-edge" style={{ position: 'absolute', left: 0, top: 60, bottom: 0, width: 14 }} />

      {/* A decision sheet: no ×, "Not now" (Grumani-shop.png 8). */}
      <Sheet visible={take} title={fill(t.takeTitle, { item: name })} body={fill(t.takeBody, { left: Math.max(0, view.plus.left - 1) })} onDismiss={() => setTake(false)} testID="take-sheet">
        <Button testID="take-it" label={t.takeIt} busy={busy === 'take'} onPress={() => void act('take', () => api.shopTake(view.groupId, worn), celebrate).finally(() => setTake(false))} />
        <Button testID="take-not-now" label={t.notNow} kind="secondary" onPress={() => setTake(false)} />
      </Sheet>
      <StoreSheet what={storeSays} onOk={() => setStoreSays(null)} onRetry={() => void payWithMoney()} />
    </View>
  );
}
