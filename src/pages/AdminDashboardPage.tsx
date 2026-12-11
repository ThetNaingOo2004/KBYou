import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Check,
  Eye,
  EyeOff,
  Flag,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { ProfileAvatar } from '../components/profile/ProfileAvatar';
import { MemberTypeBadge } from '../components/profile/RoleBadge';
import { PageLoadingScreen } from '../components/ui/LoadingSkeleton';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import {
  fetchAdminOverviewData,
  moderateActivityRpc,
  reviewReportRpc,
  setUserRestrictionRpc,
  verifyOrganizerRpc,
  type AdminOrganizerItem,
  type AdminReportItem,
} from '../services/kbyouApi';
import type { ActivityWithHost, AppRole, Profile } from '../types/kbyou';
import { formatActivityDate, formatRelativeTime } from '../utils/format';
import {
  getLocalizedActivityTitle,
  translateAcademicYear,
  translateFaculty,
} from '../utils/i18n';

type AdminTab = 'reports' | 'organizers' | 'activities' | 'users';

export function AdminDashboardPage() {
  const { user, isAdmin } = useAuth();
  const { lang } = useTheme();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('reports');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [users, setUsers] = useState<Profile[]>([]);
  const [rolesByUser, setRolesByUser] = useState<Record<string, AppRole[]>>({});
  const [organizers, setOrganizers] = useState<AdminOrganizerItem[]>([]);
  const [activities, setActivities] = useState<ActivityWithHost[]>([]);
  const [reports, setReports] = useState<AdminReportItem[]>([]);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminOverviewData();
      setUsers(data.users);
      setRolesByUser(data.rolesByUser);
      setOrganizers(data.organizers);
      setActivities(data.activities);
      setReports(data.reports);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin console', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleModerateActivity = async (
    activityId: string,
    action: 'hide' | 'restore' | 'feature' | 'unfeature' | 'cancel'
  ) => {
    setBusy(true);
    try {
      await moderateActivityRpc(activityId, action, `Moderated via KBYOU Console (${action})`);
      showToast(`Activity updated (${action}).`, 'success');
      await reload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Moderation failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewReport = async (
    reportId: string,
    status: 'reviewing' | 'resolved' | 'dismissed'
  ) => {
    setBusy(true);
    try {
      await reviewReportRpc(reportId, status, `Marked ${status} by moderation`);
      showToast(`Report marked ${status}.`, 'success');
      await reload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update report', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOrganizer = async (
    organizerId: string,
    decision: 'verified' | 'rejected' | 'revoked'
  ) => {
    setBusy(true);
    try {
      await verifyOrganizerRpc(organizerId, decision);
      showToast(`Organizer status set to ${decision}.`, 'success');
      await reload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleRestriction = async (targetUser: Profile) => {
    setBusy(true);
    try {
      await setUserRestrictionRpc(
        targetUser.id,
        !targetUser.is_restricted,
        targetUser.is_restricted ? 'Restriction lifted' : 'Community moderation restriction'
      );
      showToast(
        targetUser.is_restricted
          ? `Lifted restriction for ${targetUser.display_name}.`
          : `Restricted ${targetUser.display_name}.`,
        'info'
      );
      await reload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const openReportsCount = reports.filter((r) => r.status === 'open').length;
  const pendingOrgsCount = organizers.filter((o) => o.verification_status === 'pending').length;
  const hiddenCount = activities.filter((a) => a.status === 'hidden').length;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-6 w-6 text-[#FF6B6B]" />
              <h1 className="font-display text-2xl font-extrabold">
                {lang === 'th' ? 'ศูนย์ควบคุมและดูแลระบบ' : 'Moderation & Admin Console'}
              </h1>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {lang === 'th'
                ? 'การจัดการสิทธิ์และการตรวจสอบทั้งหมดถูกบังคับใช้ผ่าน PostgreSQL RPC ฝั่งเซิร์ฟเวอร์'
                : 'All administrative actions are enforced server-side via PostgreSQL security-definer RPCs.'}
            </p>
          </div>
        </div>

        {/* OVERVIEW METRICS */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-3xl border border-[#E5E2F0] bg-white p-5 dark:border-[#2A2542] dark:bg-[#171429]">
            <div className="text-xs font-bold text-slate-500 uppercase">
              {lang === 'th' ? 'สมาชิกในชุมชน' : 'Community Members'}
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold tabular-nums">
              {users.length}
            </div>
          </div>
          <div className="rounded-3xl border border-[#E5E2F0] bg-white p-5 dark:border-[#2A2542] dark:bg-[#171429]">
            <div className="text-xs font-bold text-slate-500 uppercase">
              {lang === 'th' ? 'รายงานที่รอตรวจ' : 'Open Reports'}
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold text-[#FF6B6B] tabular-nums">
              {openReportsCount}
            </div>
          </div>
          <div className="rounded-3xl border border-[#E5E2F0] bg-white p-5 dark:border-[#2A2542] dark:bg-[#171429]">
            <div className="text-xs font-bold text-slate-500 uppercase">
              {lang === 'th' ? 'ผู้จัดรออนุมัติ' : 'Pending Organizers'}
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold text-[#2563EB] tabular-nums">
              {pendingOrgsCount}
            </div>
          </div>
          <div className="rounded-3xl border border-[#E5E2F0] bg-white p-5 dark:border-[#2A2542] dark:bg-[#171429]">
            <div className="text-xs font-bold text-slate-500 uppercase">
              {lang === 'th'
                ? `กิจกรรม (${hiddenCount} ถูกซ่อน)`
                : `Activities (${hiddenCount} Hidden)`}
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold tabular-nums">
              {activities.length}
            </div>
          </div>
        </div>

        {/* TABS */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto rounded-2xl border border-[#E5E2F0] bg-white p-1.5 dark:border-[#2A2542] dark:bg-[#171429]">
          {(
            [
              {
                id: 'reports',
                label: `${lang === 'th' ? 'รายงาน' : 'Reports'} (${reports.length})`,
                icon: Flag,
              },
              {
                id: 'organizers',
                label: `${lang === 'th' ? 'ผู้จัดกิจกรรม' : 'Organizers'} (${organizers.length})`,
                icon: Award,
              },
              {
                id: 'activities',
                label: `${lang === 'th' ? 'กิจกรรม' : 'Activities'} (${activities.length})`,
                icon: Sparkles,
              },
              {
                id: 'users',
                label: `${lang === 'th' ? 'สมาชิก' : 'Members'} (${users.length})`,
                icon: Users,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  tab === item.id
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#1E1A33]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <PageLoadingScreen
            label={lang === 'th' ? 'กำลังโหลดข้อมูลผู้ดูแลระบบ...' : 'Loading governance records...'}
          />
        ) : tab === 'reports' ? (
          <div className="space-y-3">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-3xl border border-[#E5E2F0] bg-white p-5 dark:border-[#2A2542] dark:bg-[#171429]"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          rep.status === 'open'
                            ? 'bg-rose-100 text-rose-800'
                            : rep.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {rep.status}
                      </span>
                      <span className="text-xs font-bold uppercase text-[#7C3AED]">
                        {lang === 'th' ? 'เป้าหมาย' : 'Target'}: {rep.target_type}
                      </span>
                      <span className="text-xs text-slate-500">
                        {formatRelativeTime(rep.created_at, lang)} ·{' '}
                        {rep.reporter?.display_name ?? 'Member'}
                      </span>
                    </div>
                    <p className="text-sm font-medium">{rep.reason}</p>
                    {rep.target_type === 'activity' && (
                      <Link
                        to={`/activities/${rep.target_id}`}
                        className="inline-block text-xs font-bold text-[#2563EB] hover:underline"
                      >
                        {lang === 'th' ? 'ตรวจสอบกิจกรรมที่ถูกรายงาน →' : 'Inspect reported activity →'}
                      </Link>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {rep.target_type === 'activity' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleModerateActivity(rep.target_id, 'hide')}
                        className="rounded-xl bg-[#FF6B6B] px-3 py-1.5 text-xs font-bold text-white"
                      >
                        {lang === 'th' ? 'ซ่อนกิจกรรม' : 'Hide Activity'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleReviewReport(rep.id, 'resolved')}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      {lang === 'th' ? 'แก้ไขแล้ว' : 'Resolve'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleReviewReport(rep.id, 'dismissed')}
                      className="rounded-xl border border-[#E5E2F0] px-3 py-1.5 text-xs font-semibold dark:border-[#2C2746]"
                    >
                      {lang === 'th' ? 'ยกฟ้อง' : 'Dismiss'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : tab === 'organizers' ? (
          <div className="space-y-3">
            {organizers.map((org) => (
              <div
                key={org.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E5E2F0] bg-white p-5 dark:border-[#2A2542] dark:bg-[#171429]"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold">
                      {org.organization_name}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        org.verification_status === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : org.verification_status === 'pending'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {org.verification_status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    {lang === 'th' ? 'ผู้ยื่นคำขอ' : 'Applicant'}:{' '}
                    <strong>{org.profile?.display_name}</strong> ·{' '}
                    {org.profile?.faculty ? translateFaculty(org.profile.faculty, lang) : ''}
                    {org.club ? ` · ${org.club.name}` : ''}
                  </div>
                  {org.notes && <p className="text-xs text-slate-500">{org.notes}</p>}
                </div>

                {isAdmin ? (
                  <div className="flex flex-wrap gap-2">
                    {org.verification_status !== 'verified' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleVerifyOrganizer(org.id, 'verified')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {lang === 'th' ? 'อนุมัติผู้จัด' : 'Verify Organizer'}
                      </button>
                    )}
                    {org.verification_status === 'pending' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleVerifyOrganizer(org.id, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-300 px-3.5 py-2 text-xs font-bold text-rose-700"
                      >
                        <X className="h-3.5 w-3.5" />
                        {lang === 'th' ? 'ปฏิเสธ' : 'Reject'}
                      </button>
                    )}
                    {org.verification_status === 'verified' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleVerifyOrganizer(org.id, 'revoked')}
                        className="rounded-xl border border-rose-300 px-3.5 py-2 text-xs font-bold text-rose-700"
                      >
                        {lang === 'th' ? 'เพิกถอนสิทธิ์' : 'Revoke Verification'}
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-slate-400">
                    {lang === 'th'
                      ? 'ต้องใช้สิทธิ์ Admin เพื่อยืนยัน'
                      : 'Admin role required to verify'}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : tab === 'activities' ? (
          <div className="space-y-3">
            {activities.map((act) => (
              <div
                key={act.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E5E2F0] bg-white p-5 dark:border-[#2A2542] dark:bg-[#171429]"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/activities/${act.id}`}
                      className="font-display text-base font-bold hover:text-[#7C3AED]"
                    >
                      {getLocalizedActivityTitle(act, lang)}
                    </Link>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        act.status === 'hidden'
                          ? 'bg-rose-100 text-rose-800'
                          : act.status === 'published'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {act.status}
                    </span>
                    {act.is_featured && (
                      <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-violet-800">
                        {lang === 'th' ? 'แนะนำ' : 'Featured'}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {lang === 'th' ? 'ผู้จัด' : 'Host'}: {act.host?.display_name} ·{' '}
                    {formatActivityDate(act.starts_at, lang)} · {act.joined_count}/{act.capacity}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {act.status === 'hidden' ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleModerateActivity(act.id, 'restore')}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {lang === 'th' ? 'กู้คืน' : 'Restore'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleModerateActivity(act.id, 'hide')}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#FF6B6B] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      {lang === 'th' ? 'ซ่อน' : 'Hide'}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void handleModerateActivity(
                        act.id,
                        act.is_featured ? 'unfeature' : 'feature'
                      )
                    }
                    className="rounded-xl border border-[#E5E2F0] px-3 py-1.5 text-xs font-semibold dark:border-[#2C2746]"
                  >
                    {act.is_featured
                      ? lang === 'th'
                        ? 'เลิกปักหมุด'
                        : 'Unfeature'
                      : lang === 'th'
                        ? 'ปักหมุดแนะนำ'
                        : 'Feature'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {users.map((member) => {
              const memberRoles = rolesByUser[member.id] ?? ['member'];
              const targetIsAdmin = memberRoles.includes('admin');
              return (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E5E2F0] bg-white p-4 dark:border-[#2A2542] dark:bg-[#171429]"
                >
                  <Link
                    to={`/profile/${member.id}`}
                    className="flex items-center gap-3 hover:opacity-85"
                  >
                    <ProfileAvatar
                      name={member.display_name || 'KB'}
                      avatarUrl={member.avatar_url}
                      size="md"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold">{member.display_name}</span>
                        <MemberTypeBadge memberType={member.member_type} />
                        {memberRoles
                          .filter((r) => r !== 'member')
                          .map((r) => (
                            <span
                              key={r}
                              className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-800 uppercase"
                            >
                              {r.replace(/_/g, ' ')}
                            </span>
                          ))}
                      </div>
                      <div className="text-xs text-slate-500">
                        {translateFaculty(member.faculty, lang)} ·{' '}
                        {translateAcademicYear(member.academic_year, lang)}
                      </div>
                    </div>
                  </Link>

                  {member.id !== user?.id && !targetIsAdmin && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleRestriction(member)}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                        member.is_restricted
                          ? 'bg-emerald-600 text-white'
                          : 'border border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300'
                      }`}
                    >
                      {member.is_restricted
                        ? lang === 'th'
                          ? 'ปลดล็อกสิทธิ์'
                          : 'Lift Restriction'
                        : lang === 'th'
                          ? 'จำกัดสิทธิ์'
                          : 'Restrict Member'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
