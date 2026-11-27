'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { PlusIcon, TrashIcon } from '@/components/ui/Icons';
import { useTelegram } from '@/hooks/useTelegram';
import { adminApi, resolveImage } from '@/lib/api';
import { useAdminStore } from '@/store/adminStore';
import { useShopStore } from '@/store/shopStore';
import { useUiStore } from '@/store/uiStore';
import type { Story } from '@/types/shop';

export function AdminStories() {
  const stories = useAdminStore((s) => s.stories);
  const status = useAdminStore((s) => s.storiesStatus);
  const loadStories = useAdminStore((s) => s.loadStories);
  const removeStory = useAdminStore((s) => s.removeStory);
  const refreshShopStories = useShopStore((s) => s.refreshStories);
  const openEditor = useUiStore((s) => s.openEditor);
  const { haptic, showAlert, showConfirm } = useTelegram();

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  const remove = async (story: Story) => {
    const ok = await showConfirm(`«${story.title}» storisi o'chirilsinmi?`);
    if (!ok) return;
    try {
      await adminApi.deleteStory(story.id);
      removeStory(story.id);
      refreshShopStories();
      haptic.notify('success');
    } catch (err) {
      showAlert(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    }
  };

  return (
    <div className="px-4">
      <Button size="lg" fullWidth onClick={() => openEditor({ kind: 'story' })}>
        <PlusIcon size={20} strokeWidth={2.2} /> Yangi storis
      </Button>
      <p className="px-1 pb-3 pt-3 text-[13px] leading-snug text-hint">
        Storislar bosh sahifaning yuqorisida doira shaklida ko&apos;rinadi: yangi kelgan modellar, do&apos;kon
        surati, mijoz sharhlari.
      </p>

      {status === 'loading' && stories.length === 0 ? (
        <div className="grid grid-cols-3 gap-2.5">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="skeleton aspect-[9/16] rounded-2xl" />
          ))}
        </div>
      ) : stories.length === 0 ? (
        <GlassCard className="py-8 text-center text-[15px] text-hint">Hali storis yo&apos;q</GlassCard>
      ) : (
        <div className="grid grid-cols-3 gap-2.5">
          {stories.map((story) => {
            const image = resolveImage(story.image);
            return (
              <div key={story.id} className="glass relative aspect-[9/16] overflow-hidden rounded-2xl">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <div className="h-full w-full bg-[linear-gradient(160deg,var(--app-accent),#7c3aed_55%,#db2777)]" />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-2 pt-8">
                  <p className="line-clamp-2 text-[12.5px] font-semibold leading-tight text-white">{story.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(story)}
                  aria-label={`«${story.title}» storisini o'chirish`}
                  className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-full bg-black/45 text-white backdrop-blur"
                >
                  <TrashIcon size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
