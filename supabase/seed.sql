-- KBYOU Community Seed Data (supabase/seed.sql)
-- Includes starter community accounts, clubs, and 12 activities across all 8 categories.
-- Quick sign-in credentials for testing (all pre-confirmed):
--   Student 1:   demo.student1@kbyou.demo   / KbyouDemo!2026
--   Student 2:   demo.student2@kbyou.demo   / KbyouDemo!2026
--   Student 3:   demo.student3@kbyou.demo   / KbyouDemo!2026
--   Student 4:   demo.student4@kbyou.demo   / KbyouDemo!2026
--   Teacher:     demo.teacher@kbyou.demo    / KbyouDemo!2026
--   Organizer:   demo.organizer@kbyou.demo  / KbyouDemo!2026
--   Admin/Mod:   demo.admin@kbyou.demo      / KbyouDemo!2026

do $$
declare
  v_instance_id uuid := '00000000-0000-0000-0000-000000000000';
  v_password_hash text := extensions.crypt('KbyouDemo!2026', extensions.gen_salt('bf'));

  u_student1 uuid := 'a1000000-0000-4000-8000-000000000001';
  u_student2 uuid := 'a1000000-0000-4000-8000-000000000002';
  u_student3 uuid := 'a1000000-0000-4000-8000-000000000003';
  u_student4 uuid := 'a1000000-0000-4000-8000-000000000004';
  u_teacher  uuid := 'a1000000-0000-4000-8000-000000000005';
  u_org      uuid := 'a1000000-0000-4000-8000-000000000006';
  u_admin    uuid := 'a1000000-0000-4000-8000-000000000007';

  c_badminton uuid := 'c1000000-0000-4000-8000-000000000001';
  c_chess     uuid := 'c1000000-0000-4000-8000-000000000002';
  c_music     uuid := 'c1000000-0000-4000-8000-000000000003';
  c_dance     uuid := 'c1000000-0000-4000-8000-000000000004';
  c_oia       uuid := 'c1000000-0000-4000-8000-000000000005';

  a_01 uuid := 'b1000000-0000-4000-8000-000000000001';
  a_02 uuid := 'b1000000-0000-4000-8000-000000000002';
  a_03 uuid := 'b1000000-0000-4000-8000-000000000003';
  a_04 uuid := 'b1000000-0000-4000-8000-000000000004';
  a_05 uuid := 'b1000000-0000-4000-8000-000000000005';
  a_06 uuid := 'b1000000-0000-4000-8000-000000000006';
  a_07 uuid := 'b1000000-0000-4000-8000-000000000007';
  a_08 uuid := 'b1000000-0000-4000-8000-000000000008';
  a_09 uuid := 'b1000000-0000-4000-8000-000000000009';
  a_10 uuid := 'b1000000-0000-4000-8000-000000000010';
  a_11 uuid := 'b1000000-0000-4000-8000-000000000011';
  a_12 uuid := 'b1000000-0000-4000-8000-000000000012';
begin
  -- =========================================================================
  -- 1. SEED AUTH USERS (Triggers handle_new_user automatically)
  -- =========================================================================
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_sso_user, is_anonymous
  ) values
    (
      v_instance_id, u_student1, 'authenticated', 'authenticated',
      'demo.student1@kbyou.demo', v_password_hash, now(),
      '', '', '', '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Narin Suksawat (Demo)","member_type":"student","is_demo":true}'::jsonb,
      now(), now(), false, false
    ),
    (
      v_instance_id, u_student2, 'authenticated', 'authenticated',
      'demo.student2@kbyou.demo', v_password_hash, now(),
      '', '', '', '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Maya Lin (Demo)","member_type":"student","is_demo":true}'::jsonb,
      now(), now(), false, false
    ),
    (
      v_instance_id, u_student3, 'authenticated', 'authenticated',
      'demo.student3@kbyou.demo', v_password_hash, now(),
      '', '', '', '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Kenji Takahashi (Demo)","member_type":"student","is_demo":true}'::jsonb,
      now(), now(), false, false
    ),
    (
      v_instance_id, u_student4, 'authenticated', 'authenticated',
      'demo.student4@kbyou.demo', v_password_hash, now(),
      '', '', '', '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Pimchanok Wattana (Demo)","member_type":"student","is_demo":true}'::jsonb,
      now(), now(), false, false
    ),
    (
      v_instance_id, u_teacher, 'authenticated', 'authenticated',
      'demo.teacher@kbyou.demo', v_password_hash, now(),
      '', '', '', '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Ajarn Somchai Prasert (Demo)","member_type":"teacher","is_demo":true}'::jsonb,
      now(), now(), false, false
    ),
    (
      v_instance_id, u_org, 'authenticated', 'authenticated',
      'demo.organizer@kbyou.demo', v_password_hash, now(),
      '', '', '', '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Ploy Kasem — OIA Club Lead (Demo)","member_type":"staff","is_demo":true}'::jsonb,
      now(), now(), false, false
    ),
    (
      v_instance_id, u_admin, 'authenticated', 'authenticated',
      'demo.admin@kbyou.demo', v_password_hash, now(),
      '', '', '', '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Tawan Chaiyaporn — Campus Mod (Demo)","member_type":"staff","is_demo":true}'::jsonb,
      now(), now(), false, false
    )
  on conflict (id) do nothing;

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values
    (gen_random_uuid(), u_student1, 'demo.student1@kbyou.demo', jsonb_build_object('sub', u_student1::text, 'email', 'demo.student1@kbyou.demo'), 'email', now(), now(), now()),
    (gen_random_uuid(), u_student2, 'demo.student2@kbyou.demo', jsonb_build_object('sub', u_student2::text, 'email', 'demo.student2@kbyou.demo'), 'email', now(), now(), now()),
    (gen_random_uuid(), u_student3, 'demo.student3@kbyou.demo', jsonb_build_object('sub', u_student3::text, 'email', 'demo.student3@kbyou.demo'), 'email', now(), now(), now()),
    (gen_random_uuid(), u_student4, 'demo.student4@kbyou.demo', jsonb_build_object('sub', u_student4::text, 'email', 'demo.student4@kbyou.demo'), 'email', now(), now(), now()),
    (gen_random_uuid(), u_teacher,  'demo.teacher@kbyou.demo',  jsonb_build_object('sub', u_teacher::text,  'email', 'demo.teacher@kbyou.demo'),  'email', now(), now(), now()),
    (gen_random_uuid(), u_org,      'demo.organizer@kbyou.demo',jsonb_build_object('sub', u_org::text,      'email', 'demo.organizer@kbyou.demo'),'email', now(), now(), now()),
    (gen_random_uuid(), u_admin,    'demo.admin@kbyou.demo',    jsonb_build_object('sub', u_admin::text,    'email', 'demo.admin@kbyou.demo'),    'email', now(), now(), now())
  on conflict do nothing;

  -- =========================================================================
  -- 2. ENRICH COMMUNITY PROFILES & ROLES
  -- =========================================================================
  update public.profiles set
    display_name = 'Narin Suksawat',
    avatar_url = '/avatars/narin.jpg',
    faculty = 'Faculty of Science and Technology',
    academic_year = 'Year 2',
    member_type = 'student',
    ui_lang = 'en',
    bio = 'Student into board games, beginner badminton, and Thai-English language exchange at Romklao & Pattanakarn.',
    onboarding_completed = true,
    is_demo = false
  where id = u_student1;

  update public.profiles set
    display_name = 'Maya Lin',
    avatar_url = '/avatars/maya.jpg',
    faculty = 'Faculty of Business Administration',
    academic_year = 'Year 3',
    member_type = 'student',
    ui_lang = 'en',
    bio = 'BBA International student looking for calm campus coffee hangouts, badminton buddies, and study sprints.',
    onboarding_completed = true,
    is_demo = false
  where id = u_student2;

  update public.profiles set
    display_name = 'Kenji Takahashi',
    avatar_url = '/avatars/kenji.jpg',
    faculty = 'Faculty of Engineering',
    academic_year = 'Year 1',
    member_type = 'student',
    ui_lang = 'en',
    bio = 'First-year engineering student interested in acoustic music jams, chess, and retro co-op games.',
    onboarding_completed = true,
    is_demo = false
  where id = u_student3;

  update public.profiles set
    display_name = 'Pimchanok Wattana',
    avatar_url = '/avatars/pimchanok.jpg',
    faculty = 'Faculty of Liberal Arts',
    academic_year = 'Year 4',
    member_type = 'student',
    ui_lang = 'th',
    bio = 'Senior student hosting cultural sharing circles and friendly language exchange meetups.',
    onboarding_completed = true,
    is_demo = false
  where id = u_student4;

  update public.profiles set
    display_name = 'Ajarn Somchai Prasert',
    avatar_url = '/avatars/somchai.jpg',
    faculty = 'Faculty of Liberal Arts',
    academic_year = 'Faculty / Advisor',
    member_type = 'teacher',
    ui_lang = 'th',
    bio = 'Faculty advisor mentoring student workshops, cross-cultural dialogues, and reading circles.',
    onboarding_completed = true,
    is_demo = false
  where id = u_teacher;

  update public.profiles set
    display_name = 'Ploy Kasem',
    avatar_url = '/avatars/ploy.jpg',
    faculty = 'Office of International Affairs',
    academic_year = 'Staff / Coordinator',
    member_type = 'staff',
    ui_lang = 'en',
    bio = 'Verified club organizer coordinating international lounge and campus sports sessions.',
    onboarding_completed = true,
    is_demo = false
  where id = u_org;

  update public.profiles set
    display_name = 'Tawan Chaiyaporn',
    avatar_url = '/avatars/tawan.jpg',
    faculty = 'Student Affairs & Safety',
    academic_year = 'Staff / Moderator',
    member_type = 'staff',
    ui_lang = 'en',
    bio = 'Campus community moderator and platform administrator.',
    onboarding_completed = true,
    is_demo = false
  where id = u_admin;

  -- Privileged roles for demo organizer & demo admin
  insert into public.user_roles (user_id, role) values
    (u_org, 'verified_organizer'),
    (u_admin, 'verified_organizer'),
    (u_admin, 'moderator'),
    (u_admin, 'admin')
  on conflict (user_id, role) do nothing;

  -- =========================================================================
  -- 3. PRIVATE COMFORT PREFERENCES FOR DEMO ACCOUNTS
  -- =========================================================================
  insert into public.comfort_prefs (user_id, interests, group_sizes, languages, slots, beginner_friendly_only, join_mode)
  values
    (u_student1, array['gaming', 'sports_fitness', 'language_exchange', 'education_workshops'], array['pair', 'small'], array['th', 'en'], array['weekday_evening', 'weekend_afternoon'], true, 'open_to_buddy'),
    (u_student2, array['sports_fitness', 'language_exchange', 'social'], array['pair', 'small', 'medium'], array['en', 'zh'], array['weekday_afternoon', 'weekday_evening', 'weekend_afternoon'], true, 'buddy_preferred'),
    (u_student3, array['music', 'gaming', 'cultural'], array['small', 'medium'], array['en', 'ja'], array['weekday_evening', 'weekend_afternoon'], false, 'open_to_buddy'),
    (u_student4, array['cultural', 'language_exchange', 'music', 'social'], array['pair', 'small'], array['th', 'en', 'ko'], array['weekday_afternoon', 'weekend_morning'], true, 'buddy_preferred'),
    (u_teacher,  array['education_workshops', 'language_exchange', 'cultural'], array['small', 'medium'], array['th', 'en'], array['weekday_afternoon', 'weekend_morning'], true, 'solo'),
    (u_org,      array['sports_fitness', 'cultural', 'social', 'music'], array['medium', 'large'], array['th', 'en'], array['weekday_afternoon', 'weekend_afternoon'], true, 'open_to_buddy'),
    (u_admin,    array['education_workshops', 'social'], array['small', 'medium'], array['th', 'en'], array['weekday_afternoon'], false, 'solo')
  on conflict (user_id) do update set
    interests = excluded.interests,
    group_sizes = excluded.group_sizes,
    languages = excluded.languages,
    slots = excluded.slots,
    beginner_friendly_only = excluded.beginner_friendly_only,
    join_mode = excluded.join_mode;

  -- =========================================================================
  -- 4. CLUBS (Official OIA reference venues/clubs + Demo Community Hub)
  -- =========================================================================
  insert into public.clubs (id, name, description, is_official_reference, is_demo) values
    (c_badminton, 'Badminton Club (International Program)', 'KBU OIA International Program club meeting at Sport Complex, 11th Floor, Kasem Tassana Building (Building 3).', true, false),
    (c_chess,     'Chess Club (International Program)', 'KBU OIA International Program club meeting at International Lounge, 2nd Floor, Building 2.', true, false),
    (c_music,     'Music Club (International Program)', 'KBU OIA International Program club meeting at Dance Studio 1 (next to the tennis court).', true, false),
    (c_dance,     'Dance Club / Kasem Beat (International Program)', 'KBU OIA International Program dance club meeting at Dance Studio 2 (next to the tennis court).', true, false),
    (c_oia,       'KBYOU Campus Community Guild', 'Student-led campus organizer collective across Romklao & Pattanakarn.', false, false)
  on conflict (id) do nothing;

  insert into public.organizers (user_id, club_id, organization_name, verification_status, verified_by, verified_at, notes)
  values
    (u_org, c_badminton, 'KBU OIA International Student Clubs', 'verified', u_admin, now() - interval '7 days', 'Verified organizer for campus club activities.'),
    (u_student3, c_music, 'Romklao Acoustic Session Circle', 'pending', null, null, 'Music organizer verification application awaiting administrator review.')
  on conflict (user_id) do nothing;

  -- =========================================================================
  -- 5. 12 SAMPLE ACTIVITIES ACROSS ALL 8 CATEGORIES (All future dates, demo labeled)
  -- =========================================================================
  insert into public.activities (
    id, host_id, club_id, title, description_en, description_th, category,
    cover_image_url, starts_at, location, languages, group_size, capacity,
    beginner_friendly, origin, status, is_featured, is_demo
  ) values
    (
      a_01, u_org, c_badminton,
      'Friendly Badminton & Buddy Doubles',
      'Casual Monday afternoon badminton session welcoming solo newcomers. Rackets available to share and pairs rotate every 15 minutes so everyone plays comfortably.',
      'กิจกรรมแบดมินตันช่วงบ่ายวันจันทร์แบบเป็นกันเอง ยินดีต้อนรับคนที่มาคนเดียว มีไม้สำรองให้ยืมและหมุนเวียนคู่เล่นสบายๆ',
      'sports_fitness',
      '/covers/badminton.jpg',
      now() + interval '1 day' + interval '3 hours',
      'Sport Complex, 11th Fl., Kasem Tassana Bldg (Bldg 3)',
      array['en', 'th'],
      'small',
      12,
      true,
      'verified_club',
      'published',
      true,
      false
    ),
    (
      a_02, u_student1, null,
      'Switch Co-op & Board Game Night',
      'Relaxed evening board games (Codenames, Splendor, Uno) plus Mario Kart co-op. Great low-pressure way to meet friends if coming alone.',
      'ค่ำคืนเล่นบอร์ดเกมและเกม Switch แบบชิลๆ เหมาะสำหรับคนที่อยากหาเพื่อนใหม่แบบไม่กดดัน',
      'gaming',
      '/covers/board-games.jpg',
      now() + interval '2 days' + interval '5 hours',
      'Student Commons Lounge, Romklao Campus',
      array['th', 'en'],
      'small',
      10,
      true,
      'community',
      'published',
      true,
      false
    ),
    (
      a_03, u_student4, null,
      'Thai–English–Korean Coffee Chat',
      'Bring your favorite drink and practice casual Thai, English, or Korean conversation with prompt cards so nobody runs out of topics.',
      'ชวนมานั่งจิบกาแฟและแลกเปลี่ยนภาษา ไทย-อังกฤษ-เกาหลี พร้อมการ์ดคำถามช่วยให้คุยกันได้ลื่นไหล',
      'language_exchange',
      '/covers/coffee-chat.jpg',
      now() + interval '2 days' + interval '1 hour',
      'International Lounge, 2nd Fl., Bldg 2',
      array['th', 'en', 'ko'],
      'small',
      14,
      true,
      'community',
      'published',
      true,
      false
    ),
    (
      a_04, u_org, c_music,
      'Sunset Acoustic Jam & Song Circle',
      'Open acoustic guitar, keyboard, and sing-along session. Beginners and listeners are very welcome — bring an instrument or just good vibes.',
      'วงดนตรีอะคูสติกยามเย็น เปิดโอกาสให้ทั้งคนเล่นดนตรีและคนชอบฟังมาร่วมแจมกันอย่างอบอุ่น',
      'music',
      '/covers/acoustic-music.jpg',
      now() + interval '3 days' + interval '4 hours',
      'Dance Studio 1 (Next to Tennis Court)',
      array['en', 'th', 'ja'],
      'medium',
      16,
      true,
      'verified_club',
      'published',
      false,
      false
    ),
    (
      a_05, u_teacher, null,
      'Resume & Portfolio Peer Clinic',
      'Practical 90-minute workshop reviewing internship CVs and hackathon portfolios with faculty feedback and peer buddy pairing.',
      'เวิร์กชอปตรวจเรซูเม่และพอร์ตโฟลิโอสำหรับการฝึกงาน พร้อมคำแนะนำจากอาจารย์และเพื่อนร่วมทีม',
      'education_workshops',
      '/covers/resume-workshop.jpg',
      now() + interval '3 days' + interval '2 hours',
      'Innovation Lab 402, Pattanakarn Campus',
      array['th', 'en'],
      'medium',
      20,
      true,
      'community',
      'published',
      true,
      false
    ),
    (
      a_06, u_student2, null,
      'Matcha & Campus Photo Walk',
      'Slow afternoon stroll photographing campus greenery followed by iced matcha near Pattanakarn gate. Ideal for quiet one-on-one or small-group chats.',
      'เดินถ่ายรูปมุมสวยๆ รอบมหาวิทยาลัยช่วงบ่าย ปิดท้ายด้วยมัทฉะเย็น เหมาะกับคนชอบกลุ่มเล็กๆ สบายๆ',
      'social',
      '/covers/photo-walk.jpg',
      now() + interval '4 days' + interval '2 hours',
      'Pattanakarn Main Fountain Courtyard',
      array['en', 'zh'],
      'pair',
      8,
      true,
      'community',
      'published',
      false,
      false
    ),
    (
      a_07, u_student4, null,
      'ASEAN Snack Swap & Cultural Stories',
      'Share snacks and festival stories from Thailand, Myanmar, China, Japan, and beyond. Welcoming space for international & Thai students to bond.',
      'แลกเปลี่ยนขนมและเรื่องราววัฒนธรรมอาเซียนและนานาชาติ เปิดพื้นที่ให้นักศึกษาไทยและต่างชาติได้รู้จักกัน',
      'cultural',
      '/covers/cultural-snacks.jpg',
      now() + interval '5 days' + interval '3 hours',
      'Cultural Corner, Building 1 Atrium',
      array['th', 'en'],
      'medium',
      24,
      true,
      'community',
      'published',
      false,
      false
    ),
    (
      a_08, u_org, c_chess,
      'Weekend Chess & Strategy Meetup',
      'Friendly unrated chess games with quick 10-minute openings workshop for beginners. Stop by with or without a buddy.',
      'นัดเล่นหมากรุกสากลช่วงสุดสัปดาห์ พร้อมแนะนำพื้นฐานสำหรับมือใหม่ เล่นสนุกได้ทุกคน',
      'gaming',
      '/covers/chess-meetup.jpg',
      now() + interval '6 days' + interval '3 hours',
      'International Lounge, 2nd Fl., Bldg 2',
      array['en', 'th', 'ja'],
      'small',
      12,
      true,
      'verified_club',
      'published',
      false,
      false
    ),
    (
      a_09, u_org, c_dance,
      'Beginner K-Pop & Groove Warmup',
      'Zero-experience-needed choreography warmup led by club members. Come solo or match with a buddy beforehand so you walk in together.',
      'ซ้อมเต้นสไตล์ K-Pop และ Groove สำหรับมือใหม่ ไม่ต้องมีพื้นฐานมาก่อน จับคู่บัดดี้เดินเข้าห้องซ้อมด้วยกันได้',
      'sports_fitness',
      '/covers/dance-warmup.jpg',
      now() + interval '7 days' + interval '4 hours',
      'Dance Studio 2 (Next to Tennis Court)',
      array['th', 'en', 'ko'],
      'large',
      25,
      true,
      'verified_club',
      'published',
      false,
      false
    ),
    (
      a_10, u_student3, null,
      'TypeScript & Supabase Study Jam',
      'Collaborative coding session for students building web projects. Bring your laptop, pair up for debugging, and swap UI tips.',
      'นั่งเขียนโค้ด TypeScript และ Supabase ร่วมกัน แลกเปลี่ยนเทคนิคแก้บั๊กและออกแบบ UI',
      'education_workshops',
      '/covers/coding-study.jpg',
      now() + interval '8 days' + interval '2 hours',
      'Central Library Quiet Collaborative Zone',
      array['en', 'ja', 'th'],
      'small',
      10,
      false,
      'community',
      'published',
      false,
      false
    ),
    (
      a_11, u_student2, null,
      'Mandarin–English Lunch Table',
      'Casual 1-hour lunch table to practice everyday Mandarin and English phrases between afternoon lectures.',
      'โต๊ะอาหารกลางวันฝึกสนทนาภาษาจีนกลางและภาษาอังกฤษแบบเป็นกันเองระหว่างพักเรียน',
      'language_exchange',
      '/covers/lunch-table.jpg',
      now() + interval '9 days' + interval '1 hour',
      'Cafeteria Terrace Table B, Pattanakarn',
      array['en', 'zh'],
      'small',
      8,
      true,
      'community',
      'published',
      false,
      false
    ),
    (
      a_12, u_teacher, null,
      'Mindful Campus Book & Tea Exchange',
      'Bring one book you enjoyed and swap recommendations over herbal tea. Designed for introverts and calm-pace connectors.',
      'พกหนังสือเล่มโปรดมาแนะนำและแลกเปลี่ยนมุมมองพร้อมจิบชาสมุนไพร เหมาะกับสายชิลและคนรักการอ่าน',
      'other',
      '/covers/book-tea.jpg',
      now() + interval '10 days' + interval '2 hours',
      'Garden Pavilion, Romklao Campus',
      array['th', 'en'],
      'pair',
      10,
      true,
      'community',
      'published',
      false,
      false
    )
  on conflict (id) do nothing;

  -- =========================================================================
  -- 6. INITIAL PARTICIPATIONS & WAITING BUDDY REQUESTS (For rich demo state)
  -- =========================================================================
  insert into public.participations (activity_id, user_id, mode) values
    (a_01, u_student2, 'buddy_preferred'),
    (a_01, u_student4, 'open_to_buddy'),
    (a_02, u_student3, 'open_to_buddy'),
    (a_02, u_student4, 'buddy_preferred'),
    (a_03, u_student2, 'buddy_preferred'),
    (a_04, u_student3, 'open_to_buddy'),
    (a_05, u_student1, 'open_to_buddy'),
    (a_07, u_student1, 'open_to_buddy'),
    (a_08, u_student3, 'open_to_buddy')
  on conflict (activity_id, user_id) do nothing;

  -- Waiting buddy requests (so joining a_01, a_02, a_03, or a_07 and requesting a buddy finds real compatible peers!)
  insert into public.buddy_requests (activity_id, user_id, status) values
    (a_01, u_student2, 'waiting'),
    (a_02, u_student4, 'waiting'),
    (a_03, u_student2, 'waiting'),
    (a_07, u_student1, 'waiting')
  on conflict (activity_id, user_id) do nothing;

  -- Sample notifications for student1 & admin
  insert into public.notifications (user_id, type, activity_id, message) values
    (u_student1, 'activity_registered', a_05, 'You are registered for "Resume & Portfolio Peer Clinic".'),
    (u_student1, 'activity_registered', a_07, 'You are registered for "ASEAN Snack Swap & Cultural Stories".'),
    (u_admin, 'moderation', a_01, 'Moderation Queue: 1 pending organizer application and 1 report awaiting review.')
  on conflict do nothing;

  insert into public.reports (reporter_id, target_type, target_id, reason, status)
  select u_student2, 'activity', a_10, 'Off-topic promotional comment reported in study session thread.', 'open'
  where not exists (select 1 from public.reports where target_id = a_10 and reporter_id = u_student2);
end $$;
