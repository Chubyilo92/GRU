import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { fill, messages } from '@grumani/config';
import { systemClock } from '@grumani/core';
import type { Chats } from '@grumani/api';
import { useServices } from './services';

/**
 * Every chat this person is in, as the server last said (M6a): unread counts, the last message and the Chat tab's dot.
 * One asker for the whole app, however many screens listen: the tab bar (the dot), the chat list, and Home's next step.
 * Asked every few seconds while the app is in front, never in the background. A failed ask keeps what was known.
 */
export const CHATS_POLL_MS = 5000;
type Row = Chats['chats'][number];

let known: Chats | null = null;
const listeners = new Set<() => void>();
const tell = () => {
  for (const l of listeners) l();
};

/** Only for tests. */
export function forgetChats(): void {
  known = null;
}

/** A screen that just read a chat says so, so the dot and the count do not wait for the next ask. */
export function chatWasRead(groupId: string): void {
  if (!known) return;
  const chats = known.chats.map((c) => (c.groupId === groupId ? { ...c, unread: 0 } : c));
  known = { chats, dot: chats.some((c) => c.unread > 0 || c.voteWaiting) };
  tell();
}

/** Asks the server now and tells every listener. */
let asking: Promise<void> | null = null;
let askedAt = 0;
/** An ask that got no answer after this long no longer holds the next one back (a request can hang for ever on a phone). */
const ASK_GIVES_UP_MS = 12_000;
function ask(api: { chats: () => Promise<Chats> }): Promise<void> {
  const now = systemClock.now().getTime();
  if (asking && now - askedAt < ASK_GIVES_UP_MS) return asking;
  askedAt = now;
  const mine: Promise<void> = api
    .chats()
    .then((c) => {
      known = c;
      tell();
    })
    .catch(() => {})
    .finally(() => {
      if (asking === mine) asking = null;
    });
  asking = mine;
  return mine;
}

/** Keeps the chats up to date while this is on screen (the tab bar holds it, so: always). */
export function useChatsPoll(): void {
  const { api } = useServices();
  useEffect(() => {
    if (!api?.chats) return undefined;
    void ask(api);
    let t = setInterval(() => void ask(api), CHATS_POLL_MS);
    const sub = AppState.addEventListener?.('change', (s) => {
      clearInterval(t);
      if (s === 'active') {
        void ask(api);
        t = setInterval(() => void ask(api), CHATS_POLL_MS);
      }
    });
    return () => {
      clearInterval(t);
      sub?.remove();
    };
  }, [api]);
}

/** What is known now, redrawn when it changes. `refresh` asks at once. */
export function useChats(): { chats: Chats | null; refresh: () => void } {
  const { api } = useServices();
  const [, setTick] = useState(0);
  useEffect(() => {
    const l = () => setTick((t) => t + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return { chats: known, refresh: () => void (api?.chats ? ask(api) : undefined) };
}

export const chatRow = (chats: Chats | null, groupId: string | undefined): Row | null => chats?.chats.find((c) => c.groupId === groupId) ?? null;

/**
 * The line under "See what the group's up to" (02 section 3.1, M6a): the unread count, else the last message, else
 * null (the jobs line stays).
 */
export function chatLine(row: Row | null): string | null {
  if (!row) return null;
  if (row.unread === 1) return messages.chat.oneNewMessage;
  if (row.unread > 1) return fill(messages.chat.newMessages, { n: row.unread });
  return row.last && row.last.trim() ? row.last : null;
}
