import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Ban,
  Edit3,
  Flag,
  Globe,
  Settings,
  ShieldAlert,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import { ActivityCard } from '../components/activities/ActivityCard';
import { AppShell } from '../components/layout/AppShell';
import { ProfileAvatar } from '../components/profile/ProfileAvatar';
import {
  KbuEmailBadge,
  MemberTypeBadge,
  VerifiedOrganizerBadge,
} from '../components/profile/RoleBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { PageLoadingScreen } from '../components/ui/LoadingSkeleton';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import {
  blockUserRpc,
  fetchMyBuddyStatusRpc,
  fetchPublicProfile,
  reportContentRpc,
  updateMyProfile,
  uploadMediaFile,
} from '../services/kbyouApi';
import {
  ACADEMIC_YEARS,
  AVATAR_PRESETS,
  KBU_FACULTIES,
  type ActivityWithHost,
  type BuddyStatusItem,
  type MemberType,
  type Profile,
  type UiLang,
} from '../types/kbyou';
import { formatLanguageCode } from '../utils/format';
import {
  tr,
  translateAcademicYear,
  translateFaculty,
  translateMemberType,
} from '../utils/i18n';

export function ProfilePage() {
  const { id } = useParams<{ id?: string }>();
  const { user, profile: myProfile, refreshAccount } = useAuth();
  const { lang, setLang } = useTheme();
  const { showToast } = useToast();

  const targetId = id || user?.id;
  const isOwn = Boolean(user && targetId === user.id);

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isVerifiedOrg, setIsVerifiedOrg] = useState(false);
  const [joinedActivities, setJoinedActivities] = useState<ActivityWithHost[]>([]);
  const [hostedActivities, setHostedActivities] = useState<ActivityWithHost[]>([]);
  const [confirmedBuddies, setConfirmedBuddies] = useState<BuddyStatusItem[]>([]);

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [draftName, setDraftName] = useState('');
  const [draftAvatar, setDraftAvatar] = useState<string | null>(null);
  const [draftFaculty, setDraftFaculty] = useState('');
  const [draftYear, setDraftYear] = useState('');
  const [draftMemberType, setDraftMemberType] = useState<MemberType>('student');
  const [draftUiLang, setDraftUiLang] = useState<UiLang>('en');
  const [draftBio, setDraftBio] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const load = useCallback(async () => {
    if (!targetId) return;
    setLoading(true);
    try {
      const data = await fetchPublicProfile(targetId);
      setProfile(data.profile);
      setIsVerifiedOrg(data.isVerifiedOrganizer);
      setJoinedActivities(data.joinedActivities);
      setHostedActivities(data.hostedActivities);

      if (user) {
        const statuses = await fetchMyBuddyStatusRpc();
        const confirmed = statuses.filter(
          (s) =>
            s.ui_state === 'confirmed' &&
            (isOwn || s.partner?.id === targetId)
        );
        setConfirmedBuddies(confirmed);
      } else {
        setConfirmedBuddies([]);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load profile', 'error');
    } finally {
      setLoading(false);
    }
  }, [targetId, user, isOwn, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const openEditModal = () => {
    const p = profile ?? myProfile;
    if (!p) return;
    setDraftName(p.display_name);
    setDraftAvatar(p.avatar_url);
    setDraftFaculty(p.faculty || KBU_FACULTIES[0]);
    setDraftYear(p.academic_year || ACADEMIC_YEARS[0]);
    setDraftMemberType((p.member_type as MemberType) || 'student');
    setDraftUiLang((p.ui_lang as UiLang) || 'en');
    setDraftBio(p.bio || '');
    setEditOpen(true);
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadMediaFile(user.id, 'avatars', file);
      setDraftAvatar(url);
      showToast(lang === 'th' ? 'อัปโหลดรูปโปรไฟล์แล้ว!' : 'Avatar uploaded!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await updateMyProfile(user.id, {
        display_name: draftName.trim(),
        avatar_url: draftAvatar,
        faculty: draftFaculty,
        academic_year: draftYear,
        member_type: draftMemberType,
        ui_lang: draftUiLang,
        bio: draftBio.trim(),
      });
      setLang(draftUiLang);
      await refreshAccount();
      await load();
      setEditOpen(false);
      showToast(lang === 'th' ? 'อัปเดตโปรไฟล์เรียบร้อย!' : 'Profile updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReportUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await reportContentRpc('user', profile.id, reportReason);
      showToast(
        lang === 'th' ? 'ส่งรายงานไปยังผู้ดูแลระบบแล้ว' : 'Report submitted to moderation.',
        'success'
      );
      setReportOpen(false);
      setReportReason('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not report user', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBlockUser = async () => {
    if (!profile) return;
    try {
      await blockUserRpc(profile.id);
      showToast(
        lang === 'th' ? `บล็อก ${profile.display_name} แล้ว` : `Blocked ${profile.display_name}.`,
        'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to block user', 'error');
    }
  };

  if (loading) {
    return (
      <AppShell>
        <PageLoadingScreen
          label={lang === 'th' ? 'กำลังโหลดโปรไฟล์สมาชิก...' : 'Loading member profile...'}
        />
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell>
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title={lang === 'th' ? 'ไม่พบโปรไฟล์' : 'Profile not found'}
          description={
            lang === 'th'
              ? 'ไม่สามารถโหลดข้อมูลโปรไฟล์สมาชิกนี้ได้'
              : 'This member profile could not be loaded.'
          }
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* PROFILE HERO BANNER (matching KBYOU reference profile-banner) */}
        <div className="kb-card overflow-hidden">
          <div className="relative h-[170px] w-full overflow-hidden bg-slate-900">
            <img
              src="/covers/resume-workshop.jpg"
              alt="KBU campus banner"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-900/15 to-slate-900/55" />
          </div>

          <div className="relative z-10 flex flex-wrap items-start justify-between gap-5 px-6 pb-6 sm:px-8">
            <div className="flex flex-wrap items-start gap-5">
              <div className="-mt-12 rounded-full border-4 border-white bg-white shadow-md dark:border-[#151E32] dark:bg-[#151E32]">
                <ProfileAvatar
                  name={profile.display_name || 'KB'}
                  avatarUrl={profile.avatar_url}
                  size="xl"
                />
              </div>
              <div className="space-y-1.5 pt-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                    {profile.display_name || 'KBU Member'}
                  </h1>
                  {profile.is_restricted && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                      <ShieldAlert className="h-3.5 w-3.5" /> {tr('restricted', lang)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <MemberTypeBadge memberType={profile.member_type} />
                  {isVerifiedOrg && <VerifiedOrganizerBadge />}
                  {profile.kbu_email_verified && <KbuEmailBadge />}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#5B6475] dark:text-slate-300">
                  {profile.faculty && <span>{translateFaculty(profile.faculty, lang)}</span>}
                  {profile.academic_year && (
                    <span>· {translateAcademicYear(profile.academic_year, lang)}</span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5 text-[#6366F1]" />
                    {tr('interfaceLabel', lang)}: {formatLanguageCode(profile.ui_lang, lang)}
                  </span>
                </div>

                {profile.bio && (
                  <p className="max-w-2xl pt-1 text-sm text-[#5B6475] dark:text-slate-300">
                    {profile.bio}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3.5">
              {isOwn ? (
                <>
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="kb-primary-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {tr('editProfileBtn', lang)}
                  </button>
                  <Link
                    to="/settings"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white px-4 py-2 text-xs font-bold hover:border-[#FF5A45] dark:border-slate-700 dark:bg-slate-800"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    {tr('comfortPrefsBtn', lang)}
                  </Link>
                </>
              ) : (
                user && (
                  <>
                    <button
                      type="button"
                      onClick={() => setReportOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2F0] px-3 py-2 text-xs font-semibold text-slate-600 hover:text-rose-600 dark:border-[#2C2746]"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      {tr('reportBtn', lang)}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleBlockUser()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      {lang === 'th' ? 'บล็อก' : 'Block'}
                    </button>
                  </>
                )
              )}
            </div>
          </div>
        </div>

        {/* CONFIRMED BUDDY CONNECTIONS */}
        {confirmedBuddies.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display flex items-center gap-2 text-lg font-extrabold">
              <Sparkles className="h-5 w-5 text-[#7C3AED]" />
              {tr('confirmedBuddyTitle', lang)}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {confirmedBuddies.map((b) => (
                <Link
                  key={b.activity_id}
                  to={`/activities/${b.activity_id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900 dark:bg-emerald-950/25"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold">{b.activity_title}</div>
                    <div className="mt-0.5 text-xs text-emerald-800 dark:text-emerald-300">
                      {lang === 'th' ? 'จับคู่กับ' : 'Matched with'} {b.partner?.display_name}
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                    {lang === 'th' ? 'ยืนยันแล้ว' : 'Confirmed'}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* HOSTED ACTIVITIES */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-extrabold">
            {tr('hostedActivitiesTitle', lang)} ({hostedActivities.length})
          </h2>
          {hostedActivities.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#E5E2F0] p-6 text-sm text-slate-500 dark:border-[#2A2542]">
              {lang === 'th' ? 'ยังไม่มีกิจกรรมที่จัด' : 'No hosted activities yet.'}
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {hostedActivities.map((act) => (
                <ActivityCard key={act.id} activity={act} isHost />
              ))}
            </div>
          )}
        </section>

        {/* JOINED ACTIVITIES */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-extrabold">
            {tr('joinedActivitiesTitle', lang)} ({joinedActivities.length})
          </h2>
          {joinedActivities.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#E5E2F0] p-6 text-sm text-slate-500 dark:border-[#2A2542]">
              {lang === 'th' ? 'ยังไม่มีกิจกรรมที่เข้าร่วม' : 'No joined activities yet.'}
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {joinedActivities.map((act) => (
                <ActivityCard key={act.id} activity={act} joined />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* EDIT PROFILE MODAL */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={tr('editProfileBtn', lang)}
        subtitle={
          lang === 'th'
            ? 'ข้อมูลโปรไฟล์สาธารณะ (ความชอบส่วนตัวปรับแก้ไขได้ในหน้าตั้งค่า)'
            : 'Public campus identity (comfort preferences are edited privately in Settings)'
        }
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <ProfileAvatar name={draftName || 'KB'} avatarUrl={draftAvatar} size="lg" />
            <div className="flex flex-wrap items-center gap-2">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDraftAvatar(preset)}
                  className={`rounded-full p-0.5 ${
                    draftAvatar === preset ? 'ring-2 ring-[#7C3AED]' : ''
                  }`}
                >
                  <img src={preset} alt="Preset" className="h-8 w-8 rounded-full" />
                </button>
              ))}
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#E5E2F0] px-3 py-1.5 text-xs font-semibold">
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {uploadingAvatar
                    ? lang === 'th'
                      ? 'กำลังอัปโหลด...'
                      : 'Uploading...'
                    : lang === 'th'
                      ? 'อัปโหลด'
                      : 'Upload'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleAvatarUpload(e)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              {lang === 'th' ? 'ชื่อที่แสดง' : 'Full Name'}
            </label>
            <input
              type="text"
              required
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3 py-2 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {lang === 'th' ? 'คณะ / หน่วยงาน' : 'Faculty'}
              </label>
              <select
                value={draftFaculty}
                onChange={(e) => setDraftFaculty(e.target.value)}
                className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3 py-2 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]"
              >
                {KBU_FACULTIES.map((f) => (
                  <option key={f} value={f}>
                    {translateFaculty(f, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {lang === 'th' ? 'ชั้นปี / ตำแหน่ง' : 'Academic Year'}
              </label>
              <select
                value={draftYear}
                onChange={(e) => setDraftYear(e.target.value)}
                className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3 py-2 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]"
              >
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {translateAcademicYear(y, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {lang === 'th' ? 'ประเภทสมาชิก' : 'Member Type'}
              </label>
              <select
                value={draftMemberType}
                onChange={(e) => setDraftMemberType(e.target.value as MemberType)}
                className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3 py-2 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]"
              >
                <option value="student">{translateMemberType('student', lang)}</option>
                <option value="teacher">{translateMemberType('teacher', lang)}</option>
                <option value="staff">{translateMemberType('staff', lang)}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {tr('interfaceLangLabel', lang)}
              </label>
              <select
                value={draftUiLang}
                onChange={(e) => setDraftUiLang(e.target.value as UiLang)}
                className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3 py-2 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]"
              >
                <option value="en">English</option>
                <option value="th">ภาษาไทย</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              {lang === 'th' ? 'แนะนำตัวสั้นๆ' : 'Short Bio'}
            </label>
            <textarea
              rows={3}
              value={draftBio}
              onChange={(e) => setDraftBio(e.target.value)}
              placeholder={
                lang === 'th'
                  ? 'บอกเพื่อนๆ เกี่ยวกับงานอดิเรกหรือชมรมที่คุณสนใจ...'
                  : 'Tell classmates what campus clubs or hobbies you enjoy...'
              }
              className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] p-3 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="rounded-xl border border-[#E5E2F0] px-4 py-2 text-sm font-semibold"
            >
              {tr('cancel', lang)}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#7C3AED] px-5 py-2 text-sm font-bold text-white hover:bg-[#6D28D9] disabled:opacity-60"
            >
              {saving ? (lang === 'th' ? 'กำลังบันทึก...' : 'Saving...') : tr('save', lang)}
            </button>
          </div>
        </form>
      </Modal>

      {/* REPORT USER MODAL */}
      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title={`${lang === 'th' ? 'รายงาน' : 'Report'} ${profile.display_name}`}
      >
        <form onSubmit={handleReportUser} className="space-y-4">
          <textarea
            required
            minLength={5}
            rows={4}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder={lang === 'th' ? 'ระบุสาเหตุการรายงาน...' : 'Describe the concern...'}
            className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] p-3 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="rounded-xl border border-[#E5E2F0] px-4 py-2 text-sm font-semibold"
            >
              {tr('cancel', lang)}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#FF6B6B] px-5 py-2 text-sm font-bold text-white"
            >
              {lang === 'th' ? 'ส่งรายงาน' : 'Submit Report'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
