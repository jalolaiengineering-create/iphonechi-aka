'use client';

import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { useEffect } from 'react';
import { CloseIcon } from '@/components/ui/Icons';

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

/** Pastdan qalqib chiquvchi oyna. Tutqichdan pastga tortib yopiladi. */
export function BottomSheet({ open, onClose, label, children, footer }: BottomSheetProps) {
  const dragControls = useDragControls();

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={label}>
          <motion.div
            className="absolute inset-0 bg-black/45"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="glass-strong absolute inset-x-0 bottom-0 mx-auto flex max-h-[92%] max-w-[480px] flex-col overflow-hidden rounded-t-[30px] border-b-0"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 34, stiffness: 340 }}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 700) onClose();
            }}
          >
            <div
              className="relative flex shrink-0 touch-none justify-center pb-2 pt-2.5"
              onPointerDown={(e) => dragControls.start(e)}
            >
              <span className="h-[5px] w-10 rounded-full bg-hint/40" />
              <button
                type="button"
                onClick={onClose}
                aria-label="Yopish"
                className="glass absolute right-3 top-2.5 grid h-8 w-8 place-items-center rounded-full text-hint"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
            {footer && <div className="shrink-0 px-4 pb-[calc(var(--safe-bottom)+14px)] pt-2">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
