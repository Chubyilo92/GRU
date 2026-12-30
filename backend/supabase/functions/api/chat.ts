import type { ChatMessage, ChatSend, ChatView, Chats } from '../_shared/api.ts';
import { config } from '../_shared/config.ts';
import { chatListOrder, chatPotPoints, chatTabDot, countsForPot, potPointsForNextMessage, sendProblem, type MessageKind } from '../_shared/chat.ts';
import { ApiFailure, countRecent, recordEvent } from './groups.ts';
import { iso, latestDay, mine, type CareGroup, type CareMember } from './care.ts';
import { lockWallet, post } from './ledger.ts';
import { pushChatMessage } from './pushes.ts';
import type { ServerDeps, Sql } from './ports.ts';

/**
 * The group chat (M6a; GRUMANI 7, 9 and 12; Doc 2 section 5). Text, emoji, GIFs (Klipy's id and a small picture
 * address only) and voice notes (a path in private storage). Everything is wiped 24 hours after it was sent, on the
 * server's clock. Nothing is filtered before it is sent and nobody reads the chat; only reported messages are copied.
 */

interface MessageRow {
  id: string;
  group_id: string;
  sender: string | null;
  kind: MessageKind;
  body: string | null;
  gif_id: string | null;
  gif_preview: string | null;
  voice_path: string | null;
  voice_seconds: number | null;
  sent_at: string | Date;
  hidden?: boolean;
}

const HOUR_MS = 3_600_000;
const wipeFrom = (now: Date): string => new Date(now.getTime() - config.chat.wipeAfterHours * HOUR_MS).toISOString();
const people = (members: readonly CareMember[]): CareMember[] => members.filter((m) => ['guest', 'installed', 'active', 'away'].includes(m.state));

export function isKlipyAddress(address: string): boolean {
  try {
    const u = new URL(address);
    return u.protocol === 'https:' && config.chat.gifHosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

async function gifsOn(db: Sql): Promise<boolean> {
  const value = (await db.query<{ value: unknown }>(`select value from public.app_config where key = 'gifs_enabled'`))[0]?.value;
  return value === undefined ? config.flags.gifsEnabled : !(value === false || value === 'false');
}

async function bannedUntil(db: Sql, userId: string, now: Date): Promise<string | null> {
  const until = (await db.query<{ chat_banned_until: string | Date | null }>('select chat_banned_until from public.users where id = $1', [userId]))[0]?.chat_banned_until;
  return until && new Date(iso(until)).getTime() > now.getTime() ? iso(until) : null;
}

/**
 * What a person may see: the last 24 hours, from the moment they joined (nobody reads what was said before they
 * were in the group), minus hidden messages, ones they reported and ones from people they blocked.
 */
const SEEN = `m.group_id = $1 and m.sent_at > $3 and m.sent_at >= $4 and not m.hidden
       and not exists (select 1 from public.reports r where r.message_id = m.id and r.target = 'message' and r.reporter = $2)
       and not exists (select 1 from public.blocks b where b.user_id = $2 and b.blocked = m.sender)`;
/** The same, plus their own messages the review hid: the sender sees one line where each was (02 section 5). */
const SEEN_OR_REMOVED = SEEN.replace('and not m.hidden', 'and (not m.hidden or m.sender = $2)');
const COLUMNS = 'm.hidden, m.id, m.seq, m.group_id, m.sender, m.kind, m.body, m.gif_id, m.gif_preview, m.voice_path, m.voice_seconds, m.sent_at';

/** The newest page of what they may see (or the page before a message), oldest first, and whether older ones exist. */
async function visible(db: Sql, groupId: string, userId: string, joinedAt: string | Date, now: Date, before: string | null = null): Promise<{ rows: MessageRow[]; more: boolean }> {
  const args: unknown[] = [groupId, userId, wipeFrom(now), iso(joinedAt)];
  let older = '';
  if (before) {
    args.push(before);
    older = ` and m.seq < (select seq from public.messages where id = $5 and group_id = $1)`;
  }
  const rows = await db.query<MessageRow>(`select ${COLUMNS} from public.messages m where ${SEEN_OR_REMOVED}${older} order by m.seq desc limit ${config.chat.pageSize + 1}`, args);
  const more = rows.length > config.chat.pageSize;
  return { rows: rows.slice(0, config.chat.pageSize).reverse(), more };
}

/** Unread: what others sent since this person last opened the chat, among what they may see. */
async function unreadOf(db: Sql, groupId: string, userId: string, joinedAt: string | Date, now: Date): Promise<number> {
  return Number(
    (
      await db.query<{ n: number | string }>(
        `select count(*)::int as n from public.messages m where ${SEEN} and m.sender is distinct from $2
           and m.sent_at > coalesce((select read_at from public.chat_reads where group_id = $1 and user_id = $2), 'epoch'::timestamptz)`,
        [groupId, userId, wipeFrom(now), iso(joinedAt)],
      )
    )[0]!.n,
  );
}

async function potToday(db: Sql, groupId: string): Promise<number> {
  const day = await latestDay(db, groupId);
  if (!day) return 0;
  const n = (await db.query<{ messages: number }>('select messages from public.chat_counts where group_id = $1 and day = $2', [groupId, day.day]))[0]?.messages ?? 0;
  return chatPotPoints(Number(n));
}

async function view(deps: ServerDeps, group: CareGroup, members: readonly CareMember[], me: CareMember, now: Date, before: string | null = null): Promise<ChatView> {
  const db = deps.db;
  const { rows, more } = await visible(db, group.id, me.user_id, me.joined_at, now, before);
  const nick = (id: string | null) => (id ? (members.find((m) => m.user_id === id)?.nickname ?? null) : null);
  // Every voice note's address is asked for at the same time (a busy chat can show many at once).
  const sounds = new Map<string, string | null>();
  await Promise.all(
    rows
      .filter((r) => r.kind === 'voice' && r.voice_path && !r.hidden)
      .map(async (r) => {
        sounds.set(r.id, await deps.voices.playUrl(r.voice_path!).catch(() => null));
      }),
  );
  const messages: ChatMessage[] = rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    from: r.sender,
    nickname: nick(r.sender),
    mine: r.sender === me.user_id,
    // A message the review removed says nothing any more, not even to its sender.
    text: r.hidden ? null : r.body,
    gif: !r.hidden && r.kind === 'gif' && r.gif_id && r.gif_preview ? { id: r.gif_id, preview: r.gif_preview } : null,
    voice: !r.hidden && r.kind === 'voice' && r.voice_path ? { seconds: Number(r.voice_seconds ?? 0), url: sounds.get(r.id) ?? null } : null,
    sentAt: iso(r.sent_at),
    removed: r.hidden === true,
  }));
  const banned = await bannedUntil(db, me.user_id, now);
  const muted = (await db.query('select 1 from public.chat_mutes where group_id = $1 and user_id = $2', [group.id, me.user_id])).length > 0;
  return {
    messages,
    unread: await unreadOf(db, group.id, me.user_id, me.joined_at, now),
    muted,
    cannotSend: people(members).length <= 1 ? 'solo' : banned ? 'muted' : null,
    bannedUntil: banned,
    gifsEnabled: await gifsOn(db),
    potToday: await potToday(db, group.id),
    potMax: config.chat.potPointsMaxPerDay,
    more,
  };
}

export async function getChat(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<ChatView> {
  const { group, members, me } = await mine(deps.db, groupId, userId, false);
  return view(deps, group, members, me, now);
}

/** Scrolling up: the page of messages before one already on screen. */
export async function getOlder(deps: ServerDeps, userId: string, groupId: string, before: string, now: Date): Promise<ChatView> {
  const { group, members, me } = await mine(deps.db, groupId, userId, false);
  return view(deps, group, members, me, now, before);
}

/** Opening the chat: everything up to now is read. */
export async function readChat(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<ChatView> {
  const { group, members, me } = await mine(deps.db, groupId, userId, false);
  await deps.db.query(
    `insert into public.chat_reads (group_id, user_id, read_at) values ($1, $2, $3) on conflict (group_id, user_id) do update set read_at = greatest(public.chat_reads.read_at, excluded.read_at)`,
    [group.id, userId, now.toISOString()],
  );
  return view(deps, group, members, me, now);
}

export async function muteChat(deps: ServerDeps, userId: string, groupId: string, muted: boolean, now: Date): Promise<ChatView> {
  const { group, members, me } = await mine(deps.db, groupId, userId, false);
  if (muted) await deps.db.query('insert into public.chat_mutes (group_id, user_id) values ($1, $2) on conflict do nothing', [group.id, userId]);
  else await deps.db.query('delete from public.chat_mutes where group_id = $1 and user_id = $2', [group.id, userId]);
  return view(deps, group, members, me, now);
}

const voicePrefix = (groupId: string, userId: string) => `${groupId}/${userId}/`;

/** Before recording is sent: a place in private storage for it, which the wipe job empties 24 hours later, sent or not. */
export async function startVoice(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<{ path: string; uploadUrl: string }> {
  const { group, members, me } = await mine(deps.db, groupId, userId, false);
  if (me.kind !== 'app') throw new ApiFailure(403, 'needs_app', 'Get the app to look after him.');
  const problem = sendProblem({ kind: 'voice', voiceSeconds: 1, members: people(members).length, bannedUntil: await bannedUntil(deps.db, userId, now), now: now.toISOString() });
  if (problem) throw new ApiFailure(409, problem, 'You cannot send messages here right now.');
  // Error message 8: recordings count like messages, so nobody can fill the storage with places never used.
  if ((await countRecent(deps.db, userId, 'voice_start', new Date(now.getTime() - 60_000), null)) >= config.chat.sendsPerMinute) throw new ApiFailure(429, 'slow_down', 'Slow down a little. Try again in a minute.');
  await recordEvent(deps.db, userId, 'voice_start', true, now);
  const path = `${voicePrefix(group.id, userId)}${crypto.randomUUID()}.m4a`;
  const uploadUrl = await deps.voices.uploadUrl(path).catch(() => null);
  if (!uploadUrl) throw new ApiFailure(503, 'unavailable', "That's on us. Try again in a moment.");
  await deps.db.query('insert into public.voice_files (path, group_id, owner, delete_at) values ($1, $2, $3, $4)', [path, group.id, userId, new Date(now.getTime() + config.chat.wipeAfterHours * HOUR_MS).toISOString()]);
  return { path, uploadUrl };
}

export async function sendMessage(deps: ServerDeps, userId: string, groupId: string, message: ChatSend, now: Date): Promise<ChatView> {
  const sent = await deps.db.transaction(async (tx) => {
    const { group, members, me } = await mine(tx, groupId, userId, true);
    if (me.kind !== 'app') throw new ApiFailure(403, 'needs_app', 'Get the app to look after him.');
    // The same message again (the phone was not sure it got through): it is already here, so nothing more happens.
    if (message.clientId && (await tx.query('select 1 from public.messages where group_id = $1 and sender = $2 and client_id = $3', [group.id, userId, message.clientId])).length) return null;
    // Error message 8: one person cannot flood a chat.
    if ((await countRecent(tx, userId, 'chat_send', new Date(now.getTime() - 60_000), null)) >= config.chat.sendsPerMinute) throw new ApiFailure(429, 'slow_down', 'Slow down a little. Try again in a minute.');
    const problem = sendProblem({
      kind: message.kind,
      members: people(members).length,
      bannedUntil: await bannedUntil(tx, userId, now),
      now: now.toISOString(),
      text: message.kind === 'text' ? message.text : undefined,
      voiceSeconds: message.kind === 'voice' ? message.seconds : undefined,
      gifsEnabled: await gifsOn(tx),
    });
    if (problem) {
      const text = { solo: 'Invite someone to chat.', muted: "You can't send messages right now. You can still look after him.", empty: 'Nothing to send.', too_long: 'That message is too long.', voice_too_long: 'That voice note is too long.', gifs_off: "GIFs aren't loading right now. Text and emoji still work." }[problem];
      throw new ApiFailure(409, problem, text);
    }
    // A GIF is only ever one picked from Klipy: no other address can be sent as a picture (never photos or links).
    if (message.kind === 'gif' && !isKlipyAddress(message.preview)) throw new ApiFailure(400, 'bad_request', 'The request could not be read.');
    if (message.kind === 'voice') {
      // Only a recording this person just made for this group, never a path of their own choosing, and only once.
      const file = (await tx.query<{ owner: string | null }>('select owner from public.voice_files where path = $1 and group_id = $2 for update', [message.path, group.id]))[0];
      const used = (await tx.query('select 1 from public.messages where voice_path = $1', [message.path])).length > 0;
      if (!file || file.owner !== userId || !message.path.startsWith(voicePrefix(group.id, userId)) || used) throw new ApiFailure(409, 'no_recording', 'That recording could not be sent. Try again.');
    }
    await tx.query(
      `insert into public.messages (group_id, sender, kind, body, gif_id, gif_preview, voice_path, voice_seconds, sent_at, client_id) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        group.id,
        userId,
        message.kind,
        message.kind === 'text' ? message.text.trim() : null,
        message.kind === 'gif' ? message.gifId : null,
        message.kind === 'gif' ? message.preview : null,
        message.kind === 'voice' ? message.path : null,
        message.kind === 'voice' ? message.seconds : null,
        now.toISOString(),
        message.clientId ?? null,
      ],
    );
    // A voice note lives exactly as long as its message.
    if (message.kind === 'voice') await tx.query('update public.voice_files set delete_at = $2 where path = $1', [message.path, new Date(now.getTime() + config.chat.wipeAfterHours * HOUR_MS).toISOString()]);
    // Your own message means you have read the chat up to here.
    await tx.query(`insert into public.chat_reads (group_id, user_id, read_at) values ($1, $2, $3) on conflict (group_id, user_id) do update set read_at = excluded.read_at`, [group.id, userId, now.toISOString()]);

    // Chatting fills the pot: 1 point for every 3 messages people send, at most 30 a day per group (GRUMANI 7).
    const day = await latestDay(tx, group.id);
    if (day && countsForPot(message.kind)) {
      const n = Number((await tx.query<{ messages: number }>(`insert into public.chat_counts (group_id, day, messages) values ($1, $2, 1) on conflict (group_id, day) do update set messages = public.chat_counts.messages + 1 returning messages`, [group.id, day.day]))[0]!.messages);
      const points = potPointsForNextMessage(n - 1);
      if (points > 0) {
        const pot = await lockWallet(tx, { potOf: group.id });
        await post(tx, pot.id, { kind: 'chat', points, ref: `chat:${day.day}:${chatPotPoints(n)}`, groupId: group.id, groupDay: day.day, at: now });
      }
    }
    await recordEvent(tx, userId, 'chat_send', true, now);
    await tx.query(`insert into public.events (name, payload) values ('MessageSent', $1)`, [JSON.stringify({ groupId: group.id, by: userId, kind: message.kind, at: now.toISOString() })]);
    return { group, nickname: me.nickname };
  });
  // The push goes out after the message is safely stored; it failing never fails the message.
  if (sent) await pushChatMessage(deps, sent.group, { userId, nickname: sent.nickname }, { kind: message.kind, text: message.kind === 'text' ? message.text.trim() : undefined }, now);
  return getChat(deps, userId, groupId, now);
}

/** Report: gone for the reporter at once; a copy goes to the private report list (the chat itself vanishes). */
export async function reportMessage(deps: ServerDeps, userId: string, groupId: string, messageId: string, now: Date): Promise<ChatView> {
  // Error message 8: reports cannot be sent in a loop either.
  if ((await countRecent(deps.db, userId, 'report', new Date(now.getTime() - 60_000), null)) >= config.chat.reportsPerMinute) throw new ApiFailure(429, 'slow_down', 'Slow down a little. Try again in a minute.');
  await deps.db.transaction(async (tx) => {
    const { group } = await mine(tx, groupId, userId, false);
    await recordEvent(tx, userId, 'report', true, now);
    const m = (await tx.query<MessageRow>(`select id, group_id, sender, kind, body, gif_id, gif_preview, voice_path, voice_seconds, sent_at from public.messages where id = $1 and group_id = $2`, [messageId, group.id]))[0];
    if (!m) return; // already wiped: nothing to report, and it is gone for them anyway
    if (m.sender === userId) throw new ApiFailure(409, 'own_message', 'That is your own message.');
    const fresh = await tx.query(
      `insert into public.reports (message_id, group_id, reporter, sender, kind, body, gif_id, voice_path, reported_at, gif_preview) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) on conflict (message_id, group_id, target, reporter) do nothing returning id`,
      [m.id, group.id, userId, m.sender, m.kind, m.body, m.gif_id, m.voice_path, now.toISOString(), m.gif_preview],
    );
    // A reported voice note's sound is kept for the review (it is turned into text there), as long as its copy.
    if (fresh.length && m.voice_path) await tx.query('update public.voice_files set delete_at = $2 where path = $1', [m.voice_path, new Date(now.getTime() + config.chat.reportCopyKeepDays * 24 * HOUR_MS).toISOString()]);
  });
  return getChat(deps, userId, groupId, now);
}

async function blocksOf(db: Sql, userId: string): Promise<{ blocked: { userId: string; nickname: string | null }[] }> {
  const rows = await db.query<{ blocked: string; nickname: string | null }>(
    `select b.blocked, (select m.nickname from public.members m where m.user_id = b.blocked and m.nickname is not null order by m.joined_at limit 1) as nickname from public.blocks b where b.user_id = $1 order by b.at`,
    [userId],
  );
  return { blocked: rows.map((r) => ({ userId: r.blocked, nickname: r.nickname })) };
}

export const getBlocks = (deps: ServerDeps, userId: string) => blocksOf(deps.db, userId);

/** Block hides that person's messages for you, in every group you share; Unblock brings them back. */
export async function setBlock(deps: ServerDeps, userId: string, target: string, blocked: boolean, now: Date): Promise<{ blocked: { userId: string; nickname: string | null }[] }> {
  if (target === userId) throw new ApiFailure(409, 'yourself', 'You cannot block yourself.');
  if (blocked) {
    // Only someone you share a group with (there are no strangers here).
    const shared = await deps.db.query(`select 1 from public.members a join public.members b on b.group_id = a.group_id where a.user_id = $1 and b.user_id = $2 limit 1`, [userId, target]);
    if (!shared.length) throw new ApiFailure(404, 'not_found', 'Person not found.');
    await deps.db.query('insert into public.blocks (user_id, blocked, at) values ($1, $2, $3) on conflict do nothing', [userId, target, now.toISOString()]);
  } else {
    await deps.db.query('delete from public.blocks where user_id = $1 and blocked = $2', [userId, target]);
  }
  return blocksOf(deps.db, userId);
}

/** The chat list and the Chat tab's dot: one row per born Grumani, rows that need you first, then by latest message. */
export async function getChats(deps: ServerDeps, userId: string, now: Date): Promise<Chats> {
  const db = deps.db;
  const groups = await db.query<{ id: string; born_at: string | Date; joined_at: string | Date }>(
    `select g.id, g.born_at, m.joined_at from public.groups g join public.members m on m.group_id = g.id
     where m.user_id = $1 and m.state in ('guest', 'installed', 'active', 'away') and g.state <> 'archived' and g.born_at is not null`,
    [userId],
  );
  const rows = [];
  for (const g of groups) {
    const last = (await db.query<MessageRow>(`select ${COLUMNS} from public.messages m where ${SEEN} order by m.seq desc limit 1`, [g.id, userId, wipeFrom(now), iso(g.joined_at)]))[0];
    const waiting = await db.query(
      `select 1 from public.votes v where v.group_id = $1 and v.opens_at <= $3 and v.closes_at > $3
         and not exists (select 1 from public.vote_ballots b where b.vote_id = v.id and b.voter = $2) limit 1`,
      [g.id, userId, now.toISOString()],
    );
    rows.push({
      groupId: g.id,
      unread: await unreadOf(db, g.id, userId, g.joined_at, now),
      voteWaiting: waiting.length > 0,
      // A new chat counts as activity when it is created (at birth).
      lastAt: last ? iso(last.sent_at) : iso(g.born_at),
      last: !last ? null : last.kind === 'gif' ? 'GIF' : last.kind === 'voice' ? 'Voice note' : last.body,
    });
  }
  const chats = chatListOrder(rows);
  return { chats, dot: chatTabDot(chats) };
}

/**
 * The wipe job (the scheduler's knock, every 15 minutes): every message sent 24 hours ago or more is deleted, each
 * voice note's sound file with it, and report copies after 30 days. Safe to run twice.
 */
export async function wipeChat(deps: ServerDeps, now: Date): Promise<{ messages: number; sounds: number }> {
  const gone = await deps.db.query(`delete from public.messages where sent_at <= $1 returning id`, [wipeFrom(now)]);
  await deps.db.query(`delete from public.reports where reported_at <= $1`, [new Date(now.getTime() - config.chat.reportCopyKeepDays * 24 * HOUR_MS).toISOString()]);
  const due = (await deps.db.query<{ path: string }>(`select path from public.voice_files where delete_at <= $1`, [now.toISOString()])).map((r) => r.path);
  if (due.length) {
    // The files first: a row is forgotten only once its sound is really gone, so a failed delete is tried again.
    await deps.voices.remove(due);
    await deps.db.query(`delete from public.voice_files where path = any ($1)`, [due]);
  }
  return { messages: gone.length, sounds: due.length };
}

/**
 * GIF search through Klipy, strictest content filter, by our own server (the key never ships in the app). It fails
 * open: Klipy down, over its limit, no key yet or GIFs switched off all answer `ok: false` and the chat carries on.
 */
export async function searchGifs(deps: ServerDeps, userId: string, q: string, now: Date): Promise<{ ok: boolean; gifs: { id: string; preview: string; width: number | null; height: number | null }[] }> {
  if (!(await gifsOn(deps.db))) return { ok: false, gifs: [] };
  if ((await countRecent(deps.db, userId, 'gif_search', new Date(now.getTime() - 60_000), null)) >= config.chat.gifSearchesPerMinute) throw new ApiFailure(429, 'slow_down', 'Slow down a little. Try again in a minute.');
  await recordEvent(deps.db, userId, 'gif_search', true, now);
  try {
    // Klipy never gets the account id (owner, 30 Dec): only a scrambled one that cannot be turned back into it.
    const scrambled = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`klipy:${userId}`)))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
    const found = await deps.gifs.search(q.trim(), { contentFilter: config.chat.gifContentFilter, perPage: config.chat.gifsPerSearch, customerId: scrambled });
    return { ok: true, gifs: found.filter((g) => g.id && isKlipyAddress(g.preview)) };
  } catch (e) {
    console.error('gif search failed', e instanceof Error ? e.message : e);
    return { ok: false, gifs: [] };
  }
}
