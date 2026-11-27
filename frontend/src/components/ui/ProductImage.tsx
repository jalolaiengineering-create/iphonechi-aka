'use client';

import { useState } from 'react';
import { PhoneIcon } from '@/components/ui/Icons';
import { resolveImage } from '@/lib/api';
import { cn } from '@/lib/utils';

type ProductImageProps = {
  src: string | null;
  alt: string;
  className?: string;
  iconSize?: number;
};

/** Mahsulot rasmi; rasm bo'lmasa yoki yuklanmasa chiroyli zaxira ko'rinish. */
export function ProductImage({ src, alt, className, iconSize = 44 }: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const url = resolveImage(src);

  if (!url || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'grid h-full w-full place-items-center bg-[radial-gradient(circle_at_30%_20%,color-mix(in_srgb,var(--app-accent)_28%,transparent),transparent_60%),radial-gradient(circle_at_80%_90%,color-mix(in_srgb,#a855f7_24%,transparent),transparent_55%)]',
          className
        )}
      >
        <PhoneIcon size={iconSize} className="text-hint/70" strokeWidth={1.4} />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('h-full w-full object-contain', className)}
    />
  );
}
