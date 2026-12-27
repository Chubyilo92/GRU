import { describe, expect, it } from 'vitest';
import { createAgeSignalsAdapter } from './ageSignals';
import { createSupabaseIdentity, type SupabaseAuthLike } from './identity';

function fakeAuth(over: Partial<SupabaseAuthLike> = {}) {
  const log: string[] = [];
  let session: { access_token: string; user: { id: string } } | null = null;
  const auth: SupabaseAuthLike = {
    async getSession() {
      return { data: { session } };
    },
    async signInAnonymously() {
      log.push('anon');
      session = { access_token: 't1', user: { id: 'u1' } };
      return { data: { user: { id: 'u1' } }, error: null };
    },
    async linkIdentity(args) {
      log.push(`link:${String(args.provider)}:${args.token ? 'token' : 'web'}`);
      return { data: { url: 'https://provider/auth' }, error: null };
    },
    async signInWithIdToken(args) {
      log.push(`idtoken:${args.provider}`);
      return { error: null };
    },
    async signInWithOAuth() {
      log.push('oauth');
      return { data: { url: 'https://provider/auth' }, error: null };
    },
    async exchangeCodeForSession(code) {
      log.push(`exchange:${code}`);
      return { data: { session: { provider_refresh_token: 'apple-refresh' } }, error: null };
    },
    async signOut() {
      log.push('signout');
    },
    ...over,
  };
  return { auth, log };
}

const base = {
  redirectTo: 'grumani://auth-callback',
  randomString: () => 'nonce',
  sha256: async (t: string) => `sha(${t})`,
};

describe('identity: invisible account and optional backup', () => {
  it('makes an anonymous account once, then reuses it', async () => {
    const { auth, log } = fakeAuth();
    const id = createSupabaseIdentity({ ...base, auth, platform: 'ios', apple: null, openAuthSession: async () => null });
    expect(await id.start()).toBe('u1');
    expect(await id.start()).toBe('u1');
    expect(log.filter((l) => l === 'anon')).toHaveLength(1);
    expect(await id.accessToken()).toBe('t1');
  });

  it('iPhone backs up with native Apple and hands the one-time code to the server', async () => {
    const { auth, log } = fakeAuth();
    const id = createSupabaseIdentity({
      ...base,
      auth,
      platform: 'ios',
      apple: { signIn: async (hashed) => (hashed === 'sha(nonce)' ? { identityToken: 'idt', authorizationCode: 'code' } : 'cancelled') },
      openAuthSession: async () => null,
    });
    expect(id.platformBackup).toBe('apple');
    expect(await id.backUp('apple')).toEqual({ status: 'linked', appleAuthorizationCode: 'code' });
    expect(log).toContain('link:apple:token');
  });

  it('Android backs up with Google through Google\'s own page', async () => {
    const { auth, log } = fakeAuth();
    const id = createSupabaseIdentity({ ...base, auth, platform: 'android', apple: null, openAuthSession: async () => 'grumani://auth-callback?code=abc' });
    expect(id.platformBackup).toBe('google');
    expect(await id.backUp('google')).toEqual({ status: 'linked', appleRefreshToken: undefined });
    expect(log).toEqual(['link:google:web', 'exchange:abc']);
  });

  it('Apple on Android goes through the web and keeps the refresh token for revoking', async () => {
    const { auth } = fakeAuth();
    const id = createSupabaseIdentity({ ...base, auth, platform: 'android', apple: null, openAuthSession: async () => 'grumani://auth-callback?code=abc' });
    expect(await id.backUp('apple')).toEqual({ status: 'linked', appleRefreshToken: 'apple-refresh' });
  });

  it('closing the sign-in page is "cancelled"; an identity on another account is "already_used"', async () => {
    const closed = createSupabaseIdentity({ ...base, auth: fakeAuth().auth, platform: 'android', apple: null, openAuthSession: async () => null });
    expect((await closed.backUp('google')).status).toBe('cancelled');
    const taken = createSupabaseIdentity({
      ...base,
      auth: fakeAuth({ linkIdentity: async () => ({ data: null, error: { code: 'identity_already_exists', message: 'Identity is already linked to another user' } }) }).auth,
      platform: 'ios',
      apple: { signIn: async () => ({ identityToken: 'x', authorizationCode: null }) },
      openAuthSession: async () => null,
    });
    expect((await taken.backUp('apple')).status).toBe('already_used');
  });

  it('signs in to a backup with Apple on iPhone and Google through the web', async () => {
    const { auth, log } = fakeAuth();
    const ios = createSupabaseIdentity({ ...base, auth, platform: 'ios', apple: { signIn: async () => ({ identityToken: 'x', authorizationCode: null }) }, openAuthSession: async () => 'grumani://auth-callback?code=z' });
    expect(await ios.signInToBackup('apple')).toBe('ok');
    expect(await ios.signInToBackup('google')).toBe('ok');
    expect(log).toEqual(['idtoken:apple', 'oauth', 'exchange:z']);
  });

  it('no connection while the sign-in is renewed: never a new, empty account in place of the person\'s own (27 Dec)', async () => {
    const { auth, log } = fakeAuth({ getSession: async () => ({ data: { session: null }, error: { name: 'AuthRetryableFetchError' } }) });
    const id = createSupabaseIdentity({ ...base, auth, platform: 'ios', apple: null, openAuthSession: async () => null });
    expect(await id.start()).toBeNull();
    expect(log).toEqual([]);
  });

  it('never throws: a broken auth library just reads as offline or failed', async () => {
    const broken = fakeAuth({
      getSession: async () => {
        throw new Error('boom');
      },
    }).auth;
    const id = createSupabaseIdentity({ ...base, auth: broken, platform: 'ios', apple: null, openAuthSession: async () => null });
    expect(await id.start()).toBeNull();
    expect(await id.accessToken()).toBeNull();
  });
});

describe('age signals', () => {
  it('iPhone asks only where Apple says a law applies', async () => {
    const asked: number[] = [];
    const lib = {
      isEligibleForAgeFeaturesAsync: async () => false,
      requestAgeRangeAsync: async (o: { threshold1: number }) => {
        asked.push(o.threshold1);
        return { lowerBound: 13, upperBound: 15 };
      },
    };
    expect(await createAgeSignalsAdapter(lib, 'ios', 13).check()).toBeNull();
    expect(asked).toEqual([]);
    expect(await createAgeSignalsAdapter({ ...lib, isEligibleForAgeFeaturesAsync: async () => true }, 'ios', 13).check()).toEqual({ lowerBound: 13, upperBound: 15 });
  });

  it('Android reads the range only when shared, and fails open', async () => {
    const shared = { requestAgeSignalsAccessAsync: async () => 'SHARED' as const, requestAgeRangeAsync: async () => ({ lowerBound: 0, upperBound: 12 }) };
    expect(await createAgeSignalsAdapter(shared, 'android', 13).check()).toEqual({ lowerBound: 0, upperBound: 12 });
    expect(await createAgeSignalsAdapter({ ...shared, requestAgeSignalsAccessAsync: async () => 'NOT_SHARED' as const }, 'android', 13).check()).toBeNull();
    const broken = { requestAgeSignalsAccessAsync: async () => { throw new Error('play down'); }, requestAgeRangeAsync: shared.requestAgeRangeAsync };
    expect(await createAgeSignalsAdapter(broken, 'android', 13).check()).toBeNull();
    expect(await createAgeSignalsAdapter(null, 'ios', 13).check()).toBeNull();
  });

  it('asks a parent about a significant change only where the law needs it', async () => {
    const shown: string[] = [];
    const lib = {
      requestAgeRangeAsync: async () => ({ lowerBound: null, upperBound: null }),
      getRequiredRegulatoryFeaturesAsync: async () => ['significantAppChangeRequiresParentalConsent'],
      showSignificantUpdateAcknowledgmentAsync: async (d: string) => void shown.push(d),
    };
    await createAgeSignalsAdapter(lib, 'ios', 13).significantChange('Chat added');
    await createAgeSignalsAdapter({ ...lib, getRequiredRegulatoryFeaturesAsync: async () => [] }, 'ios', 13).significantChange('x');
    expect(shown).toEqual(['Chat added']);
  });
});
