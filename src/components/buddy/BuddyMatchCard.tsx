import { Link } from 'react-router-dom';
import {
  Calendar,
  Check,
  EyeOff,
  Globe,
  MapPin,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import type { BuddyStatusItem } from '../../types/kbyou';
import { formatActivityDate, formatLanguageCode } from '../../utils/format';
import {
  translateAcademicYear,
  translateFaculty,
  translateJoinMode,
} from '../../utils/i18n';
import { ProfileAvatar } from '../profile/ProfileAvatar';
import { KbuEmailBadge, MemberTypeBadge } from '../profile/RoleBadge';
import { BuddyStatusBadge } from './BuddyStatusBadge';

interface BuddyMatchCardProps {
  item: BuddyStatusItem;
  busy: boolean;
  onRequestBuddy: (activityId: string) => void;
  onRespondMatch: (matchId: string, accept: boolean) => void;
  onWithdrawOrCancel: (activityId: string) => void;
}

export function BuddyMatchCard({
  item,
  busy,
  onRequestBuddy,
  onRespondMatch,
  onWithdrawOrCancel,
}: BuddyMatchCardProps) {
  const { lang } = useTheme();

  return (
    <div className="kb-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <BuddyStatusBadge state={item.ui_state} />
          <Link
            to={`/activities/${item.activity_id}`}
            className="block font-display text-lg font-extrabold text-[#0F172A] hover:text-[#FF5A45] dark:text-white"
          >
            {item.activity_title}
          </Link>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-[#7C3AED]" />
              {formatActivityDate(item.activity_starts_at, lang)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#FF6B6B]" />
              {item.activity_location}
            </span>
          </div>
        </div>

        <span className="rounded-full bg-[#F7F6FB] px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-[#100D1E] dark:text-slate-300">
          {lang === 'th' ? 'โหมด' : 'Mode'}: {translateJoinMode(item.join_mode, lang)}
        </span>
      </div>

      {/* STATE-SPECIFIC BODY */}
      <div className="mt-5">
        {item.ui_state === 'not_requested' && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-[#D8D3EB] bg-[#F7F6FB] p-4 dark:border-[#2F294A] dark:bg-[#100D1E]">
            <p className="max-w-lg text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {lang === 'th'
                ? 'อยากมีเพื่อนเดินเข้ากิจกรรมด้วยกันไหม? กดส่งคำขอหาบัดดี้ ระบบจะจับคู่กับผู้เข้าร่วมที่มีภาษาตรงกันอย่างน้อย 1 ภาษา'
                : 'Want a companion to walk in with? Send a voluntary buddy request. We’ll match you with a compatible participant who shares at least one preferred language.'}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => onRequestBuddy(item.activity_id)}
              className="kb-primary-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-60"
            >
              <Users className="h-4 w-4" />
              {lang === 'th' ? 'ขอบัดดี้' : 'Request Buddy'}
            </button>
          </div>
        )}

        {item.ui_state === 'waiting' && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900 dark:bg-blue-950/30">
            <div className="space-y-1">
              <div className="text-sm font-bold text-blue-950 dark:text-blue-100">
                {lang === 'th'
                  ? 'กำลังรอผู้เข้าร่วมที่เข้ากันได้...'
                  : 'Waiting for compatible participants...'}
              </div>
              <p className="text-xs text-blue-800/80 dark:text-blue-200/80">
                {lang === 'th'
                  ? 'คุณอยู่ในคิวหาบัดดี้แบบสมัครใจแล้ว เมื่อพบผู้เข้าร่วมที่ตรงกับคุณ ระบบจะแจ้งเตือนทันที'
                  : 'You are in the voluntary buddy queue for this activity. As soon as another compatible participant requests a buddy, we’ll notify you.'}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onWithdrawOrCancel(item.activity_id)}
              className="rounded-xl border border-blue-300 bg-white px-4 py-2 text-xs font-bold text-blue-900 hover:bg-blue-100 disabled:opacity-60 dark:border-blue-800 dark:bg-[#171429] dark:text-blue-200"
            >
              {lang === 'th' ? 'ถอนคำขอ' : 'Withdraw Request'}
            </button>
          </div>
        )}

        {item.ui_state === 'pending_my_response' && item.match_id && (
          <div className="space-y-4 rounded-2xl border border-violet-200 bg-violet-50/80 p-5 dark:border-violet-800 dark:bg-violet-950/30">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#7C3AED] text-white">
                <EyeOff className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <div className="text-sm font-bold text-[#4C1D95] dark:text-violet-100">
                  {lang === 'th'
                    ? 'พบผู้เข้าร่วมที่เข้ากับคุณแล้ว! (ซ่อนตัวตนจนกว่าจะยอมรับทั้งคู่)'
                    : 'Compatible Buddy Candidate Found! (Identity Hidden Until Mutual Acceptance)'}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {lang === 'th'
                    ? 'ผู้เข้าร่วมกิจกรรมนี้มีความชอบด้านภาษาตรงกับคุณ ชื่อและโปรไฟล์จะถูกเก็บเป็นความลับจนกว่าทั้งสองฝ่ายจะกดยอมรับ'
                    : 'A participant attending this activity matches your comfort preferences. Names and profiles remain private until both of you accept.'}
                </p>
                {item.shared_languages.length > 0 && (
                  <div className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-[#2563EB] dark:text-blue-300">
                    <Globe className="h-3.5 w-3.5" />
                    {lang === 'th' ? 'ภาษาที่ใช้ร่วมกัน' : 'Shared language'}:{' '}
                    {item.shared_languages.map((c) => formatLanguageCode(c, lang)).join(', ')}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => onRespondMatch(item.match_id!, true)}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[#7C3AED] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#6D28D9] disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                {lang === 'th' ? 'ยอมรับคู่บัดดี้' : 'Accept Buddy Match'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onRespondMatch(item.match_id!, false)}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-300 bg-white px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-800 dark:bg-[#171429] dark:text-rose-300"
              >
                <X className="h-4 w-4" />
                {lang === 'th' ? 'ปฏิเสธ' : 'Decline'}
              </button>
            </div>
          </div>
        )}

        {item.ui_state === 'waiting_confirmation' && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900 dark:bg-amber-950/30">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-100">
                <EyeOff className="h-4 w-4" />
                {lang === 'th' ? 'รอคู่บัดดี้ของคุณตอบรับ' : 'Waiting for Your Buddy to Accept'}
              </div>
              <p className="text-xs text-amber-900/80 dark:text-amber-200/80">
                {lang === 'th'
                  ? 'คุณกดยอมรับแล้ว! เมื่ออีกฝ่ายกดยอมรับเช่นกัน ระบบจะแสดงโปรไฟล์และคำแนะนำจุดนัดพบ'
                  : 'You accepted! Once the other participant accepts too, both profiles and the suggested meetup hint will unlock.'}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onWithdrawOrCancel(item.activity_id)}
              className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-800 dark:bg-[#171429] dark:text-amber-200"
            >
              {lang === 'th' ? 'ถอนคำขอ' : 'Withdraw Request'}
            </button>
          </div>
        )}

        {item.ui_state === 'confirmed' && item.partner && (
          <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900 dark:bg-emerald-950/25">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Link
                to={`/profile/${item.partner.id}`}
                className="flex items-center gap-3.5 hover:opacity-90"
              >
                <ProfileAvatar
                  name={item.partner.display_name}
                  avatarUrl={item.partner.avatar_url}
                  size="lg"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-extrabold text-emerald-950 dark:text-white">
                      {item.partner.display_name}
                    </span>
                    <MemberTypeBadge memberType={item.partner.member_type} />
                    {item.partner.kbu_email_verified && <KbuEmailBadge />}
                  </div>
                  <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {translateFaculty(item.partner.faculty, lang)}
                    {item.partner.academic_year
                      ? ` · ${translateAcademicYear(item.partner.academic_year, lang)}`
                      : ''}
                  </div>
                  {item.shared_languages.length > 0 && (
                    <div className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      {lang === 'th' ? 'ภาษาที่ใช้ร่วมกัน' : 'Shared languages'}:{' '}
                      {item.shared_languages.map((c) => formatLanguageCode(c, lang)).join(', ')}
                    </div>
                  )}
                </div>
              </Link>

              <button
                type="button"
                disabled={busy}
                onClick={() => onWithdrawOrCancel(item.activity_id)}
                className="rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900 dark:bg-[#171429] dark:text-rose-400"
              >
                {lang === 'th' ? 'ยกเลิกการจับคู่' : 'Cancel Match'}
              </button>
            </div>

            {item.meet_hint && (
              <div className="flex items-start gap-2.5 rounded-xl bg-white p-3.5 text-xs text-slate-700 shadow-xs dark:bg-[#171429] dark:text-slate-200">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
                <div>
                  <span className="font-bold text-[#7C3AED] dark:text-violet-300">
                    {lang === 'th' ? 'คำแนะนำจุดนัดพบ: ' : 'Suggested Meeting Hint: '}
                  </span>
                  {item.meet_hint}
                </div>
              </div>
            )}
          </div>
        )}

        {(item.ui_state === 'declined' || item.ui_state === 'cancelled') && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E2F0] bg-[#F7F6FB] p-4 dark:border-[#2C2746] dark:bg-[#100D1E]">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {item.ui_state === 'declined'
                ? lang === 'th'
                  ? 'การจับคู่นี้ถูกปฏิเสธ คุณสามารถส่งคำขอหาบัดดี้คนใหม่ได้ทุกเมื่อ'
                  : 'This buddy match was declined. You can request a new compatible buddy whenever you’re ready.'
                : lang === 'th'
                  ? 'การจับคู่นี้ถูกยกเลิกแล้ว สามารถเข้าคิวหาบัดดี้ใหม่ได้ตลอดเวลา'
                  : 'This buddy match was cancelled. You can re-enter the queue anytime.'}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => onRequestBuddy(item.activity_id)}
              className="rounded-xl bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white hover:bg-[#6D28D9] disabled:opacity-60"
            >
              {lang === 'th' ? 'หาบัดดี้คนใหม่' : 'Find Another Buddy'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
