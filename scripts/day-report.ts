/**
 * Read-only report of how the live server's days ran (owner, 21 Dec: "is the timing right?"). For each group with
 * days: its time zone, when Sam was born, and every day: when it opened and closed (UTC and the group's local time),
 * when the close actually ran, and how many jobs were done. No names, nothing written. Run by the "Live check"
 * workflow with report: true.
 */
import { readFileSync } from 'node:fs';

const project = JSON.parse(readFileSync('backend/project.json', 'utf8'));
const ref: string = project.supabase.projectRef;
const mgmt = process.env.SUPABASE_ACCESS_TOKEN ?? '';

async function sql<T>(query: string): Promise<T[]> {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: { authorization: `Bearer ${mgmt}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query, read_only: true }),
  });
  if (!res.ok) throw new Error(`query failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as T[];
}

const local = (iso: string | null, tz: string) => (iso ? new Date(iso).toLocaleString('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }) : '-');

async function main() {
const groups = await sql<{ id: string; timezone: string; state: string; born_at: string | null; dev_seed: boolean; sam_day: number; clock_offset_ms: number }>(
  `select id, timezone, state, born_at, dev_seed, sam_day, clock_offset_ms from public.groups where born_at is not null order by born_at desc limit 20`,
);
console.log(`Server time now: ${new Date().toISOString()}`);
for (const g of groups) {
  console.log(`\nGroup ${g.id.slice(0, 8)} ${g.dev_seed ? '(Care test group)' : ''} · ${g.timezone} · ${g.state} · Sam day ${g.sam_day} · test clock offset ${Math.round(Number(g.clock_offset_ms) / 3600000)} h (${g.clock_offset_ms} ms) · born ${local(g.born_at, g.timezone)} (${g.born_at})`);
  const days = await sql<{ day: string; day_number: number; state: string; opens_at: string; closes_at: string; closed_at: string | null; done: number; total: number; result: string | null }>(
    `select d.day::text as day, d.day_number, d.state, d.opens_at, d.closes_at, d.closed_at,
            (select count(*)::int from public.jobs j where j.group_id = d.group_id and j.day = d.day and j.state in ('done','rescued')) as done,
            (select count(*)::int from public.jobs j where j.group_id = d.group_id and j.day = d.day) as total,
            coalesce(d.outcome, '') || coalesce(' Sam ' || d.sam_day_before || ' -> ' || d.sam_day_after, '') as result
       from public.days d where d.group_id = '${g.id}' order by d.day`,
  );
  if (days.some((d) => d.total > 0 && d.day >= '2026-12-29')) {
    // A test group whose own clock was moved: the last days' jobs, with the group's time and the real time each arrived.
    const jobs = await sql<{ day: string; kind: string; state: string; who: string; done_at: string | null; received_at: string | null; paid: string | null }>(
      `select j.day::text as day, j.kind, j.state, case when u.dev_seed then 'pretend' when j.done_by is null then '-' else 'person' end as who, j.done_at, j.received_at,
              (select min(l.id)::text from public.ledger l where l.ref = 'job:' || j.id) as paid
         from public.jobs j left join public.users u on u.id = coalesce(j.done_by, j.assigned_to)
        where j.group_id = '${g.id}' and j.day >= (select max(day) - 3 from public.days where group_id = '${g.id}') order by j.day, j.done_at nulls last, j.id`,
    );
    for (const j of jobs) console.log(`    job ${j.day} ${j.kind} ${j.state} by ${j.who} · done ${j.done_at ?? '-'} · received ${j.received_at ?? '-'} · ledger row ${j.paid ?? '-'}`);
  }
  for (const d of days) {
    const late = d.closed_at ? Math.round((new Date(d.closed_at).getTime() - new Date(d.closes_at).getTime()) / 60000) : null;
    console.log(`  ${d.day} (day ${d.day_number}) ${d.state}: opens ${local(d.opens_at, g.timezone)}, closes ${local(d.closes_at, g.timezone)}, closed ${d.closed_at ? `${local(d.closed_at, g.timezone)} (${late} min after)` : 'not yet'} · jobs ${d.done}/${d.total}${d.result ? ` · ${d.result.slice(0, 160)}` : ''}`);
  }
}
}

/** M7 security pass: what Supabase's own security advisor lists, and whether the daily backups are there. Read-only. */
async function security() {
  for (const [title, path] of [['Security advisor', 'advisors/security'], ['Backups', 'database/backups']] as const) {
    const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/${path}`, { headers: { authorization: `Bearer ${mgmt}` } });
    const text = await res.text();
    console.log(`\n${title} (${res.status})`);
    try {
      const json = JSON.parse(text);
      if (path.startsWith('advisors')) {
        const lints = (json.lints ?? json) as { level?: string; title?: string; name?: string; detail?: string }[];
        if (!lints.length) console.log('  nothing listed');
        for (const l of lints) console.log(`  ${l.level ?? '?'} · ${l.title ?? l.name ?? '?'} · ${(l.detail ?? '').slice(0, 200)}`);
      } else {
        const backups = (json.backups ?? []) as { inserted_at?: string; status?: string }[];
        console.log(`  point-in-time recovery: ${json.pitr_enabled ? 'on' : 'off'} · daily backups kept: ${backups.length}`);
        for (const b of backups.slice(0, 8)) console.log(`  ${b.inserted_at ?? '?'} ${b.status ?? ''}`);
      }
    } catch {
      console.log(`  ${text.slice(0, 400)}`);
    }
  }
}

main().then(security).catch((e) => {
  console.error(e);
  process.exit(1);
});

