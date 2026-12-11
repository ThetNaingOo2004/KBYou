import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-slate-300 bg-white/85 px-6 py-12 text-center dark:border-slate-700 dark:bg-[#151E32]/75">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1EE] text-[#FF5A45] dark:bg-rose-950/60 dark:text-rose-300">
        {icon}
      </div>
      <h3 className="font-display text-base font-extrabold text-[#0F172A] dark:text-white">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-[#5B6475] dark:text-slate-400">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
