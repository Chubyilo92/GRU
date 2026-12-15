import type { CrashAdapter, CrashContext } from './crash';

export function createFakeCrash(): CrashAdapter & { reports: { error: unknown; context?: CrashContext }[] } {
  const reports: { error: unknown; context?: CrashContext }[] = [];
  return {
    reports,
    report(error, context) {
      reports.push({ error, context });
    },
  };
}
