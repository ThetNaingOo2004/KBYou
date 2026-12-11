import { getSupabase } from '../lib/supabase';
import type {
  ActivityCategory,
  ActivityRow,
  ActivityWithHost,
  AppRole,
  BlockRow,
  BuddyStatusItem,
  Club,
  ComfortPrefs,
  GroupSize,
  JoinMode,
  MemberType,
  NotificationRow,
  Organizer,
  Participation,
  Profile,
  ReportRow,
  UiLang,
} from '../types/kbyou';

function extractError(error: unknown, fallback: string): Error {
  if (error instanceof Error) return error;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return new Error(String((error as { message: unknown }).message));
  }
  return new Error(fallback);
}

// ============================================================================
// AUTHENTICATION
// ============================================================================
export async function signInWithEmail(email: string, password: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw extractError(error, 'Failed to sign in');
  return data;
}

function getAuthRedirectUrl(path: string): string | undefined {
  const configuredSite = (
    import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined
  )?.trim();
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : configuredSite;
  if (!origin) return undefined;
  return `${origin.replace(/\/+$/, '')}${path}`;
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  fullName: string;
  memberType: MemberType;
}) {
  const supabase = getSupabase();
  const redirectTo = getAuthRedirectUrl('/auth');
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        full_name: params.fullName.trim(),
        member_type: params.memberType,
      },
    },
  });
  if (error) throw extractError(error, 'Failed to register');
  return data;
}

export async function resendVerificationEmail(email: string) {
  const supabase = getSupabase();
  const redirectTo = getAuthRedirectUrl('/auth');
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: {
      emailRedirectTo: redirectTo,
    },
  });
  if (error) throw extractError(error, 'Failed to resend verification email');
}

export async function sendPasswordRecovery(email: string) {
  const supabase = getSupabase();
  const redirectTo = getAuthRedirectUrl('/settings?recovery=1');
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });
  if (error) throw extractError(error, 'Failed to send password recovery email');
}

export async function updatePassword(newPassword: string) {
  const supabase = getSupabase();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw extractError(error, 'Failed to update password');
}

export async function signOutUser() {
  const supabase = getSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) throw extractError(error, 'Failed to sign out');
}

// ============================================================================
// ACCOUNT CONTEXT, PROFILES & PRIVATE COMFORT PREFERENCES
// ============================================================================
export interface AccountContextPayload {
  profile: Profile | null;
  roles: AppRole[];
  comfortPrefs: ComfortPrefs | null;
  organizer: Organizer | null;
}

export async function fetchMyAccountContext(userId: string): Promise<AccountContextPayload> {
  const supabase = getSupabase();

  const [profRes, rolesRes, prefsRes, orgRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('user_roles').select('role').eq('user_id', userId),
    supabase.from('comfort_prefs').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('organizers').select('*').eq('user_id', userId).maybeSingle(),
  ]);

  if (profRes.error) throw extractError(profRes.error, 'Could not load profile');
  if (rolesRes.error) throw extractError(rolesRes.error, 'Could not load roles');
  if (prefsRes.error) throw extractError(prefsRes.error, 'Could not load comfort preferences');
  if (orgRes.error) throw extractError(orgRes.error, 'Could not load organizer status');

  const roles = (rolesRes.data ?? []).map((r) => r.role as AppRole);
  return {
    profile: profRes.data,
    roles: roles.length > 0 ? roles : ['member'],
    comfortPrefs: prefsRes.data,
    organizer: orgRes.data,
  };
}

export async function updateMyProfile(
  userId: string,
  updates: Partial<{
    display_name: string;
    avatar_url: string | null;
    faculty: string;
    academic_year: string;
    member_type: MemberType;
    ui_lang: UiLang;
    bio: string;
    onboarding_completed: boolean;
  }>
): Promise<Profile> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw extractError(error, 'Failed to save profile');
  return data;
}

export async function saveMyComfortPrefs(
  userId: string,
  prefs: {
    interests: ActivityCategory[];
    group_sizes: GroupSize[];
    languages: string[];
    slots: string[];
    beginner_friendly_only: boolean;
    join_mode: JoinMode;
  }
): Promise<ComfortPrefs> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('comfort_prefs')
    .upsert({
      user_id: userId,
      ...prefs,
    })
    .select('*')
    .single();
  if (error) throw extractError(error, 'Failed to save comfort preferences');
  return data;
}

export async function fetchPublicProfile(profileId: string): Promise<{
  profile: Profile | null;
  isVerifiedOrganizer: boolean;
  joinedActivities: ActivityWithHost[];
  hostedActivities: ActivityWithHost[];
}> {
  const supabase = getSupabase();
  const [profRes, orgRes, hostedRes, partRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', profileId).maybeSingle(),
    supabase
      .from('organizers')
      .select('verification_status')
      .eq('user_id', profileId)
      .eq('verification_status', 'verified')
      .maybeSingle(),
    supabase
      .from('activities')
      .select('*, club:clubs(id, name, is_official_reference)')
      .eq('host_id', profileId)
      .in('status', ['published', 'completed', 'cancelled'])
      .order('starts_at', { ascending: true }),
    supabase
      .from('participations')
      .select('activity:activities(*, host:profiles!activities_host_id_fkey(id, display_name, avatar_url, faculty, member_type, kbu_email_verified, is_demo), club:clubs(id, name, is_official_reference))')
      .eq('user_id', profileId),
  ]);

  if (profRes.error) throw extractError(profRes.error, 'Failed to load profile');

  const hosted = ((hostedRes.data ?? []) as unknown as ActivityWithHost[]).map((a) => ({
    ...a,
    host: profRes.data,
    host_is_verified_organizer: Boolean(orgRes.data),
  }));

  const joined = ((partRes.data ?? []) as Array<{ activity: ActivityWithHost | null }>)
    .map((p) => p.activity)
    .filter((a): a is ActivityWithHost => Boolean(a && a.status !== 'hidden'));

  return {
    profile: profRes.data,
    isVerifiedOrganizer: Boolean(orgRes.data),
    joinedActivities: joined,
    hostedActivities: hosted,
  };
}

export async function uploadMediaFile(
  userId: string,
  folder: 'avatars' | 'covers',
  file: File
): Promise<string> {
  const supabase = getSupabase();
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const path = `${folder}/${userId}/${safeName}`;

  const { error } = await supabase.storage
    .from('kbyou-media')
    .upload(path, file, { upsert: true });
  if (error) throw extractError(error, 'Failed to upload image');

  const { data } = supabase.storage.from('kbyou-media').getPublicUrl(path);
  return data.publicUrl;
}

// ============================================================================
// ACTIVITIES & CLUBS
// ============================================================================
export async function fetchClubs(): Promise<Club[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('clubs')
    .select('*')
    .order('is_official_reference', { ascending: false })
    .order('name', { ascending: true });
  if (error) throw extractError(error, 'Failed to fetch clubs');
  return data ?? [];
}

export async function fetchPublishedActivities(): Promise<ActivityWithHost[]> {
  const supabase = getSupabase();
  const [actRes, orgRes] = await Promise.all([
    supabase
      .from('activities')
      .select(
        '*, host:profiles!activities_host_id_fkey(id, display_name, avatar_url, faculty, member_type, kbu_email_verified, is_demo), club:clubs(id, name, is_official_reference)'
      )
      .in('status', ['published', 'cancelled'])
      .order('starts_at', { ascending: true }),
    supabase
      .from('organizers')
      .select('user_id')
      .eq('verification_status', 'verified'),
  ]);

  if (actRes.error) throw extractError(actRes.error, 'Failed to load activities');

  const verifiedSet = new Set((orgRes.data ?? []).map((o) => o.user_id));
  return ((actRes.data ?? []) as unknown as ActivityWithHost[]).map((a) => ({
    ...a,
    host_is_verified_organizer: verifiedSet.has(a.host_id),
  }));
}

export interface ActivityParticipantSummary {
  id: string;
  user_id: string;
  mode: string;
  created_at: string;
  profile: Pick<
    Profile,
    'id' | 'display_name' | 'avatar_url' | 'faculty' | 'academic_year' | 'member_type' | 'kbu_email_verified' | 'is_demo'
  > | null;
}

export async function fetchActivityDetail(activityId: string, viewerId?: string | null) {
  const supabase = getSupabase();
  const { data: activityData, error } = await supabase
    .from('activities')
    .select(
      '*, host:profiles!activities_host_id_fkey(id, display_name, avatar_url, faculty, member_type, kbu_email_verified, is_demo), club:clubs(id, name, is_official_reference)'
    )
    .eq('id', activityId)
    .maybeSingle();

  if (error) throw extractError(error, 'Failed to load activity');
  if (!activityData) return null;

  const [orgRes, partRes] = await Promise.all([
    supabase
      .from('organizers')
      .select('verification_status')
      .eq('user_id', activityData.host_id)
      .eq('verification_status', 'verified')
      .maybeSingle(),
    viewerId
      ? supabase
          .from('participations')
          .select(
            'id, user_id, mode, created_at, profile:profiles!participations_user_id_fkey(id, display_name, avatar_url, faculty, academic_year, member_type, kbu_email_verified, is_demo)'
          )
          .eq('activity_id', activityId)
          .order('created_at', { ascending: true })
      : Promise.resolve({ data: [], error: null }),
  ]);

  const participants = (partRes.data ?? []) as unknown as ActivityParticipantSummary[];
  const myParticipation = viewerId
    ? participants.find((p) => p.user_id === viewerId) ?? null
    : null;

  return {
    activity: {
      ...(activityData as unknown as ActivityWithHost),
      host_is_verified_organizer: Boolean(orgRes.data),
    },
    participants,
    myParticipation,
  };
}

export async function fetchMyJoinedActivityIds(userId: string): Promise<Set<string>> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('participations')
    .select('activity_id')
    .eq('user_id', userId);
  if (error) throw extractError(error, 'Failed to load joined activities');
  return new Set((data ?? []).map((r) => r.activity_id));
}

export async function fetchMyActivities(userId: string): Promise<{
  joined: Array<{ participation: Participation; activity: ActivityWithHost }>;
  hosted: ActivityWithHost[];
}> {
  const supabase = getSupabase();
  const [joinedRes, hostedRes, orgRes] = await Promise.all([
    supabase
      .from('participations')
      .select(
        '*, activity:activities(*, host:profiles!activities_host_id_fkey(id, display_name, avatar_url, faculty, member_type, kbu_email_verified, is_demo), club:clubs(id, name, is_official_reference))'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('activities')
      .select(
        '*, host:profiles!activities_host_id_fkey(id, display_name, avatar_url, faculty, member_type, kbu_email_verified, is_demo), club:clubs(id, name, is_official_reference)'
      )
      .eq('host_id', userId)
      .order('starts_at', { ascending: true }),
    supabase
      .from('organizers')
      .select('user_id')
      .eq('verification_status', 'verified'),
  ]);

  if (joinedRes.error) throw extractError(joinedRes.error, 'Failed to load joined activities');
  if (hostedRes.error) throw extractError(hostedRes.error, 'Failed to load hosted activities');

  const verifiedSet = new Set((orgRes.data ?? []).map((o) => o.user_id));

  const joined = ((joinedRes.data ?? []) as unknown as Array<Participation & { activity: ActivityWithHost | null }>)
    .filter((row) => row.activity && row.activity.status !== 'hidden')
    .map((row) => ({
      participation: {
        id: row.id,
        activity_id: row.activity_id,
        user_id: row.user_id,
        mode: row.mode,
        created_at: row.created_at,
      },
      activity: {
        ...row.activity!,
        host_is_verified_organizer: verifiedSet.has(row.activity!.host_id),
      },
    }));

  const hosted = ((hostedRes.data ?? []) as unknown as ActivityWithHost[]).map((a) => ({
    ...a,
    host_is_verified_organizer: verifiedSet.has(a.host_id),
  }));

  return { joined, hosted };
}

export async function createActivityRpc(payload: {
  title: string;
  titleTh?: string;
  descriptionEn: string;
  descriptionTh?: string;
  category: ActivityCategory;
  coverImageUrl?: string | null;
  startsAt: string;
  location: string;
  languages: string[];
  groupSize: GroupSize;
  capacity: number;
  beginnerFriendly: boolean;
  clubId?: string | null;
  origin?: 'community' | 'verified_club';
}): Promise<ActivityRow> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('create_activity', {
    p_title: payload.title,
    p_title_th: payload.titleTh ?? '',
    p_description_en: payload.descriptionEn,
    p_description_th: payload.descriptionTh ?? '',
    p_category: payload.category,
    p_cover_image_url: payload.coverImageUrl ?? undefined,
    p_starts_at: payload.startsAt,
    p_location: payload.location,
    p_languages: payload.languages,
    p_group_size: payload.groupSize,
    p_capacity: payload.capacity,
    p_beginner_friendly: payload.beginnerFriendly,
    p_club_id: payload.clubId ?? undefined,
    p_origin: payload.origin ?? 'community',
  });
  if (error) throw extractError(error, 'Failed to create activity');
  return (data as { activity: ActivityRow }).activity;
}

export async function updateActivityRpc(payload: {
  activityId: string;
  title: string;
  titleTh?: string;
  descriptionEn: string;
  descriptionTh?: string;
  category: ActivityCategory;
  coverImageUrl?: string | null;
  startsAt: string;
  location: string;
  languages: string[];
  groupSize: GroupSize;
  capacity: number;
  beginnerFriendly: boolean;
  status?: string;
}): Promise<ActivityRow> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('update_activity', {
    p_activity_id: payload.activityId,
    p_title: payload.title,
    p_title_th: payload.titleTh ?? '',
    p_description_en: payload.descriptionEn,
    p_description_th: payload.descriptionTh ?? '',
    p_category: payload.category,
    p_cover_image_url: payload.coverImageUrl ?? undefined,
    p_starts_at: payload.startsAt,
    p_location: payload.location,
    p_languages: payload.languages,
    p_group_size: payload.groupSize,
    p_capacity: payload.capacity,
    p_beginner_friendly: payload.beginnerFriendly,
    p_status: payload.status ?? undefined,
  });
  if (error) throw extractError(error, 'Failed to update activity');
  return (data as { activity: ActivityRow }).activity;
}

export async function joinActivityRpc(activityId: string, mode: JoinMode) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('join_activity', {
    p_activity_id: activityId,
    p_mode: mode,
  });
  if (error) throw extractError(error, 'Failed to register for activity');
  return data as { ok: boolean; joined_count: number; capacity: number };
}

export async function leaveActivityRpc(activityId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('leave_activity', {
    p_activity_id: activityId,
  });
  if (error) throw extractError(error, 'Failed to leave activity');
  return data as { ok: boolean; joined_count: number };
}

// ============================================================================
// BUDDY MATCHING (Strictly via security-definer RPCs)
// ============================================================================
export async function fetchMyBuddyStatusRpc(activityId?: string): Promise<BuddyStatusItem[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('get_my_buddy_status', {
    p_activity_id: activityId ?? undefined,
  });
  if (error) throw extractError(error, 'Failed to load buddy status');
  return (data ?? []) as unknown as BuddyStatusItem[];
}

export async function requestBuddyRpc(activityId: string): Promise<BuddyStatusItem | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('request_buddy', {
    p_activity_id: activityId,
  });
  if (error) throw extractError(error, 'Failed to request a buddy');
  return (data as { status: BuddyStatusItem | null }).status;
}

export async function respondMatchRpc(
  matchId: string,
  accept: boolean
): Promise<BuddyStatusItem | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('respond_match', {
    p_match_id: matchId,
    p_accept: accept,
  });
  if (error) throw extractError(error, 'Failed to respond to buddy match');
  return (data as { status: BuddyStatusItem | null }).status;
}

export async function withdrawBuddyRpc(activityId: string): Promise<BuddyStatusItem | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('withdraw_buddy', {
    p_activity_id: activityId,
  });
  if (error) throw extractError(error, 'Failed to update buddy request');
  return (data as { status: BuddyStatusItem | null }).status;
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================
export async function fetchNotifications(userId: string): Promise<NotificationRow[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) throw extractError(error, 'Failed to load notifications');
  return data ?? [];
}

export async function markNotificationReadRpc(notificationId?: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('mark_notification_read', {
    p_notification_id: notificationId ?? undefined,
  });
  if (error) throw extractError(error, 'Failed to mark notification read');
  return data;
}

// ============================================================================
// SAFETY: REPORTS & BLOCKS
// ============================================================================
export async function reportContentRpc(
  targetType: 'activity' | 'user',
  targetId: string,
  reason: string
) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('report_content', {
    p_target_type: targetType,
    p_target_id: targetId,
    p_reason: reason,
  });
  if (error) throw extractError(error, 'Failed to submit report');
  return data;
}

export async function blockUserRpc(blockedId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('block_user', {
    p_blocked_id: blockedId,
  });
  if (error) throw extractError(error, 'Failed to block user');
  return data;
}

export async function unblockUserRpc(blockedId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('unblock_user', {
    p_blocked_id: blockedId,
  });
  if (error) throw extractError(error, 'Failed to unblock user');
  return data;
}

export async function fetchMyBlocks(
  userId: string
): Promise<Array<BlockRow & { blocked_profile: Pick<Profile, 'id' | 'display_name' | 'faculty'> | null }>> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('blocks')
    .select('*, blocked_profile:profiles!blocks_blocked_id_fkey(id, display_name, faculty)')
    .eq('blocker_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw extractError(error, 'Failed to load blocked users');
  return (data ?? []) as unknown as Array<
    BlockRow & { blocked_profile: Pick<Profile, 'id' | 'display_name' | 'faculty'> | null }
  >;
}

// ============================================================================
// ORGANIZER & ADMIN / MODERATION
// ============================================================================
export async function requestOrganizerVerificationRpc(params: {
  organizationName: string;
  clubId?: string | null;
  notes?: string;
}) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('request_organizer_verification', {
    p_organization_name: params.organizationName,
    p_club_id: params.clubId ?? undefined,
    p_notes: params.notes ?? '',
  });
  if (error) throw extractError(error, 'Failed to submit organizer verification request');
  return data;
}

export async function fetchOrganizerWorkspace(userId: string): Promise<{
  activities: ActivityWithHost[];
  participantsByActivity: Record<string, ActivityParticipantSummary[]>;
}> {
  const supabase = getSupabase();
  const { data: acts, error } = await supabase
    .from('activities')
    .select('*, club:clubs(id, name, is_official_reference)')
    .eq('host_id', userId)
    .order('starts_at', { ascending: true });
  if (error) throw extractError(error, 'Failed to load organizer activities');

  const activities = (acts ?? []) as unknown as ActivityWithHost[];
  const ids = activities.map((a) => a.id);
  const participantsByActivity: Record<string, ActivityParticipantSummary[]> = {};

  if (ids.length > 0) {
    const { data: parts, error: pErr } = await supabase
      .from('participations')
      .select(
        'id, activity_id, user_id, mode, created_at, profile:profiles!participations_user_id_fkey(id, display_name, avatar_url, faculty, academic_year, member_type, kbu_email_verified, is_demo)'
      )
      .in('activity_id', ids)
      .order('created_at', { ascending: true });
    if (pErr) throw extractError(pErr, 'Failed to load activity participants');

    for (const row of (parts ?? []) as unknown as Array<
      ActivityParticipantSummary & { activity_id: string }
    >) {
      if (!participantsByActivity[row.activity_id]) {
        participantsByActivity[row.activity_id] = [];
      }
      participantsByActivity[row.activity_id].push(row);
    }
  }

  return { activities, participantsByActivity };
}

export interface AdminReportItem extends ReportRow {
  reporter?: Pick<Profile, 'id' | 'display_name'> | null;
}

export interface AdminOrganizerItem extends Organizer {
  profile?: Pick<Profile, 'id' | 'display_name' | 'faculty' | 'member_type'> | null;
  club?: Pick<Club, 'id' | 'name'> | null;
}

export async function fetchAdminOverviewData() {
  const supabase = getSupabase();
  const [usersRes, orgsRes, actsRes, reportsRes, rolesRes] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase
      .from('organizers')
      .select(
        '*, profile:profiles!organizers_user_id_fkey(id, display_name, faculty, member_type), club:clubs(id, name)'
      )
      .order('created_at', { ascending: false }),
    supabase
      .from('activities')
      .select(
        '*, host:profiles!activities_host_id_fkey(id, display_name, avatar_url, faculty, member_type, kbu_email_verified, is_demo), club:clubs(id, name, is_official_reference)'
      )
      .order('created_at', { ascending: false }),
    supabase
      .from('reports')
      .select('*, reporter:profiles!reports_reporter_id_fkey(id, display_name)')
      .order('created_at', { ascending: false }),
    supabase.from('user_roles').select('*'),
  ]);

  if (usersRes.error) throw extractError(usersRes.error, 'Failed to load users');
  if (orgsRes.error) throw extractError(orgsRes.error, 'Failed to load organizers');
  if (actsRes.error) throw extractError(actsRes.error, 'Failed to load activities');
  if (reportsRes.error) throw extractError(reportsRes.error, 'Failed to load reports');
  if (rolesRes.error) throw extractError(rolesRes.error, 'Failed to load roles');

  const rolesByUser: Record<string, AppRole[]> = {};
  for (const row of rolesRes.data ?? []) {
    if (!rolesByUser[row.user_id]) rolesByUser[row.user_id] = [];
    rolesByUser[row.user_id].push(row.role as AppRole);
  }

  return {
    users: usersRes.data ?? [],
    rolesByUser,
    organizers: (orgsRes.data ?? []) as unknown as AdminOrganizerItem[],
    activities: (actsRes.data ?? []) as unknown as ActivityWithHost[],
    reports: (reportsRes.data ?? []) as unknown as AdminReportItem[],
  };
}

export async function verifyOrganizerRpc(
  organizerId: string,
  decision: 'verified' | 'rejected' | 'revoked',
  notes = ''
) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('verify_organizer', {
    p_organizer_id: organizerId,
    p_decision: decision,
    p_notes: notes,
  });
  if (error) throw extractError(error, 'Failed to update organizer verification');
  return data;
}

export async function moderateActivityRpc(
  activityId: string,
  action: 'hide' | 'restore' | 'feature' | 'unfeature' | 'cancel',
  reason = ''
) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('moderate_activity', {
    p_activity_id: activityId,
    p_action: action,
    p_reason: reason,
  });
  if (error) throw extractError(error, 'Failed to moderate activity');
  return data;
}

export async function reviewReportRpc(
  reportId: string,
  status: 'reviewing' | 'resolved' | 'dismissed',
  resolutionNote = ''
) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('review_report', {
    p_report_id: reportId,
    p_status: status,
    p_resolution_note: resolutionNote,
  });
  if (error) throw extractError(error, 'Failed to review report');
  return data;
}

export async function setUserRestrictionRpc(
  userId: string,
  restricted: boolean,
  reason = ''
) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('set_user_restriction', {
    p_user_id: userId,
    p_restricted: restricted,
    p_reason: reason,
  });
  if (error) throw extractError(error, 'Failed to update restriction');
  return data;
}

// ============================================================================
// ACTIVITY / BUDDY GROUP CHAT
// ============================================================================
export interface ActivityChatMessage {
  id: string;
  activity_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  sender?: Pick<
    Profile,
    'id' | 'display_name' | 'avatar_url' | 'faculty' | 'member_type'
  > | null;
}

export async function fetchActivityMessages(
  activityId: string
): Promise<ActivityChatMessage[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('activity_messages')
    .select(
      'id, activity_id, sender_id, body, created_at, sender:profiles!activity_messages_sender_id_fkey(id, display_name, avatar_url, faculty, member_type)'
    )
    .eq('activity_id', activityId)
    .order('created_at', { ascending: true })
    .limit(100);
  if (error) throw extractError(error, 'Failed to load group chat messages');
  return (data ?? []) as unknown as ActivityChatMessage[];
}

export async function sendActivityMessageRpc(
  activityId: string,
  body: string
): Promise<ActivityChatMessage> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('send_activity_message', {
    p_activity_id: activityId,
    p_body: body,
  });
  if (error) throw extractError(error, 'Failed to send message');
  return (data as unknown as { message: ActivityChatMessage }).message;
}
