/**
 * Jest only: react-native-reanimated runs on the phone's drawing thread, which Jest does not have. This stand-in does
 * the same things in the test's own thread: values are kept, and frame callbacks really run, about 60 times a second.
 */
import { useEffect, useRef, type ComponentType } from 'react';
import { View } from 'react-native';

type Frame = { timeSincePreviousFrame: number | null; timestamp: number };

export function useSharedValue<T>(first: T): { value: T } {
  return useRef({ value: first }).current;
}
export function useFrameCallback(cb: (f: Frame) => void): void {
  const latest = useRef(cb);
  latest.current = cb;
  useEffect(() => {
    let before = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      latest.current({ timeSincePreviousFrame: now - before, timestamp: now });
      before = now;
    }, 16);
    return () => clearInterval(t);
  }, []);
}
export const useAnimatedStyle = <T,>(make: () => T): T => make();
export const runOnJS = <F,>(f: F): F => f;
export const runOnUI = <F,>(f: F): F => f;
const Animated = { View: View as unknown as ComponentType<Record<string, unknown>> };
export default Animated;
