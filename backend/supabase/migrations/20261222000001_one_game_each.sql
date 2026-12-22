-- One game for every member (owner, 22 Dec): groups of 9 to 12 get a second gym, tidy and brain job. Adds the three
-- job kinds; nothing else changes.
alter table public.jobs drop constraint if exists jobs_kind_check;
alter table public.jobs add constraint jobs_kind_check check (kind in ('meal', 'breakfast', 'lunch', 'dinner', 'shower', 'morning_shower', 'night_shower', 'brain', 'gym', 'tidy', 'brain_2', 'gym_2', 'tidy_2', 'caress'));
