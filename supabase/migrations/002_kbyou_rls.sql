-- KBYOU Row Level Security & Authorization Helpers (002_kbyou_rls.sql)

-- ============================================================================
-- 1. ROLE & SECURITY HELPER FUNCTIONS
-- ============================================================================
create or replace function public.has_role(target_user uuid, target_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = target_user
      and ur.role = target_role
  );
$$;

create or replace function public.is_admin_or_mod(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = target_user
      and ur.role in ('admin', 'moderator')
  );
$$;

create or replace function public.is_verified_organizer(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organizers o
    where o.user_id = target_user
      and o.verification_status = 'verified'
  ) or public.has_role(target_user, 'verified_organizer')
    or public.has_role(target_user, 'admin');
$$;

create or replace function public.is_blocked_between(user_a uuid, user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.blocks b
    where (b.blocker_id = user_a and b.blocked_id = user_b)
       or (b.blocker_id = user_b and b.blocked_id = user_a)
  );
$$;

revoke all on function public.has_role(uuid, text) from public;
grant execute on function public.has_role(uuid, text) to authenticated;

revoke all on function public.is_admin_or_mod(uuid) from public;
grant execute on function public.is_admin_or_mod(uuid) to authenticated;

revoke all on function public.is_verified_organizer(uuid) from public;
grant execute on function public.is_verified_organizer(uuid) to authenticated;

revoke all on function public.is_blocked_between(uuid, uuid) from public;
grant execute on function public.is_blocked_between(uuid, uuid) to authenticated;

-- Prevent normal users from mutating privileged columns on profiles
create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user in ('postgres', 'supabase_admin') or current_setting('role', true) = 'service_role' then
    return new;
  end if;

  if not public.is_admin_or_mod(auth.uid()) then
    if new.is_restricted is distinct from old.is_restricted
      or new.is_demo is distinct from old.is_demo
      or new.kbu_email_verified is distinct from old.kbu_email_verified
      or new.id is distinct from old.id
      or new.created_at is distinct from old.created_at then
      raise exception 'Forbidden: cannot modify protected profile fields';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_privileged_columns on public.profiles;
create trigger trg_protect_profile_privileged_columns
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_columns();

-- ============================================================================
-- 2. ENABLE RLS ON ALL EXPOSED TABLES
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.comfort_prefs enable row level security;
alter table public.clubs enable row level security;
alter table public.organizers enable row level security;
alter table public.activities enable row level security;
alter table public.participations enable row level security;
alter table public.buddy_requests enable row level security;
alter table public.buddy_matches enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;

-- ============================================================================
-- 3. LEAST-PRIVILEGE POLICIES
-- ============================================================================

-- PROFILES: public non-sensitive profile discovery; users may only update own profile
drop policy if exists "Profiles readable by community" on public.profiles;
create policy "Profiles readable by community"
  on public.profiles for select
  to anon, authenticated
  using (true);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- USER_ROLES: readable only by owner or admin/moderator; NEVER writable from client
drop policy if exists "Read own or admin user roles" on public.user_roles;
create policy "Read own or admin user roles"
  on public.user_roles for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin_or_mod(auth.uid()));

-- COMFORT_PREFS: strictly private to owning user (even admins cannot browse private comfort prefs directly)
drop policy if exists "Read own comfort prefs" on public.comfort_prefs;
create policy "Read own comfort prefs"
  on public.comfort_prefs for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Insert own comfort prefs" on public.comfort_prefs;
create policy "Insert own comfort prefs"
  on public.comfort_prefs for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Update own comfort prefs" on public.comfort_prefs;
create policy "Update own comfort prefs"
  on public.comfort_prefs for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- CLUBS: public read; admin/mod write
drop policy if exists "Clubs readable by community" on public.clubs;
create policy "Clubs readable by community"
  on public.clubs for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins manage clubs" on public.clubs;
create policy "Admins manage clubs"
  on public.clubs for all
  to authenticated
  using (public.is_admin_or_mod(auth.uid()))
  with check (public.is_admin_or_mod(auth.uid()));

-- ORGANIZERS: verified organizers public, own application visible, admins see all; client cannot self-verify
drop policy if exists "Read verified or own organizer status" on public.organizers;
create policy "Read verified or own organizer status"
  on public.organizers for select
  to anon, authenticated
  using (
    verification_status = 'verified'
    or auth.uid() = user_id
    or public.is_admin_or_mod(auth.uid())
  );

drop policy if exists "Apply for pending organizer verification" on public.organizers;
create policy "Apply for pending organizer verification"
  on public.organizers for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and verification_status = 'pending'
    and verified_by is null
    and verified_at is null
  );

-- ACTIVITIES: published/cancelled/completed visible to all; hidden/draft only to host or mod/admin
-- Mutations go strictly through validated RPCs (create_activity, update_activity, moderate_activity)
drop policy if exists "Read permitted activities" on public.activities;
create policy "Read permitted activities"
  on public.activities for select
  to anon, authenticated
  using (
    status in ('published', 'cancelled', 'completed')
    or auth.uid() = host_id
    or public.is_admin_or_mod(auth.uid())
  );

-- PARTICIPATIONS: authenticated users see non-blocked attendees; writes go strictly via join/leave RPCs
drop policy if exists "Read activity participations without blocked users" on public.participations;
create policy "Read activity participations without blocked users"
  on public.participations for select
  to authenticated
  using (
    auth.uid() = user_id
    or not public.is_blocked_between(auth.uid(), user_id)
  );

-- BUDDY_REQUESTS: strictly own requests; writes go strictly via buddy RPCs
drop policy if exists "Read own buddy requests" on public.buddy_requests;
create policy "Read own buddy requests"
  on public.buddy_requests for select
  to authenticated
  using (auth.uid() = user_id);

-- BUDDY_MATCHES: zero direct client policies! All access goes via get_my_buddy_status / respond_match RPCs
-- (Default deny guarantees partner identities are never exposed before mutual acceptance.)

-- NOTIFICATIONS: strictly own notifications
drop policy if exists "Read own notifications" on public.notifications;
create policy "Read own notifications"
  on public.notifications for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Mark own notifications read" on public.notifications;
create policy "Mark own notifications read"
  on public.notifications for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- REPORTS: reporter can read own reports; mods/admins can read all; writes via RPCs
drop policy if exists "Read own or moderated reports" on public.reports;
create policy "Read own or moderated reports"
  on public.reports for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_admin_or_mod(auth.uid()));

-- BLOCKS: strictly own blocks; inserts via block_user RPC
drop policy if exists "Read own blocks" on public.blocks;
create policy "Read own blocks"
  on public.blocks for select
  to authenticated
  using (auth.uid() = blocker_id);

drop policy if exists "Delete own blocks" on public.blocks;
create policy "Delete own blocks"
  on public.blocks for delete
  to authenticated
  using (auth.uid() = blocker_id);

-- ============================================================================
-- 4. STORAGE POLICIES FOR kbyou-media
-- ============================================================================
drop policy if exists "Public read kbyou media" on storage.objects;
create policy "Public read kbyou media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'kbyou-media');

drop policy if exists "Users upload own kbyou media" on storage.objects;
create policy "Users upload own kbyou media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'kbyou-media'
    and (storage.foldername(name))[1] in ('avatars', 'covers')
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "Users update own kbyou media" on storage.objects;
create policy "Users update own kbyou media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'kbyou-media'
    and (storage.foldername(name))[2] = auth.uid()::text
  )
  with check (
    bucket_id = 'kbyou-media'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "Users delete own kbyou media" on storage.objects;
create policy "Users delete own kbyou media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'kbyou-media'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
