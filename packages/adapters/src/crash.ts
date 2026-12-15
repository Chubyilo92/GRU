/**
 * Crash adapter (Sentry). Version and last checked: Sentry Expo guide, 14 Dec 2026.
 * `sendDefaultPii` stays false, replay off, no names or chat text in any report (TECH-COMPLIANCE 1).
 * The only context a report may carry is the screen name.
 */
export interface CrashContext {
  screen?: string;
}

export interface CrashAdapter {
  report(error: unknown, context?: CrashContext): void;
}
