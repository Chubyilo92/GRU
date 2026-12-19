-- M4a care loop: the day, the jobs, Sam's progress and the dev tools. ADDITIVE ONLY (ARCHITECTURE-RULES 5).
-- Owner modules (BLUEPRINT 5): Sam state owns the progress columns on groups; Care loop owns days, jobs and the
-- streak columns on members; job_runs and server_settings are server plumbing. Phones only READ through /v1;
-- every write goes through the Edge Function (the server owns the truth).

-- Sam state: one number (his day) plus what the progress rules need to remember (GRUMANI 2 and 3).
alter table public.groups
  add column sam_day integer not null default 0 check (sam_day between 0 and 30),
  add column best_day integer not null default 0 check (best_day between 0 and 30),
  add column goal_warning boolean not null default false,
  add column group_streak integer not null default 0,
  add column best_group_streak integer not null default 0,
  -- The last day close moved him back (he is Sad until the group does a job).
  add column slipped_back boolean not null default false,
  -- The key of the line Sam said last, so the same line never shows twice in a row (GRUMANI 8).
  add column last_line_key text,
  -- Dev tools only (M4a): a seeded test group, and how far its own clock has been skipped ahead.
  add column dev_seed boolean not null default false,
  add column clock_offset_ms bigint not null default 0 check (clock_offset_ms >= 0);

-- Only a seeded test group can ever have a skipped clock.
alter table public.groups add constraint groups_clock_only_for_dev check (dev_seed or clock_offset_ms = 0);

alter table public.members
  add column streak integer not null default 0,
  add column best_streak integer not null default 0,
  -- Closed days in a row with no job and no caress (2 -> marked away, GRUMANI 5).
  add column idle_days integer not null default 0;

alter table public.users
  add column dev_seed boolean not null default false;

-- One row per group per day (BLUEPRINT 6: open -> rescue only -> closing -> closed; the phase between open and
-- closed is worked out from the four times, never stored).
create table public.days (
  group_id uuid not null references public.groups (id) on delete cascade,
  -- The local date (group's time zone) on which the day opened at 4:00am.
  day date not null,
  journey_type text not null default 'grumani' check (journey_type in ('grumani')),
  -- Calendar days since the birth day (0 = the day he was born).
  day_number integer not null,
  state text not null default 'open' check (state in ('open', 'closed')),
  opens_at timestamptz not null,
  jobs_from timestamptz not null,
  rescue_from timestamptz not null,
  closes_at timestamptz not null,
  -- Filled in once, when the day is scored at 4:00am.
  outcome text check (outcome in ('full', 'so_close', 'slipped', 'nothing', 'warning', 'frozen')),
  jobs_total integer,
  jobs_done integer,
  sam_day_before integer,
  sam_day_after integer,
  closed_at timestamptz,
  -- What Sam is saying today (mood, who he names, and the line), kept so it does not change on every look.
  line_mood text,
  line_names text,
  line_key text,
  line_text text,
  primary key (group_id, day)
);
alter table public.days enable row level security;
create index days_open_by_close on public.days (closes_at) where state = 'open';

-- Jobs and caresses (BLUEPRINT 6: assigned -> done | missed | rescued | caressed).
create table public.jobs (
  id bigint generated always as identity primary key,
  group_id uuid not null,
  day date not null,
  journey_type text not null default 'grumani' check (journey_type in ('grumani')),
  kind text not null check (kind in ('meal', 'breakfast', 'lunch', 'dinner', 'shower', 'morning_shower', 'night_shower', 'brain', 'gym', 'tidy', 'caress')),
  -- Whose it is. Null when that person left mid-day: anyone may rescue it at once.
  assigned_to uuid references public.users (id) on delete set null,
  state text not null default 'assigned' check (state in ('assigned', 'done', 'rescued', 'missed', 'caressed')),
  done_by uuid references public.users (id) on delete set null,
  -- When it counts as done (the phone's time for a job finished offline) and when it reached the server.
  done_at timestamptz,
  received_at timestamptz,
  perfect boolean,
  -- False for a caress by someone whose task today is a real job (anyone can caress any time).
  on_rota boolean not null default true,
  foreign key (group_id, day) references public.days (group_id, day) on delete cascade
);
alter table public.jobs enable row level security;
-- One of each real job per group per day; one caress per person per day ("counts once a day").
create unique index jobs_one_of_each on public.jobs (group_id, day, kind) where kind <> 'caress';
create unique index jobs_one_caress on public.jobs (group_id, day, assigned_to) where kind = 'caress';
create index jobs_by_person on public.jobs (assigned_to, day);

-- A record of every scheduled run (the 4am close), so a failure can be seen and alerted on.
create table public.job_runs (
  id bigint generated always as identity primary key,
  name text not null,
  ran_at timestamptz not null default now(),
  ok boolean not null,
  closed integer not null default 0,
  failed integer not null default 0,
  detail text
);
alter table public.job_runs enable row level security;
create index job_runs_recent on public.job_runs (name, ran_at desc);

-- Server-only settings: the secret the scheduler sends, and where the function lives (set by the deploy).
create table public.server_settings (
  key text primary key,
  value text not null
);
alter table public.server_settings enable row level security;
insert into public.server_settings (key, value) values ('cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));

-- Phones never read or write any of this directly.
revoke all on public.days, public.jobs, public.job_runs, public.server_settings from anon, authenticated;

-- Dev tools (the seeded group and the clock skip) work only while this switch is on. It is turned off before the
-- store launch (M7).
insert into public.app_config (key, value) values ('dev_tools', 'true') on conflict (key) do nothing;

-- Someone leaving or being removed mid-day leaves their undone job open for anyone to rescue at once (GRUMANI 4),
-- and their unused caress goes. A web guest who gets the app keeps their jobs under the new account.
create function public.care_follow_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id <> old.user_id then
    update public.jobs set assigned_to = new.user_id where group_id = new.group_id and assigned_to = old.user_id;
    update public.jobs set done_by = new.user_id where group_id = new.group_id and done_by = old.user_id;
  elsif new.state in ('left', 'removed') and old.state not in ('left', 'removed') then
    delete from public.jobs j using public.days d
      where d.group_id = j.group_id and d.day = j.day and d.state = 'open'
        and j.group_id = new.group_id and j.assigned_to = new.user_id and j.kind = 'caress' and j.state = 'assigned';
    update public.jobs j set assigned_to = null from public.days d
      where d.group_id = j.group_id and d.day = j.day and d.state = 'open'
        and j.group_id = new.group_id and j.assigned_to = new.user_id and j.kind <> 'caress' and j.state = 'assigned';
  end if;
  return new;
end;
$$;
create trigger members_care_follow after update on public.members
  for each row execute function public.care_follow_member();
revoke all on function public.care_follow_member() from public, anon, authenticated;

-- The 4am close (BLUEPRINT 4). The rules live in the Edge Function (the same code as packages/core), so the
-- scheduler only knocks on it every 15 minutes (time zones sit on the hour, half hour or quarter hour). A day is
-- also closed the moment anyone looks at the group, so a late knock closes the day late, never skips it.
create function public.request_day_close() returns void
language plpgsql security definer set search_path = public as $$
declare
  target text := (select value from public.server_settings where key = 'function_url');
  secret text := (select value from public.server_settings where key = 'cron_secret');
begin
  if target is null or secret is null then return; end if;
  if not exists (select 1 from pg_extension where extname = 'pg_net') then return; end if;
  execute 'select net.http_post(url := $1, headers := $2, body := $3)'
    using target || '/v1/jobs/close-days', jsonb_build_object('content-type', 'application/json', 'x-cron-secret', secret), '{}'::jsonb;
end;
$$;
revoke all on function public.request_day_close() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net;
  end if;
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    perform cron.schedule('grumani-day-close', '*/15 * * * *', 'select public.request_day_close()');
  end if;
end;
$$;
