/**
 * packages/avatar: the part catalogue and the drawing engine, a TypeScript port of design/renderer/.
 * M1a: both bases, days 0 to 30 (neglect and glow-up), checked against design/golden/ pixel by pixel.
 * M1b adds hats, accessories, premium items, colours and the web layer images.
 */
export { renderSamSvg, dayParams, clampDay, GOLDEN_LOOKS, FIRST_DAY, LAST_DAY, LAST_OLD_ENGINE_DAY, OLD_VIEWBOX, PARTS_VIEWBOX } from './sam';
export type { Base, SamLook, DayParams, RenderOptions } from './sam';
export { TONES, HAIR_COLS, EYE_COLS, EYES, BROWS, NOSES, MOUTHS, MALE_HAIR, FEMALE_HAIR, TOPS, BOTTOMS, SHOES, RECOVERY, RECOVERY_LABELS, RECOVERY_KG } from './engine/data';
export { NotPortedYet } from './engine/outfit';
export { toSkiaSvg } from './skiaSvg';
