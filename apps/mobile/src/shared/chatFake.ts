import { ApiRequestError, type ChatMessage, type ChatSend, type ChatView, type Chats } from '@grumani/api';

/**
 * Test fixture for M6a: a small pretend chat server for the app's tests. It keeps one chat per group and answers the
 * same calls the real one does (read, send once per clientId, report, block, mute, voice, GIF search, the list).
 */
let seq = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;

export function chatMessage(over: Partial<ChatMessage> = {}): ChatMessage {
  return { id: uuid(), kind: 'text', from: 'u2', nickname: 'Big Tony', mine: false, text: 'Day 0 and nobody fed me.', gif: null, voice: null, sentAt: '2026-12-19T11:00:00.000Z', ...over };
}
export const samSays = (text: string, over: Partial<ChatMessage> = {}): ChatMessage => chatMessage({ kind: 'sam', from: null, nickname: null, text, ...over });

export function fakeChat(start: Record<string, ChatMessage[]> = { g1: [] }, opts: { view?: Partial<ChatView>; lastAt?: Record<string, string> } = {}) {
  const rooms = new Map(Object.entries(start).map(([g, m]) => [g, [...m]]));
  const unread = new Map<string, number>([...rooms].map(([g, m]) => [g, m.filter((x) => !x.mine).length]));
  const muted = new Set<string>();
  const blocked = new Map<string, string | null>();
  const seen = new Set<string>();
  const state = {
    /** No connection: every call fails like a phone with no signal. */
    offline: false,
    /** The next send is refused with error message 8. */
    slowDown: false,
    gifsDown: false,
    view: opts.view ?? {},
    sent: [] as ChatSend[],
    reported: [] as string[],
    gifAsked: [] as string[],
    uploads: 0,
  };
  const room = (g: string) => rooms.get(g) ?? rooms.set(g, []).get(g)!;
  const gate = () => {
    if (state.offline) throw new TypeError('Network request failed');
  };
  const view = (g: string): ChatView => ({
    messages: room(g).filter((m) => !(m.from && blocked.has(m.from))),
    unread: unread.get(g) ?? 0,
    muted: muted.has(g),
    cannotSend: null,
    bannedUntil: null,
    gifsEnabled: true,
    potToday: 0,
    potMax: 30,
    more: false,
    ...state.view,
  });
  const api = {
    chats: jest.fn(async (): Promise<Chats> => {
      gate();
      const chats = [...rooms].map(([groupId, m]) => {
        const last = m[m.length - 1];
        return { groupId, unread: unread.get(groupId) ?? 0, voteWaiting: false, lastAt: last?.sentAt ?? opts.lastAt?.[groupId] ?? '2026-12-18T09:00:00.000Z', last: !last ? null : last.kind === 'gif' ? 'GIF' : last.kind === 'voice' ? 'Voice note' : last.text };
      });
      return { chats, dot: chats.some((c) => c.unread > 0) };
    }),
    chat: jest.fn(async (g: string) => {
      gate();
      return view(g);
    }),
    chatOlder: jest.fn(async (g: string) => {
      gate();
      return { ...view(g), messages: [], more: false };
    }),
    chatRead: jest.fn(async (g: string) => {
      gate();
      unread.set(g, 0);
      return view(g);
    }),
    chatSend: jest.fn(async (g: string, m: ChatSend) => {
      gate();
      if (state.slowDown) {
        state.slowDown = false;
        throw new ApiRequestError('Slow down a little. Try again in a minute.', 429, 'slow_down');
      }
      if (m.clientId && seen.has(m.clientId)) return view(g);
      if (m.clientId) seen.add(m.clientId);
      state.sent.push(m);
      room(g).push(chatMessage({ kind: m.kind, from: 'u1', nickname: 'Mark', mine: true, text: m.kind === 'text' ? m.text : null, gif: m.kind === 'gif' ? { id: m.gifId, preview: m.preview } : null, voice: m.kind === 'voice' ? { seconds: m.seconds, url: `https://storage.test/play/${m.path}` } : null, sentAt: '2026-12-19T12:00:00.000Z' }));
      return view(g);
    }),
    chatMute: jest.fn(async (g: string, on: boolean) => {
      gate();
      if (on) muted.add(g);
      else muted.delete(g);
      return view(g);
    }),
    chatReport: jest.fn(async (g: string, id: string) => {
      gate();
      state.reported.push(id);
      rooms.set(g, room(g).filter((m) => m.id !== id));
      return view(g);
    }),
    chatVoice: jest.fn(async (g: string) => {
      gate();
      return { path: `${g}/u1/note-${++seq}.m4a`, uploadUrl: 'https://storage.test/upload/x' };
    }),
    blocks: jest.fn(async () => {
      gate();
      return { blocked: [...blocked].map(([userId, nickname]) => ({ userId, nickname })) };
    }),
    block: jest.fn(async (userId: string, on: boolean) => {
      gate();
      const nick = [...rooms.values()].flat().find((m) => m.from === userId)?.nickname ?? blocked.get(userId) ?? null;
      if (on) blocked.set(userId, nick);
      else blocked.delete(userId);
      return { blocked: [...blocked].map(([id, nickname]) => ({ userId: id, nickname })) };
    }),
    gifSearch: jest.fn(async (q: string) => {
      gate();
      state.gifAsked.push(q);
      if (state.gifsDown) return { ok: false, gifs: [] };
      return { ok: true, gifs: [{ id: `${q || 'trending'}-1`, preview: 'https://static.klipy.com/ii/a/sm.webp', width: 200, height: 150 }, { id: `${q || 'trending'}-2`, preview: 'https://static.klipy.com/ii/b/sm.webp', width: 200, height: 150 }] };
    }),
  };
  return {
    api,
    state,
    /** Someone else says something. */
    arrive(g: string, m: ChatMessage) {
      room(g).push(m);
      unread.set(g, (unread.get(g) ?? 0) + 1);
    },
  };
}

/** A pretend microphone and speaker. */
export function fakeVoice(opts: { allowed?: boolean; seconds?: number } = {}) {
  const log: string[] = [];
  let ended: ((at: { seconds: number; done: boolean }) => void) | null = null;
  return {
    log,
    /** The note that is playing reaches its end. */
    finish: () => ended?.({ seconds: 0, done: true }),
    voice: {
      start: async () => {
        log.push('start');
        return opts.allowed !== false;
      },
      stop: async () => {
        log.push('stop');
        return { uri: 'file:///note.m4a', seconds: opts.seconds ?? 7 };
      },
      cancel: async () => void log.push('cancel'),
      upload: async () => void log.push('upload'),
      play: (url: string, on: (at: { seconds: number; done: boolean }) => void) => {
        log.push(`play ${url}`);
        ended = on;
        return () => void log.push('stopped');
      },
    },
  };
}
