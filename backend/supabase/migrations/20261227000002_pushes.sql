-- M6a pushes (GRUMANI.md sections 9 and 16.7 to 16.10). ADDITIVE ONLY (ARCHITECTURE-RULES 5).
-- Owner module (BLUEPRINT 5): Notifications owns push_tokens and notification_log. Phones never touch these.

-- Where to reach each phone (an Expo push token). A person can have several phones; a token belongs to one person.
create table public.push_tokens (
  token text primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null
);
alter table public.push_tokens enable row level security;
create index push_tokens_by_user on public.push_tokens (user_id);

-- Every push that was sent, so the rules can be proven: one per slot per person per day, and at most 2 group pings
-- a day per group. `pings` lists the groups this push counted as a group ping for.
create table public.notification_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  kind text not null check (kind in ('morning', 'reminder', 'rescue', 'birth', 'away', 'nudge', 'chat', 'record')),
  -- The person's own calendar day when it was sent.
  local_day date not null,
  local_hour integer not null,
  groups uuid[] not null default '{}',
  pings uuid[] not null default '{}',
  title text not null,
  body text not null,
  sent_at timestamptz not null
);
alter table public.notification_log enable row level security;
-- A slot goes to a person once a day, whatever happens (two knocks at once cannot send it twice).
create unique index notification_once_per_slot on public.notification_log (user_id, kind, local_day) where kind in ('morning', 'reminder', 'rescue');
create index notification_by_time on public.notification_log (sent_at);
