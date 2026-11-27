'use client';

import { resolveImage } from '@/lib/api';
import { useShopStore } from '@/store/shopStore';
import { useUiStore } from '@/store/uiStore';

/** Instagram uslubidagi doira storislar (admin bot orqali /story bilan qo'shadi). */
export function StoriesBar() {
  const stories = useShopStore((s) => s.stories);
  const openStory = useUiStore((s) => s.openStory);

  if (!stories.length) return null;

  return (
    <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 py-2" aria-label="Storislar">
      {stories.map((story, index) => {
        const image = resolveImage(story.image);
        return (
          <button
            key={story.id}
            type="button"
            onClick={() => openStory(index)}
            className="flex w-[72px] shrink-0 flex-col items-center gap-1.5"
          >
            <span className="rounded-full bg-[conic-gradient(from_200deg,var(--app-accent),#a855f7,#ec4899,#f59e0b,var(--app-accent))] p-[2.5px]">
              <span className="block rounded-full bg-bg p-[2.5px]">
                <span className="glass grid h-[60px] w-[60px] place-items-center overflow-hidden rounded-full">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <span className="text-[22px] font-bold text-accent">{story.title.charAt(0)}</span>
                  )}
                </span>
              </span>
            </span>
            <span className="line-clamp-1 w-full text-center text-[11.5px] font-medium">{story.title}</span>
          </button>
        );
      })}
    </div>
  );
}
