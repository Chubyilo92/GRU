/**
 * Identity adapter (Supabase Auth). Version and last checked: @supabase/supabase-js 2.120, 15 Dec 2026.
 * The invisible account is an anonymous Supabase user made on first open; the optional backup links an Apple or
 * Google identity to that same user (no passwords anywhere). Vendor SDKs are handed in by
 * apps/mobile/src/shell/vendors; this file never imports them.
 */
export type BackupProvider = 'apple' | 'google';

export interface BackupResult {
  status: 'linked' | 'cancelled' | 'already_used' | 'failed';
  /** Sign in with Apple on iPhone: the one-time code the server swaps for a revocable token. */
  appleAuthorizationCode?: string;
  /** Sign in with Apple through the web flow: the provider refresh token. */
  appleRefreshToken?: string;
}

export interface IdentityAdapter {
  /** Makes sure this phone has an account (anonymous on first open). Returns the user id, or null when offline. */
  start(): Promise<string | null>;
  /** A fresh access token for the API, or null when signed out. */
  accessToken(): Promise<string | null>;
  /** Links Apple or Google to the current account (the backup). */
  backUp(provider: BackupProvider): Promise<BackupResult>;
  /** Signs in to an existing backup on this phone; the current account is then replaced by it. */
  signInToBackup(provider: BackupProvider): Promise<'ok' | 'cancelled' | 'failed'>;
  /** Forgets the account on this phone (after deletion). */
  signOut(): Promise<void>;
  /** Which backup this platform offers first: Apple on iPhone, Google on Android (DECISIONS 14 Dec). */
  platformBackup: BackupProvider;
}

/** The small part of supabase.auth this adapter uses (so a fake can stand in). */
export interface SupabaseAuthLike {
  getSession(): Promise<{ data: { session: { access_token: string; user: { id: string }; provider_refresh_token?: string | null } | null }; error?: { name?: string } | null }>;
  signInAnonymously(): Promise<{ data: { user: { id: string } | null }; error: unknown }>;
  linkIdentity(args: Record<string, unknown>): Promise<{ data: { url?: string | null } | null; error: { message?: string; code?: string } | null }>;
  signInWithIdToken(args: { provider: string; token: string; nonce?: string }): Promise<{ error: unknown }>;
  signInWithOAuth(args: Record<string, unknown>): Promise<{ data: { url?: string | null } | null; error: unknown }>;
  exchangeCodeForSession(code: string): Promise<{ data: { session: { provider_refresh_token?: string | null } | null } | null; error: { message?: string; code?: string } | null }>;
  signOut(): Promise<unknown>;
}

export interface NativeApple {
  signIn(hashedNonce: string): Promise<{ identityToken: string; authorizationCode: string | null } | 'cancelled'>;
}

export interface IdentityDeps {
  auth: SupabaseAuthLike;
  platform: 'ios' | 'android' | 'web';
  /** Native Sign in with Apple (iPhone only). */
  apple: NativeApple | null;
  /** Opens the provider's own sign-in page and returns the URL it came back to, or null if closed. */
  openAuthSession(url: string, redirectTo: string): Promise<string | null>;
  redirectTo: string;
  randomString(): string;
  sha256(text: string): Promise<string>;
}

function codeFrom(url: string): string | null {
  const match = /[?&#]code=([^&#]+)/.exec(url);
  return match ? decodeURIComponent(match[1]!) : null;
}

function alreadyUsed(error: { message?: string; code?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === 'identity_already_exists' || /already (been )?linked|already exists|identity_already_exists/i.test(`${error.message ?? ''} ${error.code ?? ''}`);
}

export function createSupabaseIdentity(deps: IdentityDeps): IdentityAdapter {
  const { auth } = deps;

  async function webFlow(provider: BackupProvider, mode: 'link' | 'signin'): Promise<{ status: 'ok' | 'cancelled' | 'already_used' | 'failed'; refreshToken?: string }> {
    const options = { redirectTo: deps.redirectTo, skipBrowserRedirect: true };
    const start = mode === 'link' ? await auth.linkIdentity({ provider, options }) : await auth.signInWithOAuth({ provider, options });
    if (start.error || !start.data?.url) return { status: alreadyUsed(start.error as never) ? 'already_used' : 'failed' };
    const back = await deps.openAuthSession(start.data.url, deps.redirectTo);
    if (!back) return { status: 'cancelled' };
    if (/error=/.test(back)) return { status: /already|identity_already_exists/i.test(back) ? 'already_used' : 'failed' };
    const code = codeFrom(back);
    if (!code) return { status: 'failed' };
    const exchanged = await auth.exchangeCodeForSession(code);
    if (exchanged.error) return { status: alreadyUsed(exchanged.error) ? 'already_used' : 'failed' };
    return { status: 'ok', refreshToken: exchanged.data?.session?.provider_refresh_token ?? undefined };
  }

  return {
    platformBackup: deps.platform === 'ios' ? 'apple' : 'google',

    async start() {
      try {
        const { data, error } = await auth.getSession();
        if (data.session) return data.session.user.id;
        // This phone has an account whose sign-in could not be renewed just now (no connection): never a new, empty one.
        if (error?.name === 'AuthRetryableFetchError') return null;
        const res = await auth.signInAnonymously();
        return res.error ? null : (res.data.user?.id ?? null);
      } catch {
        return null;
      }
    },

    async accessToken() {
      try {
        const { data } = await auth.getSession();
        return data.session?.access_token ?? null;
      } catch {
        return null;
      }
    },

    async backUp(provider) {
      try {
        if (provider === 'apple' && deps.apple) {
          const nonce = deps.randomString();
          const result = await deps.apple.signIn(await deps.sha256(nonce));
          if (result === 'cancelled') return { status: 'cancelled' };
          const linked = await auth.linkIdentity({ provider: 'apple', token: result.identityToken, nonce });
          if (linked.error) return { status: alreadyUsed(linked.error) ? 'already_used' : 'failed' };
          return { status: 'linked', appleAuthorizationCode: result.authorizationCode ?? undefined };
        }
        const flow = await webFlow(provider, 'link');
        if (flow.status !== 'ok') return { status: flow.status };
        return { status: 'linked', appleRefreshToken: provider === 'apple' ? flow.refreshToken : undefined };
      } catch {
        return { status: 'failed' };
      }
    },

    async signInToBackup(provider) {
      try {
        if (provider === 'apple' && deps.apple) {
          const nonce = deps.randomString();
          const result = await deps.apple.signIn(await deps.sha256(nonce));
          if (result === 'cancelled') return 'cancelled';
          const res = await auth.signInWithIdToken({ provider: 'apple', token: result.identityToken, nonce });
          return res.error ? 'failed' : 'ok';
        }
        const flow = await webFlow(provider, 'signin');
        return flow.status === 'ok' ? 'ok' : flow.status === 'cancelled' ? 'cancelled' : 'failed';
      } catch {
        return 'failed';
      }
    },

    async signOut() {
      try {
        await auth.signOut();
      } catch {
        // The account is already gone on the server; nothing to do here.
      }
    },
  };
}
