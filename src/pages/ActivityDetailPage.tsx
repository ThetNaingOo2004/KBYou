import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Calendar,
  CheckCircle2,
  Edit3,
  Flag,
  Globe,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { ActivityGroupChat } from '../components/activities/ActivityGroupChat';
import { AppShell } from '../components/layout/AppShell';
import { ProfileAvatar } from '../components/profile/ProfileAvatar';
import {
  KbuEmailBadge,
  MemberTypeBadge,
  VerifiedOrganizerBadge,
} from '../components/profile/RoleBadge';
import { PageLoadingScreen } from '../components/ui/LoadingSkeleton';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import {
  blockUserRpc,
  fetchActivityDetail,
  fetchMyBuddyStatusRpc,
  joinActivityRpc,
  leaveActivityRpc,
  reportContentRpc,
  requestBuddyRpc,
  type ActivityParticipantSummary,
} from '../services/kbyouApi';
import {
  CATEGORY_MAP,
  JOIN_MODE_OPTIONS,
  type ActivityCategory,
  type ActivityWithHost,
  type BuddyStatusItem,
  type JoinMode,
} from '../types/kbyou';
import {
  formatActivityDate,
  formatGroupSize,
  formatLanguageCode,
  getCoverFallback,
} from '../utils/format';
import {
  getLocalizedActivityTitle,
  tr,
  translateFaculty,
  translateJoinMode,
} from '../utils/i18n';

export function ActivityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, comfortPrefs, isModerator } = useAuth();
  const { lang } = useTheme();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [activity, setActivity] = useState<ActivityWithHost | null>(null);
  const [participants, setParticipants] = useState<ActivityParticipantSummary[]>([]);
  const [myParticipation, setMyParticipation] =
    useState<ActivityParticipantSummary | null>(null);
  const [buddyStatus, setBuddyStatus] = useState<BuddyStatusItem | null>(null);

  const [joinMode, setJoinMode] = useState<JoinMode>(
    (comfortPrefs?.join_mode as JoinMode) ?? 'open_to_buddy'
  );
  const [busyAction, setBusyAction] = useState(false);

  // Pop-ups
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [joinBuddyModalOpen, setJoinBuddyModalOpen] = useState(false);
  const [chatModalOpen, setChatModalOpen] = useState(false);

  const [reportTarget, setReportTarget] = useState<{
    type: 'activity' | 'user';
    id: string;
    label: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState('');

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const detail = await fetchActivityDetail(id, user?.id);
      if (!detail) {
        setActivity(null);
      } else {
        setActivity(detail.activity);
        setParticipants(detail.participants);
        setMyParticipation(detail.myParticipation);
        if (user && detail.myParticipation) {
          const statuses = await fetchMyBuddyStatusRpc(id);
          setBuddyStatus(statuses[0] ?? null);
        } else {
          setBuddyStatus(null);
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load activity', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, user, showToast]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleJoin = async () => {
    if (!user) {
      navigate('/auth', { state: { from: `/activities/${id}` } });
      return;
    }
    if (!id) return;
    setBusyAction(true);
    try {
      await joinActivityRpc(id, joinMode);
      showToast(
        lang === 'th'
          ? 'ลงทะเบียนเข้าร่วมกิจกรรมสำเร็จ!'
          : 'Successfully registered for activity!',
        'success'
      );
      await loadDetail();
      setJoinBuddyModalOpen(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not join activity', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleConfirmLeave = async () => {
    if (!id) return;
    setBusyAction(true);
    try {
      await leaveActivityRpc(id);
      setLeaveConfirmOpen(false);
      setChatModalOpen(false);
      showToast(
        lang === 'th' ? 'คุณออกจากกิจกรรมเรียบร้อยแล้ว' : 'You have left the activity.',
        'info'
      );
      await loadDetail();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not leave activity', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleRequestBuddy = async (openChatAfter = false) => {
    if (!id) return;
    setBusyAction(true);
    try {
      const next = await requestBuddyRpc(id);
      setBuddyStatus(next);
      showToast(
        next?.ui_state === 'pending_my_response'
          ? lang === 'th'
            ? 'พบคู่บัดดี้ที่เข้ากันแล้ว! เปิดหน้าหาบัดดี้เพื่อตอบรับ'
            : 'Compatible buddy found! Open Find a Buddy to accept or decline.'
          : lang === 'th'
            ? 'ส่งคำขอหาบัดดี้แล้ว! กำลังรอผู้เข้าร่วมที่เข้ากันได้'
            : 'Buddy request submitted! Waiting for compatible participants.',
        'success'
      );
      setJoinBuddyModalOpen(false);
      if (openChatAfter) {
        setChatModalOpen(true);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not request buddy', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSubmitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    setBusyAction(true);
    try {
      await reportContentRpc(reportTarget.type, reportTarget.id, reportReason);
      showToast(
        lang === 'th'
          ? 'ส่งรายงานไปยังผู้ดูแลระบบเรียบร้อยแล้ว'
          : 'Report submitted to campus moderation.',
        'success'
      );
      setReportTarget(null);
      setReportReason('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not submit report', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleBlockUser = async (targetUserId: string, name: string) => {
    setBusyAction(true);
    try {
      await blockUserRpc(targetUserId);
      showToast(
        lang === 'th'
          ? `บล็อก ${name} แล้ว ระบบจะไม่จับคู่คุณกับผู้ใช้นี้อีก`
          : `Blocked ${name}. You will not be matched as buddies.`,
        'info'
      );
      await loadDetail();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not block user', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <PageLoadingScreen
          label={lang === 'th' ? 'กำลังโหลดรายละเอียดกิจกรรม...' : 'Loading activity details...'}
        />
      </AppShell>
    );
  }

  if (!activity) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl rounded-3xl border border-[#E5E2F0] bg-white p-8 text-center dark:border-[#2A2542] dark:bg-[#171429]">
          <h1 className="font-display text-xl font-bold">
            {lang === 'th' ? 'ไม่พบกิจกรรมนี้' : 'Activity Not Available'}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {lang === 'th'
              ? 'กิจกรรมนี้อาจถูกลบ ถูกซ่อนโดยผู้ดูแลระบบ หรือไม่มีอยู่'
              : 'This activity may have been removed, hidden by moderation, or does not exist.'}
          </p>
          <Link
            to="/explore"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white"
          >
            {lang === 'th' ? 'กลับไปหน้าสำรวจ' : 'Back to Explore'}
          </Link>
        </div>
      </AppShell>
    );
  }

  const cat = CATEGORY_MAP[activity.category as ActivityCategory] ?? CATEGORY_MAP.other;
  const fallbackCover = getCoverFallback(activity.category);
  const spotsLeft = Math.max(0, activity.capacity - activity.joined_count);
  const isFull = spotsLeft === 0;
  const canEdit = Boolean(user && (activity.host_id === user.id || isModerator));
  const canOpenChat = Boolean(myParticipation);
  const isPast = new Date(activity.starts_at).getTime() <= Date.now();
  const localizedTitle = getLocalizedActivityTitle(activity, lang);

  const renderBuddySummaryText = () => {
    if (!buddyStatus) return '';
    if (buddyStatus.ui_state === 'confirmed') {
      return lang === 'th'
        ? `จับคู่สำเร็จกับ ${buddyStatus.partner?.display_name ?? ''}`
        : `Confirmed with ${buddyStatus.partner?.display_name ?? ''}`;
    }
    if (buddyStatus.ui_state === 'pending_my_response') {
      return lang === 'th'
        ? 'พบบัดดี้ที่เข้ากันได้ รอคุณตอบรับ!'
        : 'Buddy match waiting for your response!';
    }
    if (buddyStatus.ui_state === 'waiting_confirmation') {
      return lang === 'th' ? 'รออีกฝ่ายยืนยัน' : 'Waiting for partner to confirm';
    }
    if (buddyStatus.ui_state === 'waiting') {
      return lang === 'th'
        ? 'กำลังรอผู้เข้าร่วมที่เข้ากันได้'
        : 'Waiting for compatible participants';
    }
    return buddyStatus.ui_state;
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-[#171429]"
          >
            <ArrowLeft className="h-4 w-4" />
            {tr('back', lang)}
          </button>

          <div className="flex items-center gap-2">
            {canEdit && (
              <Link
                to={`/activities/${activity.id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2F0] bg-white px-3.5 py-2 text-xs font-bold hover:border-[#7C3AED] dark:border-[#2C2746] dark:bg-[#171429]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                {tr('editActivity', lang)}
              </Link>
            )}
            {user && (
              <button
                type="button"
                onClick={() =>
                  setReportTarget({
                    type: 'activity',
                    id: activity.id,
                    label: localizedTitle,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2F0] bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:border-rose-300 hover:text-rose-600 dark:border-[#2C2746] dark:bg-[#171429] dark:text-slate-300"
              >
                <Flag className="h-3.5 w-3.5" />
                {tr('reportBtn', lang)}
              </button>
            )}
          </div>
        </div>

        {/* HERO COVER + DETAILS */}
        <div className="kb-card overflow-hidden">
          <div className="relative aspect-[21/9] max-h-80 w-full bg-slate-900">
            <img
              src={activity.cover_image_url || fallbackCover}
              alt={localizedTitle}
              onError={(e) => {
                const el = e.currentTarget as HTMLImageElement;
                if (el.dataset.fallbackApplied) return;
                el.dataset.fallbackApplied = '1';
                el.src = fallbackCover;
              }}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-[#0F172A] backdrop-blur-md">
                    {lang === 'th' ? cat.labelTh : cat.labelEn}
                  </span>
                  {activity.beginner_friendly && (
                    <span className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-white">
                      {tr('beginnerFriendly', lang)}
                    </span>
                  )}
                </div>
                <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {localizedTitle}
                </h1>
              </div>
            </div>
          </div>

          <div className="grid gap-6 p-6 lg:grid-cols-12">
            {/* LEFT DESCRIPTION & PARTICIPANTS */}
            <div className="space-y-6 lg:col-span-7">
              <div className="grid gap-3 rounded-2xl border border-[#F0EDF8] bg-[#F7F6FB] p-4 text-sm sm:grid-cols-2 dark:border-[#2A2542] dark:bg-[#100D1E]">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
                  <div>
                    <div className="text-xs font-semibold text-slate-500">
                      {tr('dateAndTime', lang)}
                    </div>
                    <div className="font-bold">
                      {formatActivityDate(activity.starts_at, lang)}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B6B]" />
                  <div>
                    <div className="text-xs font-semibold text-slate-500">
                      {tr('locationLabel', lang)}
                    </div>
                    <div className="font-bold">{activity.location}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                  <div>
                    <div className="text-xs font-semibold text-slate-500">
                      {tr('languagesLabel', lang)}
                    </div>
                    <div className="font-bold">
                      {activity.languages.map((c) => formatLanguageCode(c, lang)).join(', ')}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
                  <div>
                    <div className="text-xs font-semibold text-slate-500">
                      {tr('groupVibeLabel', lang)}
                    </div>
                    <div className="font-bold">{formatGroupSize(activity.group_size, lang)}</div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="font-display text-lg font-bold">{tr('aboutActivity', lang)}</h2>
                {lang === 'th' ? (
                  <>
                    {activity.description_th && (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {activity.description_th}
                      </p>
                    )}
                    {activity.description_en && (
                      <div className="rounded-2xl border border-[#EFEBF9] bg-[#FAF9FE] p-4 dark:border-[#2A2542] dark:bg-[#120F22]">
                        <div className="mb-1 text-xs font-bold text-[#7C3AED] dark:text-violet-300">
                          {tr('englishDetailsLabel', lang)}
                        </div>
                        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {activity.description_en}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {activity.description_en && (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {activity.description_en}
                      </p>
                    )}
                    {activity.description_th && (
                      <div className="rounded-2xl border border-[#EFEBF9] bg-[#FAF9FE] p-4 dark:border-[#2A2542] dark:bg-[#120F22]">
                        <div className="mb-1 text-xs font-bold text-[#7C3AED] dark:text-violet-300">
                          {tr('thaiDetailsLabel', lang)}
                        </div>
                        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                          {activity.description_th}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* HOST CARD */}
              {activity.host && (
                <div className="rounded-2xl border border-[#E5E2F0] p-4 dark:border-[#2A2542]">
                  <div className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
                    {tr('hostedBy', lang)}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link
                      to={`/profile/${activity.host.id}`}
                      className="flex items-center gap-3 hover:opacity-85"
                    >
                      <ProfileAvatar
                        name={activity.host.display_name}
                        avatarUrl={activity.host.avatar_url}
                        size="md"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold">{activity.host.display_name}</span>
                          {activity.host_is_verified_organizer && <VerifiedOrganizerBadge />}
                        </div>
                        {activity.host.faculty && (
                          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {translateFaculty(activity.host.faculty, lang)}
                          </div>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <MemberTypeBadge memberType={activity.host.member_type} />
                          {activity.host.kbu_email_verified && <KbuEmailBadge />}
                        </div>
                      </div>
                    </Link>
                    {activity.club && (
                      <div className="rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
                        {activity.club.name}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PARTICIPANTS LIST */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold">
                    {tr('participantsTitle', lang)} ({activity.joined_count} / {activity.capacity})
                  </h2>
                </div>
                {!user ? (
                  <p className="rounded-2xl border border-[#E5E2F0] bg-[#F7F6FB] p-4 text-xs text-slate-600 dark:border-[#2A2542] dark:bg-[#100D1E] dark:text-slate-400">
                    {tr('signInToViewParticipants', lang)}
                  </p>
                ) : participants.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[#E5E2F0] p-4 text-xs text-slate-500 dark:border-[#2A2542]">
                    {tr('noParticipantsYet', lang)}
                  </p>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {participants.map((part) => (
                      <div
                        key={part.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-[#E5E2F0] p-3 dark:border-[#2A2542]"
                      >
                        <Link
                          to={`/profile/${part.user_id}`}
                          className="flex min-w-0 items-center gap-2.5"
                        >
                          <ProfileAvatar
                            name={part.profile?.display_name ?? 'Member'}
                            avatarUrl={part.profile?.avatar_url}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold">
                              {part.profile?.display_name ?? 'KBU Member'}
                            </div>
                            <div className="truncate text-[11px] text-slate-500">
                              {part.profile?.faculty
                                ? translateFaculty(part.profile.faculty, lang)
                                : part.profile?.member_type}
                            </div>
                          </div>
                        </Link>
                        {part.user_id !== user.id && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title={tr('reportBtn', lang)}
                              onClick={() =>
                                setReportTarget({
                                  type: 'user',
                                  id: part.user_id,
                                  label: part.profile?.display_name ?? 'User',
                                })
                              }
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                            >
                              <Flag className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title={lang === 'th' ? 'บล็อกผู้ใช้' : 'Block user'}
                              onClick={() =>
                                void handleBlockUser(
                                  part.user_id,
                                  part.profile?.display_name ?? 'this user'
                                )
                              }
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT ACTION SIDEBAR */}
            <div className="space-y-5 lg:col-span-5">
              {/* REGISTRATION CARD */}
              <div className="rounded-3xl border border-[#E5E2F0] bg-[#F7F6FB] p-5 dark:border-[#2A2542] dark:bg-[#100D1E]">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                    {tr('registrationTitle', lang)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      activity.status === 'cancelled'
                        ? 'bg-rose-100 text-rose-700'
                        : isFull
                          ? 'bg-[#FFE4E6] text-[#E11D48]'
                          : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {activity.status === 'cancelled'
                      ? tr('cancelledBadge', lang)
                      : isFull
                        ? tr('fullyBooked', lang)
                        : `${spotsLeft} ${tr('spotsLeftCap', lang)}`}
                  </span>
                </div>

                <div className="mb-4">
                  <div className="mb-1 flex justify-between text-xs font-semibold tabular-nums">
                    <span>
                      {activity.joined_count} {tr('registeredLabel', lang)}
                    </span>
                    <span>
                      {tr('capacityLabel', lang)}: {activity.capacity}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        isFull ? 'bg-rose-500' : 'bg-[#FF5A45]'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((activity.joined_count / activity.capacity) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {myParticipation ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                      <CheckCircle2 className="h-5 w-5 shrink-0" />
                      <span>
                        {tr('registeredStatus', lang)} ({translateJoinMode(myParticipation.mode, lang)})
                      </span>
                    </div>

                    {/* ADDITIONAL BUTTON ABOVE LEAVE ACTIVITY */}
                    <button
                      type="button"
                      onClick={() => setChatModalOpen(true)}
                      className="kb-primary-btn flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-bold"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>{tr('openBuddyGroupBtn', lang)}</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => setLeaveConfirmOpen(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-300 bg-white py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900 dark:bg-[#171429] dark:text-rose-400"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>
                        {busyAction ? tr('leavingBtn', lang) : tr('leaveActivityBtn', lang)}
                      </span>
                    </button>
                  </div>
                ) : activity.status !== 'published' || isPast ? (
                  <div className="rounded-2xl bg-slate-200/70 p-3 text-center text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {tr('registrationClosed', lang)}
                  </div>
                ) : isFull ? (
                  <button
                    type="button"
                    disabled
                    className="w-full cursor-not-allowed rounded-2xl bg-slate-300 py-3 text-sm font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                  >
                    {tr('fullyBooked', lang)}
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">
                        {tr('chooseComfortMode', lang)}
                      </label>
                      <div className="space-y-1.5">
                        {JOIN_MODE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setJoinMode(opt.id)}
                            className={`w-full rounded-xl border px-3 py-2 text-left text-xs transition ${
                              joinMode === opt.id
                                ? 'border-[#7C3AED] bg-white font-bold text-[#6D28D9] shadow-xs dark:border-violet-500 dark:bg-[#1E1A33] dark:text-violet-200'
                                : 'border-[#E5E2F0] bg-white/60 text-slate-600 dark:border-[#2C2746] dark:bg-[#171429] dark:text-slate-300'
                            }`}
                          >
                            <div>{translateJoinMode(opt.id, lang)}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleJoin()}
                      className="kb-primary-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold disabled:opacity-60"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>{busyAction ? tr('joiningBtn', lang) : tr('joinActivityBtn', lang)}</span>
                    </button>
                  </div>
                )}

                {!myParticipation && (
                  <div className="mt-3 flex items-start gap-2 rounded-2xl border border-dashed border-[#D8D3EC] bg-white/75 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:border-[#2C2746] dark:bg-[#171429] dark:text-slate-300">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
                    <span>{tr('chatLockedNotice', lang)}</span>
                  </div>
                )}
              </div>

              {/* BUDDY MATCHING ENTRY POINT */}
              <div className="rounded-3xl border border-violet-200 bg-violet-50/70 p-5 dark:border-violet-900 dark:bg-violet-950/20">
                <div className="flex items-center gap-2 font-display text-base font-bold text-[#5B21B6] dark:text-violet-200">
                  <Sparkles className="h-5 w-5 text-[#7C3AED]" />
                  <span>{tr('dontGoAloneTitle', lang)}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {tr('dontGoAloneDesc', lang)}
                </p>

                {!user ? (
                  <Link
                    to="/auth"
                    className="mt-4 inline-flex w-full items-center justify-center rounded-2xl bg-[#2563EB] py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    {tr('signInToFindBuddy', lang)}
                  </Link>
                ) : !myParticipation ? (
                  <p className="mt-3 text-xs font-semibold text-[#7C3AED] dark:text-violet-300">
                    {tr('joinFirstForBuddy', lang)}
                  </p>
                ) : buddyStatus && buddyStatus.ui_state !== 'not_requested' ? (
                  <div className="mt-4 space-y-2.5">
                    <div className="rounded-2xl bg-white p-3 text-xs font-bold text-[#17132B] dark:bg-[#171429] dark:text-white">
                      {lang === 'th' ? 'สถานะ' : 'Status'}:{' '}
                      <span className="text-[#7C3AED] dark:text-violet-300">
                        {renderBuddySummaryText()}
                      </span>
                    </div>
                    <Link
                      to="/buddy"
                      className="inline-flex w-full items-center justify-center rounded-2xl bg-[#2563EB] py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      {tr('openFindBuddy', lang)}
                    </Link>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleRequestBuddy(false)}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    <Users className="h-4 w-4" />
                    <span>
                      {busyAction ? tr('matchingBtn', lang) : tr('requestBuddyBtn', lang)}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* POST-JOIN POPUP ASKING TO JOIN BUDDY GROUP */}
      <Modal
        open={joinBuddyModalOpen}
        onClose={() => setJoinBuddyModalOpen(false)}
        title={tr('joinBuddyPopupTitle', lang)}
        subtitle={localizedTitle}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 text-xs leading-relaxed text-violet-950 dark:border-violet-800 dark:bg-violet-950/30 dark:text-violet-200">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#7C3AED]" />
            <p>{tr('joinBuddyPopupDesc', lang)}</p>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void handleRequestBuddy(true)}
              className="kb-primary-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold disabled:opacity-60"
            >
              <Users className="h-4 w-4" />
              <span>{tr('joinBuddyAndChatBtn', lang)}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setJoinBuddyModalOpen(false);
                setChatModalOpen(true);
              }}
              className="kb-dark-btn flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-bold"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{tr('openGroupChatOnlyBtn', lang)}</span>
            </button>
            <button
              type="button"
              onClick={() => setJoinBuddyModalOpen(false)}
              className="w-full rounded-xl border border-[#E5E2F0] py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-[#2C2746] dark:text-slate-300"
            >
              {tr('skipForNowBtn', lang)}
            </button>
          </div>
        </div>
      </Modal>

      {/* LEAVE ACTIVITY CONFIRMATION POPUP */}
      <Modal
        open={leaveConfirmOpen}
        onClose={() => setLeaveConfirmOpen(false)}
        title={tr('leaveConfirmTitle', lang)}
        subtitle={localizedTitle}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-xs leading-relaxed text-rose-950 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <p>{tr('leaveConfirmDesc', lang)}</p>
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setLeaveConfirmOpen(false)}
              className="rounded-xl border border-[#E5E2F0] px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-[#2C2746]"
            >
              {tr('stayJoinedBtn', lang)}
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void handleConfirmLeave()}
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {busyAction ? tr('leavingBtn', lang) : tr('confirmLeaveBtn', lang)}
            </button>
          </div>
        </div>
      </Modal>

      {/* ACTIVITY BUDDY GROUP CHAT MODAL */}
      {canOpenChat && (
        <Modal
          open={chatModalOpen}
          onClose={() => setChatModalOpen(false)}
          title={tr('buddyGroupChatBtn', lang)}
          subtitle={localizedTitle}
          maxWidthClass="max-w-2xl"
        >
          <ActivityGroupChat
            activityId={activity.id}
            activityTitle={localizedTitle}
            isRegistered={Boolean(myParticipation)}
            compact
          />
        </Modal>
      )}

      {/* REPORT MODAL */}
      <Modal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        title={
          reportTarget?.type === 'user'
            ? lang === 'th'
              ? 'รายงานสมาชิก'
              : 'Report Member'
            : lang === 'th'
              ? 'รายงานกิจกรรม'
              : 'Report Activity'
        }
        subtitle={reportTarget?.label ?? ''}
      >
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <textarea
            required
            minLength={5}
            maxLength={1000}
            rows={4}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder={
              lang === 'th'
                ? 'อธิบายเหตุผลหรือความไม่เหมาะสมที่พบ...'
                : 'Describe the safety concern, spam, or guideline violation...'
            }
            className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] p-3 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportTarget(null)}
              className="rounded-xl border border-[#E5E2F0] px-4 py-2 text-sm font-semibold"
            >
              {tr('cancel', lang)}
            </button>
            <button
              type="submit"
              disabled={busyAction}
              className="rounded-xl bg-[#FF6B6B] px-5 py-2 text-sm font-bold text-white hover:bg-rose-600 disabled:opacity-60"
            >
              {lang === 'th' ? 'ส่งรายงาน' : 'Submit Report'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
