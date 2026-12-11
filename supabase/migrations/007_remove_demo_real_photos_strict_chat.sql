-- KBYOU: Remove Demo Wording, Apply Real Campus Photos, and Strictly Enforce Registered-Only Chat
-- (007_remove_demo_real_photos_strict_chat.sql)

-- ============================================================================
-- 1. CLEAN DEMO TEXT FROM ACTIVITIES & ASSIGN REAL ACTIVITY COVER PHOTOS
-- ============================================================================
update public.activities
set
  title = trim(regexp_replace(title, '^\s*\[Demo\]\s*', '', 'i')),
  title_th = trim(regexp_replace(title_th, '^\s*\[Demo\]\s*', '', 'i')),
  origin = case when origin = 'demo' then 'community' else origin end,
  is_demo = false
where is_demo = true
   or title ~* '^\s*\[Demo\]'
   or title_th ~* '^\s*\[Demo\]'
   or origin = 'demo';

update public.activities set cover_image_url = '/covers/badminton.jpg'
where id = 'b1000000-0000-4000-8000-000000000001';

update public.activities set cover_image_url = '/covers/board-games.jpg'
where id = 'b1000000-0000-4000-8000-000000000002';

update public.activities set cover_image_url = '/covers/coffee-chat.jpg'
where id = 'b1000000-0000-4000-8000-000000000003';

update public.activities set cover_image_url = '/covers/acoustic-music.jpg'
where id = 'b1000000-0000-4000-8000-000000000004';

update public.activities set cover_image_url = '/covers/resume-workshop.jpg'
where id = 'b1000000-0000-4000-8000-000000000005';

update public.activities set cover_image_url = '/covers/photo-walk.jpg'
where id = 'b1000000-0000-4000-8000-000000000006';

update public.activities set cover_image_url = '/covers/cultural-snacks.jpg'
where id = 'b1000000-0000-4000-8000-000000000007';

update public.activities set cover_image_url = '/covers/chess-meetup.jpg'
where id = 'b1000000-0000-4000-8000-000000000008';

update public.activities set cover_image_url = '/covers/dance-warmup.jpg'
where id = 'b1000000-0000-4000-8000-000000000009';

update public.activities set cover_image_url = '/covers/coding-study.jpg'
where id = 'b1000000-0000-4000-8000-000000000010';

update public.activities set cover_image_url = '/covers/lunch-table.jpg'
where id = 'b1000000-0000-4000-8000-000000000011';

update public.activities set cover_image_url = '/covers/book-tea.jpg'
where id = 'b1000000-0000-4000-8000-000000000012';

-- Replace any remaining legacy .svg category covers with real category photos
update public.activities
set cover_image_url = case category
  when 'sports_fitness' then '/covers/badminton.jpg'
  when 'gaming' then '/covers/board-games.jpg'
  when 'social' then '/covers/photo-walk.jpg'
  when 'music' then '/covers/acoustic-music.jpg'
  when 'language_exchange' then '/covers/coffee-chat.jpg'
  when 'education_workshops' then '/covers/resume-workshop.jpg'
  when 'cultural' then '/covers/cultural-snacks.jpg'
  else '/covers/book-tea.jpg'
end
where cover_image_url is null
   or cover_image_url like '/covers/%.svg';

-- ============================================================================
-- 2. CLEAN DEMO LABELS FROM PROFILES & ASSIGN REAL PORTRAIT AVATARS
-- ============================================================================
update public.profiles set
  display_name = 'Narin Suksawat',
  avatar_url = '/avatars/narin.jpg',
  bio = 'Student into board games, beginner badminton, and Thai-English language exchange at Romklao & Pattanakarn.',
  is_demo = false
where id = 'a1000000-0000-4000-8000-000000000001';

update public.profiles set
  display_name = 'Maya Lin',
  avatar_url = '/avatars/maya.jpg',
  bio = 'BBA International student looking for calm campus coffee hangouts, badminton buddies, and study sprints.',
  is_demo = false
where id = 'a1000000-0000-4000-8000-000000000002';

update public.profiles set
  display_name = 'Kenji Takahashi',
  avatar_url = '/avatars/kenji.jpg',
  bio = 'First-year engineering student interested in acoustic music jams, chess, and retro co-op games.',
  is_demo = false
where id = 'a1000000-0000-4000-8000-000000000003';

update public.profiles set
  display_name = 'Pimchanok Wattana',
  avatar_url = '/avatars/pimchanok.jpg',
  bio = 'Senior student hosting cultural sharing circles and friendly language exchange meetups.',
  is_demo = false
where id = 'a1000000-0000-4000-8000-000000000004';

update public.profiles set
  display_name = 'Ajarn Somchai Prasert',
  avatar_url = '/avatars/somchai.jpg',
  bio = 'Faculty advisor mentoring student workshops, cross-cultural dialogues, and reading circles.',
  is_demo = false
where id = 'a1000000-0000-4000-8000-000000000005';

update public.profiles set
  display_name = 'Ploy Kasem',
  avatar_url = '/avatars/ploy.jpg',
  bio = 'Verified club organizer coordinating international lounge and campus sports sessions.',
  is_demo = false
where id = 'a1000000-0000-4000-8000-000000000006';

update public.profiles set
  display_name = 'Tawan Chaiyaporn',
  avatar_url = '/avatars/tawan.jpg',
  bio = 'Campus community moderator and platform administrator.',
  is_demo = false
where id = 'a1000000-0000-4000-8000-000000000007';

-- ============================================================================
-- 3. CLEAN CLUBS, ORGANIZERS, NOTIFICATIONS & REPORTS
-- ============================================================================
update public.clubs set
  name = 'KBYOU Campus Community Guild',
  description = 'Student-led campus organizer collective across Romklao & Pattanakarn.',
  is_demo = false
where id = 'c1000000-0000-4000-8000-000000000099';

update public.organizers set
  organization_name = 'KBU OIA International Student Clubs',
  notes = 'Verified organizer for campus club activities.'
where user_id = 'a1000000-0000-4000-8000-000000000006';

update public.organizers set
  organization_name = 'Romklao Acoustic Session Circle',
  notes = 'Music organizer verification application awaiting administrator review.'
where user_id = 'a1000000-0000-4000-8000-000000000003';

update public.notifications
set message = regexp_replace(
  replace(message, '[Demo] ', ''),
  '^Demo Moderation Queue ready:\s*',
  'Moderation Queue: ',
  'i'
)
where message like '%[Demo]%' or message ilike 'Demo Moderation Queue%';

update public.reports
set reason = 'Off-topic promotional comment reported in study session thread.'
where reason like '[Demo Report]%';

-- ============================================================================
-- 4. STRICT REGISTERED-ONLY GROUP CHAT ACCESS (DB + RLS + RPC)
-- ============================================================================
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
    join public.participations p on p.activity_id = a.id
    where a.id = target_activity
      and a.status <> 'hidden'
      and p.user_id = target_user
  );
$$;

revoke all on function public.can_access_activity_chat(uuid, uuid) from public;
grant execute on function public.can_access_activity_chat(uuid, uuid) to authenticated;

drop policy if exists "Participants and host read activity chat" on public.activity_messages;
drop policy if exists "Registered participants read activity chat" on public.activity_messages;
create policy "Registered participants read activity chat"
  on public.activity_messages for select
  to authenticated
  using (
    public.can_access_activity_chat(auth.uid(), activity_id)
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
    raise exception 'Register for this activity before using its group chat';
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
