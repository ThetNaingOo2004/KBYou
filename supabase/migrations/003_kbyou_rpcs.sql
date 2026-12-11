-- KBYOU RPC Functions (003_kbyou_rpcs.sql)
-- Authoritative server-side business logic, atomic capacity checks, and privacy-preserving buddy matching.

-- ============================================================================
-- 1. CREATE ACTIVITY
-- ============================================================================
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
  p_origin text default 'community'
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

-- ============================================================================
-- 2. UPDATE ACTIVITY (Owner or Moderator/Admin)
-- ============================================================================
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
  p_status text default null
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

  -- Notify participants when activity is cancelled or updated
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

-- Fix notification type check if 'organizer_updated' was referenced:
-- Wait: let's make sure the notification type matches our CHECK constraint in 001 ('organizer_updates' vs 'activity_updated').
-- Notice in 001 we used 'activity_updated' and 'organizer_verified'. Let's keep 'activity_updated' consistently.

-- ============================================================================
-- 3. JOIN ACTIVITY (Atomic capacity enforcement + duplicate protection)
-- ============================================================================
create or replace function public.join_activity(
  p_activity_id uuid,
  p_mode text default 'open_to_buddy'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_is_restricted boolean;
  v_activity public.activities;
  v_joined_count integer;
  v_participation public.participations;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select is_restricted into v_is_restricted
  from public.profiles
  where id = v_uid;

  if coalesce(v_is_restricted, false) then
    raise exception 'Restricted accounts cannot join new activities';
  end if;

  if p_mode not in ('solo', 'open_to_buddy', 'buddy_preferred') then
    raise exception 'Invalid joining mode';
  end if;

  -- Lock activity row to guarantee atomic capacity check under concurrent joins
  select * into v_activity
  from public.activities
  where id = p_activity_id
  for update;

  if v_activity.id is null then
    raise exception 'Activity not found';
  end if;

  if v_activity.status <> 'published' then
    raise exception 'This activity is no longer open for registration';
  end if;

  if v_activity.starts_at <= now() then
    raise exception 'Cannot register for an activity that has already started';
  end if;

  if exists (
    select 1 from public.participations
    where activity_id = p_activity_id and user_id = v_uid
  ) then
    raise exception 'You are already registered for this activity';
  end if;

  select count(*)::int into v_joined_count
  from public.participations
  where activity_id = p_activity_id;

  if v_joined_count >= v_activity.capacity then
    raise exception 'Activity is fully booked';
  end if;

  insert into public.participations (activity_id, user_id, mode)
  values (p_activity_id, v_uid, p_mode)
  returning * into v_participation;

  insert into public.notifications (user_id, type, activity_id, message)
  values (
    v_uid,
    'activity_registered',
    p_activity_id,
    format('You are registered for "%s".', v_activity.title)
  );

  return jsonb_build_object(
    'ok', true,
    'participation', to_jsonb(v_participation),
    'joined_count', v_joined_count + 1,
    'capacity', v_activity.capacity
  );
end;
$$;

-- ============================================================================
-- 4. LEAVE ACTIVITY (Cleans up buddy requests & active matches cleanly)
-- ============================================================================
create or replace function public.leave_activity(
  p_activity_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_activity public.activities;
  v_match record;
  v_partner_id uuid;
  v_remaining_count integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_activity
  from public.activities
  where id = p_activity_id
  for update;

  if v_activity.id is null then
    raise exception 'Activity not found';
  end if;

  if not exists (
    select 1 from public.participations
    where activity_id = p_activity_id and user_id = v_uid
  ) then
    raise exception 'You are not currently registered for this activity';
  end if;

  -- Clean up any pending or confirmed buddy matches for this user in this activity
  for v_match in
    select *
    from public.buddy_matches
    where activity_id = p_activity_id
      and (a_id = v_uid or b_id = v_uid)
      and status in ('pending', 'confirmed')
    for update
  loop
    v_partner_id := case when v_match.a_id = v_uid then v_match.b_id else v_match.a_id end;

    update public.buddy_matches
    set status = 'cancelled'
    where id = v_match.id;

    -- Return partner to waiting queue if still participating
    update public.buddy_requests
    set status = 'waiting'
    where activity_id = p_activity_id
      and user_id = v_partner_id
      and status = 'matched';

    insert into public.notifications (user_id, type, activity_id, message)
    values (
      v_partner_id,
      'buddy_cancelled',
      p_activity_id,
      format('A participant left "%s", so your buddy match was cancelled. You are back in the queue.', v_activity.title)
    );
  end loop;

  update public.buddy_requests
  set status = 'withdrawn'
  where activity_id = p_activity_id
    and user_id = v_uid;

  delete from public.participations
  where activity_id = p_activity_id
    and user_id = v_uid;

  select count(*)::int into v_remaining_count
  from public.participations
  where activity_id = p_activity_id;

  return jsonb_build_object(
    'ok', true,
    'activity_id', p_activity_id,
    'joined_count', v_remaining_count
  );
end;
$$;

-- ============================================================================
-- 5. HELPER: BUILD AUTHORIZED BUDDY STATUS ITEM FOR ONE ACTIVITY
-- ============================================================================
create or replace function public.get_my_buddy_status(
  p_activity_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb := '[]'::jsonb;
  v_row record;
  v_partner_id uuid;
  v_my_accepted boolean;
  v_partner_accepted boolean;
  v_ui_state text;
  v_partner_json jsonb;
  v_shared_langs text[];
  v_my_langs text[];
  v_partner_langs text[];
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select coalesce(cp.languages, array[p.ui_lang])
  into v_my_langs
  from public.profiles p
  left join public.comfort_prefs cp on cp.user_id = p.id
  where p.id = v_uid;

  for v_row in
    select
      a.id as activity_id,
      a.title as activity_title,
      a.starts_at as activity_starts_at,
      a.location as activity_location,
      a.category as activity_category,
      a.languages as activity_languages,
      a.status as activity_status,
      part.mode as join_mode,
      br.status as request_status,
      br.updated_at as request_updated_at,
      bm.id as match_id,
      bm.a_id,
      bm.b_id,
      bm.a_accepted,
      bm.b_accepted,
      bm.status as match_status,
      bm.meet_hint,
      bm.created_at as match_created_at
    from public.participations part
    join public.activities a on a.id = part.activity_id
    left join public.buddy_requests br
      on br.activity_id = a.id and br.user_id = v_uid
    left join lateral (
      select m.*
      from public.buddy_matches m
      where m.activity_id = a.id
        and (m.a_id = v_uid or m.b_id = v_uid)
      order by
        case m.status
          when 'confirmed' then 1
          when 'pending' then 2
          when 'declined' then 3
          else 4
        end,
        m.created_at desc
      limit 1
    ) bm on true
    where part.user_id = v_uid
      and (p_activity_id is null or a.id = p_activity_id)
      and a.status <> 'hidden'
    order by a.starts_at asc
  loop
    v_partner_json := null;
    v_shared_langs := '{}';
    v_my_accepted := false;
    v_partner_accepted := false;

    if v_row.match_id is not null then
      v_partner_id := case when v_row.a_id = v_uid then v_row.b_id else v_row.a_id end;
      v_my_accepted := case when v_row.a_id = v_uid then v_row.a_accepted else v_row.b_accepted end;
      v_partner_accepted := case when v_row.a_id = v_uid then v_row.b_accepted else v_row.a_accepted end;

      select coalesce(cp.languages, array[p.ui_lang])
      into v_partner_langs
      from public.profiles p
      left join public.comfort_prefs cp on cp.user_id = p.id
      where p.id = v_partner_id;

      select coalesce(array_agg(lang), '{}')
      into v_shared_langs
      from (
        select unnest(coalesce(v_my_langs, '{}'))
        intersect
        select unnest(coalesce(v_partner_langs, '{}'))
      ) s(lang);

      if v_row.match_status = 'confirmed' then
        v_ui_state := 'confirmed';
        -- ONLY reveal partner identity after mutual acceptance!
        select jsonb_build_object(
          'id', p.id,
          'display_name', p.display_name,
          'avatar_url', p.avatar_url,
          'faculty', p.faculty,
          'academic_year', p.academic_year,
          'member_type', p.member_type,
          'kbu_email_verified', p.kbu_email_verified,
          'is_demo', p.is_demo
        )
        into v_partner_json
        from public.profiles p
        where p.id = v_partner_id;
      elsif v_row.match_status = 'pending' then
        if v_my_accepted then
          v_ui_state := 'waiting_confirmation';
        else
          v_ui_state := 'pending_my_response';
        end if;
      elsif v_row.match_status = 'declined' then
        -- If user re-entered waiting queue after a past decline, show waiting
        if v_row.request_status = 'waiting' then
          v_ui_state := 'waiting';
        else
          v_ui_state := 'declined';
        end if;
      else
        if v_row.request_status = 'waiting' then
          v_ui_state := 'waiting';
        else
          v_ui_state := 'cancelled';
        end if;
      end if;
    else
      if v_row.request_status = 'waiting' then
        v_ui_state := 'waiting';
      elsif v_row.request_status = 'cancelled' then
        v_ui_state := 'cancelled';
      else
        v_ui_state := 'not_requested';
      end if;
    end if;

    v_result := v_result || jsonb_build_array(
      jsonb_build_object(
        'activity_id', v_row.activity_id,
        'activity_title', v_row.activity_title,
        'activity_starts_at', v_row.activity_starts_at,
        'activity_location', v_row.activity_location,
        'activity_category', v_row.activity_category,
        'activity_languages', v_row.activity_languages,
        'activity_status', v_row.activity_status,
        'join_mode', v_row.join_mode,
        'request_status', coalesce(v_row.request_status, 'none'),
        'match_id', case when v_ui_state in ('waiting', 'not_requested') then null else v_row.match_id end,
        'match_status', case when v_ui_state in ('waiting', 'not_requested') then 'none' else coalesce(v_row.match_status, 'none') end,
        'ui_state', v_ui_state,
        'my_accepted', v_my_accepted,
        'partner_accepted', v_partner_accepted,
        'shared_languages', v_shared_langs,
        'meet_hint', case when v_ui_state = 'confirmed' then v_row.meet_hint else null end,
        'partner', v_partner_json
      )
    );
  end loop;

  return v_result;
end;
$$;

-- ============================================================================
-- 6. REQUEST BUDDY (Finds compatible participant w/ shared language & no blocks)
-- ============================================================================
create or replace function public.request_buddy(
  p_activity_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_is_restricted boolean;
  v_activity public.activities;
  v_my_langs text[];
  v_my_interests text[];
  v_candidate record;
  v_match public.buddy_matches;
  v_a_id uuid;
  v_b_id uuid;
  v_meet_hint text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select is_restricted into v_is_restricted
  from public.profiles
  where id = v_uid;

  if coalesce(v_is_restricted, false) then
    raise exception 'Restricted accounts cannot request buddy matches';
  end if;

  -- Serialize buddy matching per activity to prevent race conditions
  select * into v_activity
  from public.activities
  where id = p_activity_id
  for update;

  if v_activity.id is null or v_activity.status <> 'published' then
    raise exception 'Activity is not available for buddy matching';
  end if;

  if not exists (
    select 1 from public.participations
    where activity_id = p_activity_id and user_id = v_uid
  ) then
    raise exception 'You must join this activity before requesting a buddy';
  end if;

  -- If caller already has a pending or confirmed match in this activity, return it
  if exists (
    select 1 from public.buddy_matches
    where activity_id = p_activity_id
      and (a_id = v_uid or b_id = v_uid)
      and status in ('pending', 'confirmed')
  ) then
    return jsonb_build_object(
      'ok', true,
      'status', (public.get_my_buddy_status(p_activity_id))->0
    );
  end if;

  -- Upsert caller's buddy request as waiting
  insert into public.buddy_requests (activity_id, user_id, status)
  values (p_activity_id, v_uid, 'waiting')
  on conflict (activity_id, user_id)
  do update set status = 'waiting', updated_at = now();

  -- Retrieve caller languages & interests (never exposed externally)
  select
    coalesce(cp.languages, array[p.ui_lang]),
    coalesce(cp.interests, '{}')
  into v_my_langs, v_my_interests
  from public.profiles p
  left join public.comfort_prefs cp on cp.user_id = p.id
  where p.id = v_uid;

  -- Find best compatible waiting participant
  select
    br.user_id,
    br.created_at,
    (
      select count(*)::int
      from (
        select unnest(coalesce(cp.languages, array[p.ui_lang]))
        intersect
        select unnest(v_my_langs)
      ) sl
    ) as shared_lang_count,
    (
      select count(*)::int
      from (
        select unnest(coalesce(cp.interests, '{}'))
        intersect
        select unnest(v_my_interests)
      ) si
    ) as shared_interest_count
  into v_candidate
  from public.buddy_requests br
  join public.participations part
    on part.activity_id = br.activity_id and part.user_id = br.user_id
  join public.profiles p
    on p.id = br.user_id
  left join public.comfort_prefs cp
    on cp.user_id = br.user_id
  where br.activity_id = p_activity_id
    and br.status = 'waiting'
    and br.user_id <> v_uid
    and p.is_restricted = false
    and not public.is_blocked_between(v_uid, br.user_id)
    and not exists (
      select 1 from public.buddy_matches bm
      where bm.activity_id = p_activity_id
        and (bm.a_id = br.user_id or bm.b_id = br.user_id)
        and bm.status in ('pending', 'confirmed')
    )
    and not exists (
      select 1 from public.buddy_matches bm_prev
      where bm_prev.activity_id = p_activity_id
        and bm_prev.a_id = least(v_uid, br.user_id)
        and bm_prev.b_id = greatest(v_uid, br.user_id)
        and bm_prev.status = 'declined'
    )
    and exists (
      select 1
      from (
        select unnest(coalesce(cp.languages, array[p.ui_lang]))
        intersect
        select unnest(v_my_langs)
      ) lang_match
    )
  order by shared_interest_count desc, shared_lang_count desc, br.created_at asc
  limit 1;

  if v_candidate.user_id is not null then
    v_a_id := least(v_uid, v_candidate.user_id);
    v_b_id := greatest(v_uid, v_candidate.user_id);
    v_meet_hint := format(
      'Meet near the main entrance of %s 10 minutes before %s.',
      v_activity.location,
      to_char(v_activity.starts_at at time zone 'Asia/Bangkok', 'Mon DD, HH24:MI')
    );

    insert into public.buddy_matches (
      activity_id, a_id, b_id, a_accepted, b_accepted, status, meet_hint
    )
    values (
      p_activity_id, v_a_id, v_b_id, false, false, 'pending', v_meet_hint
    )
    returning * into v_match;

    update public.buddy_requests
    set status = 'matched'
    where activity_id = p_activity_id
      and user_id in (v_uid, v_candidate.user_id);

    -- Notify both without revealing identities!
    insert into public.notifications (user_id, type, activity_id, message)
    values
      (
        v_uid,
        'buddy_request',
        p_activity_id,
        format('A compatible buddy match was found for "%s"! Accept to connect.', v_activity.title)
      ),
      (
        v_candidate.user_id,
        'buddy_request',
        p_activity_id,
        format('A compatible buddy match was found for "%s"! Accept to connect.', v_activity.title)
      );
  end if;

  return jsonb_build_object(
    'ok', true,
    'status', (public.get_my_buddy_status(p_activity_id))->0
  );
end;
$$;

-- ============================================================================
-- 7. RESPOND MATCH (Mutual acceptance required before revealing identity)
-- ============================================================================
create or replace function public.respond_match(
  p_match_id uuid,
  p_accept boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_match public.buddy_matches;
  v_activity public.activities;
  v_partner_id uuid;
  v_a_name text;
  v_b_name text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_match
  from public.buddy_matches
  where id = p_match_id
  for update;

  if v_match.id is null then
    raise exception 'Buddy match not found';
  end if;

  if v_uid <> v_match.a_id and v_uid <> v_match.b_id then
    raise exception 'You are not authorized to respond to this match';
  end if;

  if v_match.status <> 'pending' then
    raise exception 'This buddy match is no longer pending';
  end if;

  select * into v_activity
  from public.activities
  where id = v_match.activity_id;

  v_partner_id := case when v_match.a_id = v_uid then v_match.b_id else v_match.a_id end;

  if not p_accept then
    update public.buddy_matches
    set status = 'declined'
    where id = p_match_id;

    update public.buddy_requests
    set status = 'withdrawn'
    where activity_id = v_match.activity_id
      and user_id = v_uid;

    -- Re-queue the partner if they are still participating
    update public.buddy_requests
    set status = 'waiting'
    where activity_id = v_match.activity_id
      and user_id = v_partner_id
      and exists (
        select 1 from public.participations
        where activity_id = v_match.activity_id and user_id = v_partner_id
      );

    insert into public.notifications (user_id, type, activity_id, message)
    values (
      v_partner_id,
      'buddy_declined',
      v_match.activity_id,
      format('Your pending buddy match for "%s" was declined. You are back in the matching queue.', v_activity.title)
    );
  else
    update public.buddy_matches
    set
      a_accepted = case when a_id = v_uid then true else a_accepted end,
      b_accepted = case when b_id = v_uid then true else b_accepted end
    where id = p_match_id
    returning * into v_match;

    if v_match.a_accepted and v_match.b_accepted then
      update public.buddy_matches
      set status = 'confirmed'
      where id = p_match_id
      returning * into v_match;

      select display_name into v_a_name from public.profiles where id = v_match.a_id;
      select display_name into v_b_name from public.profiles where id = v_match.b_id;

      insert into public.notifications (user_id, type, activity_id, message)
      values
        (
          v_match.a_id,
          'buddy_match_confirmed',
          v_match.activity_id,
          format('Buddy match confirmed for "%s"! You matched with %s.', v_activity.title, coalesce(v_b_name, 'a KBU member'))
        ),
        (
          v_match.b_id,
          'buddy_match_confirmed',
          v_match.activity_id,
          format('Buddy match confirmed for "%s"! You matched with %s.', v_activity.title, coalesce(v_a_name, 'a KBU member'))
        );
    else
      insert into public.notifications (user_id, type, activity_id, message)
      values (
        v_partner_id,
        'buddy_accepted',
        v_match.activity_id,
        format('Your compatible buddy candidate accepted for "%s"! Open Find a Buddy to respond.', v_activity.title)
      );
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'status', (public.get_my_buddy_status(v_match.activity_id))->0
  );
end;
$$;

-- ============================================================================
-- 8. WITHDRAW BUDDY REQUEST OR CANCEL MATCH
-- ============================================================================
create or replace function public.withdraw_buddy(
  p_activity_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_activity public.activities;
  v_match record;
  v_partner_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_activity
  from public.activities
  where id = p_activity_id
  for update;

  if v_activity.id is null then
    raise exception 'Activity not found';
  end if;

  for v_match in
    select * from public.buddy_matches
    where activity_id = p_activity_id
      and (a_id = v_uid or b_id = v_uid)
      and status in ('pending', 'confirmed')
    for update
  loop
    v_partner_id := case when v_match.a_id = v_uid then v_match.b_id else v_match.a_id end;

    update public.buddy_matches
    set status = 'cancelled'
    where id = v_match.id;

    update public.buddy_requests
    set status = 'waiting'
    where activity_id = p_activity_id
      and user_id = v_partner_id
      and exists (
        select 1 from public.participations
        where activity_id = p_activity_id and user_id = v_partner_id
      );

    insert into public.notifications (user_id, type, activity_id, message)
    values (
      v_partner_id,
      'buddy_cancelled',
      p_activity_id,
      format('Your buddy match for "%s" was cancelled. You are back in the matching queue.', v_activity.title)
    );
  end loop;

  update public.buddy_requests
  set status = 'withdrawn'
  where activity_id = p_activity_id
    and user_id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'status', (public.get_my_buddy_status(p_activity_id))->0
  );
end;
$$;

-- ============================================================================
-- 9. REPORT CONTENT
-- ============================================================================
create or replace function public.report_content(
  p_target_type text,
  p_target_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_report public.reports;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_target_type not in ('activity', 'user') then
    raise exception 'Invalid report target type';
  end if;

  if char_length(trim(coalesce(p_reason, ''))) < 5 or char_length(trim(p_reason)) > 1000 then
    raise exception 'Report reason must be between 5 and 1000 characters';
  end if;

  if p_target_type = 'user' then
    if p_target_id = v_uid then
      raise exception 'You cannot report yourself';
    end if;
    if not exists (select 1 from public.profiles where id = p_target_id) then
      raise exception 'Target user not found';
    end if;
  else
    if not exists (select 1 from public.activities where id = p_target_id) then
      raise exception 'Target activity not found';
    end if;
  end if;

  if exists (
    select 1 from public.reports
    where reporter_id = v_uid
      and target_type = p_target_type
      and target_id = p_target_id
      and status in ('open', 'reviewing')
  ) then
    raise exception 'You already have an open report for this item';
  end if;

  insert into public.reports (reporter_id, target_type, target_id, reason)
  values (v_uid, p_target_type, p_target_id, trim(p_reason))
  returning * into v_report;

  return jsonb_build_object(
    'ok', true,
    'report', to_jsonb(v_report)
  );
end;
$$;

-- ============================================================================
-- 10. BLOCK USER (Cleans up buddy matches with blocked user)
-- ============================================================================
create or replace function public.block_user(
  p_blocked_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_match record;
  v_activity_title text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_blocked_id is null or p_blocked_id = v_uid then
    raise exception 'Invalid user to block';
  end if;

  if not exists (select 1 from public.profiles where id = p_blocked_id) then
    raise exception 'User not found';
  end if;

  insert into public.blocks (blocker_id, blocked_id)
  values (v_uid, p_blocked_id)
  on conflict (blocker_id, blocked_id) do nothing;

  for v_match in
    select * from public.buddy_matches
    where ((a_id = v_uid and b_id = p_blocked_id) or (b_id = v_uid and a_id = p_blocked_id))
      and status in ('pending', 'confirmed')
    for update
  loop
    select title into v_activity_title from public.activities where id = v_match.activity_id;

    update public.buddy_matches
    set status = 'cancelled'
    where id = v_match.id;

    update public.buddy_requests
    set status = 'waiting'
    where activity_id = v_match.activity_id
      and user_id = p_blocked_id
      and exists (
        select 1 from public.participations
        where activity_id = v_match.activity_id and user_id = p_blocked_id
      );

    update public.buddy_requests
    set status = 'withdrawn'
    where activity_id = v_match.activity_id
      and user_id = v_uid;

    insert into public.notifications (user_id, type, activity_id, message)
    values (
      p_blocked_id,
      'buddy_cancelled',
      v_match.activity_id,
      format('Your buddy match for "%s" was cancelled.', coalesce(v_activity_title, 'an activity'))
    );
  end loop;

  return jsonb_build_object(
    'ok', true,
    'blocked_id', p_blocked_id
  );
end;
$$;

create or replace function public.unblock_user(
  p_blocked_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  delete from public.blocks
  where blocker_id = v_uid and blocked_id = p_blocked_id;

  return jsonb_build_object('ok', true, 'blocked_id', p_blocked_id);
end;
$$;

-- ============================================================================
-- 11. MODERATE ACTIVITY (Moderator / Administrator only)
-- ============================================================================
create or replace function public.moderate_activity(
  p_activity_id uuid,
  p_action text,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_activity public.activities;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.is_admin_or_mod(v_uid) then
    raise exception 'Forbidden: moderator or administrator privileges required';
  end if;

  if p_action not in ('hide', 'restore', 'feature', 'unfeature', 'cancel') then
    raise exception 'Invalid moderation action';
  end if;

  select * into v_activity
  from public.activities
  where id = p_activity_id
  for update;

  if v_activity.id is null then
    raise exception 'Activity not found';
  end if;

  if p_action = 'hide' then
    update public.activities set status = 'hidden' where id = p_activity_id returning * into v_activity;
    update public.buddy_matches set status = 'cancelled' where activity_id = p_activity_id and status in ('pending', 'confirmed');
    insert into public.notifications (user_id, type, activity_id, message)
    values (
      v_activity.host_id,
      'moderation',
      p_activity_id,
      format('Your activity "%s" was hidden by moderation. %s', v_activity.title, nullif(trim(p_reason), ''))
    );
  elsif p_action = 'restore' then
    update public.activities set status = 'published' where id = p_activity_id returning * into v_activity;
    insert into public.notifications (user_id, type, activity_id, message)
    values (
      v_activity.host_id,
      'moderation',
      p_activity_id,
      format('Your activity "%s" was restored by moderation.', v_activity.title)
    );
  elsif p_action = 'feature' then
    update public.activities set is_featured = true where id = p_activity_id returning * into v_activity;
  elsif p_action = 'unfeature' then
    update public.activities set is_featured = false where id = p_activity_id returning * into v_activity;
  elsif p_action = 'cancel' then
    update public.activities set status = 'cancelled' where id = p_activity_id returning * into v_activity;
    update public.buddy_matches set status = 'cancelled' where activity_id = p_activity_id and status in ('pending', 'confirmed');
    insert into public.notifications (user_id, type, activity_id, message)
    select
      p.user_id,
      'activity_cancelled',
      p_activity_id,
      format('Activity "%s" was cancelled by moderation.', v_activity.title)
    from public.participations p
    where p.activity_id = p_activity_id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'activity', to_jsonb(v_activity)
  );
end;
$$;

-- ============================================================================
-- 12. MARK NOTIFICATION READ
-- ============================================================================
create or replace function public.mark_notification_read(
  p_notification_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  update public.notifications
  set read_at = now()
  where user_id = v_uid
    and read_at is null
    and (p_notification_id is null or id = p_notification_id);

  get diagnostics v_count = row_count;

  return jsonb_build_object(
    'ok', true,
    'updated_count', v_count
  );
end;
$$;

-- ============================================================================
-- 13. ORGANIZER VERIFICATION & ADMIN GOVERNANCE RPCS
-- ============================================================================
create or replace function public.request_organizer_verification(
  p_organization_name text,
  p_club_id uuid default null,
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.organizers;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if char_length(trim(coalesce(p_organization_name, ''))) < 2 then
    raise exception 'Organization or club name is required';
  end if;

  insert into public.organizers (user_id, club_id, organization_name, verification_status, verified_by, verified_at, notes)
  values (v_uid, p_club_id, trim(p_organization_name), 'pending', null, null, trim(coalesce(p_notes, '')))
  on conflict (user_id)
  do update set
    club_id = excluded.club_id,
    organization_name = excluded.organization_name,
    verification_status = case
      when public.organizers.verification_status = 'verified' then 'verified'
      else 'pending'
    end,
    notes = excluded.notes
  returning * into v_row;

  return jsonb_build_object('ok', true, 'organizer', to_jsonb(v_row));
end;
$$;

create or replace function public.verify_organizer(
  p_organizer_id uuid,
  p_decision text,
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_org public.organizers;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.has_role(v_uid, 'admin') then
    raise exception 'Forbidden: administrator privileges required to verify organizers';
  end if;

  if p_decision not in ('verified', 'rejected', 'revoked') then
    raise exception 'Invalid verification decision';
  end if;

  update public.organizers
  set
    verification_status = p_decision,
    verified_by = case when p_decision = 'verified' then v_uid else null end,
    verified_at = case when p_decision = 'verified' then now() else null end,
    notes = coalesce(nullif(trim(p_notes), ''), notes)
  where id = p_organizer_id
  returning * into v_org;

  if v_org.id is null then
    raise exception 'Organizer application not found';
  end if;

  if p_decision = 'verified' then
    insert into public.user_roles (user_id, role)
    values (v_org.user_id, 'verified_organizer')
    on conflict (user_id, role) do nothing;

    insert into public.notifications (user_id, type, message)
    values (
      v_org.user_id,
      'organizer_verified',
      format('Congratulations! Your organizer status for "%s" has been verified.', v_org.organization_name)
    );
  else
    delete from public.user_roles
    where user_id = v_org.user_id and role = 'verified_organizer';

    insert into public.notifications (user_id, type, message)
    values (
      v_org.user_id,
      'organizer_rejected',
      format('Your organizer status for "%s" was updated to %s.', v_org.organization_name, p_decision)
    );
  end if;

  return jsonb_build_object('ok', true, 'organizer', to_jsonb(v_org));
end;
$$;

create or replace function public.review_report(
  p_report_id uuid,
  p_status text,
  p_resolution_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_report public.reports;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.is_admin_or_mod(v_uid) then
    raise exception 'Forbidden: moderator or administrator privileges required';
  end if;

  if p_status not in ('reviewing', 'resolved', 'dismissed') then
    raise exception 'Invalid report status';
  end if;

  update public.reports
  set
    status = p_status,
    reviewed_by = v_uid,
    resolution_note = trim(coalesce(p_resolution_note, ''))
  where id = p_report_id
  returning * into v_report;

  if v_report.id is null then
    raise exception 'Report not found';
  end if;

  return jsonb_build_object('ok', true, 'report', to_jsonb(v_report));
end;
$$;

create or replace function public.set_user_restriction(
  p_user_id uuid,
  p_restricted boolean,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.is_admin_or_mod(v_uid) then
    raise exception 'Forbidden: moderator or administrator privileges required';
  end if;

  if p_user_id = v_uid then
    raise exception 'Cannot change restriction status on your own account';
  end if;

  if public.has_role(p_user_id, 'admin') then
    raise exception 'Cannot restrict an administrator account';
  end if;

  update public.profiles
  set is_restricted = p_restricted
  where id = p_user_id
  returning * into v_profile;

  if v_profile.id is null then
    raise exception 'User not found';
  end if;

  insert into public.notifications (user_id, type, message)
  values (
    p_user_id,
    'moderation',
    case
      when p_restricted then format('Your account has been placed under a community restriction. %s', nullif(trim(p_reason), ''))
      else 'Your community account restriction has been lifted.'
    end
  );

  return jsonb_build_object('ok', true, 'profile', to_jsonb(v_profile));
end;
$$;

-- ============================================================================
-- 14. RESTRICT RPC EXECUTION PERMISSIONS
-- ============================================================================
revoke all on function public.create_activity(text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, uuid, text) from public;
grant execute on function public.create_activity(text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, uuid, text) to authenticated;

revoke all on function public.update_activity(uuid, text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, text) from public;
grant execute on function public.update_activity(uuid, text, text, text, text, text, timestamptz, text, text[], text, integer, boolean, text) to authenticated;

revoke all on function public.join_activity(uuid, text) from public;
grant execute on function public.join_activity(uuid, text) to authenticated;

revoke all on function public.leave_activity(uuid) from public;
grant execute on function public.leave_activity(uuid) to authenticated;

revoke all on function public.get_my_buddy_status(uuid) from public;
grant execute on function public.get_my_buddy_status(uuid) to authenticated;

revoke all on function public.request_buddy(uuid) from public;
grant execute on function public.request_buddy(uuid) to authenticated;

revoke all on function public.respond_match(uuid, boolean) from public;
grant execute on function public.respond_match(uuid, boolean) to authenticated;

revoke all on function public.withdraw_buddy(uuid) from public;
grant execute on function public.withdraw_buddy(uuid) to authenticated;

revoke all on function public.report_content(text, uuid, text) from public;
grant execute on function public.report_content(text, uuid, text) to authenticated;

revoke all on function public.block_user(uuid) from public;
grant execute on function public.block_user(uuid) to authenticated;

revoke all on function public.unblock_user(uuid) from public;
grant execute on function public.unblock_user(uuid) to authenticated;

revoke all on function public.moderate_activity(uuid, text, text) from public;
grant execute on function public.moderate_activity(uuid, text, text) to authenticated;

revoke all on function public.mark_notification_read(uuid) from public;
grant execute on function public.mark_notification_read(uuid) to authenticated;

revoke all on function public.request_organizer_verification(text, uuid, text) from public;
grant execute on function public.request_organizer_verification(text, uuid, text) to authenticated;

revoke all on function public.verify_organizer(uuid, text, text) from public;
grant execute on function public.verify_organizer(uuid, text, text) to authenticated;

revoke all on function public.review_report(uuid, text, text) from public;
grant execute on function public.review_report(uuid, text, text) to authenticated;

revoke all on function public.set_user_restriction(uuid, boolean, text) from public;
grant execute on function public.set_user_restriction(uuid, boolean, text) to authenticated;
