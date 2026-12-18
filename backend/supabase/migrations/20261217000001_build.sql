-- M3 building him together, the reveal and the promise. ADDITIVE ONLY (ARCHITECTURE-RULES 5).
-- Owner module (BLUEPRINT 5): Build owns parts, name_suggestions, name_votes and the build columns on groups;
-- Birth and reveal owns the reveal and promise columns on members. Phones only READ; every write goes through /v1.


alter table public.groups
  add column base text check (base in ('m', 'f', 'n')),
  add column build_ends_at timestamptz,
  add column group_type text check (group_type in ('close_friends', 'family', 'school', 'sports', 'housemates', 'club', 'work', 'other')),
  add column group_type_other text,
  add column group_type_asked boolean not null default false,
  add column mascot_name text,
  -- The finished design at birth (packages/config BuiltLook) and the joke lines for cards nobody picked.
  add column look jsonb,
  add column fill_lines jsonb not null default '[]'::jsonb;

alter table public.members
  add column build_done_at timestamptz,
  add column reveal_seen_at timestamptz,
  add column promised_at timestamptz;

-- One row per card once someone has chosen it (BLUEPRINT 6: open -> picked; unpicked at birth -> randomised).
-- The primary key is the "one claim per part card" rule: two people choosing at once can never both get it.
create table public.parts (
  group_id uuid not null references public.groups (id) on delete cascade,
  card text not null check (card in ('face', 'eyes', 'eyeColour', 'brows', 'nose', 'mouth', 'hair', 'hairColour', 'top', 'bottoms', 'shoes', 'extra')),
  option text not null,
  picked_by uuid references public.users (id) on delete set null,
  state text not null default 'picked' check (state in ('picked', 'randomised')),
  picked_at timestamptz not null default now(),
  primary key (group_id, card)
);
alter table public.parts enable row level security;
-- Nobody sees another person's choice before the reveal: phones never read this table directly (the server sends
-- each person only who picked what, and their own options).

create table public.name_suggestions (
  id bigint generated always as identity primary key,
  group_id uuid not null references public.groups (id) on delete cascade,
  name text not null,
  suggested_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (group_id, suggested_by)
);
alter table public.name_suggestions enable row level security;
create unique index name_suggestions_one_name on public.name_suggestions (group_id, lower(name));

create table public.name_votes (
  group_id uuid not null references public.groups (id) on delete cascade,
  voter uuid not null references public.users (id) on delete cascade,
  suggestion_id bigint not null references public.name_suggestions (id) on delete cascade,
  primary key (group_id, voter)
);
alter table public.name_votes enable row level security;

revoke all on public.parts, public.name_suggestions, public.name_votes from anon, authenticated;
