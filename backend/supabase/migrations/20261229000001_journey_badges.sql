-- M6c the Journey tab: the badges a group and a person have earned (02 section 6). ADDITIVE ONLY (ARCHITECTURE-RULES 5).
-- Owner module: Journey. A row is written once and never removed while the group lives: badges are kept when he
-- slips (GRUMANI 3). The days and both streaks are already kept (public.days, the streak columns).
create table public.badges (
  group_id uuid not null references public.groups (id) on delete cascade,
  journey_type text not null default 'grumani' check (journey_type in ('grumani')),
  -- Null for a badge of the whole group; the person for a badge of their own ("perfect scores").
  user_id uuid references public.users (id) on delete cascade,
  badge text not null check (badge in ('first_full_day', 'seven_day_streak', 'back_to_normal', 'goal_reached', 'perfect_scores')),
  earned_at timestamptz not null
);
alter table public.badges enable row level security;
create unique index badges_group_once on public.badges (group_id, badge) where user_id is null;
create unique index badges_person_once on public.badges (group_id, badge, user_id) where user_id is not null;

-- Phones never read or write this directly: the Journey reads it through /v1.
revoke all on public.badges from anon, authenticated;
