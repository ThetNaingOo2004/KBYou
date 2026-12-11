import {
  BookOpen,
  Compass,
  Dumbbell,
  Gamepad2,
  Globe,
  Landmark,
  Music,
  Users,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { ACTIVITY_CATEGORIES, type ActivityCategory } from '../../types/kbyou';

interface CategoryPhotoGridProps {
  selected: ActivityCategory | 'all';
  onSelect: (category: ActivityCategory | 'all') => void;
}

const CATEGORY_ICONS: Record<ActivityCategory, typeof Dumbbell> = {
  sports_fitness: Dumbbell,
  gaming: Gamepad2,
  social: Users,
  music: Music,
  language_exchange: Globe,
  education_workshops: BookOpen,
  cultural: Landmark,
  other: Compass,
};

/** Airbnb/Eventbrite-style photo category tiles matching KBYOU reference design. */
export function CategoryPhotoGrid({ selected, onSelect }: CategoryPhotoGridProps) {
  const { lang } = useTheme();

  return (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
      {ACTIVITY_CATEGORIES.map((cat, idx) => {
        const Icon = CATEGORY_ICONS[cat.id];
        const active = selected === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            style={{ animationDelay: `${Math.min(idx, 7) * 45}ms` }}
            onClick={() => onSelect(active ? 'all' : cat.id)}
            className={`kb-reveal group relative flex min-h-[116px] flex-col justify-between overflow-hidden rounded-[18px] border p-3.5 text-left text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
              active
                ? 'border-[#FF5A45] ring-3 ring-[#FF5A45]/35'
                : 'border-slate-900/10 dark:border-slate-700/60'
            }`}
          >
            <img
              src={cat.coverFallback}
              alt={lang === 'th' ? cat.labelTh : cat.labelEn}
              className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.07]"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-900/20 via-slate-900/35 to-slate-900/80" />

            <span className="relative z-10 inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-white/22 backdrop-blur-md">
              <Icon className="h-4 w-4 text-white" />
            </span>

            <div className="relative z-10 flex items-center justify-between gap-2">
              <strong className="font-display text-sm leading-tight font-bold tracking-tight text-white">
                {lang === 'th' ? cat.shortLabelTh : cat.labelEn}
              </strong>
              {active && (
                <span className="rounded-full bg-[#FF5A45] px-2 py-0.5 text-[10px] font-bold text-white">
                  ✓
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
