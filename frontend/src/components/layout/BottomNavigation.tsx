'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { BagIcon, GridIcon, HomeIcon, UserIcon } from '@/components/ui/Icons';
import { useCart } from '@/hooks/useCart';
import { useTelegram } from '@/hooks/useTelegram';
import { cn } from '@/lib/utils';
import { useUiStore, type Tab } from '@/store/uiStore';

const TABS: { id: Tab; label: string; Icon: typeof HomeIcon }[] = [
  { id: 'home', label: 'Bosh sahifa', Icon: HomeIcon },
  { id: 'catalog', label: 'Katalog', Icon: GridIcon },
  { id: 'cart', label: 'Savatcha', Icon: BagIcon },
  { id: 'profile', label: 'Profil', Icon: UserIcon },
];

export function BottomNavigation() {
  const tab = useUiStore((s) => s.tab);
  const setTab = useUiStore((s) => s.setTab);
  const { count } = useCart();
  const { haptic } = useTelegram();

  return (
    <nav
      aria-label="Asosiy menyu"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] px-4 pb-[calc(var(--safe-bottom)+10px)]"
    >
      <div className="glass-strong sheen flex h-[66px] items-center rounded-[26px] px-1.5">
        {TABS.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                if (active) return;
                haptic.selection();
                setTab(id);
              }}
              className="relative flex h-[56px] flex-1 flex-col items-center justify-center gap-[3px] rounded-[20px]"
            >
              {active && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-[20px] bg-accent/12"
                  transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                />
              )}
              <span className={cn('relative transition-colors', active ? 'text-accent' : 'text-hint')}>
                <Icon size={23} strokeWidth={active ? 2.1 : 1.8} />
                {id === 'cart' && (
                  <AnimatePresence>
                    {count > 0 && (
                      <motion.span
                        key={count}
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.5, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 600, damping: 22 }}
                        className="absolute -right-2.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[11px] font-bold leading-none text-white shadow-[0_0_0_2px_var(--app-bg)]"
                      >
                        {count > 99 ? '99+' : count}
                      </motion.span>
                    )}
                  </AnimatePresence>
                )}
              </span>
              <span
                className={cn(
                  'relative text-[10.5px] font-medium transition-colors',
                  active ? 'text-accent' : 'text-hint'
                )}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
