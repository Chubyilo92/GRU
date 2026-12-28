import { samLines } from '../_shared/samLines.ts';
import { fill } from '../_shared/messages.ts';
import { recordNews } from '../_shared/chat.ts';
import type { Sql } from './ports.ts';

/**
 * Sam is a member of the chat and starts conversations himself (owner, 25 Dec; GRUMANI 8). His messages have no
 * sender, earn no pot points and are wiped after 24 hours like everything else. One message per event. The words are
 * the owner's approved lines (content/sam-lines.json, `chat`); the same version never comes twice in a row in a group.
 */

const GAME_WORD: Record<string, string> = { feed: 'Feed', wash: 'Shower', brain: 'Brain', gym: 'Gym', tidy: 'Tidy' };

/** Sam writes in the chat. `about` is the one person he is speaking to (the only one who gets a push for it). */
export async function samSays(tx: Sql, groupId: string, text: string, now: Date, about: string | null = null): Promise<string> {
  return (await tx.query<{ id: string }>(`insert into public.messages (group_id, sender, kind, body, about, sent_at) values ($1, null, 'sam', $2, $3, $4) returning id`, [groupId, text, about, now.toISOString()]))[0]!.id;
}

/** The next version of a line for this group: they take turns, so nobody reads the same one twice in a row. */
async function nextLine(tx: Sql, groupId: string, event: string, lines: readonly string[]): Promise<string> {
  const n = Number((await tx.query<{ n: number | string }>(`select count(*)::int as n from public.events where name = $1 and payload->>'groupId' = $2`, [event, groupId]))[0]!.n);
  return lines[n % lines.length]!;
}

/**
 * A game's whole score was just set. If it beats the group's record, Sam tells the group in the same step, speaking
 * to whoever lost it. Call before the new score is stored (the old record is read here).
 */
export async function sayIfRecord(tx: Sql, a: { groupId: string; game: string; kinds: readonly string[]; by: string; score: number; nick: (id: string) => string; memberStates: ReadonlyMap<string, string>; now: Date }): Promise<void> {
  const before = (
    await tx.query<{ run_score: number; done_by: string | null }>(
      `select run_score, done_by from public.jobs where group_id = $1 and kind = any ($2) and run_score is not null order by run_score desc, done_at nulls last limit 1`,
      [a.groupId, a.kinds as string[]],
    )
  )[0];
  if (before && a.score <= Number(before.run_score)) return;
  const previous = before?.done_by ?? null;
  // He never writes about someone who has blocked (or is blocked by) the new holder, has left or is away.
  const notNamed: string[] = [];
  if (previous && previous !== a.by) {
    const state = a.memberStates.get(previous);
    const blocked = await tx.query(`select 1 from public.blocks where (user_id = $1 and blocked = $2) or (user_id = $2 and blocked = $1) limit 1`, [previous, a.by]);
    if (!state || !['guest', 'installed', 'active'].includes(state) || blocked.length) notNamed.push(previous);
  }
  const { news, pushTo } = recordNews({ previousHolder: before ? previous : null, newHolder: a.by, notNamed });
  const lines = news === 'other' ? samLines.chat.recordOther : news === 'own' ? samLines.chat.recordOwn : samLines.chat.recordFirst;
  const text = fill(await nextLine(tx, a.groupId, 'RecordBroken', lines), { who: a.nick(a.by), loser: pushTo ? a.nick(pushTo) : '', game: GAME_WORD[a.game] ?? a.game, score: a.score });
  await samSays(tx, a.groupId, text, a.now, pushTo);
  await tx.query(`insert into public.events (name, payload) values ('RecordBroken', $1)`, [JSON.stringify({ groupId: a.groupId, game: a.game, by: a.by, from: pushTo, score: a.score, at: a.now.toISOString() })]);
}

/**
 * A new #1 on the group's leaderboard (GRUMANI 8; lines approved 27 Dec): Sam says it in the chat, in the same step
 * as the points that did it. Nothing at the very start (nobody was #1 before). The one who lost the place is named
 * only when they are still in the group, not away, and neither has blocked the other; otherwise the line without them.
 */
export async function sayIfNewLeader(tx: Sql, a: { groupId: string; before: string | null; after: string | null; nick: (id: string) => string; memberStates: ReadonlyMap<string, string>; now: Date }): Promise<void> {
  if (!a.before || !a.after || a.before === a.after) return;
  const state = a.memberStates.get(a.before);
  const blocked = await tx.query(`select 1 from public.blocks where (user_id = $1 and blocked = $2) or (user_id = $2 and blocked = $1) limit 1`, [a.before, a.after]);
  const named = !!state && ['installed', 'active'].includes(state) && blocked.length === 0;
  const all = samLines.chat.newLeader;
  const lines = named ? all : all.filter((l) => !l.includes('{loser}'));
  const text = fill(await nextLine(tx, a.groupId, 'NewLeader', lines), { who: a.nick(a.after), loser: named ? a.nick(a.before) : '' });
  await samSays(tx, a.groupId, text, a.now, null);
  await tx.query(`insert into public.events (name, payload) values ('NewLeader', $1)`, [JSON.stringify({ groupId: a.groupId, by: a.after, from: a.before, at: a.now.toISOString() })]);
}

