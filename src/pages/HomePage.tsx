import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Flame,
  Plus,
  Sparkles,
} from 'lucide-react';
import { ActivityCard } from '../components/activities/ActivityCard';
import { CategoryPhotoGrid } from '../components/activities/CategoryPhotoGrid';
import { AppShell } from '../components/layout/AppShell';
import { EmptyState } from '../components/ui/EmptyState';
import { ActivityCardSkeleton } from '../components/ui/LoadingSkeleton';
import { SportsPlayground } from '../components/visual/SportsPlayground';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useActivities } from '../hooks/useActivities';
import { rankActivities } from '../lib/recommendation';
import type { ActivityCategory } from '../types/kbyou';
import { tr } from '../utils/i18n';

export function HomePage() {
  const { user, profile, comfortPrefs } = useAuth();
  const { lang } = useTheme();
  const { activities, joinedIds, loading } = useActivities();

  const [selectedCategory, setSelectedCategory] = useState<ActivityCategory | 'all'>('all');

  const upcomingPublished = useMemo(() => {
    const nowMs = Date.now();
    return activities.filter(
      (a) =>
        a.status === 'published' &&
        new Date(a.starts_at).getTime() > nowMs &&
        (selectedCategory === 'all' || a.category === selectedCategory)
    );
  }, [activities, selectedCategory]);

  const ranked = useMemo(
    () => rankActivities(upcomingPublished, comfortPrefs, lang),
    [upcomingPublished, comfortPrefs, lang]
  );

  const featured = useMemo(
    () => upcomingPublished.filter((a) => a.is_featured).slice(0, 4),
    [upcomingPublished]
  );

  const trending = useMemo(
    () =>
      [...upcomingPublished]
        .sort((a, b) => b.joined_count - a.joined_count)
        .slice(0, 4),
    [upcomingPublished]
  );

  const upcomingSoon = useMemo(
    () =>
      [...upcomingPublished]
        .sort(
          (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
        )
        .slice(0, 8),
    [upcomingPublished]
  );

  return (
    <AppShell>
      <div className="space-y-10">
        {/* BLIND-SHOT PLAYGROUND HERO (matches sonnyboiz/KBYOU reference) */}
        <section className="relative overflow-hidden rounded-[28px] border border-slate-900/8 bg-gradient-to-b from-white via-[#F7FAFF] to-[#E0F2FE]/80 shadow-md dark:border-slate-800 dark:from-[#151E32] dark:via-[#11192B] dark:to-[#0F172A]">
          <div className="relative flex flex-col md:min-h-[450px] md:justify-center">
            {/* INTERACTIVE CANVAS BEHIND COPY ON DESKTOP, STACKED BELOW ON MOBILE */}
            <div className="order-2 h-[250px] w-full md:order-none md:absolute md:inset-0 md:z-0 md:h-auto">
              <SportsPlayground blindHero />
            </div>

            {/* CENTERED HERO COPY */}
            <div className="order-1 pointer-events-none relative z-10 mx-auto flex max-w-md flex-col items-center px-5 pt-7 pb-2 text-center md:order-none md:my-auto md:bg-gradient-to-r md:from-transparent md:via-[#F8FBFF]/92 md:to-transparent md:py-16 dark:md:via-[#11192B]/90">
              <span className="kb-eyebrow">
                {lang === 'th'
                  ? '❄️ กิจกรรมมหาลัย & จับคู่บัดดี้'
                  : '❄️ Campus social & hangouts'}
              </span>

              <h1 className="font-display mt-3 text-[34px] leading-[1.06] font-extrabold tracking-[-0.045em] text-[#0F172A] sm:text-[46px] dark:text-white">
                {profile?.display_name ? (
                  <>
                    {lang === 'th' ? 'ยินดีต้อนรับ, ' : 'Welcome back, '}
                    <span className="block">{profile.display_name}</span>
                  </>
                ) : lang === 'th' ? (
                  <>
                    มากกว่าแค่
                    <br />
                    เพื่อนร่วมชั้น<span className="text-[#FF5A45]">.</span>
                  </>
                ) : (
                  <>
                    More than
                    <br />
                    classmates<span className="text-[#FF5A45]">.</span>
                  </>
                )}
              </h1>

              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#5B6475] sm:text-[15px] dark:text-slate-300">
                {lang === 'th'
                  ? 'ค้นพบกิจกรรมใน ม.เกษมบัณฑิต ที่ตรงกับความสบายใจของคุณ จับคู่บัดดี้ที่มีภาษาตรงกัน และแชทหลังลงทะเบียน'
                  : 'Discover Kasem Bundit University activities, match with a compatible buddy, and share real campus memories.'}
              </p>

              <div className="pointer-events-auto mt-5 flex flex-wrap justify-center gap-2.5">
                <Link
                  to="/activities/new"
                  className="kb-primary-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
                >
                  <Plus className="h-4 w-4" />
                  <span>{tr('hostActivity', lang)}</span>
                </Link>
                <Link
                  to="/explore"
                  className="kb-dark-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold dark:bg-slate-100 dark:text-[#0F172A] dark:hover:bg-white"
                >
                  <Compass className="h-4 w-4" />
                  <span>{tr('exploreAll', lang)}</span>
                </Link>
              </div>
            </div>

            <div className="order-3 pointer-events-none relative z-10 pb-2.5 text-center text-[11px] font-medium text-[#5B6475] md:order-none md:absolute md:right-0 md:bottom-2 md:left-0 md:pb-0 dark:text-slate-400">
              {lang === 'th'
                ? '✦ ลากและโยนอุปกรณ์กีฬาไปที่ห่วงฝั่งซ้ายเพื่อลองทำคะแนน!'
                : '✦ Drag and flick sports items toward the hoop · Try a blind shot!'}
            </div>
          </div>
        </section>

        {/* AIRBNB-STYLE PHOTO CATEGORIES */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em]">
                {lang === 'th' ? 'เลือกบรรยากาศที่คุณชอบ' : 'Pick your vibe'}
              </h2>
            </div>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="rounded-full bg-[#F1F5F9] px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                {tr('showAllActivities', lang)}
              </button>
            )}
          </div>
          <CategoryPhotoGrid
            selected={selectedCategory}
            onSelect={setSelectedCategory}
          />
        </section>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <ActivityCardSkeleton />
            <ActivityCardSkeleton />
            <ActivityCardSkeleton />
            <ActivityCardSkeleton />
          </div>
        ) : upcomingPublished.length === 0 ? (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title={
              lang === 'th'
                ? 'ยังไม่มีกิจกรรมในหมวดหมู่นี้'
                : 'No upcoming activities in this category yet'
            }
            description={
              lang === 'th'
                ? 'ลองล้างตัวกรองหมวดหมู่ หรือสร้างกิจกรรมแรกในหมวดหมู่นี้เลย!'
                : 'Try clearing the category filter or host the very first campus meetup!'
            }
            action={
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="kb-primary-btn rounded-xl px-4 py-2 text-sm font-bold"
              >
                {tr('showAllActivities', lang)}
              </button>
            }
          />
        ) : (
          <>
            {/* RECOMMENDED FOR YOU */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em]">
                    {tr('recommendedTitle', lang)}
                  </h2>
                  <p className="text-xs text-[#5B6475] dark:text-slate-400">
                    {tr('recommendedSubtitle', lang)}
                  </p>
                </div>
                <Link
                  to="/explore"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F1F5F9] px-3.5 py-1.5 text-xs font-bold text-[#0F172A] hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                >
                  {tr('seeAll', lang)} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {ranked.slice(0, 4).map((item) => (
                  <ActivityCard
                    key={item.activity.id}
                    activity={item.activity}
                    joined={joinedIds.has(item.activity.id)}
                    isHost={item.activity.host_id === user?.id}
                    matchScore={item.score}
                    matchReasons={item.reasons}
                  />
                ))}
              </div>
            </section>

            {/* FEATURED HIGHLIGHTS */}
            {featured.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#FF5A45]" />
                  <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em]">
                    {tr('featuredTitle', lang)}
                  </h2>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {featured.map((act) => (
                    <ActivityCard
                      key={act.id}
                      activity={act}
                      joined={joinedIds.has(act.id)}
                      isHost={act.host_id === user?.id}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* TRENDING */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-[#FF5A45]" />
                <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em]">
                  {tr('trendingTitle', lang)}
                </h2>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {trending.map((act) => (
                  <ActivityCard
                    key={act.id}
                    activity={act}
                    joined={joinedIds.has(act.id)}
                    isHost={act.host_id === user?.id}
                  />
                ))}
              </div>
            </section>

            {/* UPCOMING */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em]">
                  {tr('upcomingTitle', lang)}
                </h2>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-3.5 py-1.5 text-xs font-bold text-[#0F172A] hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                >
                  {tr('browseSchedule', lang)} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {upcomingSoon.map((act) => (
                  <ActivityCard
                    key={act.id}
                    activity={act}
                    joined={joinedIds.has(act.id)}
                    isHost={act.host_id === user?.id}
                  />
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
