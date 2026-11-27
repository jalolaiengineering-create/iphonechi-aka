'use client';

import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'glass' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

type ButtonProps = Omit<HTMLMotionProps<'button'>, 'children'> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  children?: React.ReactNode;
};

const variants: Record<Variant, string> = {
  primary:
    'bg-accent text-accent-fg shadow-[0_10px_24px_-10px_var(--app-accent),inset_0_1px_0_rgba(255,255,255,0.35)] disabled:opacity-100 disabled:bg-[color-mix(in_srgb,var(--app-hint)_55%,var(--app-bg))] disabled:text-white disabled:shadow-none',
  glass: 'glass text-fg',
  ghost: 'text-accent',
  danger: 'bg-danger/12 text-danger',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[14px] rounded-full',
  md: 'h-11 px-5 text-[15px] rounded-2xl',
  lg: 'h-[52px] px-6 text-[16px] rounded-[18px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      type="button"
      whileTap={disabled || loading ? undefined : { scale: 0.97 }}
      disabled={disabled || loading}
      className={cn(
        'relative inline-flex select-none items-center justify-center gap-2 font-semibold tracking-tight transition-opacity',
        'disabled:opacity-50',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading ? (
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-label="Yuklanmoqda" />
      ) : (
        children
      )}
    </motion.button>
  );
}
