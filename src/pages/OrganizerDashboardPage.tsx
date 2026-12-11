import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Calendar, Edit3, Plus, Users } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { ProfileAvatar } from '../components/profile/ProfileAvatar';
import { VerifiedOrganizerBadge } from '../components/profile/RoleBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { PageLoadingScreen } from '../components/ui/LoadingSkeleton';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import {
  fetchOrganizerWorkspace,
  type ActivityParticipantSummary,
} from '../services/kbyouApi';
import type { ActivityWithHost } from '../types/kbyou';
import { formatActivityDate } from '../utils/format';
import {
  getLocalizedActivityTitle,
  tr,
  translateFaculty,
  translateJoinMode,
} from '../utils/i18n';

export function OrganizerDashboardPage() {
  const { user, organizer, isVerifiedOrganizer } = useAuth();
  const { lang } = useTheme();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<ActivityWithHost[]>([]);
  const [participantsByActivity, setParticipantsByActivity] = useState<
    Record<string, ActivityParticipantSummary[]>
  >({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await fetchOrganizerWorkspace(user.id);
      setActivities(data.activities);
      setParticipantsByActivity(data.participantsByActivity);
      if (data.activities[0]) setExpandedId(data.activities[0].id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load organizer workspace', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalRegistrations = activities.reduce((sum, a) => sum + a.joined_count, 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-extrabold">
                {lang === 'th' ? 'แดชบอร์ดผู้จัดกิจกรรม' : 'Organizer Dashboard'}
              </h1>
              {isVerifiedOrganizer && <VerifiedOrganizerBadge />}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {organizer?.organization_name ||
                (lang === 'th'
                  ? 'จัดการกิจกรรมและรายชื่อผู้เข้าร่วมของคุณ'
                  : 'Manage your hosted activities & participant rosters.')}
            </p>
          </div>
          <Link
            to="/activities/new"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#7C3AED] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#6D28D9]"
          >
            <Plus className="h-4 w-4" />
            {lang === 'th' ? 'สร้างกิจกรรมชมรม' : 'Create Club Activity'}
          </Link>
        </div>

        {/* VERIFICATION BANNER */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-3xl border border-[#E5E2F0] bg-white p-5 dark:border-[#2A2542] dark:bg-[#171429]">
            <div className="text-xs font-bold text-slate-500 uppercase">
              {lang === 'th' ? 'สถานะการยืนยัน' : 'Verification Status'}
            </div>
            <div className="mt-2 flex items-center gap-2 font-display text-lg font-extrabold capitalize">
              <Award className="h-5 w-5 text-[#2563EB]" />
              {organizer?.verification_status ?? (isVerifiedOrganizer ? 'verified' : 'unverified')}
            </div>
          </div>
          <div className="rounded-3xl border border-[#E5E2F0] bg-white p-5 dark:border-[#2A2542] dark:bg-[#171429]">
            <div className="text-xs font-bold text-slate-500 uppercase">
              {tr('hostedActivitiesTitle', lang)}
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold tabular-nums">
              {activities.length}
            </div>
          </div>
          <div className="rounded-3xl border border-[#E5E2F0] bg-white p-5 dark:border-[#2A2542] dark:bg-[#171429]">
            <div className="text-xs font-bold text-slate-500 uppercase">
              {lang === 'th' ? 'ผู้ลงทะเบียนรวม' : 'Total Registrations'}
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold tabular-nums">
              {totalRegistrations}
            </div>
          </div>
        </div>

        {loading ? (
          <PageLoadingScreen
            label={
              lang === 'th'
                ? 'กำลังโหลดกิจกรรมและรายชื่อผู้เข้าร่วม...'
                : 'Loading organizer activities & rosters...'
            }
          />
        ) : activities.length === 0 ? (
          <EmptyState
            icon={<Award className="h-6 w-6" />}
            title={lang === 'th' ? 'ยังไม่มีกิจกรรมที่จัด' : 'No organized activities yet'}
            description={
              lang === 'th'
                ? 'เผยแพร่กิจกรรมแรกเพื่อดูสถิติจำนวนผู้เข้าร่วมและรายชื่อได้ที่นี่'
                : 'Publish your first activity to view capacity metrics and participant rosters here.'
            }
            action={
              <Link
                to="/activities/new"
                className="rounded-xl bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white"
              >
                {tr('createActivity', lang)}
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {activities.map((act) => {
              const roster = participantsByActivity[act.id] ?? [];
              const expanded = expandedId === act.id;
              return (
                <div
                  key={act.id}
                  className="rounded-3xl border border-[#E5E2F0] bg-white p-5 shadow-xs dark:border-[#2A2542] dark:bg-[#171429]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/activities/${act.id}`}
                          className="font-display text-base font-bold hover:text-[#7C3AED]"
                        >
                          {getLocalizedActivityTitle(act, lang)}
                        </Link>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase dark:bg-slate-800">
                          {act.status}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#7C3AED]" />
                          {formatActivityDate(act.starts_at, lang)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700 tabular-nums dark:text-slate-200">
                          <Users className="h-3.5 w-3.5 text-[#2563EB]" />
                          {act.joined_count} / {act.capacity} {tr('registeredLabel', lang)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : act.id)}
                        className="rounded-xl border border-[#E5E2F0] px-3 py-1.5 text-xs font-bold hover:border-[#7C3AED] dark:border-[#2C2746]"
                      >
                        {expanded
                          ? lang === 'th'
                            ? 'ซ่อนรายชื่อ'
                            : 'Hide Roster'
                          : lang === 'th'
                            ? `ดูรายชื่อ (${roster.length})`
                            : `View Roster (${roster.length})`}
                      </button>
                      <Link
                        to={`/activities/${act.id}/edit`}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#EDE9FE] px-3 py-1.5 text-xs font-bold text-[#6D28D9] dark:bg-violet-950/70 dark:text-violet-200"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        {tr('edit', lang)}
                      </Link>
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-4 border-t border-[#F0EDF8] pt-4 dark:border-[#26213D]">
                      {roster.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          {tr('noParticipantsYet', lang)}
                        </p>
                      ) : (
                        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                          {roster.map((part) => (
                            <Link
                              key={part.id}
                              to={`/profile/${part.user_id}`}
                              className="flex items-center gap-2.5 rounded-2xl border border-[#E5E2F0] p-2.5 hover:border-[#7C3AED] dark:border-[#2C2746]"
                            >
                              <ProfileAvatar
                                name={part.profile?.display_name ?? 'Member'}
                                avatarUrl={part.profile?.avatar_url}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold">
                                  {part.profile?.display_name}
                                </div>
                                <div className="truncate text-[11px] text-slate-500">
                                  {part.profile?.faculty
                                    ? translateFaculty(part.profile.faculty, lang)
                                    : ''}{' '}
                                  · {translateJoinMode(part.mode, lang)}
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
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
