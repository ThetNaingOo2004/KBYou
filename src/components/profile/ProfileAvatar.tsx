import { useState } from 'react';
import { getInitials } from '../../utils/format';

interface ProfileAvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<ProfileAvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-24 w-24 text-2xl',
};

export function ProfileAvatar({ name, avatarUrl, size = 'md' }: ProfileAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        onError={() => setImgFailed(true)}
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full border border-[#E5E2F0] bg-violet-50 object-cover dark:border-[#342E54] dark:bg-violet-950`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${SIZE_CLASSES[size]} flex shrink-0 items-center justify-center rounded-full bg-[#7C3AED] font-display font-bold text-white shadow-xs`}
    >
      {getInitials(name)}
    </div>
  );
}
