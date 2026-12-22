import { Image, View } from 'react-native';
import { config, shopItem, type RoomSpot, type Worn } from '@grumani/config';
import type { CareView } from '@grumani/api';
import { roomArt } from './roomArt';
import { roomPicture } from './scene';

/**
 * His room with what the group placed in it (M5). An untouched room is the ready-made picture of the day (M4b). Once
 * something is placed, and from the day pieces show, the same room is stacked from its layers (the wall, the window, the
 * mark, the starter pieces that were not replaced, the day's mess) with each piece in its spot
 * (apps/mobile/scripts/make-room-pieces.py cuts them all from design/renderer).
 */
export type Placed = CareView['room'];

/** The free starter piece a spot begins with; what is placed there takes its place. */
export const STARTER_LAYER: Partial<Record<RoomSpot, string>> = { rightwall: 'starter-print', floor: 'starter-rug', bed: 'starter-bed', desk: 'starter-tv', corner: 'starter-plant' };
/** The mark is never empty: the black and lime scarf unless the group chose another. */
export const STARTER_MARK: Worn = { item: 'black-and-lime-scarf', colour: 0 };
/** Back to front: what hangs or lies behind comes first. */
const ORDER: readonly RoomSpot[] = ['backwall', 'leftwall', 'rightwall', 'ceiling', 'floor', 'bed', 'desk', 'seat', 'corner'];
export const layerOf = (w: Worn): string => `${w.item}-${w.colour}`;

/** The layers of a decorated room, back to front. */
export function roomLayers(day: number, tidy: boolean, placed: Placed): string[] {
  const d = Math.max(config.shop.piecesShowFromDay, Math.min(10, day));
  const { walls, flooring, window: view, mark } = placed;
  // A paint is the whole room in that colour; a wallpaper goes over the plain one.
  const paint = walls?.item.endsWith('-paint') ? walls : null;
  const layers = [paint ? layerOf(paint) : `shell-${d}`];
  if (walls && !paint) layers.push(layerOf(walls));
  if (flooring) layers.push(layerOf(flooring));
  layers.push(`window-${d}`);
  if (view) layers.push(layerOf(view));
  layers.push(layerOf(mark ?? STARTER_MARK), 'starter-desk');
  for (const spot of ORDER) {
    const w = placed[spot];
    const starter = STARTER_LAYER[spot];
    if (w) layers.push(layerOf(w));
    else if (starter) layers.push(starter);
  }
  if (d < 10) layers.push(tidy ? `mess-${d}-tidy` : `mess-${d}`);
  return layers.filter((l) => roomArt[l]);
}

const showsPieces = (day: number, placed: Placed): boolean => day >= config.shop.piecesShowFromDay && Object.values(placed).some((w) => w && shopItem(w.item));

export function RoomView({ day, tidy, placed, left = 0, top = 0, size, testID }: { day: number; tidy: boolean; placed: Placed; left?: number; top?: number; size: number; testID?: string }) {
  const at = { position: 'absolute' as const, left, top, width: size, height: size };
  if (!showsPieces(day, placed)) return <Image testID={testID} source={roomPicture(day, tidy).source} style={at} resizeMode="stretch" />;
  const k = size / 600;
  return (
    <View testID={testID} pointerEvents="none" style={at}>
      {roomLayers(day, tidy, placed).map((name) => {
        const { source, box } = roomArt[name]!;
        return <Image key={name} testID={`room-layer-${name}`} source={source} style={{ position: 'absolute', left: box[0] * k, top: box[1] * k, width: box[2] * k, height: box[3] * k }} resizeMode="stretch" />;
      })}
    </View>
  );
}
