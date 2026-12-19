import { config } from '@grumani/config';

/**
 * The day (M4a). BLUEPRINT section 4 and GRUMANI.md section 4 "Timing". Pure functions only: every one takes the
 * moment and the time zone it should use; nothing here reads a clock.
 *
 *   The day runs 4:00am to 3:59am in the group's (creator's) time zone.
 *   7:00am to 9:00pm: members do their own jobs.
 *   9:00pm to 3:59am: anyone can rescue an undone job.
 *   4:00am: the day closes and is scored once.
 *
 * A day lasts 23, 24 or 25 hours when the clocks change; the rule is always "4:00am local to 4:00am local".
 * This file must stay self-contained (no relative imports): the copy for the server has to work on its own.
 */

/** A day's name: the local date (in the group's time zone) on which it opened at 4:00am, as YYYY-MM-DD. */
export type DayKey = string;

export interface DayWindow {
  day: DayKey;
  /** 4:00am local, as a UTC instant (ISO). */
  opensAt: string;
  /** 7:00am local: jobs can be done from here. */
  jobsFrom: string;
  /** 9:00pm local: the deadline for your own job; anyone can rescue from here. */
  rescueFrom: string;
  /** 4:00am local the next morning: the day closes. Nothing counts from this moment on. */
  closesAt: string;
}

/** `early` is 4:00am to 6:59am (nothing to do yet), `jobs` 7am to 9pm, `rescue` 9pm to 3:59am. */
export type DayPhase = 'early' | 'jobs' | 'rescue' | 'closed';

interface LocalTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    formatters.set(timeZone, f);
  }
  return f;
}

/** True when the phone or the server knows this time zone name ("Europe/London"). */
export function isTimeZone(timeZone: string): boolean {
  try {
    formatterFor(timeZone);
    return true;
  } catch {
    return false;
  }
}

/** The wall-clock time in a time zone at an instant. */
export function localTime(at: Date, timeZone: string): LocalTime {
  const parts: Record<string, number> = {};
  for (const p of formatterFor(timeZone).formatToParts(at)) if (p.type !== 'literal') parts[p.type] = Number(p.value);
  return { year: parts.year!, month: parts.month!, day: parts.day!, hour: parts.hour! % 24, minute: parts.minute! };
}

/** How far the zone's wall clock is ahead of UTC at an instant, in milliseconds. */
function offsetMs(at: Date, timeZone: string): number {
  const parts: Record<string, number> = {};
  for (const p of formatterFor(timeZone).formatToParts(at)) if (p.type !== 'literal') parts[p.type] = Number(p.value);
  const asUtc = Date.UTC(parts.year!, parts.month! - 1, parts.day!, parts.hour! % 24, parts.minute!, parts.second!);
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** The instant at which a zone's wall clock shows this local time (4am, 7am and 9pm never fall in a clock change). */
export function instantOf(local: LocalTime, timeZone: string): Date {
  const guess = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute);
  const first = guess - offsetMs(new Date(guess), timeZone);
  // Near a clock change the offset at the guess can differ from the offset at the answer: look once more.
  return new Date(guess - offsetMs(new Date(first), timeZone));
}

const pad = (n: number): string => String(n).padStart(2, '0');

function keyOf(year: number, month: number, day: number): DayKey {
  const d = new Date(Date.UTC(year, month - 1, day));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function partsOfKey(day: DayKey): { year: number; month: number; day: number } {
  const [y, m, d] = day.split('-').map(Number);
  return { year: y!, month: m!, day: d! };
}

/** The day after (or `days` after; negative goes back). */
export function addDays(day: DayKey, days: number): DayKey {
  const p = partsOfKey(day);
  return keyOf(p.year, p.month, p.day + days);
}

/** Whole days from one day key to another (b - a). */
export function daysBetween(a: DayKey, b: DayKey): number {
  const pa = partsOfKey(a);
  const pb = partsOfKey(b);
  return Math.round((Date.UTC(pb.year, pb.month - 1, pb.day) - Date.UTC(pa.year, pa.month - 1, pa.day)) / 86_400_000);
}

/**
 * Which day an instant belongs to: before 4:00am local it is still the day that opened the morning before.
 * `resetHour` is 4 for the group's day; the points cap uses the same rule in the person's own phone time zone.
 */
export function dayKeyAt(at: Date, timeZone: string, resetHour: number = config.day.resetHour): DayKey {
  const t = localTime(at, timeZone);
  return keyOf(t.year, t.month, t.hour < resetHour ? t.day - 1 : t.day);
}

/** The four moments of a day, as UTC instants. */
export function dayWindow(day: DayKey, timeZone: string): DayWindow {
  const p = partsOfKey(day);
  const next = partsOfKey(addDays(day, 1));
  const at = (d: { year: number; month: number; day: number }, hour: number) => instantOf({ ...d, hour, minute: 0 }, timeZone).toISOString();
  return {
    day,
    opensAt: at(p, config.day.resetHour),
    jobsFrom: at(p, config.day.jobsFromHour),
    rescueFrom: at(p, config.day.jobsUntilHour),
    closesAt: at(next, config.day.resetHour),
  };
}

/** Where an instant falls in a day's window. Anything before it opens counts as `early`. */
export function dayPhase(at: Date, window: DayWindow): DayPhase {
  const t = at.getTime();
  if (t >= new Date(window.closesAt).getTime()) return 'closed';
  if (t >= new Date(window.rescueFrom).getTime()) return 'rescue';
  if (t >= new Date(window.jobsFrom).getTime()) return 'jobs';
  return 'early';
}

/** True from 4:00am the next morning: the day must be scored (once). */
export function closeDue(at: Date, window: DayWindow): boolean {
  return dayPhase(at, window) === 'closed';
}

// ---------------------------------------------------------------------------------------------------------------
// Jobs done offline (02 section 13; BLUEPRINT 4): phone time counts if it arrives before 4am
// ---------------------------------------------------------------------------------------------------------------

export type Arrival = { ok: true; countedAt: string } | { ok: false; reason: 'too_late' };

/**
 * A job finished on the phone at `phoneTime` reaches the server at `receivedAt`.
 * - It arrives before the day closes: it counts, at the time the phone says it was done.
 * - It arrives at 4:00am or later: "Too late, that day closed at 4am", whatever the phone says.
 * - A phone clock ahead of the server is not believed (the arrival time is used); a phone time from before this
 *   day opened belongs to a day that has already closed, so it is too late as well.
 */
export function offlineArrival(phoneTime: string | null | undefined, receivedAt: Date, window: DayWindow): Arrival {
  if (receivedAt.getTime() >= new Date(window.closesAt).getTime()) return { ok: false, reason: 'too_late' };
  const phone = phoneTime ? new Date(phoneTime).getTime() : Number.NaN;
  const counted = Number.isNaN(phone) ? receivedAt.getTime() : Math.min(phone, receivedAt.getTime());
  if (counted < new Date(window.opensAt).getTime()) return { ok: false, reason: 'too_late' };
  return { ok: true, countedAt: new Date(counted).toISOString() };
}
