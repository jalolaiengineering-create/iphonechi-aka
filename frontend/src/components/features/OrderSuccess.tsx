'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { useShopStore } from '@/store/shopStore';
import { formatPrice } from '@/lib/utils';
import { useUiStore } from '@/store/uiStore';

export function OrderSuccess() {
  const order = useUiStore((s) => s.successOrder);
  const closeSuccess = useUiStore((s) => s.closeSuccess);
  const setTab = useUiStore((s) => s.setTab);
  const currency = useShopStore((s) => s.config?.currency) ?? "so'm";

  const goTo = (tab: 'profile' | 'home') => {
    closeSuccess();
    setTab(tab);
  };

  return (
    <AnimatePresence>
      {order && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-black/35 px-6 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-success-title"
        >
          <motion.div
            className="glass-strong sheen w-full max-w-[360px] rounded-[30px] p-6 text-center"
            initial={{ scale: 0.9, y: 24 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          >
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-success/15 text-success">
              <svg viewBox="0 0 52 52" className="h-11 w-11" aria-hidden="true">
                <motion.path
                  d="M14 27l8 8 16-17"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.2, duration: 0.45, ease: 'easeOut' }}
                />
              </svg>
            </div>
            <h2 id="order-success-title" className="mt-4 text-[22px] font-bold tracking-tight">
              Buyurtma #{order.id} qabul qilindi!
            </h2>
            <p className="mt-2 text-[15px] leading-snug text-hint">
              Menejerimiz tez orada siz bilan bog&apos;lanib, buyurtmani tasdiqlaydi. Holati haqida botda xabar beramiz.
            </p>
            <div className="glass mt-5 flex items-baseline justify-between rounded-2xl px-4 py-3">
              <span className="text-[14px] text-hint">Jami</span>
              <span className="text-[18px] font-bold">{formatPrice(order.total, currency)}</span>
            </div>
            <div className="mt-5 flex flex-col gap-1.5">
              <Button size="lg" fullWidth onClick={() => goTo('profile')}>
                Buyurtmalarim
              </Button>
              <Button variant="ghost" fullWidth onClick={() => goTo('home')}>
                Bosh sahifa
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
