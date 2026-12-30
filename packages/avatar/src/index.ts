/**
 * packages/avatar: the part catalogue and the drawing engine, a TypeScript port of design/renderer/.
 * M1a: both bases, days 0 to 30 (neglect and glow-up), checked against design/golden/ pixel by pixel.
 * M1b: every top, bottom, shoe, hat and accessory (premium included), item colours, the clash rule,
 * the one drawing API renderSam(state), and the web layers and bundled fallback pictures (see scripts/).
 */
export { renderSam, resolveWearing, UnknownItem, dayParams, clampDay, GOLDEN_LOOKS, FIRST_DAY, LAST_DAY, LAST_OLD_ENGINE_DAY, OLD_VIEWBOX, PARTS_VIEWBOX } from './sam';
export type { Base, SamLook, SamState, Wearing, DayParams, Mood, DanceArms } from './sam';
export { DANCE_MOVES, BEAT_MS, ARM_FRAME_MS, danceArms, danceBody, danceMood, danceMs, dancePictures, danceSignMs, type DanceMove, type DanceBody } from './dance';
export { PARTS_POSE } from './sam';
export { POSE_NAMES, type PoseName } from './engine/poses';
export { OUTFIT_POSES } from './engine/outfit';
export { MOODS } from './engine/extras';
export {
  TONES, HAIR_COLS, EYE_COLS, EYES, BROWS, NOSES, MOUTHS, MALE_HAIR, FEMALE_HAIR,
  TOPS, BOTTOMS, SHOES, HATS, ACCS, PREMIUM_TOPS, PREMIUM_BOTTOMS, PREMIUM_SHOES, PREMIUM_HATS, PREMIUM_ACCS, PREMIUM_FROM_OUTFIT, PREMIUM_ITEMS,
  RECOVERY, RECOVERY_LABELS, RECOVERY_KG,
} from './engine/data';
export { NotPortedYet, CLASH, clashes } from './engine/outfit';
export { PALETTE, METALS } from './engine/colours';
export { toSkiaSvg } from './skiaSvg';
export { flySvg, smellSvg, sparkleSvg, heartSvg, coinSvg, confettiSvg, foodSvg, FOODS, rubbishSvg, RUBBISH, binSvg, spongeSvg, dirtSvg, sudsSvg } from './art';
