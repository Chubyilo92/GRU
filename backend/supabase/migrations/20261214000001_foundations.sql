-- M0 foundations. ADDITIVE ONLY (ARCHITECTURE-RULES 5): never edit this file after it ships; add a new migration instead.
-- Every table has row-level security. Clients may only READ what the policies allow; every write goes through an
-- Edge Function with the service role (the server owns the truth).

-- Public switches and numbers the phones may read (BLUEPRINT section 7: app_config).
create table public.app_config (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.app_config (key, value) values
  ('min_app_version', '"0.0.0"'),
  ('gifs_enabled', 'true');
alter table public.app_config enable row level security;
create policy app_config_read on public.app_config for select to anon, authenticated using (true);

-- Invisible app accounts (BLUEPRINT section 5, Identity). The row is created by the server on first open.
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.users enable row level security;
create policy users_read_own on public.users for select to authenticated using (id = auth.uid());

-- Groups. `journey_type` keeps room for a second journey (ARCHITECTURE-RULES 8.1); nothing is hard-coded to one.
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  journey_type text not null default 'grumani' check (journey_type in ('grumani')),
  state text not null default 'building' check (state in ('building', 'born', 'active', 'archived')),
  creator uuid not null references public.users (id),
  timezone text not null,
  created_at timestamptz not null default now()
);
alter table public.groups enable row level security;

create table public.members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  role text not null default 'member' check (role in ('creator', 'member')),
  state text not null default 'active' check (state in ('guest', 'installed', 'active', 'away', 'left', 'removed')),
  last_active timestamptz not null default now(),
  primary key (group_id, user_id)
);
alter table public.members enable row level security;

-- "Is this person in this group right now?" Security definer so the members policy does not call itself.
create function public.is_group_member(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members m
    where m.group_id = gid and m.user_id = auth.uid() and m.state not in ('left', 'removed')
  );
$$;

create policy groups_read_if_member on public.groups for select to authenticated using (public.is_group_member(id));
create policy members_read_if_member on public.members for select to authenticated using (public.is_group_member(group_id));

-- Domain events (ARCHITECTURE-RULES 2): features talk through this table (DayClosed, JobDone, PointsAwarded ...).
-- No policy at all: only the server (service role) can read or write it.
create table public.events (
  id bigint generated always as identity primary key,
  name text not null,
  journey_type text not null default 'grumani' check (journey_type in ('grumani')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
alter table public.events enable row level security;

-- Belt and braces: phones can never write, even if a policy is added by mistake later.
revoke insert, update, delete, truncate on public.app_config, public.users, public.groups, public.members, public.events from anon, authenticated;
revoke all on public.events from anon, authenticated;
