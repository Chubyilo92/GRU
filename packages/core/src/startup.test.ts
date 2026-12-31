import { describe, expect, it } from 'vitest';
import { mustUpdate, shouldRetryNow, startupPhase } from './startup';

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

describe('the forced update (M7)', () => {
  it('holds back only an app older than the server\'s oldest version', () => {
    expect(mustUpdate('1.0.0', '1.0.1')).toBe(true);
    expect(mustUpdate('1.9.9', '2')).toBe(true);
    expect(mustUpdate('1.2', '1.10.0')).toBe(true);
    expect(mustUpdate('1.0.1', '1.0.1')).toBe(false);
    expect(mustUpdate('2.0.0', '1.9.9')).toBe(false);
    expect(mustUpdate('1.0.0', '0.0.0')).toBe(false);
  });

  it('a missing or mistyped number never locks anyone out', () => {
    for (const wrong of [null, undefined, '', 'latest', '1.x', 'v2', '1.2.3.4', '-1']) expect(mustUpdate('1.0.0', wrong)).toBe(false);
    expect(mustUpdate('dev', '9.9.9')).toBe(false);
  });
});
