-- One brain quiz per brain job (22 Dec): a group of 11 or 12 has Brain and Brain 2, and one person may rescue both at
-- night. A round was one per person per day, so the second job reopened the first quiz. Rounds now belong to a job
-- kind too; existing rows are Brain's. The old one-per-person-per-day key is widened (a person, a day, a kind).
alter table public.quiz_rounds add column if not exists kind text not null default 'brain' check (kind in ('brain', 'brain_2'));
alter table public.quiz_rounds drop constraint if exists quiz_rounds_group_id_day_user_id_key;
alter table public.quiz_rounds add constraint quiz_rounds_group_id_day_user_id_kind_key unique (group_id, day, user_id, kind);
