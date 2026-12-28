-- M6a chat: a message sent twice by a phone that was not sure it got through (bad signal, the offline queue) is
-- stored once. The phone gives each message its own id. ADDITIVE ONLY (ARCHITECTURE-RULES 5).
alter table public.messages add column client_id text;
create unique index messages_sent_once on public.messages (group_id, sender, client_id) where client_id is not null;
