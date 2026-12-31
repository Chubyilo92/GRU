import { config } from '../_shared/config.ts';
import { checkNickname } from '../_shared/groups.ts';
import { ApiFailure, countRecent, recordEvent } from './groups.ts';
import { iso } from './care.ts';
import type { ReviewItem, ServerDeps, Sql, Verdict } from './ports.ts';

/**
 * Safety (M7; GRUMANI 12; BLUEPRINT D10). Nobody reads the chat. Only what a person reported is looked at, by the
 * owner (30 Dec: "keep the report manual... just send them to the email"): once an hour the new reports are emailed
 * to the support inbox, each with a private link to a page where he says fine, remove, or remove and block. A
 * violation hides the message for everyone and the sender is told; three in 30 days means 7 days without chat; a
 * serious case is blocked from chat at once. (If an AI key is ever set, the AI judges instead and he is emailed.) A reported name that breaks the
 * rules is reset and its owner is asked for a new one. The review only ever hides a message: the 24 hour wipe is
 * what deletes it.
 */

const DAY_MS = 86_400_000;
export type NameTarget = 'nickname' | 'group_name' | 'grumani_name';

interface ReportRow {
  message_id: string;
  group_id: string;
  target: 'message' | NameTarget;
  sender: string | null;
  kind: string;
  body: string | null;
  gif_preview: string | null;
  voice_path: string | null;
}

/** Report a name: someone's nickname, the group's name or the Grumani's name. A copy of the name as it is now is kept. */
export async function reportName(deps: ServerDeps, userId: string, groupId: string, target: NameTarget, whose: string | null, now: Date): Promise<{ ok: true }> {
  if ((await countRecent(deps.db, userId, 'report', new Date(now.getTime() - 60_000), null)) >= config.chat.reportsPerMinute) throw new ApiFailure(429, 'slow_down', 'Slow down a little. Try again in a minute.');
  await deps.db.transaction(async (tx) => {
    const members = await tx.query<{ user_id: string; nickname: string | null; state: string }>(`select user_id, nickname, state from public.members where group_id = $1`, [groupId]);
    const me = members.find((m) => m.user_id === userId);
    if (!me || ['left', 'removed'].includes(me.state)) throw new ApiFailure(404, 'not_found', 'Group not found.');
    const group = (await tx.query<{ name: string | null; mascot_name: string | null; creator: string }>('select name, mascot_name, creator from public.groups where id = $1', [groupId]))[0];
    if (!group) throw new ApiFailure(404, 'not_found', 'Group not found.');
    let about: string;
    let name: string | null;
    let owner: string | null;
    if (target === 'nickname') {
      const them = members.find((m) => m.user_id === whose && !['left', 'removed'].includes(m.state));
      if (!them) throw new ApiFailure(404, 'not_found', 'Person not found.');
      if (them.user_id === userId) throw new ApiFailure(409, 'own_name', 'That is your own name.');
      [about, name, owner] = [them.user_id, them.nickname, them.user_id];
    } else {
      [about, name, owner] = [groupId, target === 'group_name' ? group.name : group.mascot_name, target === 'group_name' ? group.creator : null];
    }
    if (!name) return;
    await tx.query(
      `insert into public.reports (message_id, group_id, reporter, sender, kind, body, reported_at, target) values ($1, $2, $3, $4, 'name', $5, $6, $7) on conflict (message_id, group_id, target, reporter) do nothing`,
      [about, groupId, userId, owner, name, now.toISOString(), target],
    );
    await recordEvent(tx, userId, 'report', true, now);
  });
  return { ok: true };
}

async function itemFor(deps: ServerDeps, r: ReportRow): Promise<ReviewItem> {
  if (r.target !== 'message') return { kind: 'name', text: r.body, pictureUrl: null, soundUrl: null };
  if (r.kind === 'voice') {
    const soundUrl = r.voice_path ? await deps.voices.playUrl(r.voice_path) : null;
    if (!soundUrl) throw new Error('the voice note could not be opened');
    return { kind: 'voice', text: null, pictureUrl: null, soundUrl };
  }
  if (r.kind === 'gif') return { kind: 'gif', text: null, pictureUrl: r.gif_preview, soundUrl: null };
  return { kind: 'text', text: r.body, pictureUrl: null, soundUrl: null };
}

/** A name that broke the rules goes back to a plain one, and whoever owns it is asked for a new one. */
async function resetName(tx: Sql, r: ReportRow): Promise<void> {
  if (r.target === 'nickname') {
    // Only if it still is the name that was reported (they may have been asked already, or left).
    const changed = await tx.query(`update public.members set nickname = $3, name_reset = true where group_id = $1 and user_id = $2 and nickname = $4 returning user_id`, [r.group_id, r.message_id, config.chat.resetNickname, r.body]);
    if (changed.length) {
      // The nickname new groups start from is the same word: it goes too.
      await tx.query(`update public.users set nickname = $2 where id = $1 and nickname = $3`, [r.message_id, config.chat.resetNickname, r.body]);
      const groupName = (await tx.query<{ name: string | null }>('select name from public.groups where id = $1', [r.group_id]))[0]?.name ?? '';
      await tx.query(`insert into public.notices (user_id, kind, group_id, payload) values ($1, 'name_reset', $2, $3)`, [r.message_id, r.group_id, JSON.stringify({ what: 'nickname', groupName })]);
    }
  } else if (r.target === 'group_name') {
    const changed = await tx.query<{ creator: string }>(`update public.groups set name = $2, name_reset = true where id = $1 and name = $3 returning creator`, [r.group_id, config.chat.resetGroupName, r.body]);
    if (changed[0]) await tx.query(`insert into public.notices (user_id, kind, group_id, payload) values ($1, 'name_reset', $2, $3)`, [changed[0].creator, r.group_id, JSON.stringify({ what: 'group_name' })]);
  } else {
    // The Grumani's name was voted by the group; it goes back to the default and nobody is asked.
    await tx.query(`update public.groups set mascot_name = $2 where id = $1 and mascot_name = $3`, [r.group_id, 'Sam', r.body]);
  }
}

async function apply(deps: ServerDeps, r: ReportRow, verdict: Verdict, now: Date): Promise<void> {
  await deps.db.transaction(async (tx) => {
    await tx.query(`update public.reports set reviewed_at = $4, violation = $5, verdict = $6 where message_id = $1 and group_id = $2 and target = $3 and reviewed_at is null`, [r.message_id, r.group_id, r.target, now.toISOString(), verdict !== 'ok', verdict]);
    if (verdict === 'ok') return;
    if (r.target !== 'message') {
      await resetName(tx, r);
    } else {
      // Hidden for everyone; the sender sees one line in its place. Never deleted here.
      await tx.query(`update public.messages set hidden = true where id = $1`, [r.message_id]);
      if (r.sender) {
        const strikes = Number(
          (
            await tx.query<{ n: number | string }>(`select count(distinct message_id)::int as n from public.reports where sender = $1 and target = 'message' and violation and reviewed_at > $2`, [
              r.sender,
              new Date(now.getTime() - config.chat.strikesWindowDays * DAY_MS).toISOString(),
            ])
          )[0]!.n,
        );
        if (strikes >= config.chat.strikesForChatBan) await ban(tx, r.sender, new Date(now.getTime() + config.chat.chatBanDays * DAY_MS));
      }
    }
    if (verdict === 'serious' && r.sender) await ban(tx, r.sender, new Date(now.getTime() + config.chat.seriousBanDays * DAY_MS));
  });
}

async function ban(tx: Sql, userId: string, until: Date): Promise<void> {
  await tx.query(`update public.users set chat_banned_until = greatest(coalesce(chat_banned_until, 'epoch'::timestamptz), $2::timestamptz) where id = $1`, [userId, until.toISOString()]);
}

/**
 * The hourly review. It rides on the scheduler's 15 minute knock and does nothing until an hour has passed since the
 * last one. A report it cannot judge waits for the next hour; the owner is emailed when any could not be judged.
 * Safe to run twice.
 */
export async function reviewReports(deps: ServerDeps, now: Date, force = false): Promise<{ ran: boolean; reviewed: number; violations: number; failed: number }> {
  const last = (await deps.db.query<{ ran_at: string | Date }>(`select ran_at from public.job_runs where name = 'report_review' order by ran_at desc limit 1`))[0];
  if (!force && last && now.getTime() - new Date(iso(last.ran_at)).getTime() < config.chat.reviewEveryMinutes * 60_000) return { ran: false, reviewed: 0, violations: 0, failed: 0 };
  const failures: string[] = [];
  const decisions: string[] = [];
  const serious: string[] = [];
  let reviewed = 0;
  let violations = 0;
  try {
    const waiting = await deps.db.query<ReportRow>(
      `select distinct on (message_id, group_id, target) message_id, group_id, target, sender, kind, body, gif_preview, voice_path
       from public.reports where reviewed_at is null order by message_id, group_id, target, reported_at limit ${config.chat.reviewBatch}`,
    );
    if (!deps.reviewer) {
      try {
        reviewed = await mailWaiting(deps, now);
      } catch (e) {
        failures.push(`could not email the reports to the owner: ${e instanceof Error ? e.message : String(e)}`);
      }
    } else for (const r of waiting) {
      try {
        const verdict = await deps.reviewer.judge(await itemFor(deps, r));
        await apply(deps, r, verdict, now);
        reviewed += 1;
        if (verdict !== 'ok') violations += 1;
        const what = r.target === 'message' ? (r.kind === 'text' ? `"${r.body ?? ''}"` : r.kind === 'gif' ? `a GIF (${r.gif_preview ?? 'no picture kept'})` : 'a voice note') : `the ${r.target.replace('_', ' ')} "${r.body ?? ''}"`;
        decisions.push(`${verdict.toUpperCase()}: ${what}`);
        if (verdict === 'serious') serious.push(`${what}, sent by account ${r.sender ?? 'unknown'} in group ${r.group_id}`);
      } catch (e) {
        failures.push(`${r.message_id}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  } catch (e) {
    failures.push(`could not list the reports: ${e instanceof Error ? e.message : String(e)}`);
  }
  const ok = failures.length === 0;
  try {
    await deps.db.query(`insert into public.job_runs (name, ran_at, ok, closed, failed, detail) values ('report_review', $1, $2, $3, $4, $5)`, [now.toISOString(), ok, reviewed, failures.length, failures.join('\n').slice(0, 4000) || null]);
  } catch (e) {
    failures.push(`could not record the run: ${e instanceof Error ? e.message : String(e)}`);
  }
  const mail = async (subject: string, body: string) => {
    try {
      await deps.alerts.send(subject, body);
    } catch (e) {
      console.error('alert failed', e instanceof Error ? e.message : e);
    }
  };
  // GRUMANI 12 point 4: the only case that ever emails the owner about a person.
  if (serious.length) await mail('Grumani: a serious report', `The review blocked ${serious.length === 1 ? 'this account' : 'these accounts'} from chat at ${now.toISOString()}:\n\n${serious.join('\n')}\n\nThe copies are kept for ${config.chat.reportCopyKeepDays} days.`);
  if (failures.length) await mail('Grumani: the hourly message review failed', `${failures.length} report(s) could not be reviewed at ${now.toISOString()}. They wait for the next hour.\n\n${failures.join('\n')}`);
  if (decisions.length) {
    const digest = (await deps.db.query<{ value: unknown }>(`select value from public.app_config where key = 'review_digest'`))[0]?.value;
    if (digest === true || digest === 'true') await mail('Grumani: what the review decided this hour', decisions.join('\n'));
  }
  return { ran: true, reviewed, violations, failed: failures.length };
}

const describe = (r: Pick<ReportRow, 'target' | 'kind' | 'body'>): string =>
  r.target === 'message' ? (r.kind === 'text' ? `A message: "${r.body ?? ''}"` : r.kind === 'gif' ? 'A GIF' : 'A voice note') : `${r.target === 'nickname' ? 'A nickname' : r.target === 'group_name' ? "A group's name" : "A Grumani's name"}: "${r.body ?? ''}"`;

/**
 * The owner's review: every report not yet emailed (or emailed a day ago and still undecided) goes to the support
 * inbox in one email, each with its own link. Nothing is hidden until he decides. Returns how many were emailed.
 */
async function mailWaiting(deps: ServerDeps, now: Date): Promise<number> {
  const rows = await deps.db.query<ReportRow & { review_token: string | null }>(
    `select distinct on (message_id, group_id, target) message_id, group_id, target, sender, kind, body, gif_preview, voice_path, review_token
     from public.reports where reviewed_at is null and (mailed_at is null or mailed_at <= $1) order by message_id, group_id, target, reported_at limit ${config.chat.reviewBatch}`,
    [new Date(now.getTime() - config.chat.reviewRemindHours * 3_600_000).toISOString()],
  );
  if (!rows.length) return 0;
  const withKeys = rows.map((r) => ({ r, token: r.review_token ?? `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll('-', '') }));
  const lines = withKeys.map(({ r, token }, i) => `${i + 1}. ${describe(r)}\n   ${config.links.review}#${token}`);
  await deps.mailer.send({
    subject: rows.length === 1 ? 'Grumani: 1 report to look at' : `Grumani: ${rows.length} reports to look at`,
    body: `${rows.length === 1 ? 'Someone reported this.' : 'People reported these.'} Open ${rows.length === 1 ? 'the link' : 'each link'} and choose: fine, remove, or remove and block. Nothing changes in the app until you choose.\n\n${lines.join('\n\n')}`,
    replyTo: null,
  });
  for (const { r, token } of withKeys) {
    await deps.db.query(`update public.reports set mailed_at = $4, review_token = $5 where message_id = $1 and group_id = $2 and target = $3 and reviewed_at is null`, [r.message_id, r.group_id, r.target, now.toISOString(), token]);
  }
  return rows.length;
}

async function byToken(deps: ServerDeps, token: string): Promise<(ReportRow & { verdict: Verdict | null; reviewed_at: string | Date | null; n: number | string }) | null> {
  const r = (
    await deps.db.query<ReportRow & { verdict: Verdict | null; reviewed_at: string | Date | null; n: number | string }>(
      `select r.message_id, r.group_id, r.target, r.sender, r.kind, r.body, r.gif_preview, r.voice_path, r.verdict, r.reviewed_at,
              (select count(*)::int from public.reports x where x.message_id = r.message_id and x.group_id = r.group_id and x.target = r.target) as n
       from public.reports r where r.review_token = $1 order by r.reported_at limit 1`,
      [token],
    )
  )[0];
  return r ?? null;
}

/** The owner's review page asks what the link is about. The link's key is the only key. */
export async function reviewLook(deps: ServerDeps, token: string): Promise<{ what: ReportRow['target']; kind: ReviewItem['kind']; text: string | null; pictureUrl: string | null; soundUrl: string | null; reports: number; decided: Verdict | null }> {
  const r = await byToken(deps, token);
  if (!r) throw new ApiFailure(404, 'not_found', 'This link is not valid any more.');
  // A voice note whose recording has gone can still be decided; the page says it cannot be played.
  const item = await itemFor(deps, r).catch(() => ({ kind: 'voice' as const, text: null, pictureUrl: null, soundUrl: null }));
  return { what: r.target, ...item, reports: Number(r.n), decided: r.reviewed_at ? (r.verdict ?? 'ok') : null };
}

/** The owner's answer. Decided once: a second answer changes nothing. */
export async function reviewDecide(deps: ServerDeps, token: string, verdict: Verdict, now: Date): Promise<{ ok: true }> {
  const r = await byToken(deps, token);
  if (!r) throw new ApiFailure(404, 'not_found', 'This link is not valid any more.');
  if (r.reviewed_at) throw new ApiFailure(409, 'decided', 'This one was already decided.');
  await apply(deps, r, verdict, now);
  return { ok: true };
}

/** After a reset, the person gives a new nickname (only then: there is no general renaming). */
export async function newNickname(deps: ServerDeps, userId: string, groupId: string, nickname: string): Promise<{ ok: true }> {
  const checked = checkNickname(nickname);
  if (!checked.ok) throw new ApiFailure(400, `nickname_${checked.reason}`, checked.reason === 'empty' ? 'Type a nickname.' : 'That nickname is too long.');
  await deps.db.transaction(async (tx) => {
    const me = (await tx.query<{ name_reset: boolean }>(`select name_reset from public.members where group_id = $1 and user_id = $2 and state not in ('left', 'removed') for update`, [groupId, userId]))[0];
    if (!me) throw new ApiFailure(404, 'not_found', 'Group not found.');
    if (!me.name_reset) throw new ApiFailure(409, 'not_asked', 'Your nickname cannot be changed.');
    const taken = await tx.query(`select 1 from public.members where group_id = $1 and user_id <> $2 and state not in ('left', 'removed') and lower(nickname) = lower($3)`, [groupId, userId, checked.value]);
    if (taken.length) throw new ApiFailure(409, 'nickname_taken', 'Someone in this group already uses that nickname.');
    await tx.query(`update public.members set nickname = $3, name_reset = false where group_id = $1 and user_id = $2`, [groupId, userId, checked.value]);
    await tx.query(`update public.users set nickname = $2 where id = $1 and nickname = $3`, [userId, checked.value, config.chat.resetNickname]);
  });
  return { ok: true };
}

/** Contact us (02 section 7): a message, and an email only if they want a reply. Kept 30 days, then deleted. */
export async function contactUs(deps: ServerDeps, userId: string, message: string, email: string | null, now: Date): Promise<{ ok: true }> {
  const body = message.trim();
  if (!body) throw new ApiFailure(400, 'empty', 'Type a message.');
  if (body.length > config.chat.contactMaxLength) throw new ApiFailure(400, 'too_long', 'That message is too long.');
  const reply = email?.trim() || null;
  if (reply && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reply)) throw new ApiFailure(400, 'email', "That email doesn't look right.");
  if ((await countRecent(deps.db, userId, 'contact', new Date(now.getTime() - DAY_MS), null)) >= config.chat.contactPerDay) throw new ApiFailure(429, 'slow_down', 'Slow down a little. Try again later.');
  try {
    await deps.mailer.send({ subject: 'Grumani: Contact us', body: `${body}\n\nAccount: ${userId}\nReply to: ${reply ?? 'no email given'}`, replyTo: reply });
  } catch (e) {
    console.error('contact mail failed', e instanceof Error ? e.message : e);
    throw new ApiFailure(503, 'unavailable', "We couldn't send that. Your message is still here.");
  }
  await recordEvent(deps.db, userId, 'contact', true, now);
  await deps.db.query(`insert into public.contact_messages (user_id, body, email, sent_at, delete_at) values ($1, $2, $3, $4, $5)`, [userId, body, reply, now.toISOString(), new Date(now.getTime() + config.chat.contactEmailKeepDays * DAY_MS).toISOString()]);
  return { ok: true };
}

/** The daily tidy: Contact us messages and their emails go after 30 days. */
export async function wipeContact(deps: ServerDeps, now: Date): Promise<void> {
  await deps.db.query(`delete from public.contact_messages where delete_at <= $1`, [now.toISOString()]);
}

/**
 * The rate-limit and wrong-guess rows (one per try, some with a network address) are only ever read back one day at
 * most, so they are deleted after two (M7 security pass: they were kept for ever).
 */
export async function wipeAttempts(deps: ServerDeps, now: Date): Promise<void> {
  await deps.db.query(`delete from public.rate_events where at <= $1`, [new Date(now.getTime() - config.identity.attemptsKeptHours * 3_600_000).toISOString()]);
}
