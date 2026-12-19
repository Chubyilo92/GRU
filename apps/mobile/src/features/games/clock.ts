import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { systemClock } from '@grumani/core';
import { useStillMotion } from '../../shared/stillMotion';

/**
 * The game's own clock in seconds (M4b): it stops while "Leave the game?" is open and goes on from there, so a
 * person reading the sheet never loses time. Ticks about 30 times a second while running.
 */
export function useGameClock(paused: boolean, running = true): number {
  const [t, setT] = useState(0);
  const acc = useRef(0);
  const last = useRef<number | null>(null);
  const still = useStillMotion();
  useEffect(() => {
    if (paused || !running) {
      last.current = null;
      return undefined;
    }
    last.current = systemClock.now().getTime();
    // Time with the app put away does not count: coming back, the game goes on where it stopped (owner, 19 Dec: try
    // to break it). A slow tick while the app is open still counts in full.
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') last.current = systemClock.now().getTime();
      else last.current = null;
    });
    const timer = setInterval(() => {
      if (last.current === null) return;
      const now = systemClock.now().getTime();
      acc.current += Math.min(5, (now - last.current) / 1000);
      last.current = now;
      setT(acc.current);
    }, still ? 500 : 33);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [paused, running, still]);
  return t;
}

/** Deterministic random numbers for one game (the same layout if the screen is drawn again). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
