-- KBYOU Database Schema (001_kbyou_schema.sql)
-- University Community & Activity-Based Buddy Matching Platform

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  faculty text not null default '',
  academic_year text not null default '',
  member_type text not null default 'student'
    check (member_type in ('student', 'teacher', 'staff')),
  ui_lang text not null default 'en'
    check (ui_lang in ('en', 'th')),
  bio text not null default '',
  kbu_email_verified boolean not null default false,
  is_restricted boolean not null default false,
  onboarding_completed boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_member_type on public.profiles (member_type);
create index if not exists idx_profiles_faculty on public.profiles (faculty);

-- ============================================================================
-- 2. USER ROLES (Privileged roles protected strictly in PostgreSQL)
-- ============================================================================
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('member', 'verified_organizer', 'moderator', 'admin')),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create index if not exists idx_user_roles_user on public.user_roles (user_id);
create index if not exists idx_user_roles_role on public.user_roles (role);

-- ============================================================================
-- 3. PRIVATE COMFORT PREFERENCES (Strictly private to owning user)
-- ============================================================================
create table if not exists public.comfort_prefs (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  interests text[] not null default '{}',
  group_sizes text[] not null default array['small', 'medium'],
  languages text[] not null default array['en'],
  slots text[] not null default '{}',
  beginner_friendly_only boolean not null default false,
  join_mode text not null default 'open_to_buddy'
    check (join_mode in ('solo', 'open_to_buddy', 'buddy_preferred')),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 4. CLUBS
-- ============================================================================
create table if not exists public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default '',
  logo_url text,
  is_official_reference boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 5. ORGANIZERS
-- ============================================================================
create table if not exists public.organizers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  club_id uuid references public.clubs(id) on delete set null,
  organization_name text not null default '',
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected', 'revoked')),
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_organizers_status on public.organizers (verification_status);

-- ============================================================================
-- 6. ACTIVITIES
-- ============================================================================
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  club_id uuid references public.clubs(id) on delete set null,
  title text not null check (char_length(trim(title)) between 3 and 140),
  description_th text not null default '',
  description_en text not null default '',
  category text not null check (
    category in (
      'sports_fitness',
      'gaming',
      'social',
      'music',
      'language_exchange',
      'education_workshops',
      'cultural',
      'other'
    )
  ),
  cover_image_url text,
  starts_at timestamptz not null,
  location text not null check (char_length(trim(location)) between 2 and 200),
  languages text[] not null default array['en'] check (cardinality(languages) >= 1),
  group_size text not null default 'small'
    check (group_size in ('pair', 'small', 'medium', 'large')),
  capacity integer not null check (capacity between 2 and 500),
  beginner_friendly boolean not null default true,
  origin text not null default 'community'
    check (origin in ('community', 'verified_club', 'demo')),
  status text not null default 'published'
    check (status in ('draft', 'published', 'cancelled', 'hidden', 'completed')),
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_activities_status_starts on public.activities (status, starts_at);
create index if not exists idx_activities_category on public.activities (category);
create index if not exists idx_activities_host on public.activities (host_id);

-- ============================================================================
-- 7. PARTICIPATIONS
-- ============================================================================
create table if not exists public.participations (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null default 'open_to_buddy'
    check (mode in ('solo', 'open_to_buddy', 'buddy_preferred')),
  created_at timestamptz not null default now(),
  unique (activity_id, user_id)
);

create index if not exists idx_participations_activity on public.participations (activity_id);
create index if not exists idx_participations_user on public.participations (user_id);

-- ============================================================================
-- 8. BUDDY REQUESTS
-- ============================================================================
create table if not exists public.buddy_requests (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'waiting'
    check (status in ('waiting', 'matched', 'withdrawn', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (activity_id, user_id)
);

create index if not exists idx_buddy_requests_activity_status
  on public.buddy_requests (activity_id, status, created_at);

-- ============================================================================
-- 9. BUDDY MATCHES (Strictly hidden from direct client queries; RPC-only)
-- ============================================================================
create table if not exists public.buddy_matches (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  a_id uuid not null references public.profiles(id) on delete cascade,
  b_id uuid not null references public.profiles(id) on delete cascade,
  a_accepted boolean not null default false,
  b_accepted boolean not null default false,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'declined', 'cancelled')),
  meet_hint text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (a_id < b_id)
);

create index if not exists idx_buddy_matches_activity on public.buddy_matches (activity_id, status);
create index if not exists idx_buddy_matches_users on public.buddy_matches (a_id, b_id);
create unique index if not exists uq_buddy_matches_active_pair
  on public.buddy_matches (activity_id, a_id, b_id)
  where status in ('pending', 'confirmed');

-- ============================================================================
-- 10. NOTIFICATIONS
-- ============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (
    type in (
      'activity_registered',
      'activity_updated',
      'activity_cancelled',
      'buddy_request',
      'buddy_accepted',
      'buddy_match_confirmed',
      'buddy_declined',
      'buddy_cancelled',
      'organizer_verified',
      'organizer_rejected',
      'organizer_updated',
      'moderation'
    )
  ),
  activity_id uuid references public.activities(id) on delete cascade,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_created
  on public.notifications (user_id, created_at desc);

-- ============================================================================
-- 11. REPORTS
-- ============================================================================
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('activity', 'user')),
  target_id uuid not null,
  reason text not null check (char_length(trim(reason)) between 5 and 1000),
  status text not null default 'open'
    check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  resolution_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_status_created on public.reports (status, created_at desc);

-- ============================================================================
-- 12. BLOCKS
-- ============================================================================
create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists idx_blocks_blocker on public.blocks (blocker_id);
create index if not exists idx_blocks_blocked on public.blocks (blocked_id);

-- ============================================================================
-- 13. SAFE CAPACITY VIEW FOR PUBLIC ACTIVITY CARDS
-- ============================================================================
create or replace view public.activity_capacity_counts as
select
  a.id as activity_id,
  count(p.id)::int as joined_count
from public.activities a
left join public.participations p on p.activity_id = a.id
group by a.id;

grant select on public.activity_capacity_counts to anon, authenticated;

-- ============================================================================
-- 14. TIMESTAMP & SECURITY TRIGGERS
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_comfort_prefs_updated_at on public.comfort_prefs;
create trigger trg_comfort_prefs_updated_at
  before update on public.comfort_prefs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_activities_updated_at on public.activities;
create trigger trg_activities_updated_at
  before update on public.activities
  for each row execute function public.set_updated_at();

drop trigger if exists trg_buddy_requests_updated_at on public.buddy_requests;
create trigger trg_buddy_requests_updated_at
  before update on public.buddy_requests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_buddy_matches_updated_at on public.buddy_matches;
create trigger trg_buddy_matches_updated_at
  before update on public.buddy_matches
  for each row execute function public.set_updated_at();

drop trigger if exists trg_reports_updated_at on public.reports;
create trigger trg_reports_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

-- Automatic profile + role + default comfort_prefs creation on auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_display_name text;
  v_is_kbu boolean;
  v_is_demo boolean;
  v_member_type text;
begin
  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    split_part(coalesce(new.email, 'member'), '@', 1)
  );
  v_is_kbu := lower(coalesce(new.email, '')) like '%@kbu.ac.th'
    or lower(coalesce(new.email, '')) like '%@ms.kbu.ac.th';
  v_is_demo := coalesce((new.raw_user_meta_data->>'is_demo')::boolean, false);
  v_member_type := case
    when new.raw_user_meta_data->>'member_type' in ('student', 'teacher', 'staff')
      then new.raw_user_meta_data->>'member_type'
    else 'student'
  end;

  insert into public.profiles (
    id,
    display_name,
    member_type,
    kbu_email_verified,
    is_demo
  )
  values (
    new.id,
    v_display_name,
    v_member_type,
    v_is_kbu,
    v_is_demo
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'member')
  on conflict (user_id, role) do nothing;

  insert into public.comfort_prefs (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 15. SUPABASE STORAGE BUCKET FOR AVATARS & ACTIVITY COVERS
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'kbyou-media',
  'kbyou-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do nothing;
