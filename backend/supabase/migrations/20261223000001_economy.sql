-- M5 economy and purchases (GRUMANI.md section 7). ADDITIVE ONLY (ARCHITECTURE-RULES 5).
-- Owner modules (BLUEPRINT 5): Economy owns wallets, ledger, owned_items, outfit_changes, spend_* and the outfit and
-- room columns on groups; Purchases owns purchases, premium_intents, entitlements and plus_takes. Phones never touch
-- any of these: they ask through /v1.

-- The person's own phone time zone (the daily cap runs 4am to 4am there, and Grumani+'s week turns over there).
alter table public.users add column timezone text;

-- Wallets --------------------------------------------------------------------------------------------------------
-- One per person (points work in every group) and one pot per group. The numbers here are only ever moved by the
-- ledger's own trigger, and can never go below zero.
create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('personal', 'pot')),
  -- Emptied when the account or the group goes; the ledger rows stay, tied to nobody.
  user_id uuid unique references public.users (id) on delete set null,
  group_id uuid unique references public.groups (id) on delete set null,
  points integer not null default 0 check (points >= 0),
  -- Every point ever earned (the leaderboard). Spending never lowers it.
  lifetime integer not null default 0 check (lifetime >= 0),
  check (kind = 'pot' or group_id is null),
  check (kind = 'personal' or user_id is null)
);
alter table public.wallets enable row level security;

-- The ledger: every point movement, append only. A mistake is put right by a new row, never by changing an old one.
create table public.ledger (
  id bigint generated always as identity primary key,
  wallet_id uuid not null references public.wallets (id),
  kind text not null check (kind in ('job', 'perfect_job', 'caress', 'vote', 'creator_bonus', 'pot_bonus', 'purchase', 'chip_in', 'chip_in_back', 'merge', 'dev_gift')),
  -- What it does to the balance, and to the lifetime points.
  points integer not null,
  lifetime integer not null default 0,
  -- What it is for ("job:123"): the same thing is never paid twice.
  ref text not null,
  -- Where it happened, for the wallet sheet and today's numbers (plain ids: nothing here is ever rewritten).
  group_id uuid,
  group_day date,
  -- The person's own 4am-to-4am day, for rows the daily cap counts; null for everything outside it.
  cap_day date,
  item text,
  at timestamptz not null,
  unique (wallet_id, kind, ref)
);
alter table public.ledger enable row level security;
create index ledger_by_wallet on public.ledger (wallet_id, id desc);
create index ledger_cap on public.ledger (wallet_id, cap_day) where cap_day is not null;

create function public.ledger_apply() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.wallets set points = points + new.points, lifetime = lifetime + new.lifetime where id = new.wallet_id;
  return new;
end;
$$;
create trigger ledger_moves_wallet after insert on public.ledger for each row execute function public.ledger_apply();

create function public.ledger_is_append_only() returns trigger
language plpgsql set search_path = public as $$
begin
  raise exception 'the ledger is append only' using errcode = 'P0001';
end;
$$;
create trigger ledger_no_edit before update or delete on public.ledger for each row execute function public.ledger_is_append_only();
create trigger ledger_no_empty before truncate on public.ledger for each statement execute function public.ledger_is_append_only();

-- A wallet's numbers may only change from inside the ledger's trigger, and a wallet starts empty.
create function public.wallet_only_by_ledger() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.points <> 0 or new.lifetime <> 0 then raise exception 'a wallet starts empty' using errcode = 'P0001'; end if;
  elsif (new.points <> old.points or new.lifetime <> old.lifetime) and pg_trigger_depth() < 2 then
    raise exception 'a wallet only moves through the ledger' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger wallets_guard before insert or update on public.wallets for each row execute function public.wallet_only_by_ledger();

-- What Sam owns --------------------------------------------------------------------------------------------------
create table public.owned_items (
  id uuid primary key default gen_random_uuid(),
  -- It belongs to this Sam, and stays if the buyer leaves.
  group_id uuid not null references public.groups (id) on delete cascade,
  item text not null,
  colour integer not null check (colour >= 0),
  -- points: one person's own; group: a spending vote; store: £1.99, kept forever; plus: taken with Grumani+.
  source text not null check (source in ('points', 'group', 'store', 'plus')),
  -- Who paid ("Bought by Sara"); empty for a group buy, and once that person deletes their account.
  bought_by uuid references public.users (id) on delete set null,
  at timestamptz not null,
  -- A refunded £1.99 purchase.
  revoked_at timestamptz,
  unique (group_id, item, colour)
);
alter table public.owned_items enable row level security;

alter table public.groups
  -- What he wears (packages/config Outfit); null is the outfit the group first chose.
  add column outfit jsonb,
  add column outfit_by uuid references public.users (id) on delete set null,
  -- What is in each spot of his room; an empty spot has its free starter.
  add column room jsonb not null default '{}'::jsonb;

create table public.outfit_changes (
  id bigint generated always as identity primary key,
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid references public.users (id) on delete set null,
  day date not null,
  outfit jsonb not null,
  at timestamptz not null
);
alter table public.outfit_changes enable row level security;
create index outfit_changes_recent on public.outfit_changes (group_id, id desc);

-- The leaderboard's dot: who was #1 when this member last opened it.
alter table public.members add column leader_seen uuid;

-- Spending votes and chipping in --------------------------------------------------------------------------------
create table public.spend_votes (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  item text not null,
  colour integer not null,
  price integer not null check (price > 0),
  asked_by uuid references public.users (id) on delete set null,
  -- Who has a say: the members active in the last 7 days when it opened.
  voters jsonb not null,
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  state text not null default 'open' check (state in ('open', 'passed', 'tie', 'failed', 'cancelled')),
  closed_at timestamptz
);
alter table public.spend_votes enable row level security;
-- One open spending vote per group at a time.
create unique index spend_votes_one_open on public.spend_votes (group_id) where state = 'open';
create index spend_votes_due on public.spend_votes (closes_at) where state = 'open';

create table public.spend_ballots (
  vote_id uuid not null references public.spend_votes (id) on delete cascade,
  voter uuid not null references public.users (id) on delete cascade,
  yes boolean not null,
  cast_at timestamptz not null,
  primary key (vote_id, voter)
);
alter table public.spend_ballots enable row level security;

create table public.chip_ins (
  -- Counted up, so two at the same instant keep the order they came in.
  id bigint generated always as identity primary key,
  vote_id uuid not null references public.spend_votes (id) on delete cascade,
  -- The points are already out of this wallet (held); a failed vote sends them back to it.
  wallet_id uuid not null references public.wallets (id),
  user_id uuid references public.users (id) on delete set null,
  points integer not null check (points > 0),
  at timestamptz not null,
  returned_at timestamptz
);
alter table public.chip_ins enable row level security;
create index chip_ins_by_vote on public.chip_ins (vote_id);

-- Real money ----------------------------------------------------------------------------------------------------
-- What a person is about to pay £1.99 for (the store only knows "one Premium item").
create table public.premium_intents (
  -- Counted up, so two at the same instant keep the order they came in.
  id bigint generated always as identity primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  item text not null,
  colour integer not null,
  created_at timestamptz not null,
  fulfilled_at timestamptz
);
alter table public.premium_intents enable row level security;
create index premium_intents_open on public.premium_intents (user_id, created_at desc) where fulfilled_at is null;

-- One row per store transaction, so one payment can only ever buy one item.
create table public.purchases (
  transaction_id text primary key,
  user_id uuid references public.users (id) on delete set null,
  product text not null,
  store text not null,
  sandbox boolean not null,
  purchased_at timestamptz not null,
  -- The item it became; empty while it waits (paid, not handed out yet).
  owned_item uuid references public.owned_items (id) on delete set null,
  fulfilled_at timestamptz,
  refunded_at timestamptz
);
alter table public.purchases enable row level security;
create index purchases_waiting on public.purchases (user_id) where fulfilled_at is null and refunded_at is null;

-- Grumani+, as the store last told us through RevenueCat.
create table public.entitlements (
  user_id uuid primary key references public.users (id) on delete cascade,
  active_until timestamptz,
  will_renew boolean not null default false,
  store text,
  sandbox boolean not null default false,
  updated_at timestamptz not null
);
alter table public.entitlements enable row level security;

-- The 2 Premium items a week: one row per item taken, across all of a person's Grumanis.
create table public.plus_takes (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  -- The Monday the week began.
  week date not null,
  group_id uuid,
  item text not null,
  colour integer not null,
  at timestamptz not null
);
alter table public.plus_takes enable row level security;
create index plus_takes_week on public.plus_takes (user_id, week);

revoke all on public.wallets, public.ledger, public.owned_items, public.outfit_changes, public.spend_votes, public.spend_ballots,
  public.chip_ins, public.premium_intents, public.purchases, public.entitlements, public.plus_takes from anon, authenticated;
revoke all on function public.ledger_apply(), public.ledger_is_append_only(), public.wallet_only_by_ledger() from public, anon, authenticated;

-- Everything earned before the ledger existed (M4a and M4b), so nobody's points change: a job 10, a perfect one 15, a
-- caress 5, a vote 5, at most 100 a day in the order they were earned; the pots get their 30% (3, or 5 for a perfect
-- job); and the creator's 200 for a first job done with 3 or more members in the group.
insert into public.wallets (kind, user_id) select 'personal', id from public.users where kind = 'app';
insert into public.wallets (kind, group_id) select 'pot', id from public.groups where state in ('born', 'active');

insert into public.ledger (wallet_id, kind, points, lifetime, ref, group_id, group_day, cap_day, at)
select w.id, e.kind, e.kept, e.kept, e.ref, e.group_id, e.day, e.day, e.at
from (
  select t.*, greatest(0, least(t.points, 100 - (sum(t.points) over (partition by t.user_id, t.day order by t.at, t.ref) - t.points)))::integer as kept
  from (
    select j.done_by as user_id, j.group_id, j.day, coalesce(j.done_at, j.received_at, now()) as at, 'job:' || j.id as ref,
           case when j.kind = 'caress' then 'caress' when j.perfect then 'perfect_job' else 'job' end as kind,
           case when j.kind = 'caress' then 5 when j.perfect then 15 else 10 end as points
      from public.jobs j where j.done_by is not null and j.state in ('done', 'rescued', 'caressed')
    union all
    select b.voter, v.group_id, v.day, b.cast_at, 'vote:' || v.id, 'vote', 5
      from public.vote_ballots b join public.votes v on v.id = b.vote_id
  ) t
) e join public.wallets w on w.user_id = e.user_id
where e.kept > 0 order by e.at, e.ref;

insert into public.ledger (wallet_id, kind, points, lifetime, ref, group_id, group_day, at)
select w.id, 'pot_bonus', case when j.perfect then 5 else 3 end, 0, 'job:' || j.id, j.group_id, j.day, coalesce(j.done_at, j.received_at, now())
from public.jobs j join public.wallets w on w.group_id = j.group_id
where j.kind <> 'caress' and j.state in ('done', 'rescued') order by j.id;

insert into public.ledger (wallet_id, kind, points, lifetime, ref, group_id, at)
select w.id, 'creator_bonus', 200, 200, 'group:' || g.id, g.id, f.first_at
from public.groups g
join (select group_id, min(coalesce(done_at, received_at)) as first_at from public.jobs where kind <> 'caress' and state in ('done', 'rescued') group by group_id) f on f.group_id = g.id
join public.wallets w on w.user_id = g.creator
where f.first_at is not null
  and (select count(*) from public.members m where m.group_id = g.id and m.joined_at <= f.first_at) >= 3;
