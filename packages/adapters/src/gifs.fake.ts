import type { GifResult, GifsAdapter } from './gifs';

export function createFakeGifs(results: GifResult[] = []): GifsAdapter {
  return {
    async search() {
      return results;
    },
  };
}
