import type { BackupProvider, BackupResult, IdentityAdapter } from './identity';

/** A phone that already has its invisible account; tests choose what a backup or sign-in returns. */
export function createFakeIdentity(options: { userId?: string; platformBackup?: BackupProvider; backUp?: BackupResult; signIn?: 'ok' | 'cancelled' | 'failed' } = {}) {
  let userId: string | null = options.userId ?? 'user-1';
  const calls: string[] = [];
  const adapter: IdentityAdapter & { calls: string[]; setUser(id: string | null): void } = {
    calls,
    platformBackup: options.platformBackup ?? 'apple',
    setUser(id) {
      userId = id;
    },
    async start() {
      calls.push('start');
      return userId;
    },
    async accessToken() {
      return userId ? `token:${userId}` : null;
    },
    async backUp(provider) {
      calls.push(`backUp:${provider}`);
      return options.backUp ?? { status: 'linked' };
    },
    async signInToBackup(provider) {
      calls.push(`signIn:${provider}`);
      return options.signIn ?? 'ok';
    },
    async signOut() {
      calls.push('signOut');
      userId = null;
    },
  };
  return adapter;
}
