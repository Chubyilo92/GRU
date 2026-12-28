import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiRequestError, chatViewSchema, type ChatMessage, type ChatSend, type ChatView } from '@grumani/api';
import type { KeyValueStore } from '@grumani/adapters';
import { config } from '@grumani/config';
import { systemClock } from '@grumani/core';
import { chatWasRead } from '../../shared/chats';
import { usePaced } from '../../shared/poll';
import { useAppServices } from '../../shared/services';
import { SAVED_SCREEN_PREFIX } from '../../shared/useScreenData';

/**
 * One group's chat (Doc 2 section 5). The server owns it: every answer replaces what the phone had. The last answer
 * is saved and painted first (no blank screen). It is asked again every few seconds while on screen.
 * What this person sends shows at once and waits on the phone until the server has it, also with no connection and
 * after the app was closed ("You're offline. Messages send when you're back."). Each has its own id, so one sent
 * twice is stored once (28 Dec).
 */
export const CHAT_POLL_MS = config.polling.chat.fastMs;

export interface Waiting {
  clientId: string;
  groupId: string;
  at: string;
  send: ChatSend;
}

// Not under "screen:": that part is thrown away after repeated crashes; something a person said never is.
const OUTBOX_KEY = 'chat:waiting';
const savedKey = (groupId: string) => `${SAVED_SCREEN_PREFIX}chat:${groupId}`;

const views = new Map<string, ChatView>();
let outbox: Waiting[] = [];
let loading: Promise<void> | null = null;
const sending = new Map<string, Promise<void>>();

/** Only for tests. */
export function forgetChat(): void {
  views.clear();
  outbox = [];
  loading = null;
  sending.clear();
}

function loadOutbox(store: KeyValueStore): Promise<void> {
  loading ??= store
    .getItem(OUTBOX_KEY)
    .then((raw) => {
      const saved: unknown = JSON.parse(raw ?? '[]');
      if (Array.isArray(saved)) outbox = [...(saved as Waiting[]).filter((w) => !outbox.some((o) => o.clientId === w.clientId)), ...outbox];
    })
    .catch(() => {});
  return loading;
}
const saveOutbox = (store: KeyValueStore) => store.setItem(OUTBOX_KEY, JSON.stringify(outbox)).catch(() => {});

let n = 0;
/** An id of this phone's own for one message. */
export const newClientId = (): string => `c${systemClock.now().getTime().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 10)}`;

/** The server said no to this request (anything else is no connection, or the server itself in trouble). */
const isRefusal = (e: unknown): e is ApiRequestError => e instanceof ApiRequestError && e.status >= 400 && e.status < 500 && ![401, 408].includes(e.status);

/** What waits on this phone, drawn as a message of this person's own. */
export function asMessage(w: Waiting): ChatMessage & { waiting: true } {
  const s = w.send;
  return {
    id: w.clientId,
    kind: s.kind,
    from: null,
    nickname: null,
    mine: true,
    text: s.kind === 'text' ? s.text : null,
    gif: s.kind === 'gif' ? { id: s.gifId, preview: s.preview } : null,
    voice: s.kind === 'voice' ? { seconds: s.seconds, url: null } : null,
    sentAt: w.at,
    waiting: true,
  };
}

export function useChat(groupId: string) {
  const { api, store } = useAppServices();
  const [, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => t + 1), []);
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  /** What the server said to something this person tried (for example "Slow down a little"). */
  const [said, setSaid] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  /** Pages before the newest one, oldest first; the server's newest page never replaces them. */
  const older = useRef<ChatMessage[]>([]);
  const moreOlder = useRef<boolean | null>(null);
  const alive = useRef(true);

  const take = useCallback(
    (view: ChatView) => {
      views.set(groupId, view);
      void store.setItem(savedKey(groupId), JSON.stringify(view)).catch(() => {});
      if (alive.current) redraw();
    },
    [groupId, store, redraw],
  );

  /** Sends what waits for this group, oldest first, one sender at a time. */
  const flush = useCallback((): Promise<void> => {
    const running = sending.get(groupId);
    if (running) return running;
    const run = (async () => {
      await loadOutbox(store);
      for (const w of outbox.filter((o) => o.groupId === groupId)) {
        try {
          take(await api.chatSend(groupId, w.send));
          if (alive.current) setOffline(false);
        } catch (e) {
          if (!isRefusal(e)) {
            if (alive.current) setOffline(!(e instanceof ApiRequestError));
            return; // the rest waits too, in order
          }
          if (alive.current) setSaid(e.message);
        }
        outbox = outbox.filter((o) => o.clientId !== w.clientId);
        await saveOutbox(store);
        if (alive.current) redraw();
      }
    })().finally(() => sending.delete(groupId));
    sending.set(groupId, run);
    return run;
  }, [api, groupId, store, take, redraw]);

  const refresh = useCallback(async () => {
    try {
      await flush();
      let view = await api.chat(groupId);
      // Being on this screen is reading it.
      if (view.unread > 0 && alive.current) view = await api.chatRead(groupId);
      take(view);
      chatWasRead(groupId);
      if (alive.current) {
        setFailed(false);
        setOffline(false);
      }
      return true;
    } catch (e) {
      if (!alive.current) return false;
      if (e instanceof ApiRequestError) setFailed(true);
      else setOffline(true);
      return false;
    }
  }, [api, groupId, flush, take]);

  useEffect(() => {
    alive.current = true;
    older.current = [];
    moreOlder.current = null;
    if (!views.has(groupId)) {
      void store
        .getItem(savedKey(groupId))
        .then((raw) => {
          if (!raw || views.has(groupId)) return;
          const parsed = chatViewSchema.safeParse(JSON.parse(raw));
          if (parsed.success) {
            // A saved copy can hold messages past their 24 hours: those are not shown again.
            const from = systemClock.now().getTime() - 24 * 3600 * 1000;
            views.set(groupId, { ...parsed.data, messages: parsed.data.messages.filter((m) => new Date(m.sentAt).getTime() > from) });
            if (alive.current) redraw();
          }
        })
        .catch(() => {});
    }
    void loadOutbox(store).then(() => alive.current && redraw());
    return () => {
      alive.current = false;
    };
  }, [groupId, store, redraw]);

  // Asked at once, then on a timer that slows down while the chat is quiet (config.polling) and is fast again the
  // moment something arrives or this person sends.
  const paced = useCallback(async () => {
    const ok = await refresh();
    const v = views.get(groupId);
    const last = v?.messages[v.messages.length - 1];
    return ok && v ? `${v.messages.length}:${last?.id ?? ''}:${v.cannotSend ?? ''}:${v.muted}:${v.gifsEnabled}` : undefined;
  }, [refresh, groupId]);
  const { kick } = usePaced(paced, config.polling.chat);

  /** Shows it at once, saves it on the phone, then sends it. */
  const send = useCallback(
    async (message: ChatSend) => {
      const clientId = message.clientId ?? newClientId();
      await loadOutbox(store);
      outbox = [...outbox, { clientId, groupId, at: systemClock.now().toISOString(), send: { ...message, clientId } }];
      setSaid(null);
      redraw();
      kick();
      await saveOutbox(store);
      await flush();
    },
    [groupId, store, flush, redraw, kick],
  );

  const view = views.get(groupId) ?? null;

  const loadOlder = useCallback(async () => {
    const first = older.current[0] ?? view?.messages[0];
    if (!first || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await api.chatOlder(groupId, first.id);
      older.current = [...page.messages, ...older.current];
      moreOlder.current = page.more;
    } catch {
      // Still there to ask again.
    } finally {
      if (alive.current) setLoadingOlder(false);
    }
  }, [api, groupId, view, loadingOlder]);

  const report = useCallback(
    async (messageId: string) => {
      take(await api.chatReport(groupId, messageId));
      older.current = older.current.filter((m) => m.id !== messageId);
    },
    [api, groupId, take],
  );

  const block = useCallback(
    async (userId: string) => {
      await api.block(userId, true);
      older.current = older.current.filter((m) => m.from !== userId);
      await refresh();
    },
    [api, refresh],
  );

  const waiting = outbox.filter((o) => o.groupId === groupId);
  // What the server already shows is not drawn twice while its answer to the send is on the way.
  const messages: (ChatMessage & { waiting?: boolean })[] = view ? [...older.current.filter((o) => !view.messages.some((m) => m.id === o.id)), ...view.messages, ...waiting.map(asMessage)] : waiting.map(asMessage);
  return {
    view,
    messages,
    more: view ? (moreOlder.current ?? view.more) : false,
    loadingOlder,
    loadOlder,
    failed: failed && !view,
    offline,
    said,
    clearSaid: () => setSaid(null),
    refresh,
    send,
    report,
    block,
  };
}
