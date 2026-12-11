import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Compass, Plus, SlidersHorizontal } from 'lucide-react';
import { ActivityCard } from '../components/activities/ActivityCard';
import { CategoryFilterBar } from '../components/activities/CategoryFilterBar';
import { AppShell } from '../components/layout/AppShell';
import { EmptyState } from '../components/ui/EmptyState';
import { ActivityCardSkeleton } from '../components/ui/LoadingSkeleton';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useActivities } from '../hooks/useActivities';
import { rankActivities } from '../lib/recommendation';
import {
  GROUP_SIZE_OPTIONS,
  LANGUAGE_OPTIONS,
  type ActivityCategory,
} from '../types/kbyou';
import { formatGroupSize, formatLanguageCode } from '../utils/format';
import { tr } from '../utils/i18n';

export function ExplorePage() {
  const { user, comfortPrefs } = useAuth();
  const { lang } = useTheme();
  const { activities, joinedIds, loading, error, reload } = useActivities();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [category, setCategory] = useState<ActivityCategory | 'all'>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [groupSizeFilter, setGroupSizeFilter] = useState<string>('all');
  const [beginnerOnly, setBeginnerOnly] = useState(false);
  const [openSpotsOnly, setOpenSpotsOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'recommended' | 'soonest' | 'popular'>('recommended');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setQuery(q);
  }, [searchParams]);

  const filteredRanked = useMemo(() => {
    const q = query.trim().toLowerCase();
    const nowMs = Date.now();
    const filtered = activities.filter((a) => {
      if (a.status !== 'published') return false;
      if (new Date(a.starts_at).getTime() <= nowMs) return false;
      if (category !== 'all' && a.category !== category) return false;
      if (languageFilter !== 'all' && !a.languages.includes(languageFilter)) return false;
      if (groupSizeFilter !== 'all' && a.group_size !== groupSizeFilter) return false;
      if (beginnerOnly && !a.beginner_friendly) return false;
      if (openSpotsOnly && a.joined_count >= a.capacity) return false;
      if (q) {
        const haystack =
          `${a.title} ${a.title_th} ${a.description_en} ${a.description_th} ${a.location} ${a.host?.display_name ?? ''} ${a.club?.name ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const ranked = rankActivities(filtered, comfortPrefs, lang);
    if (sortBy === 'soonest') {
      return [...ranked].sort(
        (a, b) =>
          new Date(a.activity.starts_at).getTime() - new Date(b.activity.starts_at).getTime()
      );
    }
    if (sortBy === 'popular') {
      return [...ranked].sort(
        (a, b) => b.activity.joined_count - a.activity.joined_count
      );
    }
    return ranked;
  }, [
    activities,
    query,
    category,
    languageFilter,
    groupSizeFilter,
    beginnerOnly,
    openSpotsOnly,
    sortBy,
    comfortPrefs,
    lang,
  ]);

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setLanguageFilter('all');
    setGroupSizeFilter('all');
    setBeginnerOnly(false);
    setOpenSpotsOnly(false);
  };

  return (
    <AppShell searchQuery={query} onSearchChange={setQuery}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="kb-eyebrow">
              {lang === 'th' ? '🔎 ค้นหากิจกรรมที่ใช่' : '🔎 Find your next adventure'}
            </span>
            <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">
              {tr('exploreTitle', lang)}
              <span className="text-[#FF5A45]">.</span>
            </h1>
            <p className="text-sm text-[#5B6475] dark:text-slate-400">
              {lang === 'th'
                ? `พบ ${filteredRanked.length} กิจกรรมในมหาวิทยาลัย`
                : `${filteredRanked.length} upcoming campus ${filteredRanked.length === 1 ? 'activity' : 'activities'} found`}
            </p>
          </div>

          <Link
            to="/activities/new"
            className="kb-primary-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
          >
            <Plus className="h-4 w-4" />
            <span>{tr('createActivity', lang)}</span>
          </Link>
        </div>

        <div className="kb-card space-y-4 p-4 sm:p-5">
          <CategoryFilterBar selected={category} onSelect={setCategory} />

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-900/8 pt-4 dark:border-slate-800">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {tr('filtersLabel', lang)}
            </div>

            <select
              aria-label="Filter by language"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3 py-1.5 text-xs font-semibold dark:border-[#2C2746] dark:bg-[#100D1E]"
            >
              <option value="all">{tr('allLanguages', lang)}</option>
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l.code} value={l.code}>
                  {formatLanguageCode(l.code, lang)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by group size"
              value={groupSizeFilter}
              onChange={(e) => setGroupSizeFilter(e.target.value)}
              className="rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3 py-1.5 text-xs font-semibold dark:border-[#2C2746] dark:bg-[#100D1E]"
            >
              <option value="all">{tr('anyGroupSize', lang)}</option>
              {GROUP_SIZE_OPTIONS.map((g) => (
                <option key={g.id} value={g.id}>
                  {formatGroupSize(g.id, lang)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setBeginnerOnly((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                beginnerOnly
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-[#E5E2F0] bg-white text-slate-600 dark:border-[#2C2746] dark:bg-[#1E1A33] dark:text-slate-300'
              }`}
            >
              {tr('beginnerOnlyBtn', lang)}
            </button>

            <button
              type="button"
              onClick={() => setOpenSpotsOnly((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                openSpotsOnly
                  ? 'border-[#2563EB] bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                  : 'border-[#E5E2F0] bg-white text-slate-600 dark:border-[#2C2746] dark:bg-[#1E1A33] dark:text-slate-300'
              }`}
            >
              {tr('spotsAvailableBtn', lang)}
            </button>

            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">{tr('sortLabel', lang)}</span>
              <select
                aria-label="Sort activities"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'recommended' | 'soonest' | 'popular')
                }
                className="rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3 py-1.5 text-xs font-semibold dark:border-[#2C2746] dark:bg-[#100D1E]"
              >
                <option value="recommended">{tr('sortRecommended', lang)}</option>
                <option value="soonest">{tr('sortSoonest', lang)}</option>
                <option value="popular">{tr('sortPopular', lang)}</option>
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {error}{' '}
            <button
              type="button"
              onClick={() => void reload()}
              className="font-bold underline"
            >
              {tr('retry', lang)}
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <ActivityCardSkeleton />
            <ActivityCardSkeleton />
            <ActivityCardSkeleton />
            <ActivityCardSkeleton />
          </div>
        ) : filteredRanked.length === 0 ? (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title={tr('noActivitiesMatch', lang)}
            description={tr('noActivitiesMatchDesc', lang)}
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="kb-primary-btn rounded-xl px-4 py-2 text-sm font-bold"
              >
                {tr('resetFilters', lang)}
              </button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredRanked.map((item) => (
              <ActivityCard
                key={item.activity.id}
                activity={item.activity}
                joined={joinedIds.has(item.activity.id)}
                isHost={item.activity.host_id === user?.id}
                matchScore={sortBy === 'recommended' ? item.score : undefined}
                matchReasons={sortBy === 'recommended' ? item.reasons : []}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
