/**
 * Load test of the real server (run only by hand, by the "Load test (real server)" workflow, and only after the owner
 * said yes: DECISIONS 28 Dec). It answers "how many open apps can the server hold at once?" with a measured number.
 *
 * A few invisible accounts each open the seeded test group (the same one as Me > Care test). Then pretend phones are
 * added in steps. Each phone does what an open app does (config.polling): asks for Home and the open chat every 4 to
 * 15 seconds and for the chat list every 10 to 30. Nothing is written except one chat message per account at the
 * start. For each step it prints how many requests a minute, how long they took (middle, slow 5%) and how many
 * failed, and it stops stepping up at the first step where more than 2% fail or the slow ones pass 3 seconds.
 * At the end every account is deleted and the database is checked for anything left behind.
 */
import { createClient } from '@supabase/supabase-js';
import { config } from '@grumani/config';
import { createApiClient, type ApiClient } from '@grumani/api';
import { readFileSync } from 'node:fs';

const project = JSON.parse(readFileSync('backend/project.json', 'utf8'));
const url: string = project.supabase.url;
const ref: string = project.supabase.projectRef;
const key = process.env.PUBLISHABLE_KEY ?? '';
const mgmt = process.env.SUPABASE_ACCESS_TOKEN ?? '';
const ACCOUNTS = Math.min(12, Math.max(1, Number(process.env.ACCOUNTS ?? 6)));
const STEPS = (process.env.STEPS ?? '25,50,100,200,400').split(',').map((s) => Number(s)).filter((n: number) => n > 0 && n <= 2000);
const STEP_SECONDS = Math.min(300, Math.max(20, Number(process.env.STEP_SECONDS ?? 60)));
const MAX_FAILED = 0.02;
const MAX_SLOW_MS = 3000;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const say = (line: string) => console.log(line);

async function sql(query: string): Promise<Record<string, unknown>[]> {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, { method: 'POST', headers: { authorization: `Bearer ${mgmt}`, 'content-type': 'application/json' }, body: JSON.stringify({ query }) });
  if (!res.ok) throw new Error(`sql ${res.status}: ${await res.text()}`);
  return (await res.json()) as Record<string, unknown>[];
}

interface Account {
  id: string;
  api: ApiClient;
  groupId: string;
}

async function account(): Promise<Account> {
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.session) throw new Error(`anonymous sign-in failed: ${error?.message}`);
  const token = data.session.access_token;
  const api = createApiClient({ baseUrl: `${url}/functions/v1/api`, fetch: fetch as never, headers: { apikey: key, 'x-timezone': 'Europe/London' }, getToken: async () => token });
  const view = await api.devSeed('Europe/London', 5);
  return { id: data.session.user.id, api, groupId: view.groupId };
}

interface Tally {
  ms: number[];
  failed: number;
}

/** One pretend open app: Home and the open chat on the fast-then-slow pace, the chat list on its own. */
async function phone(a: Account, until: number, tally: Tally) {
  const ask = async (call: () => Promise<unknown>) => {
    const t = performance.now();
    try {
      await call();
      tally.ms.push(performance.now() - t);
    } catch {
      tally.failed += 1;
    }
  };
  const loop = async (call: () => Promise<unknown>, pace: { fastMs: number; slowMs: number }) => {
    // Nothing changes during the test, so a real phone would slow down: start fast, then the slow pace.
    await wait(Math.random() * pace.fastMs);
    let gap = pace.fastMs;
    while (Date.now() < until) {
      await ask(call);
      gap = Math.min(pace.slowMs, gap * config.polling.grow);
      await wait(gap);
    }
  };
  await Promise.all([loop(() => a.api.care(a.groupId), config.polling.care), loop(() => a.api.chat(a.groupId), config.polling.chat), loop(() => a.api.chats(), config.polling.chats)]);
}

const at = (sorted: number[], share: number) => Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0);

async function main() {
  say(`Load test of ${url}: ${ACCOUNTS} accounts, steps of ${STEPS.join(', ')} open apps, ${STEP_SECONDS} seconds each.`);
  const accounts: Account[] = [];
  try {
    for (let i = 0; i < ACCOUNTS; i++) accounts.push(await account());
    say(`${accounts.length} accounts made, each with the seeded test group.`);
    for (const a of accounts) await a.api.chatSend(a.groupId, { kind: 'text', text: 'Load test', clientId: crypto.randomUUID() }).catch(() => {});

    say('');
    say('| Open apps | Requests a minute | Middle | Slow 5% | Slowest | Failed |');
    say('|---|---|---|---|---|---|');
    let held = 0;
    for (const phones of STEPS) {
      const tally: Tally = { ms: [], failed: 0 };
      const until = Date.now() + STEP_SECONDS * 1000;
      await Promise.all(Array.from({ length: phones }, (_, k) => phone(accounts[k % accounts.length]!, until, tally)));
      const sorted = tally.ms.sort((x, y) => x - y);
      const total = sorted.length + tally.failed;
      const failedShare = total ? tally.failed / total : 1;
      say(`| ${phones} | ${Math.round((total * 60) / STEP_SECONDS)} | ${at(sorted, 0.5)} ms | ${at(sorted, 0.95)} ms | ${at(sorted, 1)} ms | ${tally.failed} (${(failedShare * 100).toFixed(1)}%) |`);
      if (failedShare > MAX_FAILED || at(sorted, 0.95) > MAX_SLOW_MS) {
        say('');
        say(`Stopped: at ${phones} open apps ${failedShare > MAX_FAILED ? 'more than 2% of requests failed' : 'the slow 5% took over 3 seconds'}.`);
        break;
      }
      held = phones;
      await wait(5000);
    }
    say('');
    say(held ? `**The server held ${held} open apps at once** within the limits (under 2% failed, slow 5% under 3 seconds).` : '**The server did not hold the first step.**');
    say('Each pretend app shares one of a few accounts, so limits that count per account are hit sooner than with real people; the database and the function see the same number of requests.');
  } finally {
    // Always clean up, also after a failure half way.
    const ids = accounts.map((a) => a.id);
    for (const a of accounts) await a.api.deleteAccount().catch(() => {});
    if (ids.length) {
      const list = ids.map((id) => `'${id}'`).join(',');
      const left = await sql(`select (select count(*) from auth.users where id in (${list})) as auth_users, (select count(*) from public.users where id in (${list})) as users, (select count(*) from public.members where user_id in (${list})) as members`).catch(() => [{ error: 1 }]);
      const clean = Object.values(left[0] ?? {}).every((v) => Number(v) === 0);
      say('');
      say(clean ? 'Clean-up: every test account is deleted, nothing left behind.' : `Clean-up FAILED, rows left: ${JSON.stringify(left[0])}`);
      if (!clean) process.exitCode = 1;
    }
  }
}

main().catch((e) => {
  say(`FAIL  ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
