import { View } from 'react-native';
import { drawBase, lookFromPicks, PLAIN_LOOK, type BuildBase, type BuiltLook, type CardId } from '@grumani/config';
import type { SamState } from '@grumani/avatar';
import { SamCanvas, SAM_ASPECT } from '@grumani/avatar/skia';
import { colour } from '@grumani/ui';

/** The drawing state for a finished or partial look on a day (Neither is drawn on the Boy body for now). */
export function stateOf(look: BuiltLook, day: number, id = 's'): SamState {
  return {
    base: drawBase(look.base),
    day,
    id,
    look: { style: look.style, hcol: look.hcol, tone: look.tone, ecol: look.ecol, top: look.top, bottom: look.bottom, shoes: look.shoes, ey: look.ey, br: look.br, no: look.no, mo: look.mo },
    wearing: { hat: look.hat, accs: look.acc === 'None' ? [] : [look.acc] },
  };
}

/** The plain body (white tee, grey joggers, white trainers) with only this person's own choices on it. */
export function plainWith(base: BuildBase | null, picks: Partial<Record<CardId, string>>): BuiltLook {
  const b = base ?? 'm';
  return lookFromPicks(b, picks, { ...PLAIN_LOOK[drawBase(b)], base: b });
}

/** Where each card is seen best, in the 420 x 640 frame Sam is drawn in (day 10). */
type Region = { x: number; y: number; w: number; h: number };
export const REGIONS: Record<'head' | 'eyes' | 'lower' | 'top' | 'bottoms' | 'shoes' | 'body', Region> = {
  head: { x: 105, y: 45, w: 210, h: 230 },
  eyes: { x: 140, y: 135, w: 140, h: 100 },
  lower: { x: 150, y: 170, w: 120, h: 86 },
  top: { x: 110, y: 250, w: 200, h: 180 },
  bottoms: { x: 130, y: 390, w: 160, h: 220 },
  shoes: { x: 120, y: 560, w: 180, h: 80 },
  body: { x: 0, y: 0, w: 420, h: 640 },
};
export function regionOf(card: CardId): Region {
  switch (card) {
    case 'eyes':
    case 'eyeColour':
    case 'brows':
      return REGIONS.eyes;
    case 'nose':
    case 'mouth':
      return REGIONS.lower;
    case 'top':
      return REGIONS.top;
    case 'bottoms':
      return REGIONS.bottoms;
    case 'shoes':
      return REGIONS.shoes;
    default:
      return REGIONS.head;
  }
}

/** Sam cut to one region, filling a box (the option grid's thumbnails and the face preview). */
export function SamCrop({ state, region, width, height, testID }: { state: SamState; region: Region; width: number; height: number; testID?: string }) {
  const scale = Math.max(width / region.w, height / region.h);
  const canvasHeight = 640 * scale;
  const left = -(region.x * scale) + (width - region.w * scale) / 2;
  const top = -(region.y * scale) + (height - region.h * scale) / 2;
  return (
    <View testID={testID} style={{ width, height, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left, top, width: canvasHeight * SAM_ASPECT, height: canvasHeight }}>
        <SamCanvas state={state} height={canvasHeight} />
      </View>
    </View>
  );
}

/** "Revealed at birth": a dark silhouette of him on the lime panel; nobody sees him before the reveal. */
export function Silhouette({ base, height, testID }: { base: BuildBase | null; height: number; testID?: string }) {
  return <SamCanvas testID={testID} state={stateOf(plainWith(base, {}), 10, 'sil')} height={height} silhouette={colour.black} />;
}
