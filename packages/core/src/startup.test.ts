import { describe, expect, it } from 'vitest';
import { shouldRetryNow, startupPhase } from './startup';

describe('startup never hangs white', () => {
  it('waits while the server may still answer', () => {
    expect(startupPhase(0, false)).toBe('waiting');
    expect(startupPhase(7_999, false)).toBe('waiting');
  });

  it('after 8 seconds without an answer it shows the last known Home', () => {
    expect(startupPhase(8_000, false)).toBe('show-saved-home');
  });

  it('an answer always wins', () => {
    expect(startupPhase(20_000, true)).toBe('waiting');
  });

  it('retries by itself every 30 seconds', () => {
    expect(shouldRetryNow(29_999)).toBe(false);
    expect(shouldRetryNow(30_000)).toBe(true);
  });
});
