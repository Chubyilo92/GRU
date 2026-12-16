import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

/**
 * Test builds only (EXPO_PUBLIC_TEST_TOOLS; never in a store build): a tiny badge in the bottom-left corner showing
 * how many taps the app has received, what the app is doing and the last error. Added 16 Dec 2026 to find why taps
 * did nothing on iPhone: if the count goes up, the app gets the taps; if it stays at 0, something native is on top.
 */
export const SHOW_TEST_BADGE = process.env.EXPO_PUBLIC_TEST_TOOLS === 'true';

type ErrorHandler = (error: unknown, isFatal?: boolean) => void;
interface ErrorUtilsLike {
  getGlobalHandler(): ErrorHandler;
  setGlobalHandler(handler: ErrorHandler): void;
}

let lastError = '';
const errorUtils = (globalThis as unknown as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;
if (SHOW_TEST_BADGE && errorUtils) {
  const previous = errorUtils.getGlobalHandler();
  errorUtils.setGlobalHandler((error, isFatal) => {
    lastError = error instanceof Error ? error.message : String(error);
    previous(error, isFatal);
  });
}

/** Counts every touch that reaches the app without taking it (the capture handler always says "not mine"). */
export function useTapCounter() {
  const taps = useRef(0);
  const [, setTick] = useState(0);
  return {
    count: taps,
    onStartShouldSetResponderCapture: () => {
      taps.current += 1;
      setTick((n) => n + 1);
      return false;
    },
  };
}

export function TestBadge({ taps, state }: { taps: number; state: string }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <View testID="test-badge" style={{ position: 'absolute', left: 6, top: 4, pointerEvents: 'none', backgroundColor: 'rgba(17,17,17,0.7)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3, maxWidth: 240 }}>
      <Text style={{ color: '#fff', fontSize: 10 }}>
        taps {taps} · {state}
        {lastError ? `\nerror: ${lastError.slice(0, 120)}` : ''}
      </Text>
    </View>
  );
}
