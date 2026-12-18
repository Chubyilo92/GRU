import { describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import { createMockClock } from '../../clock';
import { addDays, closeDue, dayKeyAt, dayPhase, daysBetween, dayWindow, isTimeZone, localTime, offlineArrival } from './day';

const LONDON = 'Europe/London';

describe('the day runs 4:00am to 3:59am in the creator\'s time zone (BLUEPRINT 4, GRUMANI 4 "Timing")', () => {
  it('the numbers are the ones in the rules: reset 4am, jobs 7am to 9pm, rescue until 3:59am', () => {
    expect(config.day).toEqual({ resetHour: 4, jobsFromHour: 7, jobsUntilHour: 21, rescueUntilHour: 3, rescueUntilMinute: 59 });
  });

  it('3:59am still belongs to yesterday\'s day; 4:00am starts the new one', () => {
    expect(dayKeyAt(new Date('2026-12-18T03:59:59Z'), LONDON)).toBe('2026-12-17');
    expect(dayKeyAt(new Date('2026-12-18T04:00:00Z'), LONDON)).toBe('2026-12-18');
    expect(dayKeyAt(new Date('2026-12-18T23:30:00Z'), LONDON)).toBe('2026-12-18');
  });

  it('a day opens at 4:00am, jobs run 7am to 9pm, rescue runs 9pm to 3:59am, and it closes at 4:00am', () => {
    const w = dayWindow('2026-12-18', LONDON);
    expect(w).toEqual({
      day: '2026-12-18',
      opensAt: '2026-12-18T04:00:00.000Z',
      jobsFrom: '2026-12-18T07:00:00.000Z',
      rescueFrom: '2026-12-18T21:00:00.000Z',
      closesAt: '2026-12-19T04:00:00.000Z',
    });
    expect(dayPhase(new Date('2026-12-18T04:00:00Z'), w)).toBe('early');
    expect(dayPhase(new Date('2026-12-18T06:59:59Z'), w)).toBe('early');
    expect(dayPhase(new Date('2026-12-18T07:00:00Z'), w)).toBe('jobs');
    expect(dayPhase(new Date('2026-12-18T20:59:59Z'), w)).toBe('jobs');
    expect(dayPhase(new Date('2026-12-18T21:00:00Z'), w)).toBe('rescue');
    expect(dayPhase(new Date('2026-12-19T03:59:59Z'), w)).toBe('rescue');
    expect(dayPhase(new Date('2026-12-19T04:00:00Z'), w)).toBe('closed');
    expect(closeDue(new Date('2026-12-19T03:59:59Z'), w)).toBe(false);
    expect(closeDue(new Date('2026-12-19T04:00:00Z'), w)).toBe(true);
  });

  it('the group\'s day follows the creator\'s time zone: 4am in Rome is 3am in London, 4am in New York is 9am', () => {
    expect(dayWindow('2026-12-18', 'Europe/Rome').opensAt).toBe('2026-12-18T03:00:00.000Z');
    expect(dayWindow('2026-12-18', 'America/New_York').opensAt).toBe('2026-12-18T09:00:00.000Z');
    expect(dayWindow('2026-12-18', 'Asia/Kolkata').opensAt).toBe('2026-12-17T22:30:00.000Z');
    // The same instant is two different days in two groups.
    const at = new Date('2026-12-18T03:30:00Z');
    expect(dayKeyAt(at, 'Europe/Rome')).toBe('2026-12-18');
    expect(dayKeyAt(at, LONDON)).toBe('2026-12-17');
  });

  it('a day lasts 23, 24 or 25 hours when the clocks change: always 4:00am local to 4:00am local', () => {
    const hours = (day: string, zone: string) => {
      const w = dayWindow(day, zone);
      return (new Date(w.closesAt).getTime() - new Date(w.opensAt).getTime()) / 3_600_000;
    };
    expect(hours('2026-12-18', LONDON)).toBe(24);
    // UK clocks go forward on Sunday 29 March 2026 at 1am: the day that opened on Saturday is 23 hours.
    expect(hours('2026-03-28', LONDON)).toBe(23);
    expect(dayWindow('2026-03-29', LONDON).opensAt).toBe('2026-03-29T03:00:00.000Z');
    // UK clocks go back on Sunday 25 October 2026 at 2am: the day that opened on Saturday is 25 hours.
    expect(hours('2026-10-24', LONDON)).toBe(25);
    expect(localTime(new Date(dayWindow('2026-10-25', LONDON).opensAt), LONDON)).toMatchObject({ hour: 4, minute: 0, day: 25 });
    // New York: forward on 8 March 2026, back on 1 November 2026.
    expect(hours('2026-03-07', 'America/New_York')).toBe(23);
    expect(hours('2026-10-31', 'America/New_York')).toBe(25);
  });

  it('days count across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(daysBetween('2026-12-18', '2027-01-17')).toBe(30);
    expect(isTimeZone('Europe/London')).toBe(true);
    expect(isTimeZone('Mars/Olympus')).toBe(false);
  });

  it('the mocked clock plays a whole day in an instant', () => {
    const clock = createMockClock('2026-12-18T04:00:00Z');
    const w = dayWindow(dayKeyAt(clock.now(), LONDON), LONDON);
    expect(dayPhase(clock.now(), w)).toBe('early');
    clock.advanceHours(3);
    expect(dayPhase(clock.now(), w)).toBe('jobs');
    clock.advanceHours(14);
    expect(dayPhase(clock.now(), w)).toBe('rescue');
    clock.advanceHours(7);
    expect(dayPhase(clock.now(), w)).toBe('closed');
    expect(dayKeyAt(clock.now(), LONDON)).toBe('2026-12-19');
  });
});

describe('a job finished offline: phone time counts if it arrives before 4am (02 section 13, BLUEPRINT 4)', () => {
  const w = dayWindow('2026-12-18', LONDON);

  it('done at 8pm on the phone and sent at 11pm: it counts, as done at 8pm', () => {
    expect(offlineArrival('2026-12-18T20:00:00Z', new Date('2026-12-18T23:00:00Z'), w)).toEqual({ ok: true, countedAt: '2026-12-18T20:00:00.000Z' });
  });

  it('done at 8pm and sent at 3:59am: it still counts', () => {
    expect(offlineArrival('2026-12-18T20:00:00Z', new Date('2026-12-19T03:59:59Z'), w)).toMatchObject({ ok: true });
  });

  it('done at 8pm but it arrives at 4:00am or later: "Too late, that day closed at 4am"', () => {
    expect(offlineArrival('2026-12-18T20:00:00Z', new Date('2026-12-19T04:00:00Z'), w)).toEqual({ ok: false, reason: 'too_late' });
    expect(offlineArrival('2026-12-18T20:00:00Z', new Date('2026-12-19T09:00:00Z'), w)).toEqual({ ok: false, reason: 'too_late' });
  });

  it('no phone time (sent straight away): the arrival time is used', () => {
    expect(offlineArrival(null, new Date('2026-12-18T12:00:00Z'), w)).toEqual({ ok: true, countedAt: '2026-12-18T12:00:00.000Z' });
  });

  it('a phone clock set ahead is not believed: the arrival time is used', () => {
    expect(offlineArrival('2026-12-18T20:30:00Z', new Date('2026-12-18T10:00:00Z'), w)).toEqual({ ok: true, countedAt: '2026-12-18T10:00:00.000Z' });
  });

  it('a phone time from before this day opened belongs to a day that has closed: too late', () => {
    expect(offlineArrival('2026-12-18T03:00:00Z', new Date('2026-12-18T08:00:00Z'), w)).toEqual({ ok: false, reason: 'too_late' });
  });
});
