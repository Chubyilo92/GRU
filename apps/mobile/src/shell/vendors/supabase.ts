import { makeImageFromView } from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import 'react-native-url-polyfill/auto';
import { AppState, Linking, Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import type * as NotificationsModule from 'expo-notifications';
import type * as ExpoAudio from 'expo-audio';
import { createClient } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import * as Localization from 'expo-localization';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import Storage from 'expo-sqlite/kv-store';
import { createApiClient, type ApiClient } from '@grumani/api';
import { systemClock } from '@grumani/core';
import { createSupabaseIdentity, type IdentityAdapter, type SupabaseAuthLike } from '@grumani/adapters';
import type { DeviceServices, GameSound, NotifyService, NotifyStatus, VoiceService } from '../../shared/services';
import { isMovingLink, isStillLink, setStillMotion } from '../../shared/stillMotion';

import { oneAtATime } from './sqliteStore';
import { cutOff, readConnectionLink } from './testConnection';

/* eslint-disable @typescript-eslint/no-require-imports */
const SOUNDS: Record<GameSound, number> = {
  reward: require('../../../assets/sounds/reward-normal.wav'),
  perfect: require('../../../assets/sounds/reward-perfect.wav'),
  coin: require('../../../assets/sounds/coin.wav'),
  pop: require('../../../assets/sounds/pop.wav'),
  whoosh: require('../../../assets/sounds/whoosh.wav'),
  correct: require('../../../assets/sounds/correct.wav'),
  wrong: require('../../../assets/sounds/wrong.wav'),
  swish: require('../../../assets/sounds/swish.wav'),
  rim: require('../../../assets/sounds/rim.wav'),
  chomp: require('../../../assets/sounds/chomp.wav'),
  squeak: require('../../../assets/sounds/squeak.wav'),
  tick: require('../../../assets/sounds/tick.wav'),
  fanfare: require('../../../assets/sounds/fanfare.wav'),
  giggle: require('../../../assets/sounds/giggle.wav'),
};
/* eslint-enable @typescript-eslint/no-require-imports */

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

/** Every call this app makes, sign-in included, so the test phone's "no connection" is a real one. */
const connection: typeof fetch = (input, init) => (cutOff() ? Promise.reject(new TypeError('Network request failed')) : fetch(input, init));

const supabase = createClient(url || 'https://not-configured.invalid', publishableKey || 'not-configured', {
  auth: { storage: authStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: 'pkce' },
  global: { fetch: connection },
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
  fetch: (input, init) => connection(input as Parameters<typeof fetch>[0], init),
  // The person's own time zone decides their day (the daily 100 points) and their Grumani+ week (M5).
  headers: () => ({ apikey: publishableKey, 'x-timezone': device.timezone() }),
  getToken: () => identity.accessToken(),
});

/** Test builds only: when the running update was made, so Settings says which version a phone is really on. */
function updateStamp(): string {
  if (process.env.EXPO_PUBLIC_TEST_TOOLS !== 'true') return '';
  const made = Updates.createdAt;
  return made ? ` · ${made.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${made.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : '';
}

/**
 * Voice notes (M6a) with expo-audio 58: AAC in an .m4a, one voice, kept small (the server's storage refuses anything
 * over 3 MB). The module is loaded only when someone holds the microphone or plays a note, so a phone whose build has
 * no microphone (before the M6a build) simply does not record: `start` answers false and nothing else happens.
 */
function createVoice(): VoiceService {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const audio = () => require('expo-audio') as typeof ExpoAudio;
  /* eslint-enable @typescript-eslint/no-require-imports */
  let recorder: ExpoAudio.AudioRecorder | null = null;
  let startedAt = 0;
  const quiet = async () => {
    // Back to the game sounds' way: nothing plays over the silent switch, and the microphone is let go.
    await audio().setAudioModeAsync({ allowsRecording: false, playsInSilentMode: false }).catch(() => {});
  };
  return {
    async start() {
      try {
        const a = audio();
        const asked = await a.requestRecordingPermissionsAsync();
        if (!asked.granted) return false;
        await a.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        recorder = new a.AudioModule.AudioRecorder({ ...a.RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, sampleRate: 22050, bitRate: 32000 });
        await recorder.prepareToRecordAsync();
        recorder.record();
        startedAt = systemClock.now().getTime();
        return true;
      } catch {
        recorder = null;
        await quiet();
        return false;
      }
    },
    async stop() {
      const r = recorder;
      recorder = null;
      if (!r) return null;
      try {
        await r.stop();
        const seconds = (systemClock.now().getTime() - startedAt) / 1000;
        return r.uri ? { uri: r.uri, seconds } : null;
      } catch {
        return null;
      } finally {
        await quiet();
      }
    },
    async cancel() {
      const r = recorder;
      recorder = null;
      try {
        await r?.stop();
      } catch {
        // Nothing was being recorded.
      } finally {
        await quiet();
      }
    },
    async upload(uri, uploadUrl) {
      const file = await (await fetch(uri)).blob();
      const res = await connection(uploadUrl, { method: 'PUT', headers: { 'content-type': 'audio/mp4', 'x-upsert': 'false' }, body: file });
      if (!res.ok) throw new Error(`upload answered ${res.status}`);
    },
    play(url, on) {
      try {
        const a = audio();
        // A voice note is something the person asked to hear: it plays with the silent switch on too.
        void a.setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
        const player = a.createAudioPlayer({ uri: url }, { updateInterval: 250 });
        let over = false;
        const sub = player.addListener('playbackStatusUpdate', (s) => {
          if (over) return;
          if (s.didJustFinish) on({ seconds: s.currentTime, done: true });
          else on({ seconds: s.currentTime, done: false });
        });
        player.play();
        return () => {
          if (over) return;
          over = true;
          sub.remove();
          try {
            player.pause();
            player.remove();
          } catch {
            // Already gone.
          }
          void quiet();
        };
      } catch {
        on({ seconds: 0, done: true });
        return () => {};
      }
    },
  };
}

/**
 * Pushes (M6a) with expo-notifications 58 and Expo's push service. Android needs a channel before it will show the
 * permission box. Loaded only when used, so a phone without the module skips all of it.
 */
function createNotify(): NotifyService {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const lib = () => require('expo-notifications') as typeof NotificationsModule;
  /* eslint-enable @typescript-eslint/no-require-imports */
  const read = (s: { granted: boolean; canAskAgain: boolean; status: string }): NotifyStatus => (s.granted ? 'granted' : s.status === 'undetermined' && s.canAskAgain ? 'undetermined' : 'denied');
  const channel = async () => {
    if (Platform.OS !== 'android') return;
    const n = lib();
    await n.setNotificationChannelAsync('default', { name: 'Grumani', importance: n.AndroidImportance.HIGH, lightColor: '#B8E62E' });
  };
  return {
    async status() {
      try {
        return read(await lib().getPermissionsAsync());
      } catch {
        return 'granted'; // unknown: never nag about something that cannot be checked
      }
    },
    async ask() {
      try {
        await channel();
        const now = await lib().getPermissionsAsync();
        if (now.granted || !now.canAskAgain) return read(now);
        return read(await lib().requestPermissionsAsync());
      } catch {
        return 'granted';
      }
    },
    async token() {
      try {
        if (Platform.OS !== 'ios' && Platform.OS !== 'android') return null;
        const n = lib();
        if (!(await n.getPermissionsAsync()).granted) return null;
        await channel();
        const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
        if (!projectId) return null;
        const t = await n.getExpoPushTokenAsync({ projectId });
        return t.data ? { token: t.data, platform: Platform.OS } : null;
      } catch {
        return null;
      }
    },
    async openSettings() {
      await Linking.openSettings().catch(() => {});
    },
    onOpened(handler) {
      try {
        const n = lib();
        const tell = (r: NotificationsModule.NotificationResponse | null) => {
          const data = r?.notification.request.content.data as { kind?: unknown; groupId?: unknown } | undefined;
          if (data) handler({ kind: typeof data.kind === 'string' ? data.kind : undefined, groupId: typeof data.groupId === 'string' ? data.groupId : undefined });
        };
        // The push that opened the app, once.
        const first = n.getLastNotificationResponse();
        if (first) {
          n.clearLastNotificationResponse();
          tell(first);
        }
        const sub = n.addNotificationResponseReceivedListener(tell);
        return () => sub.remove();
      } catch {
        return () => {};
      }
    },
  };
}

export const device: DeviceServices = {
  notify: createNotify(),
  voice: createVoice(),
  timezone: () => Localization.getCalendars()[0]?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'Europe/London',
  async share(message) {
    try {
      await Share.share({ message });
    } catch {
      // The person closed the share sheet; nothing to do.
    }
  },
  // M6c: the Journey's share card. The card is drawn on screen by the app's own views; Skia takes its picture, the
  // picture is saved in the app's cache and handed to the phone's share sheet (expo-sharing, in the builds since 23 Dec).
  async shareView(view) {
    try {
      const picture = await makeImageFromView(view as never);
      if (!picture) return false;
      const file = new File(Paths.cache, 'grumani-journey.png');
      if (file.exists) file.delete();
      file.create();
      await file.write(picture.encodeToBytes());
      if (!(await Sharing.isAvailableAsync())) return false;
      await Sharing.shareAsync(file.uri, { mimeType: 'image/png', UTI: 'public.png' });
      return true;
    } catch {
      return false; // the person closed the share sheet, or the phone could not: nothing breaks
    }
  },
  appVersion: `${Constants.expoConfig?.version ?? '0.0.0'}${updateStamp()}`,
  async copy(text) {
    try {
      await Clipboard.setStringAsync(text);
    } catch {
      // Copying is a convenience; the link is also on screen.
    }
  },
  async openPage(link) {
    try {
      await WebBrowser.openBrowserAsync(link, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET });
    } catch {
      await Linking.openURL(link).catch(() => {});
    }
  },
  async openLink(link) {
    await Linking.openURL(link).catch(() => {});
  },
  buzz(strength) {
    const style = strength === 'heavy' ? Haptics.ImpactFeedbackStyle.Heavy : strength === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light;
    void Haptics.impactAsync(style).catch(() => {});
  },
  play(sound) {
    // Draft sounds from design/sounds/ (GRUMANI 4). expo-audio's default audio mode leaves "play in silent mode" off,
    // so the phone's silent switch mutes them (GRUMANI 9). Sound is decoration: any failure is ignored.
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { createAudioPlayer } = require('expo-audio') as typeof ExpoAudio;
      const source = SOUNDS[sound] ?? SOUNDS.reward;
      const player = createAudioPlayer(source);
      player.play();
      setTimeout(() => player.remove(), 4000);
    } catch {
      // No sound is never a broken screen.
    }
  },
  async askNotifications() {
    try {
      // Loaded only here, so a phone without the module (Expo Go) simply skips the box.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Notifications = require('expo-notifications') as typeof NotificationsModule;
      const current = await Notifications.getPermissionsAsync();
      if (current.status === 'undetermined') await Notifications.requestPermissionsAsync();
    } catch {
      // Fail open: no permission box is never a broken screen.
    }
  },
  onInviteLink(handler) {
    const read = (link: string | null | undefined) => {
      // Test builds only: the phone check's "still pictures" link (see shared/stillMotion.ts).
      if (link && process.env.EXPO_PUBLIC_TEST_TOOLS === 'true' && (isStillLink(link) || isMovingLink(link))) {
        setStillMotion(isStillLink(link));
        return;
      }
      if (link && readConnectionLink(link)) return;
      const code = link ? inviteCodeFromLink(link) : null;
      if (code) handler(code);
    };
    void Linking.getInitialURL().then(read).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url: link }) => read(link));
    return () => sub.remove();
  },
};

/** grumani.app/i/CODE (and grumani://i/CODE) to CODE. */
export function inviteCodeFromLink(link: string): string | null {
  const m = link.match(/^(?:https:\/\/(?:www\.)?grumani\.app|grumani:\/)\/i\/([A-Za-z0-9]{8})(?:[/?#]|$)/);
  return m ? m[1]!.toUpperCase() : null;
}
