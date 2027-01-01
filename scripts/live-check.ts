/**
 * Live check of M2 against the real Supabase project (run by the "Live check" GitHub workflow).
 * Two invisible accounts play phone 1 and phone 2: create a group, join it with the code, see each other,
 * reset the link, refuse the old code, remove, notices, then both accounts are deleted and the database is
 * checked for any row left behind. Prints one line per step; exits 1 on the first failure.
 */
import { createClient } from '@supabase/supabase-js';
import { createApiClient } from '@grumani/api';
import { readFileSync } from 'node:fs';

const project = JSON.parse(readFileSync('backend/project.json', 'utf8'));
const url: string = project.supabase.url;
const ref: string = project.supabase.projectRef;
const key = process.env.PUBLISHABLE_KEY ?? '';
const mgmt = process.env.SUPABASE_ACCESS_TOKEN ?? '';

let failed = false;
function check(name: string, ok: boolean, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failed = true;
}

async function person() {
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.session) throw new Error(`anonymous sign-in failed: ${error?.message}`);
  const token = data.session.access_token;
  const api = createApiClient({ baseUrl: `${url}/functions/v1/api`, fetch: fetch as never, headers: { apikey: key }, getToken: async () => token });
  return { id: data.session.user.id, api };
}

async function sql(query: string): Promise<Record<string, unknown>[]> {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: { authorization: `Bearer ${mgmt}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`sql ${res.status}: ${await res.text()}`);
  return (await res.json()) as Record<string, unknown>[];
}

async function main() {
  check('server answers', (await createApiClient({ baseUrl: `${url}/functions/v1/api`, fetch: fetch as never, headers: { apikey: key } }).health()).ok === true);

  const p1 = await person();
  const p2 = await person();
  check('two invisible accounts made', Boolean(p1.id && p2.id && p1.id !== p2.id));

  const me1 = await p1.api.me();
  check('new account has no groups', me1.groups.length === 0);

  // Goes server > RevenueCat and back with the secret key: a new account owns nothing, and an unanswered store throws.
  const store = await p1.api.storeSync().catch((e: unknown) => String(e));
  check('the server can look a person up in RevenueCat', typeof store === 'object' && !store.plusActive && !store.found, JSON.stringify(store));

  // Real mail, end to end (M7): Contact us goes through Amazon SES to the support inbox. Reports use the same sender.
  const mail = await p1.api.contact('Live check: a test message from the automatic check. Nothing to do.').catch((e: unknown) => `${String(e)} status ${(e as { status?: number }).status ?? '?'}`);
  check('Contact us sends a real email to the support inbox', typeof mail === 'object' && mail.ok === true, JSON.stringify(mail));

  const g = await p1.api.createGroup({ nickname: 'Sam', groupName: 'Live check', groupSize: 5, timezone: 'Europe/London' });
  check('phone 1 creates a group', g.memberCount === 1 && g.role === 'creator', `code ${g.inviteCode.length} letters`);
  check('invite code is 8 letters with no confusing ones', /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/.test(g.inviteCode));

  const preview = await p2.api.redeem({ code: g.inviteCode.toLowerCase() });
  check('phone 2 enters the code (lower case) and sees the group', preview.result === 'preview' && preview.groupName === 'Live check');
  const taken = await p2.api.redeem({ code: g.inviteCode, nickname: 'sam' });
  check('same nickname is refused', taken.result === 'nickname_taken');
  const joined = await p2.api.redeem({ code: g.inviteCode, nickname: 'Alex' });
  check('phone 2 joins', joined.result === 'joined');

  const view1 = await p1.api.group(g.id);
  const view2 = await p2.api.group(g.id);
  check('both phones see 2 members', view1.memberCount === 2 && view2.memberCount === 2);
  check('phone 2 is a member, phone 1 the creator', view2.role === 'member' && view1.members.some((m) => m.nickname === 'Sam' && m.role === 'creator'));

  const fresh = await p1.api.resetInvite(g.id);
  check('reset gives a new code', fresh.inviteCode !== g.inviteCode);
  const p3 = await person();
  const old = await p3.api.redeem({ code: g.inviteCode });
  check('old code says the link changed', old.result === 'refused' && old.reason === 'link_changed');

  let notMember = false;
  try {
    await p2.api.removeMember(g.id, p1.id);
  } catch {
    notMember = true;
  }
  check('a member cannot remove the creator', notMember);

  await p1.api.removeMember(g.id, p2.id);
  const me2 = await p2.api.me();
  check('removed person gets "no longer in" notice', me2.notices.some((n) => n.kind === 'no_longer_in' && n.groupName === 'Live check') && me2.groups.length === 0);
  const back = await p2.api.redeem({ code: fresh.inviteCode });
  check('removed person cannot rejoin', back.result === 'refused' && back.reason === 'removed');

  const wrong = [];
  for (let i = 0; i < 11; i++) wrong.push((await p3.api.redeem({ code: 'ZZZZZZZZ' })).result);
  check('too many wrong guesses are slowed down', wrong.at(-1) === 'too_many_guesses', wrong.slice(-2).join(','));

  const apple = await fetch(`${url}/functions/v1/api/v1/apple/notifications`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'payload=not-a-real-token' });
  check('Apple notification address answers and rejects a fake message', apple.status >= 400 && apple.status < 500, `status ${apple.status}`);

  const ids = [p1.id, p2.id, p3.id];
  for (const p of [p1, p2, p3]) await p.api.deleteAccount();
  const list = ids.map((id) => `'${id}'`).join(',');
  const left = await sql(`select
    (select count(*) from auth.users where id in (${list})) as auth_users,
    (select count(*) from public.users where id in (${list})) as users,
    (select count(*) from public.members where user_id in (${list})) as members,
    (select count(*) from public.notices where user_id in (${list})) as notices,
    (select count(*) from public.apple_tokens where user_id in (${list})) as apple_tokens,
    (select count(*) from public.groups where id = '${g.id}') as test_group`);
  const row = left[0] ?? {};
  const all = Object.values(row).every((v) => Number(v) === 0);
  check('deleting the accounts leaves nothing behind (and the empty group is gone)', all, JSON.stringify(row));

  const cron = await sql(`select count(*) as jobs from cron.job where command ilike '%run_daily_maintenance%'`);
  check('daily cleanup job is scheduled', Number(cron[0]?.jobs) === 1);

  if (failed) process.exit(1);
}

main().catch((e) => {
  const more = e as { status?: number; code?: string };
  console.log(`FAIL  ${e instanceof Error ? e.message : String(e)}${more.status ? `  (status ${more.status}, ${more.code ?? ''})` : ''}`);
  process.exit(1);
});
