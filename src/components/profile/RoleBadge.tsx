import { BadgeCheck, ShieldCheck, GraduationCap } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import type { MemberType } from '../../types/kbyou';
import { tr, translateMemberType } from '../../utils/i18n';

export function MemberTypeBadge({ memberType }: { memberType: MemberType | string }) {
  const { lang } = useTheme();
  const classesMap: Record<string, string> = {
    student: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
    teacher: 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
    staff: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        classesMap[memberType] ?? classesMap.student
      }`}
    >
      <GraduationCap className="h-3.5 w-3.5" />
      {translateMemberType(memberType, lang)}
    </span>
  );
}

export function VerifiedOrganizerBadge({ compact = false }: { compact?: boolean }) {
  const { lang } = useTheme();
  return (
    <span
      title={tr('verifiedOrganizer', lang)}
      className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800"
    >
      <BadgeCheck className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400" />
      {compact ? tr('verified', lang) : tr('verifiedOrganizer', lang)}
    </span>
  );
}

export function KbuEmailBadge() {
  const { lang } = useTheme();
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800">
      <ShieldCheck className="h-3.5 w-3.5" />
      {tr('kbuVerified', lang)}
    </span>
  );
}
