import 'react-native-url-polyfill/auto';
import { AppState, Platform, Share } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import * as Localization from 'expo-localization';
import Constants from 'expo-constants';
import Storage from 'expo-sqlite/kv-store';
import { createApiClient, type ApiClient } from '@grumani/api';
import { createSupabaseIdentity, type IdentityAdapter, type SupabaseAuthLike } from '@grumani/adapters';
import type { DeviceServices } from '../../shared/services';
import { oneAtATime } from './sqliteStore';

/**
 * Wires the real Supabase client, Sign in with Apple and the system sign-in page into the identity adapter and the
 * /v1 client (the only place these SDKs are imported; ARCHITECTURE-RULES 1). Version and last checked:
 * @supabase/supabase-js 2.120.1, expo-apple-authentication 58, expo-web-browser 58, 15 Dec 2026.
 * EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY (the public publishable key) come from eas.json.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
const REDIRECT = 'grumani://auth-callback';

/** The sign-in is kept under "auth:" so the crash-loop guard (which clears "screen:") never touches it. */
const authStorage = {
  getItem: (key: string) => Storage.getItemAsync(`auth:${key}`),
  setItem: (key: string, value: string) => oneAtATime(() => Storage.setItemAsync(`auth:${key}`, value)),
  removeItem: (key: string) =>
    oneAtATime(async () => {
      await Storage.removeItemAsync(`auth:${key}`);
    }),
};

const supabase = createClient(url || 'https://not-configured.invalid', publishableKey || 'not-configured', {
  auth: { storage: authStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: 'pkce' },
});

// Supabase's advice for React Native: refresh tokens only while the app is in front.
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

const nativeApple = Platform.OS === 'ios'
  ? {
      async signIn(hashedNonce: string) {
        try {
          const credential = await AppleAuthentication.signInAsync({ requestedScopes: [], nonce: hashedNonce });
          if (!credential.identityToken) return 'cancelled' as const;
          return { identityToken: credential.identityToken, authorizationCode: credential.authorizationCode ?? null };
        } catch (e) {
          if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return 'cancelled' as const;
          throw e;
        }
      },
    }
  : null;

export const identity: IdentityAdapter = createSupabaseIdentity({
  auth: supabase.auth as unknown as SupabaseAuthLike,
  platform: Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web',
  apple: nativeApple,
  redirectTo: REDIRECT,
  async openAuthSession(authUrl, redirectTo) {
    const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectTo);
    return result.type === 'success' ? result.url : null;
  },
  randomString: () => Crypto.randomUUID(),
  sha256: (text) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text),
});

export const api: ApiClient = createApiClient({
  baseUrl: `${url}/functions/v1/api`,
  fetch: (input, init) => fetch(input, init),
  headers: { apikey: publishableKey },
  getToken: () => identity.accessToken(),
});

export const device: DeviceServices = {
  timezone: () => Localization.getCalendars()[0]?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'Europe/London',
  async share(message) {
    try {
      await Share.share({ message });
    } catch {
      // The person closed the share sheet; nothing to do.
    }
  },
  appVersion: Constants.expoConfig?.version ?? '0.0.0',
};
