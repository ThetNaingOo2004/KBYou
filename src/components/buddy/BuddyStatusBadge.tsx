import {
  CheckCircle2,
  Clock,
  Hourglass,
  Sparkles,
  XCircle,
  Ban,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import type { BuddyUiState } from '../../types/kbyou';

const STATE_CONFIG: Record<
  BuddyUiState,
  { labelEn: string; labelTh: string; classes: string; icon: typeof Clock }
> = {
  not_requested: {
    labelEn: 'Ready to Match',
    labelTh: 'พร้อมจับคู่บัดดี้',
    classes: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    icon: Sparkles,
  },
  waiting: {
    labelEn: 'Waiting for Compatible Participants',
    labelTh: 'กำลังรอผู้เข้าร่วมที่เข้ากันได้',
    classes: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-200',
    icon: Hourglass,
  },
  pending_my_response: {
    labelEn: 'Buddy Request Pending',
    labelTh: 'พบคู่บัดดี้ รอการตอบรับ',
    classes: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-200',
    icon: Sparkles,
  },
  waiting_confirmation: {
    labelEn: 'Waiting for Confirmation',
    labelTh: 'รออีกฝ่ายตอบรับ',
    classes: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200',
    icon: Clock,
  },
  confirmed: {
    labelEn: 'Match Confirmed',
    labelTh: 'จับคู่บัดดี้สำเร็จ',
    classes: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200',
    icon: CheckCircle2,
  },
  declined: {
    labelEn: 'Match Declined',
    labelTh: 'ปฏิเสธการจับคู่',
    classes: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-200',
    icon: XCircle,
  },
  cancelled: {
    labelEn: 'Match Cancelled',
    labelTh: 'ยกเลิกการจับคู่แล้ว',
    classes: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    icon: Ban,
  },
};

export function BuddyStatusBadge({ state }: { state: BuddyUiState }) {
  const { lang } = useTheme();
  const cfg = STATE_CONFIG[state] ?? STATE_CONFIG.not_requested;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${cfg.classes}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {lang === 'th' ? cfg.labelTh : cfg.labelEn}
    </span>
  );
}
