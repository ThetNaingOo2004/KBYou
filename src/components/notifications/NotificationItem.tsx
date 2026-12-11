import { Link } from 'react-router-dom';
import {
  Award,
  Bell,
  CalendarCheck,
  Check,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import type { NotificationRow } from '../../types/kbyou';
import { formatRelativeTime } from '../../utils/format';

interface NotificationItemProps {
  item: NotificationRow;
  onMarkRead: (id: string) => void;
}

export function NotificationItem({ item, onMarkRead }: NotificationItemProps) {
  const { lang } = useTheme();
  const isUnread = !item.read_at;

  const getIcon = () => {
    if (item.type.startsWith('buddy_')) return <Users className="h-4 w-4 text-[#7C3AED]" />;
    if (item.type.startsWith('organizer_')) return <Award className="h-4 w-4 text-[#2563EB]" />;
    if (item.type === 'moderation') return <ShieldAlert className="h-4 w-4 text-[#FF6B6B]" />;
    if (item.type === 'activity_registered')
      return <CalendarCheck className="h-4 w-4 text-emerald-600" />;
    return <Bell className="h-4 w-4 text-[#7C3AED]" />;
  };

  const targetHref = item.type.startsWith('buddy_')
    ? '/buddy'
    : item.activity_id
      ? `/activities/${item.activity_id}`
      : null;

  return (
    <div
      className={`flex items-start justify-between gap-4 rounded-2xl border p-4 transition ${
        isUnread
          ? 'border-[#7C3AED]/40 bg-violet-50/50 dark:border-violet-700/60 dark:bg-violet-950/25'
          : 'border-[#E5E2F0] bg-white dark:border-[#2A2542] dark:bg-[#171429]'
      }`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs dark:bg-[#1E1A33]">
          {getIcon()}
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-[#17132B] dark:text-slate-100">
            {item.message}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span>{formatRelativeTime(item.created_at, lang)}</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase dark:bg-slate-800">
              {item.type.replace(/_/g, ' ')}
            </span>
            {targetHref && (
              <Link
                to={targetHref}
                onClick={() => {
                  if (isUnread) onMarkRead(item.id);
                }}
                className="inline-flex items-center gap-1 font-bold text-[#7C3AED] hover:underline dark:text-violet-300"
              >
                <Sparkles className="h-3 w-3" />
                {lang === 'th' ? 'เปิดดู' : 'Open'}
              </Link>
            )}
          </div>
        </div>
      </div>

      {isUnread && (
        <button
          type="button"
          onClick={() => onMarkRead(item.id)}
          title={lang === 'th' ? 'ทำเครื่องหมายว่าอ่านแล้ว' : 'Mark as read'}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#E5E2F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#7C3AED] dark:border-[#2C2746] dark:bg-[#1E1A33] dark:text-slate-200"
        >
          <Check className="h-3.5 w-3.5" />
          {lang === 'th' ? 'อ่านแล้ว' : 'Read'}
        </button>
      )}
    </div>
  );
}
