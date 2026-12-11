import { describe, expect, it } from 'vitest';
import { rankActivities, scoreActivityForUser } from './recommendation';
import type { ActivityWithHost, ComfortPrefs } from '../types/kbyou';

const futureIso = (hoursAhead: number, hourUtc = 10) => {
  const d = new Date(Date.now() + hoursAhead * 3_600_000);
  d.setUTCHours(hourUtc, 0, 0, 0);
  return d.toISOString();
};

const baseActivity: ActivityWithHost = {
  id: 'act-1',
  host_id: 'host-1',
  club_id: null,
  title: 'Board Game Night',
  title_th: 'ค่ำคืนบอร์ดเกม',
  description_en: 'Casual co-op games',
  description_th: 'เล่นบอร์ดเกม',
  category: 'gaming',
  cover_image_url: '/covers/board-games.jpg',
  starts_at: futureIso(48, 10), // 17:00 Bangkok (evening)
  location: 'Student Commons',
  languages: ['th', 'en'],
  group_size: 'small',
  capacity: 10,
  joined_count: 3,
  beginner_friendly: true,
  origin: 'community',
  status: 'published',
  is_featured: false,
  is_demo: false,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const samplePrefs: ComfortPrefs = {
  user_id: 'user-1',
  interests: ['gaming', 'sports_fitness'],
  group_sizes: ['pair', 'small'],
  languages: ['th', 'en'],
  slots: ['weekday_evening', 'weekend_evening'],
  beginner_friendly_only: true,
  join_mode: 'open_to_buddy',
  updated_at: new Date().toISOString(),
};

describe('KBYOU Recommendation Engine', () => {
  it('scores high when interests, languages, group size, and beginner-friendly align', () => {
    const ranked = scoreActivityForUser(baseActivity, samplePrefs);
    expect(ranked.score).toBeGreaterThanOrEqual(80);
    expect(ranked.reasons.length).toBeGreaterThanOrEqual(2);
  });

  it('penalizes non-beginner activities when beginner_friendly_only is true', () => {
    const advanced: ActivityWithHost = {
      ...baseActivity,
      id: 'act-adv',
      beginner_friendly: false,
      category: 'other',
      languages: ['ja'],
      group_size: 'large',
    };
    const list = rankActivities([advanced, baseActivity], samplePrefs);
    expect(list[0].activity.id).toBe('act-1');
    expect(list[0].score).toBeGreaterThan(list[1].score);
  });

  it('works cleanly when user has no comfort preferences yet', () => {
    const ranked = scoreActivityForUser(baseActivity, null);
    expect(ranked.score).toBeGreaterThan(50);
    expect(ranked.reasons).toContain('Beginner-friendly welcome');
  });

  it('deprioritizes fully booked activities compared to identical open ones', () => {
    const fullAct: ActivityWithHost = {
      ...baseActivity,
      id: 'act-full',
      joined_count: 10,
      capacity: 10,
    };
    const ranked = rankActivities([fullAct, baseActivity], samplePrefs);
    expect(ranked[0].activity.id).toBe('act-1');
  });
});
