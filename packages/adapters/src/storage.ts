/**
 * Saved-data adapter: the phone's small key-value store behind one interface
 * (ARCHITECTURE-RULES 9.1: show the last known state first).
 * Version and last checked: expo-sqlite kv-store, 14 Dec 2026.
 */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  /** Keys that start with this prefix. */
  keys(prefix: string): Promise<string[]>;
}
