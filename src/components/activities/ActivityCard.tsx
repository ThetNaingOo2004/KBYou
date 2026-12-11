import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Globe,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import {
  CATEGORY_MAP,
  type ActivityCategory,
  type ActivityWithHost,
} from '../../types/kbyou';
import {
  formatActivityDate,
  formatGroupSize,
  formatLanguageCode,
  getCoverFallback,
} from '../../utils/format';
import {
  getLocalizedActivityDescription,
  getLocalizedActivityTitle,
  tr,
  translateFaculty,
} from '../../utils/i18n';
import { ProfileAvatar } from '../profile/ProfileAvatar';
import { VerifiedOrganizerBadge } from '../profile/RoleBadge';

interface ActivityCardProps {
  activity: ActivityWithHost;
  joined?: boolean;
  isHost?: boolean;
  matchScore?: number;
  matchReasons?: string[];
}

export function ActivityCard({
  activity,
  joined = false,
  isHost = false,
  matchScore,
  matchReasons = [],
}: ActivityCardProps) {
  const { lang } = useTheme();
  const fallbackCover = getCoverFallback(activity.category);
  const [imgSrc, setImgSrc] = useState(activity.cover_image_url || fallbackCover);

  useEffect(() => {
    setImgSrc(activity.cover_image_url || fallbackCover);
  }, [activity.cover_image_url, fallbackCover]);

  const cat = CATEGORY_MAP[activity.category as ActivityCategory] ?? CATEGORY_MAP.other;
  const spotsLeft = Math.max(0, activity.capacity - activity.joined_count);
  const isFull = spotsLeft === 0;
  const fillPct = Math.min(100, Math.round((activity.joined_count / activity.capacity) * 100));

  const title = getLocalizedActivityTitle(activity, lang);
  const caption = getLocalizedActivityDescription(activity, lang);

  return (
    <Link
      to={`/activities/${activity.id}`}
      className="kb-card kb-reveal group flex flex-col overflow-hidden"
    >
      {/* LUMA / AIRBNB EXPERIENCES MEDIA HEADER */}
      <div className="relative flex h-[192px] flex-col justify-between overflow-hidden bg-slate-900 p-3.5">
        <img
          src={imgSrc}
          alt={title}
          onError={() => {
            if (imgSrc !== fallbackCover) setImgSrc(fallbackCover);
          }}
          className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.06]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-900/15 via-slate-900/20 to-slate-900/75" />

        {/* TOP FROSTED GLASS BADGES */}
        <div className="relative z-10 flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#0F172A] shadow-xs backdrop-blur-md">
            {lang === 'th' ? cat.shortLabelTh : cat.shortLabel}
          </span>

          <div className="flex flex-col items-end gap-1.5">
            {typeof matchScore === 'number' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0F172A]/85 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                <Sparkles className="h-3 w-3 text-[#FF5A45]" />
                {matchScore}
                {tr('matchSuffix', lang)}
              </span>
            )}
            {joined ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                <CheckCircle2 className="h-3 w-3" />
                {tr('joinedBadge', lang)}
              </span>
            ) : isHost ? (
              <span className="inline-flex items-center rounded-full bg-[#6366F1]/95 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                {tr('hostingBadge', lang)}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#0F172A] backdrop-blur-md">
                {activity.status === 'cancelled'
                  ? tr('cancelledBadge', lang)
                  : isFull
                    ? tr('fullyBooked', lang)
                    : `${spotsLeft} ${tr('spotsLeftSuffix', lang)}`}
              </span>
            )}
          </div>
        </div>

        {/* BOTTOM OVERLAY TITLE */}
        <div className="relative z-10">
          <h3 className="font-display line-clamp-2 text-[19px] leading-snug font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.4)]">
            {title}
          </h3>
        </div>
      </div>

      {/* CLEAN BODY */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* PILL TAGS */}
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          {activity.beginner_friendly && (
            <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-semibold text-[#334155] dark:bg-slate-800 dark:text-slate-200">
              {tr('beginnerFriendly', lang)}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-semibold text-[#334155] dark:bg-slate-800 dark:text-slate-200">
            <Calendar className="h-3 w-3 text-[#6366F1]" />
            {formatActivityDate(activity.starts_at, lang)}
          </span>
          {activity.origin === 'verified_club' && <VerifiedOrganizerBadge compact />}
        </div>

        {caption && (
          <p className="line-clamp-2 text-[13px] leading-relaxed text-[#5B6475] dark:text-slate-400">
            {caption}
          </p>
        )}

        {matchReasons.length > 0 && (
          <p className="mt-1.5 line-clamp-1 text-xs font-semibold text-[#6366F1] dark:text-indigo-300">
            {matchReasons.join(' · ')}
          </p>
        )}

        <div className="mt-3 space-y-1.5 text-xs text-[#5B6475] dark:text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FF5A45]" />
            <span className="truncate font-medium">{activity.location}</span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Globe className="h-3.5 w-3.5 shrink-0 text-[#6366F1]" />
              {activity.languages.map((code) => formatLanguageCode(code, lang)).join(', ')}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-slate-500 dark:text-slate-400">
              <Users className="h-3.5 w-3.5" />
              {formatGroupSize(activity.group_size, lang)}
            </span>
          </div>
        </div>

        {/* FOOTER CAPACITY & HOST */}
        <div className="mt-4 border-t border-slate-900/8 pt-3 dark:border-slate-800">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0F172A] tabular-nums dark:text-slate-200">
              {activity.joined_count}/{activity.capacity} {tr('joinedCountSuffix', lang)}
            </span>
            <span
              className={`font-bold tabular-nums ${
                isFull
                  ? 'text-[#FF5A45]'
                  : spotsLeft <= 3
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {isFull ? tr('fullyBooked', lang) : `${spotsLeft} ${tr('spotsLeftSuffix', lang)}`}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9] dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all ${
                isFull ? 'bg-rose-500' : 'bg-[#FF5A45]'
              }`}
              style={{ width: `${fillPct}%` }}
            />
          </div>

          {activity.host && (
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <ProfileAvatar
                  name={activity.host.display_name}
                  avatarUrl={activity.host.avatar_url}
                  size="xs"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#0F172A] dark:text-slate-200">
                    {activity.host.display_name}
                  </div>
                  {activity.host.faculty && (
                    <div className="truncate text-[10px] text-[#5B6475] dark:text-slate-400">
                      {translateFaculty(activity.host.faculty, lang)}
                    </div>
                  )}
                </div>
              </div>
              {activity.club?.name && (
                <span className="truncate rounded-full bg-[#E0F2FE] px-2 py-0.5 text-[10px] font-bold text-sky-900 dark:bg-sky-950/60 dark:text-sky-200">
                  {activity.club.name}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
