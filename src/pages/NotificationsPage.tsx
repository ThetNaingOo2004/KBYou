import { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { NotificationItem } from '../components/notifications/NotificationItem';
import { EmptyState } from '../components/ui/EmptyState';
import { PageLoadingScreen } from '../components/ui/LoadingSkeleton';
import { useTheme } from '../contexts/ThemeContext';
import { useNotifications } from '../hooks/useNotifications';
import { useToast } from '../contexts/ToastContext';
import { tr } from '../utils/i18n';

export function NotificationsPage() {
  const { notifications, unreadCount, loading, markRead } = useNotifications();
  const { lang } = useTheme();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.read_at) : notifications;

  const handleMarkAll = async () => {
    try {
      await markRead();
      showToast(
        lang === 'th' ? 'อ่านการแจ้งเตือนทั้งหมดแล้ว' : 'All notifications marked as read.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to mark read', 'error');
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold">
              {tr('notificationsTitle', lang)}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {lang === 'th'
                ? `${unreadCount} รายการที่ยังไม่ได้อ่าน`
                : `${unreadCount} unread ${unreadCount === 1 ? 'update' : 'updates'}`}
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void handleMarkAll()}
              className="kb-primary-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
            >
              <CheckCheck className="h-4 w-4" />
              {tr('markAllRead', lang)}
            </button>
          )}
        </div>

        <div className="kb-card inline-flex p-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-xl px-4 py-1.5 text-xs font-bold ${
              filter === 'all' ? 'bg-[#0F172A] text-white dark:bg-white dark:text-[#0F172A]' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {tr('tabAll', lang)} ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`rounded-xl px-4 py-1.5 text-xs font-bold ${
              filter === 'unread'
                ? 'bg-[#FF5A45] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {tr('tabUnread', lang)} ({unreadCount})
          </button>
        </div>

        {loading && notifications.length === 0 ? (
          <PageLoadingScreen
            label={lang === 'th' ? 'กำลังโหลดการแจ้งเตือน...' : 'Loading notifications...'}
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-6 w-6" />}
            title={
              filter === 'unread'
                ? lang === 'th'
                  ? 'คุณอ่านการแจ้งเตือนครบทั้งหมดแล้ว!'
                  : 'You are all caught up!'
                : lang === 'th'
                  ? 'ยังไม่มีการแจ้งเตือน'
                  : 'No notifications yet'
            }
            description={
              lang === 'th'
                ? 'การลงทะเบียนกิจกรรม การอัปเดต และการจับคู่บัดดี้จะแสดงที่นี่'
                : 'Activity registrations, updates, buddy matches, and organizer status alerts appear here.'
            }
          />
        ) : (
          <div className="space-y-3">
            {visible.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                onMarkRead={(id) => void markRead(id)}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
