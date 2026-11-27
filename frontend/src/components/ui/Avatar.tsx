'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

type AvatarProps = {
  photoUrl?: string;
  name: string;
  size?: number;
  className?: string;
};

export function Avatar({ photoUrl, name, size = 44, className }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  return (
    <div
      className={cn(
        'glass relative grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold text-accent',
        className
      )}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {photoUrl && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <span aria-hidden="true">{initial}</span>
      )}
    </div>
  );
}
