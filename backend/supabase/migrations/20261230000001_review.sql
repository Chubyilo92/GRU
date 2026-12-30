-- M7: the hourly review of reports (GRUMANI 12), reporting a name, and Contact us.
-- Phones never touch any of this: they ask through /v1.

-- A report is about a message or about a name. For a name, message_id holds whose it is: the person's id for a
-- nickname, the group's id for the group's name and for the Grumani's name.
alter table public.reports add column target text not null default 'message' check (target in ('message', 'nickname', 'group_name', 'grumani_name'));
-- A GIF's small picture address is copied too, so the review can look at it after the message is wiped.
alter table public.reports add column gif_preview text;
-- What the review found: 'ok', 'violation' or 'serious' (threats, sexual content, anything involving a child, self-harm).
alter table public.reports add column verdict text check (verdict in ('ok', 'violation', 'serious'));
alter table public.reports drop constraint reports_message_id_reporter_key;
alter table public.reports add constraint reports_message_id_reporter_group_target_key unique (message_id, group_id, target, reporter);
create index reports_waiting on public.reports (reported_at) where reviewed_at is null;

-- A name the review reset: the person (nickname) or the creator (group name) is asked for a new one.
alter table public.members add column name_reset boolean not null default false;
alter table public.groups add column name_reset boolean not null default false;
alter table public.notices drop constraint notices_kind_check;
alter table public.notices add constraint notices_kind_check check (kind in ('no_longer_in', 'now_in_charge', 'groups_left_out', 'name_reset'));

-- Contact us (02 section 7): the message, and an email only if the person wants a reply. Deleted after 30 days.
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users (id) on delete cascade,
  body text not null,
  email text,
  sent_at timestamptz not null,
  delete_at timestamptz not null
);
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;

-- The first week every decision of the review is listed for the owner by email; switched off after that.
insert into public.app_config (key, value) values ('review_digest', 'true') on conflict (key) do nothing;
