import type { Tables } from '../types/database.types';

export type Profile = Tables<'profiles'>;
export type ComfortPrefs = Tables<'comfort_prefs'>;
export type ActivityRow = Tables<'activities'>;
export type Club = Tables<'clubs'>;
export type Organizer = Tables<'organizers'>;
export type Participation = Tables<'participations'>;
export type NotificationRow = Tables<'notifications'>;
export type ReportRow = Tables<'reports'>;
export type BlockRow = Tables<'blocks'>;
export type UserRoleRow = Tables<'user_roles'>;

export type AppRole = 'member' | 'verified_organizer' | 'moderator' | 'admin';
export type MemberType = 'student' | 'teacher' | 'staff';
export type UiLang = 'en' | 'th';
export type JoinMode = 'solo' | 'open_to_buddy' | 'buddy_preferred';
export type GroupSize = 'pair' | 'small' | 'medium' | 'large';
export type ActivityCategory =
  | 'sports_fitness'
  | 'gaming'
  | 'social'
  | 'music'
  | 'language_exchange'
  | 'education_workshops'
  | 'cultural'
  | 'other';

export interface ActivityWithHost extends ActivityRow {
  host?: Pick<
    Profile,
    'id' | 'display_name' | 'avatar_url' | 'faculty' | 'member_type' | 'kbu_email_verified' | 'is_demo'
  > | null;
  club?: Pick<Club, 'id' | 'name' | 'is_official_reference'> | null;
  host_is_verified_organizer?: boolean;
}

export interface RankedActivity {
  activity: ActivityWithHost;
  score: number;
  reasons: string[];
}

export type BuddyUiState =
  | 'not_requested'
  | 'waiting'
  | 'pending_my_response'
  | 'waiting_confirmation'
  | 'confirmed'
  | 'declined'
  | 'cancelled';

export interface BuddyStatusItem {
  activity_id: string;
  activity_title: string;
  activity_starts_at: string;
  activity_location: string;
  activity_category: ActivityCategory;
  activity_languages: string[];
  activity_status: string;
  join_mode: JoinMode;
  request_status: string;
  match_id: string | null;
  match_status: string;
  ui_state: BuddyUiState;
  my_accepted: boolean;
  partner_accepted: boolean;
  shared_languages: string[];
  meet_hint: string | null;
  partner: {
    id: string;
    display_name: string;
    avatar_url: string | null;
    faculty: string;
    academic_year: string;
    member_type: MemberType;
    kbu_email_verified: boolean;
    is_demo: boolean;
  } | null;
}

export const ACTIVITY_CATEGORIES: Array<{
  id: ActivityCategory;
  labelEn: string;
  labelTh: string;
  shortLabel: string;
  shortLabelTh: string;
  accentClass: string;
  coverFallback: string;
}> = [
  {
    id: 'sports_fitness',
    labelEn: 'Sports & Fitness',
    labelTh: 'กีฬาและฟิตเนส',
    shortLabel: 'Sports',
    shortLabelTh: 'กีฬา',
    accentClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
    coverFallback: '/covers/badminton.jpg',
  },
  {
    id: 'gaming',
    labelEn: 'Gaming & Strategy',
    labelTh: 'เกมและกลยุทธ์',
    shortLabel: 'Gaming',
    shortLabelTh: 'เกม',
    accentClass: 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
    coverFallback: '/covers/board-games.jpg',
  },
  {
    id: 'social',
    labelEn: 'Social Meetups',
    labelTh: 'พบปะสังสรรค์',
    shortLabel: 'Social',
    shortLabelTh: 'สังสรรค์',
    accentClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    coverFallback: '/covers/photo-walk.jpg',
  },
  {
    id: 'music',
    labelEn: 'Music',
    labelTh: 'ดนตรี',
    shortLabel: 'Music',
    shortLabelTh: 'ดนตรี',
    accentClass: 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
    coverFallback: '/covers/acoustic-music.jpg',
  },
  {
    id: 'language_exchange',
    labelEn: 'Language Exchange',
    labelTh: 'แลกเปลี่ยนภาษา',
    shortLabel: 'Languages',
    shortLabelTh: 'ภาษา',
    accentClass: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
    coverFallback: '/covers/coffee-chat.jpg',
  },
  {
    id: 'education_workshops',
    labelEn: 'Education & Workshops',
    labelTh: 'เวิร์กชอปและการเรียนรู้',
    shortLabel: 'Workshops',
    shortLabelTh: 'เวิร์กชอป',
    accentClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
    coverFallback: '/covers/resume-workshop.jpg',
  },
  {
    id: 'cultural',
    labelEn: 'Cultural Activities',
    labelTh: 'กิจกรรมวัฒนธรรม',
    shortLabel: 'Cultural',
    shortLabelTh: 'วัฒนธรรม',
    accentClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    coverFallback: '/covers/cultural-snacks.jpg',
  },
  {
    id: 'other',
    labelEn: 'Other Campus Life',
    labelTh: 'กิจกรรมอื่นๆ',
    shortLabel: 'Other',
    shortLabelTh: 'อื่นๆ',
    accentClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    coverFallback: '/covers/book-tea.jpg',
  },
];

export const CATEGORY_MAP = Object.fromEntries(
  ACTIVITY_CATEGORIES.map((c) => [c.id, c])
) as Record<ActivityCategory, (typeof ACTIVITY_CATEGORIES)[number]>;

export const KBU_FACULTIES = [
  'Faculty of Business Administration',
  'Faculty of Communication Arts',
  'Faculty of Law',
  'Faculty of Science and Technology',
  'Faculty of Psychology',
  'Faculty of Engineering',
  'Faculty of Architecture',
  'Faculty of Liberal Arts',
  'Faculty of Sports Science',
  'Faculty of Nursing',
  'Aviation Personnel Development Institute',
  'Office of International Affairs',
  'Student Affairs & Campus Staff',
];

export const ACADEMIC_YEARS = [
  'Year 1',
  'Year 2',
  'Year 3',
  'Year 4',
  'Graduate / Master / PhD',
  'Exchange / International',
  'Faculty / Advisor',
  'Staff / Coordinator',
];

export const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'th', label: 'Thai', native: 'ภาษาไทย' },
  { code: 'zh', label: 'Chinese', native: '中文' },
  { code: 'ja', label: 'Japanese', native: '日本語' },
  { code: 'ko', label: 'Korean', native: '한국어' },
  { code: 'my', label: 'Myanmar', native: 'မြန်မာ' },
];

export const GROUP_SIZE_OPTIONS: Array<{
  id: GroupSize;
  label: string;
  range: string;
}> = [
  { id: 'pair', label: '1-on-1 / Pair', range: '2–4 people' },
  { id: 'small', label: 'Small Circle', range: '5–12 people' },
  { id: 'medium', label: 'Medium Group', range: '13–24 people' },
  { id: 'large', label: 'Large Event', range: '25+ people' },
];

export const AVAILABILITY_SLOTS = [
  { id: 'weekday_morning', label: 'Weekday Mornings' },
  { id: 'weekday_afternoon', label: 'Weekday Afternoons' },
  { id: 'weekday_evening', label: 'Weekday Evenings' },
  { id: 'weekend_morning', label: 'Weekend Mornings' },
  { id: 'weekend_afternoon', label: 'Weekend Afternoons' },
  { id: 'weekend_evening', label: 'Weekend Evenings' },
];

export const JOIN_MODE_OPTIONS: Array<{
  id: JoinMode;
  label: string;
  description: string;
}> = [
  {
    id: 'buddy_preferred',
    label: 'Buddy Preferred',
    description: 'I feel much more comfortable attending when paired with a buddy.',
  },
  {
    id: 'open_to_buddy',
    label: 'Open to Buddy',
    description: 'Happy to go solo or match with someone attending the same event.',
  },
  {
    id: 'solo',
    label: 'Solo Attendee',
    description: 'Prefer registering independently without buddy matching.',
  },
];

export const QUICK_SIGNIN_ACCOUNTS = [
  {
    label: 'Student 1 (Narin)',
    role: 'Student · Tech & Gaming',
    email: 'demo.student1@kbyou.demo',
  },
  {
    label: 'Student 2 (Maya)',
    role: 'Student · BBA Intl (EN/ZH)',
    email: 'demo.student2@kbyou.demo',
  },
  {
    label: 'Student 3 (Kenji)',
    role: 'Student · Engineering (EN/JA)',
    email: 'demo.student3@kbyou.demo',
  },
  {
    label: 'Teacher (Aj. Somchai)',
    role: 'Faculty / Advisor',
    email: 'demo.teacher@kbyou.demo',
  },
  {
    label: 'Verified Organizer (Ploy)',
    role: 'OIA Club Lead',
    email: 'demo.organizer@kbyou.demo',
  },
  {
    label: 'Moderator / Admin (Tawan)',
    role: 'Moderator & Admin',
    email: 'demo.admin@kbyou.demo',
  },
];

export const AVATAR_PRESETS = [
  '/avatars/narin.jpg',
  '/avatars/maya.jpg',
  '/avatars/kenji.jpg',
  '/avatars/pimchanok.jpg',
  '/avatars/somchai.jpg',
  '/avatars/ploy.jpg',
  '/avatars/tawan.jpg',
];

export const COVER_PHOTO_PRESETS = [
  { labelEn: 'Badminton', labelTh: 'แบดมินตัน', url: '/covers/badminton.jpg' },
  { labelEn: 'Board Games', labelTh: 'บอร์ดเกม', url: '/covers/board-games.jpg' },
  { labelEn: 'Coffee Chat', labelTh: 'จิบกาแฟคุยภาษา', url: '/covers/coffee-chat.jpg' },
  { labelEn: 'Music Jam', labelTh: 'ดนตรีอะคูสติก', url: '/covers/acoustic-music.jpg' },
  { labelEn: 'Workshop', labelTh: 'เวิร์กชอป', url: '/covers/resume-workshop.jpg' },
  { labelEn: 'Matcha Walk', labelTh: 'มัทฉะ & เดินถ่ายรูป', url: '/covers/photo-walk.jpg' },
  { labelEn: 'Coding Study', labelTh: 'ติวเขียนโค้ด', url: '/covers/coding-study.jpg' },
  { labelEn: 'Book & Tea', labelTh: 'หนังสือและชา', url: '/covers/book-tea.jpg' },
];
