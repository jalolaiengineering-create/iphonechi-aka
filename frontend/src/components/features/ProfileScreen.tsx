'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { ShopInfoCard } from '@/components/features/ShopInfoCard';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { GlassCard, SectionTitle } from '@/components/ui/GlassCard';
import { BoxIcon, ChevronRightIcon, SlidersIcon } from '@/components/ui/Icons';
import { useTelegram } from '@/hooks/useTelegram';
import { api } from '@/lib/api';
import { ORDER_STATUS, cn, formatDate, formatPrice, orderStatusLabel } from '@/lib/utils';
import { useAdminStore } from '@/store/adminStore';
import { useShopStore } from '@/store/shopStore';
import { useUiStore } from '@/store/uiStore';
import type { Order } from '@/types/shop';

export function ProfileScreen() {
  const { user, isTelegram, firstName, fullName } = useTelegram();
  const config = useShopStore((s) => s.config);
  const setTab = useUiStore((s) => s.setTab);
  const openAdmin = useUiStore((s) => s.openAdmin);
  const isAdmin = useAdminStore((s) => s.isAdmin);
  const newOrders = useAdminStore((s) => s.counts?.new ?? 0);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isTelegram) return;
    let cancelled = false;
    api
      .getMyOrders()
      .then((list) => !cancelled && setOrders(list))
      .catch((err: Error) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [isTelegram]);

  return (
    <div className="pb-4">
      <h1 className="px-4 pt-[calc(var(--safe-top)+16px)] text-[30px] font-bold tracking-tight">Profil</h1>

      <div className="px-4 pt-3">
        <GlassCard className="flex items-center gap-4">
          <Avatar photoUrl={user?.photo_url} name={firstName} size={60} />
          <div className="min-w-0">
            <p className="truncate text-[19px] font-semibold">{fullName || firstName}</p>
            <p className="truncate text-[14px] text-hint">
              {user?.username ? `@${user.username}` : isTelegram ? 'Telegram foydalanuvchisi' : 'Telegram orqali kirilmagan'}
            </p>
          </div>
        </GlassCard>
      </div>

      {isAdmin && (
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={() => openAdmin()}
            className="glass sheen flex w-full items-center gap-3 rounded-[22px] p-4 text-left"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent text-accent-fg">
              <SlidersIcon size={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-semibold">Admin panel</span>
              <span className="block text-[13px] text-hint">Buyurtmalar, mahsulotlar va storislar</span>
            </span>
            {newOrders > 0 && (
              <span className="grid h-6 min-w-6 place-items-center rounded-full bg-danger px-1.5 text-[12px] font-bold text-white">
                {newOrders}
              </span>
            )}
            <ChevronRightIcon size={18} className="text-hint" />
          </button>
        </div>
      )}

      <section className="pt-6">
        <SectionTitle title="Buyurtmalarim" />
        <div className="flex flex-col gap-2.5 px-4">
          {!isTelegram ? (
            <GlassCard className="text-[14px] text-hint">
              Buyurtmalar tarixini ko&apos;rish uchun ilovani Telegram orqali oching.
            </GlassCard>
          ) : error ? (
            <GlassCard className="text-[14px] text-danger">{error}</GlassCard>
          ) : orders === null ? (
            Array.from({ length: 2 }, (_, i) => <div key={i} className="skeleton h-[76px] rounded-[22px]" />)
          ) : orders.length === 0 ? (
            <GlassCard className="flex flex-col items-center py-7 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent/12 text-accent">
                <BoxIcon size={24} />
              </span>
              <p className="mt-3 text-[16px] font-semibold">Hali buyurtma yo&apos;q</p>
              <p className="mt-1 text-[14px] text-hint">Birinchi buyurtmangizni katalogdan boshlang.</p>
              <Button size="sm" className="mt-4" onClick={() => setTab('catalog')}>
                Katalogga o&apos;tish
              </Button>
            </GlassCard>
          ) : (
            orders.map((order) => <OrderCard key={order.id} order={order} currency={config?.currency} />)
          )}
        </div>
      </section>

      <section className="pt-6">
        <ShopInfoCard className="px-4" />
      </section>
    </div>
  );
}

function OrderCard({ order, currency = "so'm" }: { order: Order; currency?: string }) {
  const [open, setOpen] = useState(false);
  const status = ORDER_STATUS[order.status];
  const itemCount = order.items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <GlassCard padded={false} className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 p-4 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[16px] font-semibold">#{order.id}</span>
            <span className={cn('rounded-full px-2.5 py-0.5 text-[12px] font-semibold', status.tone)}>
              {orderStatusLabel(order.status, order.deliveryType)}
            </span>
          </div>
          <p className="mt-1 text-[13px] text-hint">
            {formatDate(order.createdAt)} · {itemCount} ta mahsulot
          </p>
        </div>
        <span className="text-[15px] font-bold">{formatPrice(order.total, currency)}</span>
        <ChevronRightIcon size={18} className={cn('text-hint transition-transform', open && 'rotate-90')} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <ul className="space-y-1.5 border-t border-hint/15 px-4 py-3 text-[14px]">
              {order.items.map((item, i) => (
                <li key={`${item.productId}-${i}`} className="flex justify-between gap-3">
                  <span className="min-w-0">
                    {item.name} <span className="text-hint">× {item.qty}</span>
                  </span>
                  <span className="shrink-0">{formatPrice(item.price * item.qty, currency)}</span>
                </li>
              ))}
              {order.bump && (
                <li className="flex justify-between gap-3">
                  <span className="min-w-0">{order.bump.title}</span>
                  <span className="shrink-0">+{formatPrice(order.bump.price, currency)}</span>
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  );
}
