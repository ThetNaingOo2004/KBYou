import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fetchNotifications, markNotificationReadRpc } from '../services/kbyouApi';
import type { NotificationRow } from '../types/kbyou';

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    setLoading(true);
    try {
      const list = await fetchNotifications(user.id);
      setNotifications(list);
    } catch (err) {
      console.error('Notifications fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read_at).length,
    [notifications]
  );

  const markRead = useCallback(
    async (notificationId?: string) => {
      if (!user) return;
      await markNotificationReadRpc(notificationId);
      const nowIso = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((n) =>
          !notificationId || n.id === notificationId
            ? { ...n, read_at: n.read_at ?? nowIso }
            : n
        )
      );
    },
    [user]
  );

  return { notifications, unreadCount, loading, reload, markRead };
}
