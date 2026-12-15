/**
 * Push adapter (Expo push service; FCM credentials for Android). Version and last checked: Expo notifications docs, 14 Dec 2026.
 */
export interface PushAdapter {
  /** Asks permission when needed and returns the Expo push token, or null when not allowed. */
  getToken(): Promise<string | null>;
}
