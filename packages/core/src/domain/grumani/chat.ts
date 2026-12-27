import { config } from '@grumani/config';

/**
 * The group chat's rules (M6a). GRUMANI.md sections 7, 8, 9 and 12; Doc 2 section 5. Pure functions; the server
 * runs the same code.
 *
 *   Every message vanishes 24 hours after it was sent: text, GIFs, voice notes (with their sound file), Sam's
 *   lines and the cards. Chatting fills the pot: 1 pot point for every 3 messages people send, at most 30 a day per
 *   group; Sam's own lines and cards do not count. A group of one has no input. Three strikes stop a person
 *   sending for 7 days. A reported message is gone for the reporter at once; a blocked person's messages are
 *   hidden for whoever blocked them.
 */

/** What a person can send. 'sam' is his own line; 'card' is a vote, birth or bonus card. */
export type MessageKind = 'text' | 'gif' | 'voice' | 'sam' | 'card';

const HOUR_MS = 3_600_000;

/** When a message sent at `sentAt` is wiped. */
export function wipesAt(sentAt: string): string {
  return new Date(new Date(sentAt).getTime() + config.chat.wipeAfterHours * HOUR_MS).toISOString();
}

/** True once 24 hours have passed since it was sent: the wipe job deletes it (and a voice note's sound file). */
export function wipeDue(sentAt: string, now: string): boolean {
  return new Date(now).getTime() >= new Date(wipesAt(sentAt)).getTime();
}

/** Text, GIFs and voice notes count towards the pot; Sam's own lines and cards do not (GRUMANI 7). */
export function countsForPot(kind: MessageKind): boolean {
  return kind === 'text' || kind === 'gif' || kind === 'voice';
}

/** The pot points a group has earned from chatting today, after `messages` counted messages. */
export function chatPotPoints(messages: number): number {
  return Math.min(Math.floor(Math.max(0, messages) / config.chat.messagesPerPotPoint), config.chat.potPointsMaxPerDay);
}

/** What one more counted message adds to the pot (0 or 1), given how many were counted before it today. */
export function potPointsForNextMessage(messagesBefore: number): number {
  return chatPotPoints(messagesBefore + 1) - chatPotPoints(messagesBefore);
}

export type SendProblem = 'solo' | 'muted' | 'empty' | 'too_long' | 'voice_too_long' | 'gifs_off';

export interface SendCheck {
  kind: 'text' | 'gif' | 'voice';
  /** People in the group (Sam is not counted). */
  members: number;
  /** Until when this person cannot send (3 strikes), or null. */
  bannedUntil: string | null;
  now: string;
  text?: string;
  voiceSeconds?: number;
  gifsEnabled?: boolean;
}

/** Why a message cannot be sent, or null when it can. */
export function sendProblem(c: SendCheck): SendProblem | null {
  if (c.members <= 1) return 'solo';
  if (c.bannedUntil && new Date(c.bannedUntil).getTime() > new Date(c.now).getTime()) return 'muted';
  if (c.kind === 'text') {
    const text = (c.text ?? '').trim();
    // Nothing to read: only spaces, line breaks or invisible characters (zero-width ones are kept inside real text,
    // where emoji need them).
    if (!text.replace(/[\s\u200B-\u200D\u2060\uFEFF]/g, '')) return 'empty';
    if (text.length > config.chat.textMaxLength) return 'too_long';
  }
  if (c.kind === 'voice') {
    const s = c.voiceSeconds ?? 0;
    if (s <= 0) return 'empty';
    if (s > config.chat.voiceNoteMaxSeconds) return 'voice_too_long';
  }
  if (c.kind === 'gif' && c.gifsEnabled === false) return 'gifs_off';
  return null;
}

/** Until when three violations in 30 days stop a person sending; null when they have fewer. */
export function chatBanUntil(violationTimes: readonly string[], now: string): string | null {
  const from = new Date(now).getTime() - config.chat.strikesWindowDays * 24 * HOUR_MS;
  const recent = violationTimes.map((t) => new Date(t).getTime()).filter((t) => t > from).sort((a, b) => a - b);
  if (recent.length < config.chat.strikesForChatBan) return null;
  const third = recent[recent.length - 1]!;
  const until = third + config.chat.chatBanDays * 24 * HOUR_MS;
  return until > new Date(now).getTime() ? new Date(until).toISOString() : null;
}

export interface Seen {
  senderId: string | null;
  /** Hidden for everyone after the review found a violation. */
  hidden: boolean;
}

/** Whether a person sees a message: not when the review hid it, they reported it, or they blocked its sender. */
export function seenBy(m: Seen, viewer: { reported: boolean; blocked: readonly string[] }): boolean {
  if (m.hidden || viewer.reported) return false;
  return !(m.senderId && viewer.blocked.includes(m.senderId));
}

export interface ChatRow {
  groupId: string;
  unread: number;
  /** An open vote this person has not answered. */
  voteWaiting: boolean;
  /** The latest message's time; a new chat counts as activity when it is created. */
  lastAt: string;
}

/** The chat list: rows that need you first (an open vote, unread messages), then by latest message. */
export function chatListOrder<T extends ChatRow>(rows: readonly T[]): T[] {
  const needs = (r: ChatRow) => (r.voteWaiting || r.unread > 0 ? 1 : 0);
  return [...rows].sort((a, b) => needs(b) - needs(a) || new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
}

/** The Chat tab's dot: red while there are unread messages or a vote waits for you. */
export function chatTabDot(rows: readonly ChatRow[]): boolean {
  return rows.some((r) => r.unread > 0 || r.voteWaiting);
}

/** What Sam says about a record (GRUMANI 8): the first of a game, someone's own, or someone else's. */
export type RecordNews = 'first' | 'own' | 'other';

export interface RecordChange {
  /** Who held it before, or null when the game had no record. */
  previousHolder: string | null;
  newHolder: string;
  /** People Sam never writes about: away, left, or blocked by the new holder (or who blocked them). */
  notNamed: readonly string[];
}

/**
 * Which line Sam writes when a record is broken, and who alone gets a push for it (the person who lost it).
 * When the person who lost it is away, has left or is blocked, he says it as a first record and nobody is pushed.
 */
export function recordNews(c: RecordChange): { news: RecordNews; pushTo: string | null } {
  if (c.previousHolder === c.newHolder) return { news: 'own', pushTo: null };
  if (!c.previousHolder || c.notNamed.includes(c.previousHolder)) return { news: 'first', pushTo: null };
  return { news: 'other', pushTo: c.previousHolder };
}
