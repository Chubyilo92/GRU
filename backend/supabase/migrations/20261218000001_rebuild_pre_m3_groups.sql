-- Groups made before M3 went live (18 Dec) had no build timer (build_ends_at is null), so the server counted the
-- 8 hours from when they were made and the first look after the deploy built them at once with random parts
-- (owner, 18 Dec: "it did not let me build it, it just built it"). Every such group starts its build again with a
-- fresh 8 hours, as if just made: no body chosen, no parts, no names, no birth, nobody done, revealed or promised.
-- Only groups with no timer are touched; every group made since M3 has one, so this changes nothing else.
create temporary table rebuild_groups on commit drop as
  select id from public.groups where build_ends_at is null and state in ('building', 'born');

delete from public.parts where group_id in (select id from rebuild_groups);
delete from public.name_suggestions where group_id in (select id from rebuild_groups);

update public.members
   set build_done_at = null, reveal_seen_at = null, promised_at = null
 where group_id in (select id from rebuild_groups);

update public.groups
   set state = 'building',
       build_ends_at = now() + interval '8 hours',
       base = null,
       group_type = null,
       group_type_other = null,
       group_type_asked = false,
       mascot_name = null,
       look = null,
       fill_lines = '[]'::jsonb,
       born_at = null
 where id in (select id from rebuild_groups);
