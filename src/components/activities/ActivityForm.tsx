import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Calendar, Image as ImageIcon, MapPin, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { uploadMediaFile } from '../../services/kbyouApi';
import {
  ACTIVITY_CATEGORIES,
  COVER_PHOTO_PRESETS,
  GROUP_SIZE_OPTIONS,
  LANGUAGE_OPTIONS,
  type ActivityCategory,
  type Club,
  type GroupSize,
} from '../../types/kbyou';
import { formatGroupSize, formatLanguageCode, getCoverFallback, toDateTimeLocalValue } from '../../utils/format';
import { tr } from '../../utils/i18n';

export interface ActivityFormValues {
  title: string;
  titleTh: string;
  descriptionEn: string;
  descriptionTh: string;
  category: ActivityCategory;
  coverImageUrl: string;
  startsAtLocal: string;
  location: string;
  languages: string[];
  groupSize: GroupSize;
  capacity: number;
  beginnerFriendly: boolean;
  origin: 'community' | 'verified_club';
  clubId: string;
}

interface ActivityFormProps {
  initialValues?: Partial<ActivityFormValues>;
  clubs?: Club[];
  isEdit?: boolean;
  minCapacity?: number;
  submitting: boolean;
  onSubmit: (values: ActivityFormValues) => Promise<void>;
  onCancel: () => void;
}

export function ActivityForm({
  initialValues,
  clubs = [],
  isEdit = false,
  minCapacity = 2,
  submitting,
  onSubmit,
  onCancel,
}: ActivityFormProps) {
  const { user, isVerifiedOrganizer } = useAuth();
  const { lang } = useTheme();
  const { showToast } = useToast();

  const defaultStart = toDateTimeLocalValue(new Date(Date.now() + 24 * 60 * 60 * 1000));

  const [values, setValues] = useState<ActivityFormValues>({
    title: initialValues?.title ?? '',
    titleTh: initialValues?.titleTh ?? '',
    descriptionEn: initialValues?.descriptionEn ?? '',
    descriptionTh: initialValues?.descriptionTh ?? '',
    category: initialValues?.category ?? 'social',
    coverImageUrl: initialValues?.coverImageUrl ?? '/covers/photo-walk.jpg',
    startsAtLocal: initialValues?.startsAtLocal ?? defaultStart,
    location: initialValues?.location ?? '',
    languages: initialValues?.languages?.length ? initialValues.languages : ['en', 'th'],
    groupSize: initialValues?.groupSize ?? 'small',
    capacity: initialValues?.capacity ?? 12,
    beginnerFriendly: initialValues?.beginnerFriendly ?? true,
    origin: initialValues?.origin ?? 'community',
    clubId: initialValues?.clubId ?? '',
  });

  const [uploadingCover, setUploadingCover] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingCover(true);
    try {
      const url = await uploadMediaFile(user.id, 'covers', file);
      setValues((v) => ({ ...v, coverImageUrl: url }));
      showToast(lang === 'th' ? 'อัปโหลดภาพปกแล้ว!' : 'Cover image uploaded!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cover upload failed', 'error');
    } finally {
      setUploadingCover(false);
    }
  };

  const toggleLang = (code: string) => {
    setValues((v) => {
      const next = v.languages.includes(code)
        ? v.languages.filter((c) => c !== code)
        : [...v.languages, code];
      return next.length > 0 ? { ...v, languages: next } : v;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (values.title.trim().length < 3) {
      setFormError(
        lang === 'th' ? 'ชื่อกิจกรรมต้องมีอย่างน้อย 3 ตัวอักษร' : 'Title must be at least 3 characters.'
      );
      return;
    }
    if (!values.descriptionEn.trim() && !values.descriptionTh.trim()) {
      setFormError(
        lang === 'th'
          ? 'กรุณากรอกคำอธิบายอย่างน้อยภาษาอังกฤษหรือภาษาไทย'
          : 'Provide at least an English or Thai description.'
      );
      return;
    }
    if (!values.location.trim() || values.location.trim().length < 2) {
      setFormError(
        lang === 'th'
          ? 'กรุณาระบุสถานที่จัดกิจกรรมภายในมหาวิทยาลัย'
          : 'Please enter the campus location or venue.'
      );
      return;
    }
    const startMs = Date.parse(values.startsAtLocal);
    if (Number.isNaN(startMs) || startMs <= Date.now()) {
      setFormError(
        lang === 'th'
          ? 'วันและเวลาเริ่มกิจกรรมต้องเป็นเวลาในอนาคต'
          : 'Activity date & time must be in the future.'
      );
      return;
    }
    if (values.capacity < minCapacity || values.capacity > 500) {
      setFormError(
        lang === 'th'
          ? `จำนวนที่รับต้องอยู่ระหว่าง ${minCapacity} ถึง 500 คน`
          : `Capacity must be between ${minCapacity} and 500.`
      );
      return;
    }

    try {
      await onSubmit(values);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save activity');
    }
  };

  const previewCover = values.coverImageUrl || getCoverFallback(values.category);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
          {formError}
        </div>
      )}

      {/* Title, Thai Title & Category */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-sm font-semibold">
            {lang === 'th' ? 'ชื่อกิจกรรม (อังกฤษ) *' : 'Activity Title (EN) *'}
          </label>
          <input
            type="text"
            required
            maxLength={140}
            value={values.title}
            onChange={(e) => setValues((v) => ({ ...v, title: e.target.value }))}
            placeholder="e.g., Sunset Badminton & Buddy Doubles"
            className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold">
            {lang === 'th' ? 'ชื่อกิจกรรม (ไทย)' : 'Activity Title (TH)'}
          </label>
          <input
            type="text"
            maxLength={140}
            value={values.titleTh}
            onChange={(e) => setValues((v) => ({ ...v, titleTh: e.target.value }))}
            placeholder="เช่น แบดมินตันกระชับมิตรช่วงเย็น"
            className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold">
            {lang === 'th' ? 'หมวดหมู่ *' : 'Category *'}
          </label>
          <select
            value={values.category}
            onChange={(e) => {
              const cat = e.target.value as ActivityCategory;
              setValues((v) => ({
                ...v,
                category: cat,
                coverImageUrl: v.coverImageUrl.startsWith('/covers/')
                  ? getCoverFallback(cat)
                  : v.coverImageUrl,
              }));
            }}
            className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
          >
            {ACTIVITY_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === 'th' ? c.labelTh : c.labelEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bilingual Descriptions */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-semibold">
            {tr('englishDetailsLabel', lang)} *
          </label>
          <textarea
            rows={4}
            value={values.descriptionEn}
            onChange={(e) => setValues((v) => ({ ...v, descriptionEn: e.target.value }))}
            placeholder="Describe what participants will do, what to bring, and how solo newcomers are welcomed..."
            className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] p-3 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold">
            {tr('thaiDetailsLabel', lang)}
          </label>
          <textarea
            rows={4}
            value={values.descriptionTh}
            onChange={(e) => setValues((v) => ({ ...v, descriptionTh: e.target.value }))}
            placeholder="คำอธิบายกิจกรรมภาษาไทย (ไม่บังคับ)..."
            className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] p-3 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
          />
        </div>
      </div>

      {/* Date/Time & Location */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
            <Calendar className="h-4 w-4 text-[#7C3AED]" />
            {tr('dateAndTime', lang)} *
          </label>
          <input
            type="datetime-local"
            required
            value={values.startsAtLocal}
            onChange={(e) => setValues((v) => ({ ...v, startsAtLocal: e.target.value }))}
            className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
          />
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
            <MapPin className="h-4 w-4 text-[#FF6B6B]" />
            {tr('locationLabel', lang)} *
          </label>
          <input
            type="text"
            required
            maxLength={200}
            value={values.location}
            onChange={(e) => setValues((v) => ({ ...v, location: e.target.value }))}
            placeholder="e.g., International Lounge, 2nd Fl., Bldg 2"
            className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
          />
        </div>
      </div>

      {/* Group Size & Capacity */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-semibold">
            {tr('groupVibeLabel', lang)} *
          </label>
          <select
            value={values.groupSize}
            onChange={(e) =>
              setValues((v) => ({ ...v, groupSize: e.target.value as GroupSize }))
            }
            className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
          >
            {GROUP_SIZE_OPTIONS.map((g) => (
              <option key={g.id} value={g.id}>
                {formatGroupSize(g.id, lang)} ({g.range})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold">
            {lang === 'th' ? `จำนวนรับสูงสุด * (ขั้นต่ำ ${minCapacity})` : `Maximum Capacity * (min ${minCapacity})`}
          </label>
          <input
            type="number"
            required
            min={minCapacity}
            max={500}
            value={values.capacity}
            onChange={(e) =>
              setValues((v) => ({ ...v, capacity: Number(e.target.value) || minCapacity }))
            }
            className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
          />
        </div>
      </div>

      {/* Languages */}
      <div>
        <label className="mb-2 block text-sm font-semibold">{tr('languagesLabel', lang)} *</label>
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_OPTIONS.map((l) => {
            const active = values.languages.includes(l.code);
            return (
              <button
                key={l.code}
                type="button"
                onClick={() => toggleLang(l.code)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                    : 'border-[#E5E2F0] bg-white text-slate-700 dark:border-[#2C2746] dark:bg-[#1E1A33] dark:text-slate-300'
                }`}
              >
                {formatLanguageCode(l.code, lang)} ({l.native})
              </button>
            );
          })}
        </div>
      </div>

      {/* Cover Image */}
      <div className="rounded-2xl border border-[#E5E2F0] bg-[#F7F6FB] p-4 dark:border-[#2C2746] dark:bg-[#100D1E]">
        <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
          <ImageIcon className="h-4 w-4 text-[#2563EB]" />
          {lang === 'th' ? 'ภาพหน้าปกกิจกรรม' : 'Cover Image'}
        </label>
        <div className="grid gap-4 sm:grid-cols-[180px_1fr] sm:items-center">
          <img
            src={previewCover}
            alt="Activity cover preview"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = getCoverFallback(values.category);
            }}
            className="aspect-[16/9] w-full rounded-xl object-cover"
          />
          <div className="space-y-2">
            <input
              type="text"
              value={values.coverImageUrl}
              onChange={(e) => setValues((v) => ({ ...v, coverImageUrl: e.target.value }))}
              placeholder="/covers/photo-walk.jpg or https://..."
              className="w-full rounded-xl border border-[#E5E2F0] bg-white px-3 py-2 text-xs focus:border-[#7C3AED] focus:outline-none dark:border-[#2C2746] dark:bg-[#171429]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E2F0] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-[#2C2746] dark:bg-[#171429]">
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {uploadingCover
                    ? lang === 'th'
                      ? 'กำลังอัปโหลด...'
                      : 'Uploading...'
                    : lang === 'th'
                      ? 'อัปโหลดรูปภาพ'
                      : 'Upload Image'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleCoverUpload(e)}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  setValues((v) => ({ ...v, coverImageUrl: getCoverFallback(v.category) }))
                }
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 dark:text-violet-300"
              >
                {lang === 'th' ? 'ใช้ภาพถ่ายตามหมวดหมู่' : 'Use Category Photo'}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {COVER_PHOTO_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setValues((v) => ({ ...v, coverImageUrl: preset.url }))}
                  title={lang === 'th' ? preset.labelTh : preset.labelEn}
                  className={`overflow-hidden rounded-lg border-2 transition ${
                    values.coverImageUrl === preset.url
                      ? 'border-[#7C3AED] ring-2 ring-violet-300'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={lang === 'th' ? preset.labelTh : preset.labelEn}
                    className="aspect-[16/9] w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Verified Organizer Club Publishing */}
      {!isEdit && isVerifiedOrganizer && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900 dark:bg-blue-950/30">
          <div className="text-sm font-bold text-blue-950 dark:text-blue-200">
            {lang === 'th' ? 'การเผยแพร่ในนามผู้จัดที่ยืนยันแล้ว' : 'Verified Organizer Publishing'}
          </div>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <select
              value={values.origin}
              onChange={(e) =>
                setValues((v) => ({
                  ...v,
                  origin: e.target.value as 'community' | 'verified_club',
                }))
              }
              className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm dark:border-blue-800 dark:bg-[#171429]"
            >
              <option value="community">
                {lang === 'th' ? 'กิจกรรมชุมชนทั่วไป' : 'Community Activity'}
              </option>
              <option value="verified_club">
                {lang === 'th' ? 'กิจกรรมชมรมที่ยืนยันแล้ว' : 'Verified Club Activity'}
              </option>
            </select>
            {values.origin === 'verified_club' && (
              <select
                value={values.clubId}
                onChange={(e) => setValues((v) => ({ ...v, clubId: e.target.value }))}
                className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm dark:border-blue-800 dark:bg-[#171429]"
              >
                <option value="">{lang === 'th' ? 'ไม่ระบุชมรม' : 'No specific club'}</option>
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {/* Beginner Friendly */}
      <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[#E5E2F0] bg-white p-4 dark:border-[#2C2746] dark:bg-[#1E1A33]">
        <div>
          <div className="text-sm font-semibold">
            {lang === 'th'
              ? 'เหมาะสำหรับมือใหม่ & ยินดีต้อนรับคนที่มาคนเดียว'
              : 'Beginner-friendly & solo-welcoming'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'th'
              ? 'เน้นแสดงกิจกรรมนี้สำหรับนักศึกษาที่มาเข้าร่วมเป็นครั้งแรก'
              : 'Highlight this activity for students attending for the first time without a group.'}
          </p>
        </div>
        <input
          type="checkbox"
          checked={values.beginnerFriendly}
          onChange={(e) =>
            setValues((v) => ({ ...v, beginnerFriendly: e.target.checked }))
          }
          className="h-5 w-5 accent-[#7C3AED]"
        />
      </label>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-[#E5E2F0] px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-[#2C2746] dark:hover:bg-[#1E1A33]"
        >
          {tr('cancel', lang)}
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="kb-primary-btn rounded-xl px-6 py-2.5 text-sm font-bold disabled:opacity-60"
        >
          {submitting
            ? lang === 'th'
              ? 'กำลังบันทึก...'
              : isEdit
                ? 'Saving Changes...'
                : 'Publishing...'
            : isEdit
              ? lang === 'th'
                ? 'บันทึกการแก้ไข'
                : 'Save Activity Changes'
              : lang === 'th'
                ? 'เผยแพร่กิจกรรม'
                : 'Publish Activity'}
        </button>
      </div>
    </form>
  );
}
