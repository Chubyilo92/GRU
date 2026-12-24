import type { ImageURISource } from 'react-native';
import pictures from './shopPictures.json';

/**
 * Each item on its own, by "<item id>-<colour number>" (made by npm run shop-pictures -w @grumani/avatar). The pictures
 * are in one file, not hundreds: an over-the-air update may hold at most 1000 pictures.
 */
export const shopArt: Record<string, ImageURISource | undefined> = Object.fromEntries(
  Object.entries(pictures as Record<string, string>).map(([name, webp]) => [name, { uri: `data:image/webp;base64,${webp}` }]),
);
