-- KBYOU Group Chat & Bilingual Thai Titles (006_kbyou_chat_and_i18n.sql)

-- ============================================================================
-- 1. ADD THAI TITLE COLUMN TO ACTIVITIES & SEED DEMO THAI TITLES
-- ============================================================================
alter table public.activities
  add column if not exists title_th text not null default '';

update public.activities set title_th = '[Demo] แบดมินตันกระชับมิตร & จับคู่บัดดี้'
where id = 'b1000000-0000-4000-8000-000000000001';

update public.activities set title_th = '[Demo] ค่ำคืนบอร์ดเกม & เกม Switch'
where id = 'b1000000-0000-4000-8000-000000000002';

update public.activities set title_th = '[Demo] จิบกาแฟแลกเปลี่ยนภาษา ไทย–อังกฤษ–เกาหลี'
where id = 'b1000000-0000-4000-8000-000000000003';

update public.activities set title_th = '[Demo] วงอะคูสติกยามเย็น & ร้องเพลงร่วมกัน'
where id = 'b1000000-0000-4000-8000-000000000004';

update public.activities set title_th = '[Demo] คลินิกตรวจเรซูเม่ & พอร์ตโฟลิโอ'
where id = 'b1000000-0000-4000-8000-000000000005';

update public.activities set title_th = '[Demo] เดินถ่ายภาพรอบมอ & จิบมัทฉะ'
where id = 'b1000000-0000-4000-8000-000000000006';

update public.activities set title_th = '[Demo] แลกเปลี่ยนขนมอาเซียน & เรื่องเล่าวัฒนธรรม'
where id = 'b1000000-0000-4000-8000-000000000007';

update public.activities set title_th = '[Demo] นัดเล่นหมากรุกสากล & วางกลยุทธ์สุดสัปดาห์'
where id = 'b1000000-0000-4000-8000-000000000008';

update public.activities set title_th = '[Demo] วอร์มอัพเต้น K-Pop & Groove สำหรับมือใหม่'
where id = 'b1000000-0000-4000-8000-000000000009';

update public.activities set title_th = '[Demo] ติวโค้ด TypeScript & Supabase Study Jam'
where id = 'b1000000-0000-4000-8000-000000000010';

update public.activities set title_th = '[Demo] โต๊ะอาหารกลางวันฝึกภาษาจีน–อังกฤษ'
where id = 'b1000000-0000-4000-8000-000000000011';

update public.activities set title_th = '[Demo] แลกเปลี่ยนหนังสือเล่มโปรด & จิบชาสมุนไพร'
where id = 'b1000000-0000-4000-8000-000000000012';

-- Replace create_activity and update_activity cleanly with optional p_title_th
drop function if exists public.create_activity(
  text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, uuid, text
);

create or replace function public.create_activity(
  p_title text,
  p_description_en text,
  p_description_th text default '',
  p_category text default 'social',
  p_cover_image_url text default null,
  p_starts_at timestamptz default null,
  p_location text default '',
  p_languages text[] default array['en'],
  p_group_size text default 'small',
  p_capacity integer default 12,
  p_beginner_friendly boolean default true,
  p_club_id uuid default null,
  p_origin text default 'community',
  p_title_th text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_is_restricted boolean;
  v_is_verified boolean;
  v_active_count integer;
  v_max_limit integer;
  v_origin text;
  v_club_id uuid;
  v_activity public.activities;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select is_restricted into v_is_restricted
  from public.profiles
  where id = v_uid;

  if coalesce(v_is_restricted, false) then
    raise exception 'Your account currently has a community restriction and cannot publish activities';
  end if;

  if char_length(trim(coalesce(p_title, ''))) < 3 or char_length(trim(p_title)) > 140 then
    raise exception 'Title must be between 3 and 140 characters';
  end if;

  if char_length(trim(coalesce(p_description_en, ''))) = 0 and char_length(trim(coalesce(p_description_th, ''))) = 0 then
    raise exception 'Please provide at least an English or Thai description';
  end if;

  if p_category not in ('sports_fitness', 'gaming', 'social', 'music', 'language_exchange', 'education_workshops', 'cultural', 'other') then
    raise exception 'Invalid activity category';
  end if;

  if p_starts_at is null or p_starts_at <= now() then
    raise exception 'Activity start date and time must be in the future';
  end if;

  if char_length(trim(coalesce(p_location, ''))) < 2 or char_length(trim(p_location)) > 200 then
    raise exception 'Location must be between 2 and 200 characters';
  end if;

  if coalesce(array_length(p_languages, 1), 0) = 0 then
    raise exception 'Select at least one language';
  end if;

  if p_group_size not in ('pair', 'small', 'medium', 'large') then
    raise exception 'Invalid group size';
  end if;

  if p_capacity is null or p_capacity < 2 or p_capacity > 500 then
    raise exception 'Capacity must be between 2 and 500';
  end if;

  v_is_verified := public.is_verified_organizer(v_uid);
  v_max_limit := case when v_is_verified then 15 else 3 end;

  select count(*)::int into v_active_count
  from public.activities
  where host_id = v_uid
    and status = 'published'
    and starts_at > now();

  if v_active_count >= v_max_limit then
    raise exception 'Upcoming active activity limit reached (maximum % active activities allowed)', v_max_limit;
  end if;

  if p_origin = 'verified_club' then
    if not v_is_verified then
      raise exception 'Verified organizer status is required to publish verified club activities';
    end if;
    v_origin := 'verified_club';
    v_club_id := p_club_id;
  else
    v_origin := 'community';
    v_club_id := null;
  end if;

  insert into public.activities (
    host_id,
    club_id,
    title,
    title_th,
    description_en,
    description_th,
    category,
    cover_image_url,
    starts_at,
    location,
    languages,
    group_size,
    capacity,
    beginner_friendly,
    origin,
    status
  )
  values (
    v_uid,
    v_club_id,
    trim(p_title),
    trim(coalesce(p_title_th, '')),
    trim(coalesce(p_description_en, '')),
    trim(coalesce(p_description_th, '')),
    p_category,
    nullif(trim(coalesce(p_cover_image_url, '')), ''),
    p_starts_at,
    trim(p_location),
    p_languages,
    p_group_size,
    p_capacity,
    coalesce(p_beginner_friendly, true),
    v_origin,
    'published'
  )
  returning * into v_activity;

  return jsonb_build_object(
    'ok', true,
    'activity', to_jsonb(v_activity)
  );
end;
$$;

revoke all on function public.create_activity(text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, uuid, text, text) from public, anon;
grant execute on function public.create_activity(text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, uuid, text, text) to authenticated;

drop function if exists public.update_activity(
  uuid, text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, text
);

create or replace function public.update_activity(
  p_activity_id uuid,
  p_title text,
  p_description_en text,
  p_description_th text default '',
  p_category text default 'social',
  p_cover_image_url text default null,
  p_starts_at timestamptz default null,
  p_location text default '',
  p_languages text[] default array['en'],
  p_group_size text default 'small',
  p_capacity integer default 12,
  p_beginner_friendly boolean default true,
  p_status text default null,
  p_title_th text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.activities;
  v_joined_count integer;
  v_next_status text;
  v_updated public.activities;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_existing
  from public.activities
  where id = p_activity_id
  for update;

  if v_existing.id is null then
    raise exception 'Activity not found';
  end if;

  if v_existing.host_id <> v_uid and not public.is_admin_or_mod(v_uid) then
    raise exception 'You are not authorized to edit this activity';
  end if;

  if v_existing.status = 'hidden' and not public.is_admin_or_mod(v_uid) then
    raise exception 'Hidden activities cannot be edited without moderator review';
  end if;

  if char_length(trim(coalesce(p_title, ''))) < 3 or char_length(trim(p_title)) > 140 then
    raise exception 'Title must be between 3 and 140 characters';
  end if;

  if char_length(trim(coalesce(p_description_en, ''))) = 0 and char_length(trim(coalesce(p_description_th, ''))) = 0 then
    raise exception 'Please provide at least an English or Thai description';
  end if;

  if p_category not in ('sports_fitness', 'gaming', 'social', 'music', 'language_exchange', 'education_workshops', 'cultural', 'other') then
    raise exception 'Invalid activity category';
  end if;

  v_next_status := coalesce(p_status, v_existing.status);
  if v_next_status not in ('published', 'cancelled', 'draft') then
    if public.is_admin_or_mod(v_uid) and v_next_status in ('hidden', 'completed') then
      v_next_status := v_next_status;
    else
      raise exception 'Invalid status transition';
    end if;
  end if;

  if v_next_status = 'published' and (p_starts_at is null or p_starts_at <= now()) then
    raise exception 'Published activity start date must be in the future';
  end if;

  select count(*)::int into v_joined_count
  from public.participations
  where activity_id = p_activity_id;

  if p_capacity is null or p_capacity < greatest(2, v_joined_count) or p_capacity > 500 then
    raise exception 'Capacity must be at least % (current participants) and at most 500', greatest(2, v_joined_count);
  end if;

  update public.activities
  set
    title = trim(p_title),
    title_th = coalesce(trim(p_title_th), title_th),
    description_en = trim(coalesce(p_description_en, '')),
    description_th = trim(coalesce(p_description_th, '')),
    category = p_category,
    cover_image_url = nullif(trim(coalesce(p_cover_image_url, '')), ''),
    starts_at = coalesce(p_starts_at, starts_at),
    location = trim(p_location),
    languages = p_languages,
    group_size = p_group_size,
    capacity = p_capacity,
    beginner_friendly = coalesce(p_beginner_friendly, true),
    status = v_next_status
  where id = p_activity_id
  returning * into v_updated;

  if v_next_status = 'cancelled' and v_existing.status <> 'cancelled' then
    update public.buddy_matches
    set status = 'cancelled'
    where activity_id = p_activity_id
      and status in ('pending', 'confirmed');

    update public.buddy_requests
    set status = 'cancelled'
    where activity_id = p_activity_id
      and status in ('waiting', 'matched');

    insert into public.notifications (user_id, type, activity_id, message)
    select
      p.user_id,
      'activity_cancelled',
      p_activity_id,
      format('Activity "%s" has been cancelled by the host.', v_updated.title)
    from public.participations p
    where p.activity_id = p_activity_id
      and p.user_id <> v_uid;
  else
    insert into public.notifications (user_id, type, activity_id, message)
    select
      p.user_id,
      case when v_existing.origin = 'verified_club' then 'organizer_updated' else 'activity_updated' end,
      p_activity_id,
      format('Activity "%s" details were updated by the host.', v_updated.title)
    from public.participations p
    where p.activity_id = p_activity_id
      and p.user_id <> v_uid;
  end if;

  return jsonb_build_object(
    'ok', true,
    'activity', to_jsonb(v_updated)
  );
end;
$$;

revoke all on function public.update_activity(uuid, text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, text, text) from public, anon;
grant execute on function public.update_activity(uuid, text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, text, text) to authenticated;

-- ============================================================================
-- 2. ACTIVITY / BUDDY GROUP CHAT MESSAGES TABLE, RLS & RPC
-- ============================================================================
create table if not exists public.activity_messages (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_messages_activity_created
  on public.activity_messages (activity_id, created_at asc);

create or replace function public.can_access_activity_chat(target_user uuid, target_activity uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.activities a
    where a.id = target_activity
      and a.status <> 'hidden'
      and (
        a.host_id = target_user
        or exists (
          select 1 from public.participations p
          where p.activity_id = target_activity and p.user_id = target_user
        )
      )
  );
$$;

revoke all on function public.can_access_activity_chat(uuid, uuid) from public;
grant execute on function public.can_access_activity_chat(uuid, uuid) to authenticated;

alter table public.activity_messages enable row level security;

drop policy if exists "Participants and host read activity chat" on public.activity_messages;
create policy "Participants and host read activity chat"
  on public.activity_messages for select
  to authenticated
  using (
    (public.can_access_activity_chat(auth.uid(), activity_id) or public.is_admin_or_mod(auth.uid()))
    and not public.is_blocked_between(auth.uid(), sender_id)
  );

create or replace function public.send_activity_message(
  p_activity_id uuid,
  p_body text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_is_restricted boolean;
  v_clean text;
  v_msg public.activity_messages;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select is_restricted into v_is_restricted
  from public.profiles
  where id = v_uid;

  if coalesce(v_is_restricted, false) then
    raise exception 'Restricted accounts cannot send group chat messages';
  end if;

  v_clean := trim(coalesce(p_body, ''));
  if char_length(v_clean) < 1 or char_length(v_clean) > 1000 then
    raise exception 'Message must be between 1 and 1000 characters';
  end if;

  if not public.can_access_activity_chat(v_uid, p_activity_id) then
    raise exception 'Join this activity to participate in its buddy group chat';
  end if;

  insert into public.activity_messages (activity_id, sender_id, body)
  values (p_activity_id, v_uid, v_clean)
  returning * into v_msg;

  return jsonb_build_object(
    'ok', true,
    'message', to_jsonb(v_msg)
  );
end;
$$;

revoke all on function public.send_activity_message(uuid, text) from public, anon;
grant execute on function public.send_activity_message(uuid, text) to authenticated;

-- Seed initial friendly welcome messages for demo activities with participants
insert into public.activity_messages (activity_id, sender_id, body, created_at)
select
  'b1000000-0000-4000-8000-000000000001',
  'a1000000-0000-4000-8000-000000000006',
  'Welcome to the Badminton Buddy Group! Drop a message here if you want to share rackets or meet at the 11th floor elevator before we start. / ยินดีต้อนรับสู่กลุ่มแชทแบดมินตันครับ ทักทายกันได้เลย!',
  now() - interval '3 hours'
where exists (select 1 from public.activities where id = 'b1000000-0000-4000-8000-000000000001')
  and not exists (select 1 from public.activity_messages where activity_id = 'b1000000-0000-4000-8000-000000000001');

insert into public.activity_messages (activity_id, sender_id, body, created_at)
select
  'b1000000-0000-4000-8000-000000000005',
  'a1000000-0000-4000-8000-000000000005',
  'Hello everyone! Bring your draft resume or GitHub link so we can review together in Innovation Lab 402. / สวัสดีทุกคน เตรียมเรซูเม่หรือพอร์ตโฟลิโอมาแลกเปลี่ยนกันได้เลยครับ',
  now() - interval '2 hours'
where exists (select 1 from public.activities where id = 'b1000000-0000-4000-8000-000000000005')
  and not exists (select 1 from public.activity_messages where activity_id = 'b1000000-0000-4000-8000-000000000005');

insert into public.activity_messages (activity_id, sender_id, body, created_at)
select
  'b1000000-0000-4000-8000-000000000007',
  'a1000000-0000-4000-8000-000000000004',
  'Sawasdee ka! Feel free to share which snacks you are bringing to Cultural Corner! / สวัสดีค่ะ ใครเตรียมขนมอะไรมาแชร์บอกในแชทกลุ่มนี้ได้เลยนะคะ',
  now() - interval '1 hour'
where exists (select 1 from public.activities where id = 'b1000000-0000-4000-8000-000000000007')
  and not exists (select 1 from public.activity_messages where activity_id = 'b1000000-0000-4000-8000-000000000007');
