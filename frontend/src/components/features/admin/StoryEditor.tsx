'use client';

import { useEffect, useState } from 'react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ImagePicker } from '@/components/ui/ImagePicker';
import { Field, Input } from '@/components/ui/Input';
import { StickyCTA } from '@/components/ui/StickyCTA';
import { useImageUpload } from '@/hooks/useImageUpload';
import { useTelegram } from '@/hooks/useTelegram';
import { adminApi } from '@/lib/api';
import { useAdminStore } from '@/store/adminStore';
import { useShopStore } from '@/store/shopStore';
import { useUiStore } from '@/store/uiStore';

/** Yangi storis qo'shish oynasi (admin). */
export function StoryEditor() {
  const editor = useUiStore((s) => s.editor);
  const closeEditor = useUiStore((s) => s.closeEditor);
  const addStory = useAdminStore((s) => s.addStory);
  const refreshShopStories = useShopStore((s) => s.refreshStories);
  const { isTelegram, haptic, showAlert } = useTelegram();
  const image = useImageUpload('stories');
  const { reset: resetImage } = image;

  const open = editor?.kind === 'story';
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setError(null);
    resetImage(null, null);
  }, [open, resetImage]);

  const save = async () => {
    if (saving || image.uploading) return;
    if (!image.ref) {
      haptic.notify('error');
      showAlert('Storis uchun rasm tanlang');
      return;
    }
    if (title.trim().length < 2) {
      haptic.notify('error');
      setError('Sarlavha kiriting (2–30 belgi)');
      return;
    }
    setSaving(true);
    try {
      const story = await adminApi.createStory({ title: title.trim(), image: image.ref });
      addStory(story);
      refreshShopStories();
      haptic.notify('success');
      closeEditor();
    } catch (err) {
      haptic.notify('error');
      showAlert(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setSaving(false);
    }
  };

  const cta = (
    <StickyCTA text="Storisni qo'shish" onClick={save} active={open} loading={saving} disabled={image.uploading} />
  );

  return (
    <>
      {isTelegram && cta}
      <BottomSheet open={open} onClose={closeEditor} label="Yangi storis" footer={isTelegram ? undefined : cta}>
        <div className="flex flex-col gap-4 px-4 pb-6">
          <h2 className="pr-10 text-[22px] font-bold tracking-tight">Yangi storis</h2>
          <ImagePicker
            label="Storis rasmi"
            aspect="story"
            preview={image.preview}
            uploading={image.uploading}
            onPick={image.pick}
            onRemove={image.clear}
          />
          <p className="-mt-1 text-center text-[12.5px] text-hint">Vertikal (9:16) rasm eng chiroyli ko&apos;rinadi</p>
          <Field label="Sarlavha" htmlFor="se-title" error={error ?? undefined} hint="Doira ostida ko'rinadi">
            <Input
              id="se-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="Yangi kelganlar"
              maxLength={30}
              invalid={Boolean(error)}
            />
          </Field>
        </div>
      </BottomSheet>
    </>
  );
}
