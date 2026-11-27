'use client';

import { motion } from 'framer-motion';
import { useId } from 'react';
import { cn } from '@/lib/utils';

type Option<T extends string> = { value: T; label: React.ReactNode; icon?: React.ReactNode };

type SegmentedControlProps<T extends string> = {
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  label: string;
};

export function SegmentedControl<T extends string>({ value, options, onChange, label }: SegmentedControlProps<T>) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className="glass-field flex rounded-2xl p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-[14px] font-semibold transition-colors',
              active ? 'text-fg' : 'text-hint'
            )}
          >
            {active && (
              <motion.span
                layoutId={`segment-${id}`}
                className="glass-strong absolute inset-0 rounded-xl"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">
              {option.icon}
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
