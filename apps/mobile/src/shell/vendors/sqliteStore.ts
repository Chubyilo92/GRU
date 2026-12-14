import Storage from 'expo-sqlite/kv-store';
import type { KeyValueStore } from '@grumani/adapters';

/**
 * The phone's saved-data store (expo-sqlite key-value store, available in Expo Go and every build).
 * Version and last checked: expo-sqlite 58, 14 Dec 2026.
 */
export const sqliteStore: KeyValueStore = {
  getItem: (key) => Storage.getItemAsync(key),
  setItem: (key, value) => Storage.setItemAsync(key, value),
  removeItem: async (key) => {
    await Storage.removeItemAsync(key);
  },
  keys: async (prefix) => (await Storage.getAllKeysAsync()).filter((k) => k.startsWith(prefix)),
};

const CRASH_HISTORY_KEY = 'crash:history';

/** Written synchronously, because a fatal crash does not wait for an async write. Never cleared with the screen data. */
export const crashHistoryStorage = {
  read(): number[] {
    try {
      const raw = Storage.getItemSync(CRASH_HISTORY_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
    } catch {
      return [];
    }
  },
  write(history: number[]) {
    try {
      Storage.setItemSync(CRASH_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // best effort
    }
  },
};

/** Sync storage for the PostHog client, so its anonymous id and queue survive restarts. */
export const posthogStorage = {
  getItem: (key: string) => Storage.getItemSync(`posthog:${key}`),
  setItem: (key: string, value: string) => {
    Storage.setItemSync(`posthog:${key}`, value);
  },
};
