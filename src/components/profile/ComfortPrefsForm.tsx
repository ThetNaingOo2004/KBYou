import { Shield, Check } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import {
  ACTIVITY_CATEGORIES,
  AVAILABILITY_SLOTS,
  GROUP_SIZE_OPTIONS,
  JOIN_MODE_OPTIONS,
  LANGUAGE_OPTIONS,
  type ActivityCategory,
  type GroupSize,
  type JoinMode,
} from '../../types/kbyou';
import { formatGroupSize, formatLanguageCode } from '../../utils/format';
import {
  translateJoinMode,
  translateJoinModeDescription,
  translateSlot,
} from '../../utils/i18n';

export interface ComfortPrefsDraft {
  interests: ActivityCategory[];
  group_sizes: GroupSize[];
  languages: string[];
  slots: string[];
  beginner_friendly_only: boolean;
  join_mode: JoinMode;
}

interface ComfortPrefsFormProps {
  value: ComfortPrefsDraft;
  onChange: (next: ComfortPrefsDraft) => void;
}

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
}

export function ComfortPrefsForm({ value, onChange }: ComfortPrefsFormProps) {
  const { lang } = useTheme();

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 text-sm text-violet-950 dark:border-violet-800/70 dark:bg-violet-950/30 dark:text-violet-200">
        <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#7C3AED] dark:text-violet-400" />
        <div>
          <p className="font-semibold">
            {lang === 'th' ? 'ความชอบและความสบายใจส่วนตัว' : 'Private Comfort Preferences'}
          </p>
          <p className="mt-0.5 text-xs text-violet-800/80 dark:text-violet-300/80">
            {lang === 'th'
              ? 'ข้อมูลนี้ถูกเก็บรักษาเป็นความลับในฐานข้อมูลและจะไม่แสดงบนโปรไฟล์สาธารณะ ใช้เพื่อแนะนำกิจกรรมและจับคู่บัดดี้ที่เข้ากันได้เท่านั้น'
              : 'These settings stay strictly private in PostgreSQL and are never displayed on your public profile. They personalize recommendations and safely match compatible buddies.'}
          </p>
        </div>
      </div>

      {/* 7. Interests */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#17132B] dark:text-white">
          {lang === 'th' ? 'หมวดหมู่กิจกรรมที่สนใจ' : 'Your Activity Interests'}
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ACTIVITY_CATEGORIES.map((cat) => {
            const active = value.interests.includes(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  onChange({ ...value, interests: toggleItem(value.interests, cat.id) })
                }
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? 'border-[#7C3AED] bg-[#EDE9FE] text-[#5B21B6] dark:border-violet-500 dark:bg-violet-950/80 dark:text-violet-200'
                    : 'border-[#E5E2F0] bg-white text-slate-700 hover:border-violet-300 dark:border-[#2C2746] dark:bg-[#1E1A33] dark:text-slate-300'
                }`}
              >
                <span className="truncate">{lang === 'th' ? cat.labelTh : cat.labelEn}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 8. Preferred Group Sizes */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#17132B] dark:text-white">
          {lang === 'th' ? 'ขนาดกลุ่มที่รู้สึกสบายใจ' : 'Comfortable Group Sizes'}
        </label>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {GROUP_SIZE_OPTIONS.map((opt) => {
            const active = value.group_sizes.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChange({ ...value, group_sizes: toggleItem(value.group_sizes, opt.id) })
                }
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-[#2563EB] bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-200'
                    : 'border-[#E5E2F0] bg-white text-slate-700 hover:border-blue-300 dark:border-[#2C2746] dark:bg-[#1E1A33] dark:text-slate-300'
                }`}
              >
                <div className="text-xs font-bold">{formatGroupSize(opt.id, lang)}</div>
                <div className="mt-0.5 text-[11px] opacity-75">{opt.range}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 9. Preferred Languages */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#17132B] dark:text-white">
          {lang === 'th'
            ? 'ภาษาที่ถนัด (ใช้สำหรับจับคู่บัดดี้)'
            : 'Preferred Languages (used for buddy matching compatibility)'}
        </label>
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_OPTIONS.map((item) => {
            const active = value.languages.includes(item.code);
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => {
                  const next = toggleItem(value.languages, item.code);
                  if (next.length > 0) onChange({ ...value, languages: next });
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                    : 'border-[#E5E2F0] bg-white text-slate-700 hover:border-violet-300 dark:border-[#2C2746] dark:bg-[#1E1A33] dark:text-slate-300'
                }`}
              >
                <span>{formatLanguageCode(item.code, lang)}</span>
                <span className="opacity-75">({item.native})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 10. Availability Slots */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#17132B] dark:text-white">
          {lang === 'th' ? 'ช่วงเวลาที่สะดวกในมหาวิทยาลัย' : 'Typical Campus Availability'}
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {AVAILABILITY_SLOTS.map((slot) => {
            const active = value.slots.includes(slot.id);
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => onChange({ ...value, slots: toggleItem(value.slots, slot.id) })}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                  active
                    ? 'border-[#7C3AED] bg-[#EDE9FE] text-[#5B21B6] dark:border-violet-500 dark:bg-violet-950/70 dark:text-violet-200'
                    : 'border-[#E5E2F0] bg-white text-slate-700 hover:border-violet-300 dark:border-[#2C2746] dark:bg-[#1E1A33] dark:text-slate-300'
                }`}
              >
                <span>{translateSlot(slot.id, lang)}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 11. Beginner-friendly preference */}
      <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[#E5E2F0] bg-white p-4 dark:border-[#2C2746] dark:bg-[#1E1A33]">
        <div>
          <div className="text-sm font-semibold text-[#17132B] dark:text-white">
            {lang === 'th'
              ? 'ให้ความสำคัญกับกิจกรรมที่เหมาะสำหรับมือใหม่'
              : 'Prioritize beginner-friendly activities'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'th'
              ? 'ดันกิจกรรมที่เป็นกันเองและไม่ต้องมีพื้นฐานมาก่อนให้อยู่อันดับต้นๆ'
              : 'Boost welcoming, zero-pressure events in your personalized discovery feed.'}
          </p>
        </div>
        <input
          type="checkbox"
          checked={value.beginner_friendly_only}
          onChange={(e) =>
            onChange({ ...value, beginner_friendly_only: e.target.checked })
          }
          className="h-5 w-5 accent-[#7C3AED]"
        />
      </label>

      {/* 12. Preferred joining mode */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#17132B] dark:text-white">
          {lang === 'th' ? 'รูปแบบการเข้าร่วมเริ่มต้น' : 'Default Joining Mode'}
        </label>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {JOIN_MODE_OPTIONS.map((mode) => {
            const active = value.join_mode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChange({ ...value, join_mode: mode.id })}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-[#FF6B6B] bg-rose-50/80 text-rose-950 dark:border-rose-500 dark:bg-rose-950/40 dark:text-rose-100'
                    : 'border-[#E5E2F0] bg-white text-slate-700 hover:border-rose-300 dark:border-[#2C2746] dark:bg-[#1E1A33] dark:text-slate-300'
                }`}
              >
                <div className="text-xs font-bold">{translateJoinMode(mode.id, lang)}</div>
                <p className="mt-1 text-[11px] leading-relaxed opacity-80">
                  {translateJoinModeDescription(mode.id, lang)}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
