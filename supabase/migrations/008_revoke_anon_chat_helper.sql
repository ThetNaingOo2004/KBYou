-- Revoke anon execute permission on chat access helper (008_revoke_anon_chat_helper.sql)
revoke all on function public.can_access_activity_chat(uuid, uuid) from public, anon;
grant execute on function public.can_access_activity_chat(uuid, uuid) to authenticated;
