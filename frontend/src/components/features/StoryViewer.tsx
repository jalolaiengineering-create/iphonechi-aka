'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect } from 'react';
import { CloseIcon } from '@/components/ui/Icons';
import { resolveImage } from '@/lib/api';
import { useShopStore } from '@/store/shopStore';
import { useUiStore } from '@/store/uiStore';

const STORY_DURATION = 5000;

export function StoryViewer() {
  const stories = useShopStore((s) => s.stories);
  const index = useUiStore((s) => s.storyIndex);
  const openStory = useUiStore((s) => s.openStory);
  const closeStory = useUiStore((s) => s.closeStory);
  const story = index !== null ? stories[index] : undefined;

  const next = useCallback(() => {
    if (index === null) return;
    if (index < stories.length - 1) openStory(index + 1);
    else closeStory();
  }, [index, stories.length, openStory, closeStory]);

  const prev = useCallback(() => {
    if (index !== null && index > 0) openStory(index - 1);
  }, [index, openStory]);

  useEffect(() => {
    if (index === null) return;
    const timer = window.setTimeout(next, STORY_DURATION);
    return () => window.clearTimeout(timer);
  }, [index, next]);

  const image = story ? resolveImage(story.image) : null;

  return (
    <AnimatePresence>
      {story && index !== null && (
        <motion.div
          className="fixed inset-0 z-50 mx-auto max-w-[480px] overflow-hidden bg-black text-white"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label={story.title}
        >
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={story.title} className="absolute inset-0 h-full w-full object-contain" />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-[linear-gradient(160deg,var(--app-accent),#7c3aed_55%,#db2777)] px-8">
              <p className="text-balance text-center text-[34px] font-bold leading-tight">{story.title}</p>
            </div>
          )}

          <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/55 to-transparent px-3 pb-10 pt-[calc(var(--safe-top)+10px)]">
            <div className="flex gap-1">
              {stories.map((s, i) => (
                <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                  <motion.span
                    key={`${s.id}-${index}`}
                    className="block h-full bg-white"
                    initial={{ width: i < index ? '100%' : '0%' }}
                    animate={{ width: i <= index ? '100%' : '0%' }}
                    transition={i === index ? { duration: STORY_DURATION / 1000, ease: 'linear' } : { duration: 0 }}
                  />
                </span>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <p className="text-[15px] font-semibold">{story.title}</p>
              <button
                type="button"
                onClick={closeStory}
                aria-label="Yopish"
                className="grid h-9 w-9 place-items-center rounded-full bg-white/15 backdrop-blur"
              >
                <CloseIcon size={18} />
              </button>
            </div>
          </div>

          <button type="button" aria-label="Oldingi" className="absolute bottom-0 left-0 top-24 w-1/3" onClick={prev} />
          <button type="button" aria-label="Keyingi" className="absolute bottom-0 right-0 top-24 w-2/3" onClick={next} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
