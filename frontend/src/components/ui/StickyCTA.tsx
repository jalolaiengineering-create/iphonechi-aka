'use client';

import { useMainButton } from '@/hooks/useTelegram';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

type StickyCTAProps = {
  text: string;
  onClick: () => void;
  active: boolean;
  loading?: boolean;
  disabled?: boolean;
  shine?: boolean;
  className?: string;
};

/**
 * Asosiy harakat tugmasi: Telegram ichida pastki MainButton,
 * oddiy brauzerda esa ekran pastiga yopishgan HTML tugma.
 */
export function StickyCTA({ text, onClick, active, loading, disabled, shine, className }: StickyCTAProps) {
  const native = useMainButton({ text, onClick, active, loading, disabled, shine });
  if (native || !active) return null;
  return (
    <div className={cn('pointer-events-none', className)}>
      <Button
        size="lg"
        fullWidth
        loading={loading}
        disabled={disabled}
        onClick={onClick}
        className="pointer-events-auto whitespace-nowrap px-4 text-[15px]"
      >
        {text}
      </Button>
    </div>
  );
}
