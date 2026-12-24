import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { shopItems } from '@grumani/config';
import { shopArt } from './shopArt';

const files = (dir: string): number => readdirSync(dir, { withFileTypes: true }).reduce((n, f) => n + (f.isDirectory() ? files(join(dir, f.name)) : 1), 0);

describe('an over-the-air update', () => {
  it('stays well under the 1000 files Expo allows (fonts and flat pictures of Sam come on top)', () => {
    expect(files(join(__dirname, '..', '..', 'assets'))).toBeLessThan(800);
  });
  it('still has a picture of every colour of every item of clothing', () => {
    const missing = shopItems.filter((i) => i.slot !== 'room' && i.slot !== 'hairColour' && i.name !== 'Bald').flatMap((i) => i.colours.map((_, c) => `${i.id}-${c}`)).filter((k) => !shopArt[k]?.uri?.startsWith('data:image/webp;base64,UklGR'));
    expect(missing).toEqual([]);
  });
});
