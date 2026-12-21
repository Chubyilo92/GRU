-- Bonus runs and group records (owner, 21 Dec; GRUMANI 4 "Bonus run and group records"). ADDITIVE ONLY
-- (ARCHITECTURE-RULES 5). Owner module (BLUEPRINT 5): Care loop. Phones only READ through /v1; every write goes
-- through the Edge Function.

-- A job's whole score in its game (the round plus the bonus run): what the group records are made of. Null when the
-- game was not timed by the server (a job sent from offline) or the score could not have been made in that time.
alter table public.jobs
  add column run_score integer check (run_score >= 0);

-- When the server saw each person open a job's game today: the clock for fair play (a score must fit the time).
create table public.game_plays (
  group_id uuid not null,
  day date not null,
  kind text not null,
  user_id uuid not null references public.users (id) on delete cascade,
  started_at timestamptz not null,
  foreign key (group_id, day) references public.days (group_id, day) on delete cascade,
  primary key (group_id, day, kind, user_id)
);
alter table public.game_plays enable row level security;
revoke all on public.game_plays from anon, authenticated;

-- The brain's bonus questions, one at a time after the three: each {"question": {...}, "issuedAt": iso,
-- "seconds": n, "answer": {"choice": n, "correct": bool, "at": iso} | null}. The answers never leave the server.
alter table public.quiz_rounds
  add column bonus jsonb not null default '[]'::jsonb;

-- Each person's best whole score in each game, kept for good (owner, 21 Dec: "their highest score should always,
-- per individual, per game, be saved"): across all their groups, raised only when beaten, never lowered. Kept even
-- if the group it was set in is deleted (the group is noted, not required). The base for leaderboards later.
create table public.personal_bests (
  user_id uuid not null references public.users (id) on delete cascade,
  game text not null check (game in ('feed', 'wash', 'brain', 'gym', 'tidy')),
  best integer not null check (best >= 0),
  set_at timestamptz not null,
  group_id uuid,
  primary key (user_id, game)
);
alter table public.personal_bests enable row level security;
revoke all on public.personal_bests from anon, authenticated;
