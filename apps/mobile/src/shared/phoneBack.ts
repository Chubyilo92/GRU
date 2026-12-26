import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

/**
 * Android's back button (or gesture) while `on`: `go` is what the screen's own way back does. The press never reaches
 * the phone, so it never closes the app (owner, 26 Dec).
 */
export function usePhoneBack(on: boolean, go: () => void): void {
  const latest = useRef(go);
  latest.current = go;
  useEffect(() => {
    if (!on) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => sub.remove();
  }, [on]);
}

/**
 * The tabs visited, oldest first; the last one is shown. Back goes to the one before. The first (Home) always stays at
 * the bottom, so back ends on Home and only there leaves the app. Each other tab is kept once, so a long visit never
 * takes more than a few presses to leave. Pure, tested.
 */
export function visitTab(visited: readonly string[], tab: string): string[] {
  const [first, ...rest] = visited;
  if (first === undefined) return [tab];
  const kept = [first, ...rest.filter((t) => t !== tab), tab];
  return kept.filter((t, i) => i === 0 || t !== kept[i - 1]);
}
