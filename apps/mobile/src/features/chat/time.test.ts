import { banDate, clock, listTime, sayable, soundBars } from './time';

describe('the small rules', () => {
  it('clock, list time, ban date, sound line, what counts as a message', () => {
    expect(clock(7)).toBe('0:07');
    expect(clock(120)).toBe('2:00');
    const now = new Date('2026-12-19T12:00:00.000Z');
    expect(listTime('2026-12-19T09:12:00.000Z', now, 'Europe/London')).toBe('9:12');
    expect(listTime('2026-12-18T22:00:00.000Z', now, 'Europe/London')).toBe('Yesterday');
    expect(listTime('2026-12-15T10:00:00.000Z', now, 'Europe/London')).toBe('Tue');
    expect(listTime('rubbish', now, 'Europe/London')).toBe('');
    expect(banDate('2026-12-21T10:00:00.000Z', 'Europe/London')).toBe('21 Dec');
    expect(soundBars('a')).toEqual(soundBars('a'));
    expect(soundBars('a')).toHaveLength(24);
    expect(sayable(' \u200B\uFEFF ')).toBe(false);
    expect(sayable(' 😭 ')).toBe(true);
  });
});
