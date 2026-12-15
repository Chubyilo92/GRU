/**
 * Age-signal adapter (TECH-COMPLIANCE 4b): Apple's Declared Age Range and Google Play Age Signals, through
 * expo-age-range 58. Version and last checked: 15 Dec 2026. US app store laws: Texas in force since 4 June 2026;
 * California (operating-system signal) and Alabama from 1 January 2027; Utah from 6 May 2027; Louisiana from
 * 1 July 2027. The stores decide who gets asked (only where a law applies); the app only reads the answer.
 * Fails open: no answer means "unknown", never a blocked person. Nothing is stored (Texas asks developers to delete
 * the information once checked).
 */
export interface AgeRange {
  lowerBound: number | null;
  upperBound: number | null;
}

export interface AgeSignalsAdapter {
  /** The person's age range where a law makes the store share it; null when not shared or not applicable. */
  check(): Promise<AgeRange | null>;
  /** Where a law needs a parent's consent for a significant change, ask for it (iPhone shows Apple's own dialog). */
  significantChange(description: string): Promise<void>;
}

/** The parts of expo-age-range this adapter uses. */
export interface ExpoAgeRangeLike {
  isEligibleForAgeFeaturesAsync?(): Promise<boolean | null>;
  getRequiredRegulatoryFeaturesAsync?(): Promise<string[] | null>;
  requestAgeSignalsAccessAsync?(): Promise<'SHARED' | 'NOT_SHARED' | 'VERIFICATION_REQUIRED' | null>;
  requestAgeRangeAsync(options: { threshold1: number }): Promise<{ lowerBound: number | null; upperBound: number | null }>;
  showSignificantUpdateAcknowledgmentAsync?(description: string): Promise<void>;
}

export function createAgeSignalsAdapter(lib: ExpoAgeRangeLike | null, platform: 'ios' | 'android' | 'web', threshold: number): AgeSignalsAdapter {
  return {
    async check() {
      if (!lib || platform === 'web') return null;
      try {
        if (platform === 'ios') {
          // Only ask where Apple says a law applies; elsewhere nobody sees a prompt.
          const eligible = lib.isEligibleForAgeFeaturesAsync ? await lib.isEligibleForAgeFeaturesAsync() : null;
          if (eligible !== true) return null;
        } else {
          const status = lib.requestAgeSignalsAccessAsync ? await lib.requestAgeSignalsAccessAsync() : null;
          if (status !== 'SHARED') return null;
        }
        const range = await lib.requestAgeRangeAsync({ threshold1: threshold });
        return { lowerBound: range.lowerBound ?? null, upperBound: range.upperBound ?? null };
      } catch {
        return null;
      }
    },
    async significantChange(description) {
      if (!lib?.getRequiredRegulatoryFeaturesAsync || !lib.showSignificantUpdateAcknowledgmentAsync) return;
      try {
        const features = await lib.getRequiredRegulatoryFeaturesAsync();
        if (features?.some((f) => f.startsWith('significantAppChange'))) await lib.showSignificantUpdateAcknowledgmentAsync(description);
      } catch {
        // Fail open: a failed prompt never blocks the app.
      }
    },
  };
}

export function createFakeAgeSignals(range: AgeRange | null = null): AgeSignalsAdapter & { changes: string[] } {
  const changes: string[] = [];
  return { changes, check: async () => range, significantChange: async (d) => void changes.push(d) };
}
