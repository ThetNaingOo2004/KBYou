import { ACTIVITY_CATEGORIES, type ActivityCategory } from '../../types/kbyou';
import { useTheme } from '../../contexts/ThemeContext';

interface CategoryFilterBarProps {
  selected: ActivityCategory | 'all';
  onSelect: (category: ActivityCategory | 'all') => void;
}

export function CategoryFilterBar({ selected, onSelect }: CategoryFilterBarProps) {
  const { lang } = useTheme();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => onSelect('all')}
        className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
          selected === 'all'
            ? 'border-[#0F172A] bg-[#0F172A] text-white shadow-xs dark:border-white dark:bg-white dark:text-[#0F172A]'
            : 'border-slate-900/10 bg-white text-[#5B6475] hover:border-[#FF5A45]/40 hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
        }`}
      >
        {lang === 'th' ? 'ทั้งหมด' : 'All Categories'}
      </button>

      {ACTIVITY_CATEGORIES.map((cat) => {
        const active = selected === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat.id)}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
              active
                ? 'border-[#FF5A45] bg-[#FF5A45] text-white shadow-xs'
                : 'border-slate-900/10 bg-white text-[#5B6475] hover:border-[#FF5A45]/40 hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {lang === 'th' ? cat.labelTh : cat.labelEn}
          </button>
        );
      })}
    </div>
  );
}
