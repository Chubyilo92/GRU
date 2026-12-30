import { createContext, useContext, type ReactNode } from 'react';
import type { AgeSignalsAdapter, AnalyticsAdapter, CrashAdapter, IdentityAdapter, KeyValueStore, PurchasesAdapter } from '@grumani/adapters';
import type { ApiClient } from '@grumani/api';

/** Small things a screen needs from the phone itself (kept here so tests can fake them). */
/** The game sounds in apps/mobile/assets/sounds (two drafts from design/sounds, the rest made by scripts/make-sounds.py). */
export type GameSound = 'reward' | 'perfect' | 'coin' | 'pop' | 'whoosh' | 'correct' | 'wrong' | 'swish' | 'rim' | 'chomp' | 'squeak' | 'tick' | 'fanfare' | 'giggle';

/** Pushes on this phone (M6a; expo-notifications behind it). Every failure ends quietly: no push is never a broken screen. */
export type NotifyStatus = 'granted' | 'denied' | 'undetermined';
export interface PushOpened {
  kind?: string;
  groupId?: string;
}
export interface NotifyService {
  status(): Promise<NotifyStatus>;
  /** The phone's own permission box (only the first time); the answer. */
  ask(): Promise<NotifyStatus>;
  /** Where to reach this phone, once allowed. Null when there is none (refused, an emulator, no connection). */
  token(): Promise<{ token: string; platform: 'ios' | 'android' } | null>;
  /** The phone's settings page for this app. */
  openSettings(): Promise<void>;
  /** A push was tapped, also the one that opened the app. Returns a stop function. */
  onOpened(handler: (push: PushOpened) => void): () => void;
}

/** Recording and playing a voice note. Every failure ends quietly: sound is never a broken screen. */
export interface VoiceService {
  /** Starts recording. The phone asks for the microphone the first time. False when it was refused or cannot record. */
  start(): Promise<boolean>;
  /** Stops and hands over the recording, or null when there is none. */
  stop(): Promise<{ uri: string; seconds: number } | null>;
  /** Stops and throws the recording away. */
  cancel(): Promise<void>;
  /** Puts the recording at the one-time address the server gave. Throws when it did not arrive. */
  upload(uri: string, uploadUrl: string): Promise<void>;
  /** Plays a voice note; `on` hears where it is (seconds) and when it ends. Returns the way to stop it. */
  play(url: string, on: (at: { seconds: number; done: boolean }) => void): () => void;
}

export interface DeviceServices {
  /** The phone's time zone, for example "Europe/London". */
  timezone(): string;
  /** Opens the phone's share sheet. */
  share(message: string): Promise<void>;
  /** The app version shown in Settings. */
  appVersion: string;
  /** M3: copy text (the invite link). */
  copy?(text: string): Promise<void>;
  /** M3: a light, medium or strong buzz (the promise ring). */
  buzz?(strength: 'light' | 'medium' | 'heavy'): void;
  /** M4b: a short reward sound (design/sounds/), following the phone's silent switch (GRUMANI 9). */
  play?(sound: GameSound): void;
  /** M3: the phone's own notification permission box (live board, first arrival). */
  askNotifications?(): Promise<void>;
  /** M6c: takes a picture of a view on screen (the Journey's share card) and opens the phone's share sheet with it. False when it could not. */
  shareView?(view: unknown): Promise<boolean>;
  /** M5: a web page (Terms, Privacy Policy) as a sheet over the app, closed top right. */
  openPage?(url: string): Promise<void>;
  /** M5: leaves the app for a page of the phone's own store (Manage Grumani+). */
  openLink?(url: string): Promise<void>;
  /** M6a: pushes. Missing where the phone has none (old tests, Expo Go): nothing is asked or shown. */
  notify?: NotifyService;
  /** M6a: voice notes in the chat (expo-audio behind it). Missing on a phone that cannot record: the microphone button is not shown. */
  voice?: VoiceService;
  /** M3: an incoming grumani.app/i/CODE link: the code, now and every time one arrives. Returns a stop function. */
  onInviteLink?(handler: (code: string) => void): () => void;
}

/**
 * What every screen may use: adapters only, never a vendor SDK (ARCHITECTURE-RULES 1 and 3).
 * The shell fills this with the real adapters; tests fill it with fakes.
 */
export interface Services {
  analytics: AnalyticsAdapter;
  crash: CrashAdapter;
  store: KeyValueStore;
  /** M2: the typed /v1 client (signed in as this phone's account). Optional so older tests keep working. */
  api?: ApiClient;
  identity?: IdentityAdapter;
  ageSignals?: AgeSignalsAdapter;
  device?: DeviceServices;
  /** M5: the App Store and Google Play through RevenueCat. */
  purchases?: PurchasesAdapter;
}

const ServicesContext = createContext<Services | null>(null);

export function ServicesProvider({ services, children }: { services: Services; children: ReactNode }) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices: no ServicesProvider above this screen');
  return services;
}

/** For M2 screens: the services they cannot work without. Throws (caught by the screen's error boundary) if missing. */
export function useAppServices(): Required<Pick<Services, 'api' | 'identity' | 'device'>> & Services {
  const services = useServices();
  if (!services.api || !services.identity || !services.device) throw new Error('useAppServices: api, identity and device services are required');
  return services as Required<Pick<Services, 'api' | 'identity' | 'device'>> & Services;
}
