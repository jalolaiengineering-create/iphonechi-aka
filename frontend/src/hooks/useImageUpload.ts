'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTelegram } from '@/hooks/useTelegram';
import { adminApi } from '@/lib/api';
import { resizeImage } from '@/lib/image';

/** Admin panelida rasm tanlash: kichraytirish, yuklash va oldindan ko'rish. */
export function useImageUpload(folder: 'products' | 'stories') {
  const { showAlert } = useTelegram();
  const [preview, setPreview] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const objectUrl = useRef<string | null>(null);

  const releaseObjectUrl = () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  };

  useEffect(() => releaseObjectUrl, []);

  const reset = useCallback((initialPreview: string | null, initialRef: string | null) => {
    releaseObjectUrl();
    setPreview(initialPreview);
    setRef(initialRef);
    setUploading(false);
  }, []);

  const pick = useCallback(
    async (file: File) => {
      const previous = { preview, ref };
      releaseObjectUrl();
      const local = URL.createObjectURL(file);
      objectUrl.current = local;
      setPreview(local);
      setUploading(true);
      try {
        const blob = await resizeImage(file);
        const result = await adminApi.uploadImage(blob, folder);
        setRef(result.ref);
      } catch (err) {
        releaseObjectUrl();
        setPreview(previous.preview);
        setRef(previous.ref);
        showAlert(err instanceof Error ? err.message : "Rasmni yuklab bo'lmadi");
      } finally {
        setUploading(false);
      }
    },
    [folder, preview, ref, showAlert]
  );

  const clear = useCallback(() => {
    releaseObjectUrl();
    setPreview(null);
    setRef(null);
  }, []);

  return { preview, ref, uploading, pick, clear, reset };
}
