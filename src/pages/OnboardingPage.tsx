import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Sparkles, Upload } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import {
  ComfortPrefsForm,
  type ComfortPrefsDraft,
} from '../components/profile/ComfortPrefsForm';
import { ProfileAvatar } from '../components/profile/ProfileAvatar';
import {
  saveMyComfortPrefs,
  updateMyProfile,
  uploadMediaFile,
} from '../services/kbyouApi';
import {
  ACADEMIC_YEARS,
  AVATAR_PRESETS,
  KBU_FACULTIES,
  type ActivityCategory,
  type GroupSize,
  type JoinMode,
  type MemberType,
  type UiLang,
} from '../types/kbyou';
import {
  translateAcademicYear,
  translateFaculty,
  translateJoinMode,
  translateMemberType,
} from '../utils/i18n';

export function OnboardingPage() {
  const { user, profile, comfortPrefs, refreshAccount } = useAuth();
  const { lang, setLang } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Fields 1-6: Profile identity
  const [fullName, setFullName] = useState(profile?.display_name ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    profile?.avatar_url ?? AVATAR_PRESETS[0]
  );
  const [faculty, setFaculty] = useState(profile?.faculty || KBU_FACULTIES[0]);
  const [academicYear, setAcademicYear] = useState(
    profile?.academic_year || ACADEMIC_YEARS[0]
  );
  const [memberType, setMemberType] = useState<MemberType>(
    (profile?.member_type as MemberType) || 'student'
  );
  const [uiLang, setUiLang] = useState<UiLang>((profile?.ui_lang as UiLang) || lang || 'en');

  // Fields 7-12: Private comfort preferences
  const [prefsDraft, setPrefsDraft] = useState<ComfortPrefsDraft>({
    interests: (comfortPrefs?.interests as ActivityCategory[]) ?? [
      'social',
      'language_exchange',
    ],
    group_sizes: (comfortPrefs?.group_sizes as GroupSize[]) ?? ['pair', 'small'],
    languages: comfortPrefs?.languages?.length ? comfortPrefs.languages : ['en', 'th'],
    slots: comfortPrefs?.slots?.length
      ? comfortPrefs.slots
      : ['weekday_afternoon', 'weekend_afternoon'],
    beginner_friendly_only: comfortPrefs?.beginner_friendly_only ?? true,
    join_mode: (comfortPrefs?.join_mode as JoinMode) ?? 'open_to_buddy',
  });

  useEffect(() => {
    if (!profile) return;
    if (profile.display_name && !fullName) {
      setFullName(profile.display_name);
    }
    if (profile.avatar_url) {
      setAvatarUrl(profile.avatar_url);
    }
    if (profile.faculty) {
      setFaculty(profile.faculty);
    }
    if (profile.academic_year) {
      setAcademicYear(profile.academic_year);
    }
    if (profile.member_type) {
      setMemberType(profile.member_type as MemberType);
    }
    if (profile.ui_lang) {
      setUiLang(profile.ui_lang as UiLang);
    }
  }, [profile]);

  if (!user) return null;

  const activeLang = uiLang;

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadMediaFile(user.id, 'avatars', file);
      setAvatarUrl(url);
      showToast(activeLang === 'th' ? 'อัปโหลดรูปแล้ว!' : 'Avatar uploaded!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleComplete = async () => {
    if (fullName.trim().length < 2) {
      showToast(
        activeLang === 'th' ? 'กรุณากรอกชื่อ-นามสกุล' : 'Please enter your full name.',
        'error'
      );
      setStep(1);
      return;
    }
    setSaving(true);
    try {
      await updateMyProfile(user.id, {
        display_name: fullName.trim(),
        avatar_url: avatarUrl,
        faculty,
        academic_year: academicYear,
        member_type: memberType,
        ui_lang: uiLang,
        onboarding_completed: true,
      });
      await saveMyComfortPrefs(user.id, prefsDraft);
      setLang(uiLang);
      await refreshAccount();
      showToast(
        activeLang === 'th'
          ? 'ยินดีต้อนรับสู่ KBYOU! ฟีดกิจกรรมส่วนตัวของคุณพร้อมแล้ว'
          : 'Welcome to KBYOU! Your personalized campus feed is ready.',
        'success'
      );
      navigate('/', { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save onboarding', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6FB] px-4 py-8 text-[#17132B] dark:bg-[#0E0C1A] dark:text-[#F3F1FB]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#7C3AED] text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold">
                {activeLang === 'th' ? 'ตั้งค่าโปรไฟล์ KBYOU ของคุณ' : 'Set Up Your KBYOU Profile'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeLang === 'th'
                  ? `ขั้นตอนที่ ${step} จาก 3 · แนะนำกิจกรรมและจับคู่บัดดี้เฉพาะคุณ`
                  : `Step ${step} of 3 · Personalized activity & buddy matching`}
              </p>
            </div>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-2 w-10 rounded-full transition ${
                  s <= step ? 'bg-[#7C3AED]' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[#E5E2F0] bg-white p-6 shadow-sm sm:p-8 dark:border-[#2A2542] dark:bg-[#171429]">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold">
                  {activeLang === 'th' ? '1. ข้อมูลสมาชิกในมหาวิทยาลัย' : '1. Campus Identity'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {activeLang === 'th'
                    ? 'ช่วยให้เพื่อนร่วมกิจกรรมใน KBU รู้จักผู้จัดและผู้เข้าร่วมได้ง่ายขึ้น'
                    : 'Help KBU members recognize who is hosting or joining an activity.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <ProfileAvatar name={fullName || 'KB'} avatarUrl={avatarUrl} size="xl" />
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {activeLang === 'th'
                      ? 'เลือกรูปโปรไฟล์หรืออัปโหลดรูปของคุณเอง'
                      : 'Choose an avatar or upload your own'}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {AVATAR_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAvatarUrl(preset)}
                        className={`rounded-full p-0.5 transition ${
                          avatarUrl === preset ? 'ring-2 ring-[#7C3AED]' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img src={preset} alt="Avatar preset" className="h-9 w-9 rounded-full" />
                      </button>
                    ))}
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E2F0] px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-[#2C2746] dark:hover:bg-[#1E1A33]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>
                        {uploadingAvatar
                          ? activeLang === 'th'
                            ? 'กำลังอัปโหลด...'
                            : 'Uploading...'
                          : activeLang === 'th'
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
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold">
                    {activeLang === 'th' ? 'ชื่อ-นามสกุล *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={activeLang === 'th' ? 'ชื่อที่ต้องการแสดง' : 'Your display name'}
                    className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold">
                    {activeLang === 'th' ? 'ประเภทสมาชิก *' : 'Member Type *'}
                  </label>
                  <select
                    value={memberType}
                    onChange={(e) => setMemberType(e.target.value as MemberType)}
                    className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
                  >
                    <option value="student">{translateMemberType('student', activeLang)}</option>
                    <option value="teacher">{translateMemberType('teacher', activeLang)}</option>
                    <option value="staff">{translateMemberType('staff', activeLang)}</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold">
                    {activeLang === 'th' ? 'คณะ / หน่วยงาน' : 'Faculty / Department'}
                  </label>
                  <select
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
                  >
                    {KBU_FACULTIES.map((f) => (
                      <option key={f} value={f}>
                        {translateFaculty(f, activeLang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold">
                    {activeLang === 'th' ? 'ชั้นปี / บทบาท' : 'Academic Year / Role'}
                  </label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
                  >
                    {ACADEMIC_YEARS.map((y) => (
                      <option key={y} value={y}>
                        {translateAcademicYear(y, activeLang)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold">
                  {activeLang === 'th' ? 'ภาษาหลักของหน้าจอ' : 'Preferred Interface Language'}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: 'en' as UiLang, label: 'English (EN)' },
                    { id: 'th' as UiLang, label: 'ภาษาไทย (TH)' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setUiLang(item.id);
                        setLang(item.id);
                      }}
                      className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                        uiLang === item.id
                          ? 'border-[#7C3AED] bg-[#EDE9FE] text-[#6D28D9] dark:border-violet-500 dark:bg-violet-950/70 dark:text-violet-200'
                          : 'border-[#E5E2F0] bg-white text-slate-600 dark:border-[#2C2746] dark:bg-[#1E1A33] dark:text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold">
                  {activeLang === 'th'
                    ? '2. ความสนใจ ภาษา และความสบายใจ'
                    : '2. Interests, Languages & Comfort Zone'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {activeLang === 'th'
                    ? 'เลือกสิ่งที่คุณสนใจและภาษาที่ช่วยให้คุณรู้สึกสบายใจในการเข้าร่วม'
                    : 'Choose what excites you and which languages make you feel at ease.'}
                </p>
              </div>
              <ComfortPrefsForm value={prefsDraft} onChange={setPrefsDraft} />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold">
                  {activeLang === 'th' ? '3. พร้อมเชื่อมต่อกับชุมชน KBU!' : '3. Ready to Connect!'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {activeLang === 'th'
                    ? 'ตรวจสอบสรุปข้อมูลก่อนเข้าสู่แพลตฟอร์ม KBYOU'
                    : 'Review your onboarding summary before launching into KBYOU.'}
                </p>
              </div>
              <div className="space-y-3 rounded-2xl border border-[#E5E2F0] bg-[#F7F6FB] p-5 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]">
                <div className="flex items-center gap-3">
                  <ProfileAvatar name={fullName || 'KB'} avatarUrl={avatarUrl} size="md" />
                  <div>
                    <div className="font-bold">{fullName}</div>
                    <div className="text-xs text-slate-500">
                      {translateMemberType(memberType, activeLang)} ·{' '}
                      {translateFaculty(faculty, activeLang)} ·{' '}
                      {translateAcademicYear(academicYear, activeLang)}
                    </div>
                  </div>
                </div>
                <div className="grid gap-2 pt-2 text-xs sm:grid-cols-2">
                  <div>
                    <span className="font-semibold text-slate-500">
                      {activeLang === 'th' ? 'ความสนใจ:' : 'Interests:'}
                    </span>{' '}
                    {prefsDraft.interests.join(', ') || 'All'}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500">
                      {activeLang === 'th' ? 'ภาษา:' : 'Languages:'}
                    </span>{' '}
                    {prefsDraft.languages.join(', ').toUpperCase()}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500">
                      {activeLang === 'th' ? 'ขนาดกลุ่ม:' : 'Group sizes:'}
                    </span>{' '}
                    {prefsDraft.group_sizes.join(', ')}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500">
                      {activeLang === 'th' ? 'โหมดเข้าร่วม:' : 'Joining mode:'}
                    </span>{' '}
                    {translateJoinMode(prefsDraft.join_mode, activeLang)}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-[#E5E2F0] pt-5 dark:border-[#2C2746]">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2F0] px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-[#2C2746] dark:hover:bg-[#1E1A33]"
              >
                <ArrowLeft className="h-4 w-4" />
                {activeLang === 'th' ? 'ย้อนกลับ' : 'Back'}
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => {
                  if (step === 1 && fullName.trim().length < 2) {
                    showToast(
                      activeLang === 'th'
                        ? 'กรุณากรอกชื่อ-นามสกุลเพื่อดำเนินการต่อ'
                        : 'Please enter your full name to continue.',
                      'error'
                    );
                    return;
                  }
                  setStep((s) => (s === 1 ? 2 : 3));
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[#7C3AED] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#6D28D9]"
              >
                {activeLang === 'th' ? 'ถัดไป' : 'Continue'}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleComplete()}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#7C3AED] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#6D28D9] disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                <span>
                  {saving
                    ? activeLang === 'th'
                      ? 'กำลังบันทึก...'
                      : 'Saving...'
                    : activeLang === 'th'
                      ? 'เสร็จสิ้นและเริ่มสำรวจ'
                      : 'Complete Setup & Explore'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
