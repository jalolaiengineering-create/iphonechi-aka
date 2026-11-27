'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { MinusIcon, PlusIcon } from '@/components/ui/Icons';
import { MAX_QTY } from '@/store/cartStore';
import { cn } from '@/lib/utils';

type QuantityStepperProps = {
  qty: number;
  onIncrement: () => void;
  onDecrement: () => void;
  size?: 'sm' | 'md';
  className?: string;
};

export function QuantityStepper({ qty, onIncrement, onDecrement, size = 'md', className }: QuantityStepperProps) {
  const box = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  return (
    <div
      className={cn('glass-strong flex items-center rounded-full', className)}
      onClick={(e) => e.stopPropagation()}
    >
      <button type="button" aria-label="Kamaytirish" onClick={onDecrement} className={cn('grid place-items-center', box)}>
        <MinusIcon size={size === 'sm' ? 16 : 18} />
      </button>
      <span className="relative min-w-5 overflow-hidden text-center text-[15px] font-semibold tabular-nums">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={qty}
            className="block"
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 10, opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            {qty}
          </motion.span>
        </AnimatePresence>
      </span>
      <button
        type="button"
        aria-label="Ko'paytirish"
        onClick={onIncrement}
        disabled={qty >= MAX_QTY}
        className={cn('grid place-items-center disabled:opacity-35', box)}
      >
        <PlusIcon size={size === 'sm' ? 16 : 18} />
      </button>
    </div>
  );
}
