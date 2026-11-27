'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type SwitchProps = {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
};

/** iOS uslubidagi yoqish/o'chirish tugmasi. */
export function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-[31px] w-[51px] shrink-0 rounded-full p-[2px] transition-colors duration-200',
        checked ? 'bg-success' : 'bg-hint/30'
      )}
    >
      <motion.span
        className="block h-[27px] w-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.15),0_1px_1px_rgba(0,0,0,0.16)]"
        animate={{ x: checked ? 20 : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
      />
    </button>
  );
}
