-- M7 security pass (Supabase security advisor, 31 Dec): is_group_member() runs with the owner's rights and could be
-- called by anyone holding only the public key, without signing in. It only ever says whether the caller is in a
-- group, so nothing leaked, but nobody who is not signed in has any use for it. Signed-in phones keep it: the
-- read rules on groups and members call it.
revoke execute on function public.is_group_member(uuid) from public, anon;
grant execute on function public.is_group_member(uuid) to authenticated, service_role;
