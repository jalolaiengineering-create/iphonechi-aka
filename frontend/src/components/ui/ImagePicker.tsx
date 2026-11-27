'use client';

import { useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { CameraIcon } from '@/components/ui/Icons';
import { cn } from '@/lib/utils';

type ImagePickerProps = {
  preview: string | null;
  uploading: boolean;
  onPick: (file: File) => void;
  onRemove?: () => void;
  aspect?: 'square' | 'story';
  label: string;
};

/** Galereya yoki kameradan rasm tanlash maydoni. */
export function ImagePicker({ preview, uploading, onPick, onRemove, aspect = 'square', label }: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const choose = () => inputRef.current?.click();

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={choose}
        aria-label={label}
        disabled={uploading}
        className={cn(
          'media-bg relative overflow-hidden rounded-[22px] border border-dashed border-hint/40',
          aspect === 'square' ? 'aspect-square w-full max-w-[220px]' : 'aspect-[9/16] w-[150px]'
        )}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt=""
            className={cn('h-full w-full', aspect === 'square' ? 'object-contain p-2' : 'object-cover')}
          />
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-2 px-3 text-hint">
            <CameraIcon size={34} strokeWidth={1.5} />
            <span className="text-[13px] font-medium">Rasm tanlash</span>
          </span>
        )}
        {uploading && (
          <span className="absolute inset-0 grid place-items-center bg-black/35">
            <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-white border-t-transparent" />
          </span>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onPick(file);
        }}
      />
      {preview && !uploading && (
        <div className="flex gap-2">
          <Button size="sm" variant="glass" onClick={choose}>
            Almashtirish
          </Button>
          {onRemove && (
            <Button size="sm" variant="danger" onClick={onRemove}>
              Olib tashlash
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
