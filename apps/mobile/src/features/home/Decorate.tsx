import { useEffect, useState } from 'react';
import { BackHandler, Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { fill, messages, ROOM_SPOTS, shopItem, type RoomSpot, type Worn } from '@grumani/config';
import type { CareView } from '@grumani/api';
import { colour, font, Notice, radius, space } from '@grumani/ui';
import { useCare } from '../../shared/care';
import { LineIcon } from '../../shared/icons';
import { ItemPicture } from '../../shared/itemArt';
import { useNavigation } from '../../shared/navigation';
import { roomArt } from '../../shared/roomArt';
import { layerOf, RoomView, STARTER_LAYER, STARTER_MARK } from '../../shared/roomView';
import { roomPicture, samStateOf } from '../../shared/scene';
import { useAppServices } from '../../shared/services';
import { useShop } from '../../shared/shop';
import { SamCanvas } from '@grumani/avatar/skia';
import { isTidy, ROOM_PAD, roomHeightFor, roomLayout } from './Room';

/**
 * Decorate mode (02 section 3.4; Grumani-decorate.png), M5: the pencil on Home opens it over the same room. The 12
 * spots light up; tapping one opens a tray of what he owns for it, tapping a piece places it at once, and "Get more"
 * opens the Shop on that spot. The Grumani mark above the bed is tapped on itself: it changes but is never empty.
 * Decorating has no lock. ‹ Done, top left, leaves.
 */
/** Where each + sits, in the 600 x 600 room (design/screens/Grumani-decorate.png). */
const AT: Record<Exclude<RoomSpot, 'mark'>, readonly [number, number]> = {
  ceiling: [299, 58],
  backwall: [142, 206],
  leftwall: [42, 310],
  window: [378, 170],
  rightwall: [556, 140],
  walls: [556, 266],
  bed: [142, 422],
  desk: [522, 408],
  corner: [556, 520],
  floor: [254, 549],
  flooring: [381, 531],
  seat: [440, 470],
};
const DOT = 36;

export function Decorate({ groupId, onDone }: { groupId: string; onDone: () => void }) {
  const { view } = useCare(groupId, { poll: true });
  const { width, height } = useWindowDimensions();
  const [size, setSize] = useState({ w: width, h: Math.round(height * 0.88) });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onDone();
      return true;
    });
    return () => sub.remove();
  }, [onDone]);
  return (
    <View testID="decorate" style={{ flex: 1, backgroundColor: colour.grey.bg }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height || height })}>
      {view ? <DecorateBody view={view} width={size.w} height={size.h} onDone={onDone} /> : null}
    </View>
  );
}

function DecorateBody({ view, width, height, onDone }: { view: CareView; width: number; height: number; onDone: () => void }) {
  const nav = useNavigation();
  const { api, device } = useAppServices();
  const { view: shop, run } = useShop(view.groupId);
  const [spot, setSpot] = useState<RoomSpot | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const roomH = roomHeightFor(width, height);
  const L = roomLayout(width, roomH);
  const placed = shop?.room ?? view.room;
  const day = view.sam.day;
  const t = messages.shop;
  const at = (x: number, y: number) => ({ left: L.offX + x * L.s - DOT / 2, top: ROOM_PAD + y * L.s - DOT / 2 });
  const pick = (s: RoomSpot) => {
    device.buzz?.('light');
    setProblem(null);
    setSpot(s);
  };
  const place = async (piece: Worn | null) => {
    if (!spot) return;
    device.buzz?.('medium');
    setProblem(null);
    const r = await run(() => api.shopPlace(view.groupId, spot, piece));
    if (r.ok) device.play?.('pop');
    else setProblem(r.message);
  };
  const mark = roomArt[layerOf(placed.mark ?? STARTER_MARK)]?.box ?? [126, 250, 165, 90];

  return (
    <>
      <View style={{ width, height: roomH, overflow: 'hidden', backgroundColor: roomPicture(day, false).ceiling }}>
        <RoomView testID="decorate-room" day={day} tidy={isTidy(view)} placed={placed} left={L.offX} top={ROOM_PAD} size={L.imgW} />
        <View pointerEvents="none" style={{ position: 'absolute', left: L.samX, top: L.samY }}>
          <SamCanvas state={{ ...samStateOf(view), id: 'deco' }} height={L.samH} />
        </View>
        <Pressable testID="spot-mark" accessibilityRole="button" accessibilityLabel={t.spots.mark} onPress={() => pick('mark')} style={{ position: 'absolute', left: L.offX + mark[0] * L.s - 4, top: ROOM_PAD + mark[1] * L.s - 4, width: mark[2] * L.s + 8, height: mark[3] * L.s + 8, borderRadius: radius.sm, borderWidth: 2, borderColor: spot === 'mark' ? colour.lime : 'transparent' }} />
        {ROOM_SPOTS.filter((s): s is Exclude<RoomSpot, 'mark'> => s !== 'mark').map((s) => {
          const on = s === spot;
          return (
            <Pressable
              key={s}
              testID={`spot-${s}`}
              accessibilityRole="button"
              accessibilityLabel={t.spots[s]}
              accessibilityState={{ selected: on }}
              onPress={() => pick(s)}
              style={{ position: 'absolute', ...at(AT[s][0], AT[s][1]), width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: on ? colour.black : colour.white, borderWidth: 3, borderColor: on ? colour.lime : colour.grey.line, alignItems: 'center', justifyContent: 'center' }}
            >
              <LineIcon name="plus" size={16} weight={2.4} tint={on ? colour.white : colour.black} />
            </Pressable>
          );
        })}
        <Pressable testID="decorate-done" accessibilityRole="button" accessibilityLabel={t.done} onPress={onDone} style={{ position: 'absolute', left: space.lg, top: space.sm, backgroundColor: colour.white, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9 }}>
          <Text style={{ fontFamily: font.bold, fontSize: 15, color: colour.black }}>‹  {t.done}</Text>
        </Pressable>
      </View>
      <View testID="decorate-panel" style={{ position: 'absolute', left: 0, right: 0, top: roomH - 20, bottom: 0, backgroundColor: colour.grey.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: space.lg, gap: space.md }}>
        {spot === null ? (
          <View style={{ paddingHorizontal: space.lg, gap: space.sm }}>
            <Text style={{ fontFamily: font.display, fontSize: 24, color: colour.black }}>{t.decorate}</Text>
            <Text style={{ fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colour.grey.text2 }}>{t.decorateLine}</Text>
            <View style={{ alignSelf: 'flex-start', backgroundColor: colour.white, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 6 }}>
              <Text style={{ fontFamily: font.semibold, fontSize: 13, color: colour.black }}>{t.spotsCount}</Text>
            </View>
          </View>
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: space.lg }}>
              <Text testID="tray-title" style={{ fontFamily: font.display, fontSize: 24, color: colour.black }}>
                {t.spots[spot]}
              </Text>
              <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2, marginBottom: 4 }}>{t.tapToPlace}</Text>
            </View>
            <ScrollView horizontal testID="tray" showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 10, paddingHorizontal: space.lg }}>
              <TrayCard testID="tray-starter" name={t.starter} on={!placed[spot]} under={placed[spot] ? t.owned : t.inTheRoom} onPress={() => void place(null)}>
                <Starter spot={spot} view={view} />
              </TrayCard>
              {(shop?.owned ?? []).filter((o) => shopItem(o.item)?.spot === spot).map((o) => {
                const here = placed[spot];
                const on = here?.item === o.item && here.colour === o.colour;
                return (
                  <TrayCard key={layerOf(o)} testID={`tray-${layerOf(o)}`} name={shopItem(o.item)!.name} on={on} off={o.locked} under={o.locked ? t.backWithPlus : on ? t.inTheRoom : o.by === 'group' ? t.boughtByGroup : o.nickname ? fill(t.boughtBy, { nickname: o.nickname }) : t.owned} onPress={() => void place({ item: o.item, colour: o.colour })}>
                    <ItemPicture worn={o} size={CARD - 12} base={view.base} look={view.look} />
                  </TrayCard>
                );
              })}
              <Pressable testID="tray-more" accessibilityRole="button" onPress={() => nav.shop?.({ section: 'room', spot })} style={{ width: CARD, height: CARD, borderRadius: radius.lg, backgroundColor: colour.black, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.bold, fontSize: 14, color: colour.white, textAlign: 'center', width: 50 }}>{t.getMore}</Text>
              </Pressable>
            </ScrollView>
            {problem ? (
              <View style={{ paddingHorizontal: space.lg }}>
                <Notice testID="decorate-problem" text={problem} />
              </View>
            ) : null}
          </>
        )}
      </View>
    </>
  );
}

const CARD = 96;

function TrayCard({ name, under, on, off, onPress, testID, children }: { name: string; under: string; on: boolean; off?: boolean; onPress: () => void; testID: string; children: React.ReactNode }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected: on, disabled: Boolean(off) }} disabled={off || on} onPress={onPress} style={{ width: CARD, gap: 2 }}>
      <View style={{ width: CARD, height: CARD, borderRadius: radius.lg, backgroundColor: colour.white, borderWidth: 2.5, borderColor: on ? colour.black : colour.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', opacity: off ? 0.35 : 1 }}>{children}</View>
      <Text style={{ fontFamily: font.semibold, fontSize: 12, color: off ? colour.grey.text3 : colour.black, marginTop: 4 }}>{name}</Text>
      <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{under}</Text>
    </Pressable>
  );
}

/** The free piece a spot begins with: its own picture, or that part of the plain room. */
function Starter({ spot, view }: { spot: RoomSpot; view: CareView }) {
  if (spot === 'mark') return <ItemPicture worn={STARTER_MARK} size={CARD - 12} base={view.base} look={view.look} />;
  const layer = STARTER_LAYER[spot];
  const art = layer ? roomArt[layer] : undefined;
  if (art) {
    const k = ((CARD - 12) * 0.86) / Math.max(art.box[2], art.box[3]);
    return <Image source={art.source} style={{ width: art.box[2] * k, height: art.box[3] * k }} resizeMode="stretch" />;
  }
  const [x, y] = AT[spot];
  const size = 260;
  return (
    <View style={{ width: CARD, height: CARD, overflow: 'hidden' }}>
      <RoomView day={Math.max(view.sam.day, 10)} tidy placed={{}} size={size} left={Math.min(0, Math.max(CARD - size, CARD / 2 - (x * size) / 600))} top={Math.min(0, Math.max(CARD - size, CARD / 2 - (y * size) / 600))} />
    </View>
  );
}
