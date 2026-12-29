import { Image, View } from 'react-native';
import { shopItem, starterOutfit, type BuiltLook, type Outfit, type ShopItem, type Worn } from '@grumani/config';
import type { CareView } from '@grumani/api';
import type { SamState } from '@grumani/avatar';
import { SamCanvas, SAM_ASPECT } from '@grumani/avatar/skia';
import { colour, radius } from '@grumani/ui';
import { roomArt } from './roomArt';
import { dressed } from './scene';
import { shopArt } from './shopArt';

/** The gold outline of Premium items (Grumani-shop.png). */
export const PREMIUM_GOLD = '#D4AF37';
/** The page behind him and behind an item's picture. */
export const STAGE = '#E9E9E9';

/** How much of him to show, in the drawing's own 420 x 640 frame: top and bottom. */
const VIEWS = { full: [18, 640], legs: [250, 640], head: [34, 270], bust: [34, 420] } as const;
export type SamPart = keyof typeof VIEWS;

/** Which part of him shows an item best (Grumani-shop-more.png: "hats, hair and accessories show his head, bigger"). */
export function partFor(item: ShopItem, base: CareView['base']): SamPart {
  if (item.slot === 'shoes') return 'legs';
  if (item.slot === 'hat') return 'head';
  if (item.slot === 'hair' || item.slot === 'hairColour') return base === 'f' ? 'bust' : 'head';
  if (item.slot === 'acc') return ['watch', 'backpack'].includes(item.id) ? 'full' : /chain|scarf/.test(item.id) ? 'bust' : 'head';
  return 'full';
}

/** Sam on his own, cut to the part that matters, filling a box of this size. */
export function SamStage({ state, part, width, height, testID }: { state: SamState; part: SamPart; width: number; height: number; testID?: string }) {
  const [top, bottom] = VIEWS[part];
  const h = (height * 640) / (bottom - top);
  const w = Math.min(width, h * SAM_ASPECT);
  return (
    <View testID={testID} style={{ width, height, alignItems: 'center', overflow: 'hidden' }}>
      <SamCanvas state={state} height={h} crop={{ x: (h * SAM_ASPECT - w) / 2, y: (h * top) / 640, width: w, height }} />
    </View>
  );
}

/** The outfit with one item put on: in its slot, or as an accessory (the oldest of two makes way). Tapping it again takes a hat or an accessory off. */
export function putOn(outfit: Outfit, w: Worn, canTakeOff = false): Outfit {
  const item = shopItem(w.item);
  if (!item || item.slot === 'room') return outfit;
  if (item.slot === 'acc') {
    const others = outfit.accs.filter((a) => a.item !== w.item);
    if (canTakeOff && outfit.accs.some((a) => a.item === w.item && a.colour === w.colour)) return { ...outfit, accs: others };
    return { ...outfit, accs: [...others.slice(-1), { item: w.item, colour: w.colour }] };
  }
  if (item.slot === 'hat' && canTakeOff && outfit.hat?.item === w.item && outfit.hat.colour === w.colour) return { ...outfit, hat: null };
  return { ...outfit, [item.slot]: { item: w.item, colour: w.colour } };
}

/** A room piece (or any item with a ready-made picture) on its own; nothing when it has no picture of its own. */
export function PiecePicture({ worn, size }: { worn: Worn; size: number }) {
  const item = shopItem(worn.item);
  const key = `${worn.item}-${worn.colour}`;
  const piece = item?.slot === 'room' ? roomArt[key] : undefined;
  if (piece) {
    const k = Math.min(size / piece.box[2], size / piece.box[3]) * (piece.box[2] >= 600 ? 1 : 0.86);
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Image source={piece.source} style={{ width: piece.box[2] * k, height: piece.box[3] * k }} resizeMode="stretch" />
      </View>
    );
  }
  if (shopArt[key]) return <Image source={shopArt[key]} style={{ width: size, height: size }} resizeMode="contain" />;
  return null;
}

/** An item on its own, as the grid shows it. */
export function ItemPicture({ worn, size, base, look }: { worn: Worn; size: number; base: CareView['base']; look: BuiltLook }) {
  const key = `${worn.item}-${worn.colour}`;
  const item = shopItem(worn.item);
  if ((item?.slot === 'room' && roomArt[key]) || shopArt[key]) return <PiecePicture worn={worn} size={size} />;
  // A hair colour (or no hair at all) is shown on his own head.
  const outfit = putOn({ ...starterOutfit(look), hat: null, accs: [] }, worn);
  return <SamStage part="head" width={size} height={size} state={{ ...dressed(base, look, outfit), day: 10, id: `h${key}` }} />;
}

/** The picture in its grey tile, with the gold outline and tag when it is Premium. */
export function ItemTile({ worn, size, base, look, premium, tag, selected, faded }: { worn: Worn; size: number; base: CareView['base']; look: BuiltLook; premium?: boolean; tag?: React.ReactNode; selected?: boolean; faded?: boolean }) {
  const edge = selected ? colour.black : premium ? PREMIUM_GOLD : 'transparent';
  return (
    <View style={{ width: size, height: size, borderRadius: radius.md, borderWidth: 2, borderColor: edge, backgroundColor: colour.grey.chip, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', opacity: faded ? 0.35 : 1 }}>
      <ItemPicture worn={worn} size={size - 12} base={base} look={look} />
      {tag}
    </View>
  );
}
