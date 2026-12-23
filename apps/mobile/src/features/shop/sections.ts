import { messages, SHOP_SECTIONS } from '@grumani/config';

/** The category chips: Tops, Bottoms, Shoes, Hats, Accessories, Hair and (in the Shop only) Room. */
export const sectionChips = (room: boolean) => SHOP_SECTIONS.filter((s) => room || s !== 'room').map((s) => ({ key: s, label: messages.shop.sections[s] }));
