-- M4b: the mini-games' scores, the brain quiz (checked on the server) and the group vote. ADDITIVE ONLY
-- (ARCHITECTURE-RULES 5). Owner modules (BLUEPRINT 5): Care loop owns the score columns and the quiz tables;
-- Group vote owns votes and vote_ballots. Phones only READ through /v1; every write goes through the Edge Function.

-- A job's score ("caught 31 of 36"); `perfect` already exists (M4a). Null for a job done without a game.
alter table public.jobs
  add column score_got integer check (score_got >= 0),
  add column score_of integer check (score_of >= 0);

-- The brain quiz: the questions (with their answers, which never leave the server), when the 30 seconds started and
-- the answers given. One round per person per group per day (one attempt per job per day, GRUMANI 4).
create table public.quiz_rounds (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  day date not null,
  user_id uuid not null references public.users (id) on delete cascade,
  questions jsonb not null,
  started_at timestamptz not null,
  -- One entry per question in order: {"choice": n, "correct": bool, "at": iso} or null while unanswered.
  answers jsonb not null default '[null, null, null]'::jsonb,
  -- Set when the job is handed in (the score is then on the job).
  finished_at timestamptz,
  foreign key (group_id, day) references public.days (group_id, day) on delete cascade,
  unique (group_id, day, user_id)
);
alter table public.quiz_rounds enable row level security;

-- Trivia a person has seen (they see nothing twice until they have seen the whole bank; then the list starts again).
create table public.quiz_seen (
  user_id uuid not null references public.users (id) on delete cascade,
  question integer not null,
  seen_at timestamptz not null default now(),
  primary key (user_id, question)
);
alter table public.quiz_seen enable row level security;

-- The group vote: where the group is in its own order of questions.
alter table public.groups
  add column vote_cursor integer not null default 0;

create table public.votes (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  day date not null,
  journey_type text not null default 'grumani' check (journey_type in ('grumani')),
  question text not null,
  -- Who can be voted for: the members active when it opened (away members cannot be voted for).
  candidates jsonb not null,
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  -- Sent into the chat when it opened; wiped with the chat 24 hours later (GRUMANI 4, decided 14 Dec).
  created_at timestamptz not null default now(),
  unique (group_id, day)
);
alter table public.votes enable row level security;

-- One ballot each. Anonymous: only the counts ever leave the server; who voted is kept only so nobody votes twice.
create table public.vote_ballots (
  vote_id uuid not null references public.votes (id) on delete cascade,
  voter uuid not null references public.users (id) on delete cascade,
  choice uuid not null,
  cast_at timestamptz not null,
  primary key (vote_id, voter)
);
alter table public.vote_ballots enable row level security;

-- Phones never read or write any of this directly.
revoke all on public.quiz_rounds, public.quiz_seen, public.votes, public.vote_ballots from anon, authenticated;
