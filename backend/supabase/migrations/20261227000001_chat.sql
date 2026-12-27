-- M6a chat (GRUMANI.md sections 7, 9 and 12; Doc 2 section 5). ADDITIVE ONLY (ARCHITECTURE-RULES 5).
-- Owner modules (BLUEPRINT 5): Chat owns messages, chat_reads, chat_mutes, chat_counts and voice_files; Admin and
-- safety owns reports and blocks. Phones never touch any of these: they ask through /v1.

-- Messages -------------------------------------------------------------------------------------------------------
-- Text, emoji, GIFs (only Klipy's id and a small picture address) and voice notes (a path in private storage).
-- Sam's own lines have no sender. The wipe job deletes every row 24 hours after it was sent.
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  group_id uuid not null references public.groups (id) on delete cascade,
  -- A person who deletes their account disappears from the chat with no message.
  sender uuid references public.users (id) on delete cascade,
  kind text not null check (kind in ('text', 'gif', 'voice', 'sam', 'card')),
  body text,
  gif_id text,
  gif_preview text,
  voice_path text,
  voice_seconds integer,
  -- Who Sam is speaking to (the person who lost a record), for the one push it sends.
  about uuid,
  -- Hidden for everyone after the review found a violation.
  hidden boolean not null default false,
  sent_at timestamptz not null,
  check (kind in ('sam', 'card') or sender is not null)
);
alter table public.messages enable row level security;
create index messages_by_group on public.messages (group_id, seq);
create index messages_by_time on public.messages (sent_at);

-- Until when each person has read each chat (the unread count and the Chat tab's dot).
create table public.chat_reads (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  read_at timestamptz not null,
  primary key (group_id, user_id)
);
alter table public.chat_reads enable row level security;

-- The mute switch inside each group's chat (chat pushes only).
create table public.chat_mutes (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  primary key (group_id, user_id)
);
alter table public.chat_mutes enable row level security;

-- How many messages people sent in a group on its day, for the pot points (1 for every 3, at most 30 a day).
create table public.chat_counts (
  group_id uuid not null references public.groups (id) on delete cascade,
  day date not null,
  messages integer not null default 0,
  primary key (group_id, day)
);
alter table public.chat_counts enable row level security;

-- Every sound file in private storage and when it must go: 24 hours after it was made, sent or not; a reported
-- one is kept for the review, at most as long as its report copy.
create table public.voice_files (
  path text primary key,
  group_id uuid not null references public.groups (id) on delete cascade,
  owner uuid references public.users (id) on delete set null,
  delete_at timestamptz not null
);
alter table public.voice_files enable row level security;
create index voice_files_due on public.voice_files (delete_at);

-- Report and block -----------------------------------------------------------------------------------------------
-- A copy of each reported message (the chat itself vanishes). Deleted after 30 days.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null,
  group_id uuid not null,
  reporter uuid not null references public.users (id) on delete cascade,
  sender uuid,
  kind text not null,
  body text,
  gif_id text,
  voice_path text,
  reported_at timestamptz not null,
  reviewed_at timestamptz,
  violation boolean,
  unique (message_id, reporter)
);
alter table public.reports enable row level security;

create table public.blocks (
  user_id uuid not null references public.users (id) on delete cascade,
  blocked uuid not null references public.users (id) on delete cascade,
  at timestamptz not null,
  primary key (user_id, blocked),
  check (user_id <> blocked)
);
alter table public.blocks enable row level security;

-- Until when a person cannot send (three violations in 30 days: 7 days).
alter table public.users add column chat_banned_until timestamptz;

-- The pot's history gets its own kind of line for chat points (a check widened: ARCHITECTURE-RULES 5).
alter table public.ledger drop constraint ledger_kind_check;
alter table public.ledger add constraint ledger_kind_check check (kind in ('job', 'perfect_job', 'caress', 'vote', 'creator_bonus', 'pot_bonus', 'purchase', 'chip_in', 'chip_in_back', 'merge', 'dev_gift', 'chat'));
