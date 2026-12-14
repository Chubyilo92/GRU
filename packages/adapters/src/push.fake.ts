import type { PushAdapter } from './push';

export function createFakePush(token: string | null = null): PushAdapter {
  return {
    async getToken() {
      return token;
    },
  };
}
