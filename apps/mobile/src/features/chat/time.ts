import { messages } from '@grumani/config';

/** m:ss, for a voice note's length and the recording's clock. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const dayOf = (d: Date, timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

/** When a chat last had something: "9:12" today, "Yesterday", else the weekday ("Tue"), on the person's own clock. */
export function listTime(at: string, now: Date, timeZone: string): string {
  const when = new Date(at);
  if (Number.isNaN(when.getTime())) return '';
  const today = dayOf(now, timeZone);
  if (dayOf(when, timeZone) === today) return new Intl.DateTimeFormat('en-GB', { timeZone, hour: 'numeric', minute: '2-digit', hour12: false }).format(when).replace(/^0(\d)/, '$1');
  if (dayOf(new Date(now.getTime() - 24 * 3600 * 1000), timeZone) === dayOf(when, timeZone)) return messages.chat.yesterday;
  return new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short' }).format(when);
}

/** "21 Dec": the day a chat ban ends. */
export function banDate(until: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short' }).format(new Date(until));
}

/** The sound line of a voice note: the same bars for the same message every time (it is a picture, not the sound). */
export function soundBars(id: string, count = 24): number[] {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return Array.from({ length: count }, () => {
    h = Math.imul(h ^ (h >>> 13), 16777619);
    return 0.25 + ((h >>> 8) % 100) / 133;
  });
}

/** A text of nothing but spaces and invisible characters is no message (the server refuses it too). */
export function sayable(text: string): boolean {
  return text.replace(/[\s\u200B-\u200F\u2060\uFEFF\u00AD]/gu, '').length > 0;
}
