-- M2 identity and groups. ADDITIVE ONLY (ARCHITECTURE-RULES 5): never edit this file after it ships.
-- Owner modules (BLUEPRINT 5): Identity owns users, guests, apple_tokens, merge_tickets; Groups owns groups, members,
-- old_invite_codes; notices and rate_events are shared plumbing written only by the server.
-- Phones still only READ; every write goes through the /v1 Edge Function (the server owns the truth).

-- Numbers the database enforces itself, copied from packages/config (a test checks they match).
insert into public.app_config (key, value) values
  ('max_members', '12'),
  ('max_groups_per_person', '10'),
  ('cleanup_after_days', '30'),
  ('away_after_days', '2')
on conflict (key) do nothing;

-- Identity -------------------------------------------------------------------------------------------------------
alter table public.users
  add column nickname text,
  add column kind text not null default 'app' check (kind in ('app', 'web')),
  add column backup_provider text check (backup_provider in ('apple', 'google')),
  add column last_seen_at timestamptz not null default now();

-- Web guests: a person who built on the web page without the app (an anonymous account made in the browser).
create table public.guests (
  user_id uuid primary key references public.users (id) on delete cascade,
  personal_code text not null unique,
  linked_user uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.guests enable row level security;
create policy guests_read_own on public.guests for select to authenticated using (user_id = auth.uid());

-- Sign in with Apple refresh tokens, kept only so they can be revoked when the account is deleted (Apple 5.1.1(v)).
create table public.apple_tokens (
  user_id uuid primary key references public.users (id) on delete cascade,
  refresh_token text not null,
  client_id text not null,
  created_at timestamptz not null default now()
);
alter table public.apple_tokens enable row level security;

-- A one-time ticket that lets a fresh account be merged into a backed-up one after "Sign in to your backup".
create table public.merge_tickets (
  ticket text primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  expires_at timestamptz not null
);
alter table public.merge_tickets enable row level security;

-- Groups ---------------------------------------------------------------------------------------------------------
alter table public.groups
  add column name text,
  add column invite_code text unique,
  add column group_size integer check (group_size between 1 and 12),
  add column born_at timestamptz,
  add column timezone_changed boolean not null default false,
  add column archived_at timestamptz;
-- `groups.creator` always names someone in the group: before an account is removed the server passes the group on
-- (packages/core nextCreator); a group with nobody else in it goes with its last person.

-- Codes retired by "Reset invite link", so an old link can say "This invite link has been changed."
create table public.old_invite_codes (
  code text primary key,
  group_id uuid not null references public.groups (id) on delete cascade,
  retired_at timestamptz not null default now()
);
alter table public.old_invite_codes enable row level security;

alter table public.members
  add column nickname text,
  add column joined_at timestamptz not null default now(),
  add column last_care_at timestamptz,
  add column away_since timestamptz,
  add column left_at timestamptz;

-- One creator per group at a time.
create unique index members_one_creator on public.members (group_id)
  where role = 'creator' and state in ('guest', 'installed', 'active', 'away');

create index members_by_user on public.members (user_id);

-- The two caps, enforced inside the database so two people tapping at once can never break them:
-- a group has at most 12 people, and a person is in at most 10 groups (GRUMANI 5, BLUEPRINT 7).
create function public.enforce_member_caps() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  max_members integer := (select (value #>> '{}')::integer from public.app_config where key = 'max_members');
  max_groups integer := (select (value #>> '{}')::integer from public.app_config where key = 'max_groups_per_person');
  in_group constant text[] := array['guest', 'installed', 'active', 'away'];
begin
  if not (new.state = any (in_group)) then return new; end if;
  if tg_op = 'UPDATE' and old.state = any (in_group) and old.user_id = new.user_id and old.group_id = new.group_id then
    return new;
  end if;
  -- Lock the group row so concurrent joins are counted one after the other.
  perform 1 from public.groups where id = new.group_id for update;
  if (select count(*) from public.members
      where group_id = new.group_id and state = any (in_group) and user_id <> new.user_id) >= max_members then
    raise exception 'group_full' using errcode = 'P0001';
  end if;
  if (select count(*) from public.members m join public.groups g on g.id = m.group_id
      where m.user_id = new.user_id and m.state = any (in_group) and g.state <> 'archived' and m.group_id <> new.group_id) >= max_groups then
    raise exception 'too_many_groups' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger members_caps before insert or update on public.members
  for each row execute function public.enforce_member_caps();

-- One-time sheets for a person ("You're no longer in [group]", "You're now in charge of [group]",
-- "Some groups were left out"). The server writes them; the phone reads its own and marks them seen through /v1.
create table public.notices (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  kind text not null check (kind in ('no_longer_in', 'now_in_charge', 'groups_left_out')),
  group_id uuid references public.groups (id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
alter table public.notices enable row level security;
create policy notices_read_own on public.notices for select to authenticated using (user_id = auth.uid());
create index notices_by_user on public.notices (user_id) where seen_at is null;

-- Rate limits and code guess limits (one row per attempt). Server only.
create table public.rate_events (
  id bigint generated always as identity primary key,
  actor text not null,
  action text not null,
  ok boolean not null default true,
  at timestamptz not null default now()
);
alter table public.rate_events enable row level security;
create index rate_events_lookup on public.rate_events (actor, action, at);

-- Phones never write; the server never needs to grant them anything here.
revoke insert, update, delete, truncate on public.guests, public.notices from anon, authenticated;
revoke all on public.apple_tokens, public.merge_tickets, public.old_invite_codes, public.rate_events from anon, authenticated;

-- Nobody reads another person's invite code through the groups table from the web key: members only (existing policy).

-- Daily maintenance (cleanup job and away marking) ---------------------------------------------------------------
-- The same rules as packages/core (isAbandonedGuest, isAbandonedUnbornGroup, shouldGoAway); backend/tests prove the
-- two agree at the boundaries. `now_ts` is passed in so the mocked clock can test them.

create function public.cleanup_abandoned(now_ts timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  days integer := (select (value #>> '{}')::integer from public.app_config where key = 'cleanup_after_days');
  cutoff timestamptz := now_ts - make_interval(days => days);
  groups_removed integer;
  guests_removed integer;
begin
  -- Unborn groups: still being built 30 days after they were made.
  delete from public.groups where state = 'building' and created_at <= cutoff;
  get diagnostics groups_removed = row_count;
  -- Abandoned web guests: never linked to an app account in 30 days.
  create temporary table abandoned on commit drop as
    select g.user_id from public.guests g where g.linked_user is null and g.created_at <= cutoff;
  -- A group they created and nobody else is in goes with them.
  delete from public.groups gr where gr.creator in (select user_id from abandoned)
    and not exists (select 1 from public.members m where m.group_id = gr.id and m.user_id <> gr.creator
                    and m.state in ('guest', 'installed', 'active', 'away'));
  -- Any other group they created passes on, exactly as packages/core nextCreator chooses: app members before away
  -- members before web guests, then whoever joined first.
  create temporary table handover on commit drop as
    select gr.id as group_id, gr.creator as old_creator, (
      select m.user_id from public.members m
      where m.group_id = gr.id and m.user_id <> gr.creator and m.state in ('guest', 'installed', 'active', 'away')
      order by case m.state when 'away' then 1 when 'guest' then 2 else 0 end, m.joined_at, m.user_id::text limit 1
    ) as new_creator
    from public.groups gr where gr.creator in (select user_id from abandoned);
  update public.members m set role = 'member' from handover h where m.group_id = h.group_id and m.user_id = h.old_creator;
  update public.members m set role = 'creator' from handover h where m.group_id = h.group_id and m.user_id = h.new_creator;
  update public.groups gr set creator = h.new_creator from handover h where gr.id = h.group_id;
  insert into public.notices (user_id, kind, group_id, payload)
    select h.new_creator, 'now_in_charge', h.group_id, jsonb_build_object('groupName', gr.name)
    from handover h join public.groups gr on gr.id = h.group_id
    join public.users u on u.id = h.new_creator where u.kind = 'app';
  -- Deleting the sign-in removes the person (users, guests and member rows follow).
  delete from auth.users where id in (select user_id from abandoned);
  get diagnostics guests_removed = row_count;
  -- Old attempts and expired tickets are not kept.
  delete from public.rate_events where at <= now_ts - interval '2 days';
  delete from public.merge_tickets where expires_at <= now_ts;
  return jsonb_build_object('groups', groups_removed, 'guests', guests_removed);
end;
$$;

create function public.mark_away(now_ts timestamptz) returns integer
language plpgsql security definer set search_path = public as $$
declare
  days integer := (select (value #>> '{}')::integer from public.app_config where key = 'away_after_days');
  marked integer;
begin
  update public.members m set state = 'away', away_since = now_ts
  from public.groups g
  where g.id = m.group_id and g.state in ('born', 'active') and m.state = 'active'
    and coalesce(m.last_care_at, m.joined_at) <= now_ts - make_interval(days => days);
  get diagnostics marked = row_count;
  return marked;
end;
$$;

create function public.run_daily_maintenance() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  result jsonb;
begin
  result := public.cleanup_abandoned(now());
  return result || jsonb_build_object('away', public.mark_away(now()));
end;
$$;

revoke all on function public.cleanup_abandoned(timestamptz), public.mark_away(timestamptz), public.run_daily_maintenance(),
  public.enforce_member_caps() from public, anon, authenticated;

-- Schedule it once a day where pg_cron exists (Supabase); local test databases simply skip this.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    perform cron.schedule('grumani-daily-maintenance', '17 3 * * *', 'select public.run_daily_maintenance()');
  end if;
end;
$$;
