import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchMyJoinedActivityIds,
  fetchPublishedActivities,
} from '../services/kbyouApi';
import type { ActivityWithHost } from '../types/kbyou';

export function useActivities() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<ActivityWithHost[]>([]);
  const [joinedIds, setJoinedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, joined] = await Promise.all([
        fetchPublishedActivities(),
        user ? fetchMyJoinedActivityIds(user.id) : Promise.resolve(new Set<string>()),
      ]);
      setActivities(list);
      setJoinedIds(joined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load activities');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { activities, joinedIds, loading, error, reload };
}
