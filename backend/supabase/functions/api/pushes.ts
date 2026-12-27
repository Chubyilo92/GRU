import { fill, jobWords, messages } from '../_shared/messages.ts';
import { DEFAULT_NAME, pronouns } from '../_shared/build.ts';
import { isTimeZone, localTime } from '../_shared/day.ts';
import { awayReminderDue, chatPushTo, quietNow, slotDue, slotPush, type GrumaniNow, type Slot, type SlotPush } from '../_shared/notifications.ts';
import { iso, latestDay, loadJobs, loadMembers, type CareGroup } from './care.ts';
import type { PushMessage, ServerDeps, Sql } from './ports.ts';

/**
 * Pushes (M6a; GRUMANI 9 and 16.7 to 16.10). The rules decide who gets what (`_shared/notifications.ts`); this file
 * reads the day, writes every push to `notification_log` first and only then sends it, so a push is never sent twice
 * and the log proves the cap (at most 2 group pings a day per group). Sending can fail without stopping anything.
 */

type Kind = Slot | 'away' | 'chat' | 'birth' | 'nudge' | 'record';
const SLOTS: Slot[] = ['morning', 'reminder', 'rescue'];
const pad = (n: number) => String(n).padStart(2, '0');
const jobWord = (kind: string): string => (jobWords as Record<string, string>)[kind]?.toLowerCase() ?? kind;

/** "Sam", "Sam and Gina", "Sam, Gina and Rex". */
export function listOf(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

interface Mine extends GrumaniNow {
  base: CareGroup['base'];
}

/** The words of one slot's push (messages.push): one Grumani as drawn, several in one combined line. */
export function slotWords(push: SlotPush): { title: string; body: string } {
  const p = messages.push;
  const groups = push.groups as Mine[];
  if (groups.length > 1) {
    const names = listOf(groups.map((g) => g.name));
    const body = push.slot === 'morning' ? p.morningMany : push.slot === 'reminder' ? p.reminderMany : p.rescueMany;
    return { title: p.manyTitle, body: fill(body, { names }) };
  }
  const g = groups[0]!;
  const who = pronouns(g.base);
  if (push.slot === 'morning') {
    const job = g.myOpenJobs[0];
    return { title: g.name, body: job ? fill(p.morningJob, { job, name: g.name, day: g.day }) : fill(p.morning, { name: g.name, day: g.day }) };
  }
  if (push.slot === 'reminder') {
    const job = g.myOpenJobs[0]!;
    const body = job.includes('shower') ? fill(p.reminderShower, { job, He: who.He, himself: who.him === 'them' ? 'themselves' : `${who.him}self` }) : fill(p.reminder, { job, name: g.name });
    return { title: g.name, body };
  }
  const jobs = listOf(g.openJobs.map((j) => `${j.who}'s ${j.job}`));
  return { title: g.name, body: fill(p.rescue, { name: g.name, jobs, are: g.openJobs.length === 1 ? 'is' : 'are' }) };
}

async function tokensOf(db: Sql, userIds: readonly string[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  if (!userIds.length) return out;
  for (const r of await db.query<{ user_id: string; token: string }>('select user_id, token from public.push_tokens where user_id = any ($1)', [userIds as string[]])) {
    out.set(r.user_id, [...(out.get(r.user_id) ?? []), r.token]);
  }
  return out;
}

async function deliver(deps: ServerDeps, messagesOut: PushMessage[]): Promise<void> {
  if (!messagesOut.length) return;
  try {
    await deps.push.send(messagesOut);
  } catch (e) {
    console.error('push send failed', e instanceof Error ? e.message : e);
  }
}

interface LogEntry {
  userId: string;
  kind: Kind;
  zone: string;
  groups: string[];
  pings: string[];
  title: string;
  body: string;
}

/** Writes the push to the log. False when this slot already went to this person today (then nothing is sent). */
async function log(db: Sql, e: LogEntry, now: Date): Promise<boolean> {
  const t = localTime(now, e.zone);
  const rows = await db.query(
    `insert into public.notification_log (user_id, kind, local_day, local_hour, groups, pings, title, body, sent_at) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     on conflict do nothing returning id`,
    [e.userId, e.kind, `${t.year}-${pad(t.month)}-${pad(t.day)}`, t.hour, e.groups, e.pings, e.title, e.body, now.toISOString()],
  );
  return rows.length > 0;
}

/** One of a person's Grumanis right now, as the slots see it. */
async function grumanisOf(db: Sql, userId: string): Promise<Mine[]> {
  const groups = await db.query<CareGroup & { member_state: string }>(
    `select g.id, g.name, g.state, g.creator, g.timezone, g.base, g.mascot_name, g.sam_day, m.state as member_state from public.groups g join public.members m on m.group_id = g.id
     where m.user_id = $1 and m.state in ('installed', 'active', 'away') and g.state <> 'archived' and g.born_at is not null order by g.born_at`,
    [userId],
  );
  const out: Mine[] = [];
  for (const g of groups) {
    const day = await latestDay(db, g.id);
    const members = await loadMembers(db, g.id);
    const nick = (id: string | null) => members.find((m) => m.user_id === id)?.nickname ?? 'Someone';
    const open = day && day.state === 'open' ? (await loadJobs(db, g.id, day.day)).filter((j) => j.kind !== 'caress' && j.state === 'assigned') : [];
    const pings = day
      ? Number((await db.query<{ n: number | string }>(`select count(distinct kind)::int as n from public.notification_log where $1 = any (pings) and sent_at >= $2`, [g.id, iso(day.opens_at)]))[0]!.n)
      : 0;
    out.push({
      groupId: g.id,
      name: g.mascot_name ?? DEFAULT_NAME,
      base: g.base,
      day: Number(g.sam_day),
      myOpenJobs: open.filter((j) => j.assigned_to === userId).map((j) => jobWord(j.kind)),
      openJobs: open.map((j) => ({ job: jobWord(j.kind), who: nick(j.assigned_to) })),
      votesFinal: false,
      groupPingsToday: pings,
      away: g.member_state === 'away',
    });
  }
  return out;
}

/**
 * The scheduler's knock (every 15 minutes): the morning push, the 6pm reminder, the 9pm rescue ping and the away
 * reminders, for everyone whose own clock says it is time. Safe to run twice: the log refuses a second one.
 */
export async function runPushes(deps: ServerDeps, now: Date): Promise<{ sent: number }> {
  const db = deps.db;
  const people = await db.query<{ id: string; timezone: string | null; last_seen_at: string | Date | null }>(
    `select u.id, u.timezone, u.last_seen_at from public.users u where exists (select 1 from public.push_tokens t where t.user_id = u.id)`,
  );
  const tokens = await tokensOf(db, people.map((p) => p.id));
  const out: PushMessage[] = [];
  for (const person of people) {
    const zone = person.timezone && isTimeZone(person.timezone) ? person.timezone : null;
    if (!zone) continue;
    const t = localTime(now, zone);
    const today = `${t.year}-${pad(t.month)}-${pad(t.day)}`;
    const sentToday = (await db.query<{ kind: string }>(`select kind from public.notification_log where user_id = $1 and local_day = $2`, [person.id, today])).map((r) => r.kind);
    let grumanis: Mine[] | null = null;
    const to = tokens.get(person.id) ?? [];

    for (const slot of SLOTS) {
      if (!slotDue(slot, t.hour, sentToday.includes(slot)) || quietNow(t.hour, slot)) continue;
      grumanis ??= await grumanisOf(db, person.id);
      const push = slotPush(slot, grumanis);
      if (!push) continue;
      const words = slotWords(push);
      if (!(await log(db, { userId: person.id, kind: slot, zone, groups: push.groups.map((g) => g.groupId), pings: push.pings, ...words }, now))) continue;
      for (const token of to) out.push({ to: token, ...words, data: { kind: slot, groupId: push.groups[0]!.groupId } });
    }

    // Away: every 3 to 4 days without opening the app, at most 4, never at night; opening the app starts it again.
    if (person.last_seen_at && !quietNow(t.hour, 'other') && !sentToday.includes('away')) {
      const seen = new Date(iso(person.last_seen_at));
      const days = Math.floor((now.getTime() - seen.getTime()) / 86_400_000);
      const sent = Number((await db.query<{ n: number | string }>(`select count(*)::int as n from public.notification_log where user_id = $1 and kind = 'away' and sent_at > $2`, [person.id, seen.toISOString()]))[0]!.n);
      if (awayReminderDue(days, sent)) {
        grumanis ??= await grumanisOf(db, person.id);
        const g = grumanis[0];
        if (g) {
          const words = { title: g.name, body: fill(messages.push.away, { name: g.name, HeIs: pronouns(g.base).HeIs, day: g.day }) };
          if (await log(db, { userId: person.id, kind: 'away', zone, groups: [g.groupId], pings: [], ...words }, now)) {
            for (const token of to) out.push({ to: token, ...words, data: { kind: 'away', groupId: g.groupId } });
          }
        }
      }
    }
  }
  await deliver(deps, out);
  return { sent: out.length };
}

/** The phone says where to reach it (after the person allowed notifications). A token moves with whoever has it now. */
export async function savePushToken(deps: ServerDeps, userId: string, token: string, platform: 'ios' | 'android', now: Date): Promise<{ ok: true }> {
  await deps.db.query(
    `insert into public.push_tokens (token, user_id, platform, updated_at) values ($1, $2, $3, $4)
     on conflict (token) do update set user_id = excluded.user_id, platform = excluded.platform, updated_at = excluded.updated_at`,
    [token, userId, platform, now.toISOString()],
  );
  return { ok: true };
}

/** Notifications switched off on the phone, or signed out: stop sending there. */
export async function forgetPushToken(deps: ServerDeps, userId: string, token: string): Promise<{ ok: true }> {
  await deps.db.query('delete from public.push_tokens where token = $1 and user_id = $2', [token, userId]);
  return { ok: true };
}

/** A chat message pushes like WhatsApp: at any hour, to everyone but the sender, unless they muted the group or blocked the sender. */
export async function pushChatMessage(deps: ServerDeps, group: { id: string; name: string | null }, sender: { userId: string; nickname: string | null }, message: { kind: 'text' | 'gif' | 'voice'; text?: string }, now: Date): Promise<void> {
  try {
    const db = deps.db;
    const members = await db.query<{ user_id: string; muted: boolean; timezone: string | null }>(
      `select m.user_id, exists (select 1 from public.chat_mutes c where c.group_id = m.group_id and c.user_id = m.user_id) as muted, u.timezone
       from public.members m join public.users u on u.id = m.user_id where m.group_id = $1 and m.state in ('installed', 'active', 'away')`,
      [group.id],
    );
    const blocks = await db.query<{ user_id: string; blocked: string }>(`select user_id, blocked from public.blocks where blocked = $1`, [sender.userId]);
    const to = chatPushTo(sender.userId, members.map((m) => ({ userId: m.user_id, muted: m.muted, blocked: blocks.filter((b) => b.user_id === m.user_id).map((b) => b.blocked) })));
    const tokens = await tokensOf(db, to);
    const who = sender.nickname ?? 'Someone';
    const body = message.kind === 'text' ? `${who}: ${(message.text ?? '').slice(0, 140)}` : fill(message.kind === 'gif' ? messages.push.chatGif : messages.push.chatVoice, { who });
    const title = group.name ?? messages.push.manyTitle;
    const out: PushMessage[] = [];
    for (const userId of to) {
      const mine = tokens.get(userId) ?? [];
      if (!mine.length) continue;
      const zone = members.find((m) => m.user_id === userId)?.timezone;
      await log(db, { userId, kind: 'chat', zone: zone && isTimeZone(zone) ? zone : 'UTC', groups: [group.id], pings: [], title, body }, now);
      for (const token of mine) out.push({ to: token, title, body, data: { kind: 'chat', groupId: group.id } });
    }
    await deliver(deps, out);
  } catch (e) {
    console.error('chat push failed', e instanceof Error ? e.message : e);
  }
}

/**
 * Sam just spoke to someone in the chat (their record was broken): that one person gets a push, nobody else (the
 * others see it as unread). Not a group ping. Sent once: the log remembers.
 */
export async function pushSamNews(deps: ServerDeps, groupId: string, now: Date): Promise<void> {
  try {
    const db = deps.db;
    const rows = await db.query<{ about: string; body: string; name: string | null; timezone: string | null }>(
      `select m.about, m.body, g.mascot_name as name, u.timezone from public.messages m join public.groups g on g.id = m.group_id join public.users u on u.id = m.about
       where m.group_id = $1 and m.kind = 'sam' and m.about is not null and m.sent_at >= $2
         and not exists (select 1 from public.notification_log l where l.user_id = m.about and l.kind = 'record' and l.body = m.body and l.sent_at >= m.sent_at)`,
      [groupId, new Date(now.getTime() - 60_000).toISOString()],
    );
    const tokens = await tokensOf(db, rows.map((r) => r.about));
    const out: PushMessage[] = [];
    for (const r of rows) {
      const title = r.name ?? DEFAULT_NAME;
      if (!(await log(db, { userId: r.about, kind: 'record', zone: r.timezone && isTimeZone(r.timezone) ? r.timezone : 'UTC', groups: [groupId], pings: [], title, body: r.body }, now))) continue;
      for (const token of tokens.get(r.about) ?? []) out.push({ to: token, title, body: r.body, data: { kind: 'record', groupId } });
    }
    await deliver(deps, out);
  } catch (e) {
    console.error('record push failed', e instanceof Error ? e.message : e);
  }
}
