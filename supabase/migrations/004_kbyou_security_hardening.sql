-- KBYOU Security & Schema Hardening (004_kbyou_security_hardening.sql)
-- 1. Replaces SECURITY DEFINER view with a trigger-synced joined_count column on activities
-- 2. Revokes unintended anon/public execute privileges on SECURITY DEFINER RPCs and trigger functions
-- 3. Adds explicit deny policy on buddy_matches so RLS status is explicit

alter table public.activities
  add column if not exists joined_count integer not null default 0;

-- Backfill current participation counts
update public.activities a
set joined_count = (
  select count(*)::int
  from public.participations p
  where p.activity_id = a.id
);

create or replace function public.sync_activity_joined_count()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    update public.activities
    set joined_count = (
      select count(*)::int from public.participations where activity_id = new.activity_id
    )
    where id = new.activity_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.activities
    set joined_count = (
      select count(*)::int from public.participations where activity_id = old.activity_id
    )
    where id = old.activity_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_activity_joined_count on public.participations;
create trigger trg_sync_activity_joined_count
  after insert or delete on public.participations
  for each row execute function public.sync_activity_joined_count();

drop view if exists public.activity_capacity_counts;

-- Explicit deny policy on buddy_matches (all access must go through get_my_buddy_status / respond_match RPCs)
drop policy if exists "No direct client read on buddy_matches" on public.buddy_matches;
create policy "No direct client read on buddy_matches"
  on public.buddy_matches for select
  to anon, authenticated
  using (false);

-- Revoke anon & public execute on all trigger functions
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.protect_profile_privileged_columns() from public, anon, authenticated;
revoke all on function public.sync_activity_joined_count() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon;

-- Explicitly revoke anon execute on all authenticated RPCs
revoke all on function public.create_activity(text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, uuid, text) from public, anon;
revoke all on function public.update_activity(uuid, text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, text) from public, anon;
revoke all on function public.join_activity(uuid, text) from public, anon;
revoke all on function public.leave_activity(uuid) from public, anon;
revoke all on function public.get_my_buddy_status(uuid) from public, anon;
revoke all on function public.request_buddy(uuid) from public, anon;
revoke all on function public.respond_match(uuid, boolean) from public, anon;
revoke all on function public.withdraw_buddy(uuid) from public, anon;
revoke all on function public.report_content(text, uuid, text) from public, anon;
revoke all on function public.block_user(uuid) from public, anon;
revoke all on function public.unblock_user(uuid) from public, anon;
revoke all on function public.moderate_activity(uuid, text, text) from public, anon;
revoke all on function public.mark_notification_read(uuid) from public, anon;
revoke all on function public.request_organizer_verification(text, uuid, text) from public, anon;
revoke all on function public.verify_organizer(uuid, text, text) from public, anon;
revoke all on function public.review_report(uuid, text, text) from public, anon;
revoke all on function public.set_user_restriction(uuid, boolean, text) from public, anon;

-- Ensure authenticated role retains execute on user/admin RPCs
grant execute on function public.create_activity(text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, uuid, text) to authenticated;
grant execute on function public.update_activity(uuid, text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, text) to authenticated;
grant execute on function public.join_activity(uuid, text) to authenticated;
grant execute on function public.leave_activity(uuid) to authenticated;
grant execute on function public.get_my_buddy_status(uuid) to authenticated;
grant execute on function public.request_buddy(uuid) to authenticated;
grant execute on function public.respond_match(uuid, boolean) to authenticated;
grant execute on function public.withdraw_buddy(uuid) to authenticated;
grant execute on function public.report_content(text, uuid, text) to authenticated;
grant execute on function public.block_user(uuid) to authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;
grant execute on function public.moderate_activity(uuid, text, text) to authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;
grant execute on function public.request_organizer_verification(text, uuid, text) to authenticated;
grant execute on function public.verify_organizer(uuid, text, text) to authenticated;
grant execute on function public.review_report(uuid, text, text) to authenticated;
grant execute on function public.set_user_restriction(uuid, boolean, text) to authenticated;
