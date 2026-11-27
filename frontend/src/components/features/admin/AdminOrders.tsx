'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { CallIcon, ChatIcon, PinIcon, RefreshIcon, StoreIcon, TruckIcon, UserIcon } from '@/components/ui/Icons';
import { useTelegram } from '@/hooks/useTelegram';
import { ORDER_STATUS, cn, formatDate, formatPrice, orderStatusLabel } from '@/lib/utils';
import { useAdminStore } from '@/store/adminStore';
import { useShopStore } from '@/store/shopStore';
import type { AdminOrder, AdminOrderFilter, OrderStatus } from '@/types/shop';

const FILTERS: { id: AdminOrderFilter; label: string }[] = [
  { id: 'active', label: 'Faol' },
  { id: 'done', label: 'Yopilgan' },
  { id: 'all', label: 'Barchasi' },
];

const REFRESH_MS = 30_000;

export function AdminOrders() {
  const orders = useAdminStore((s) => s.orders);
  const status = useAdminStore((s) => s.ordersStatus);
  const error = useAdminStore((s) => s.ordersError);
  const filter = useAdminStore((s) => s.filter);
  const counts = useAdminStore((s) => s.counts);
  const loadOrders = useAdminStore((s) => s.loadOrders);
  const { haptic } = useTelegram();

  useEffect(() => {
    loadOrders(useAdminStore.getState().filter);
    const timer = window.setInterval(() => loadOrders(useAdminStore.getState().filter, true), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [loadOrders]);

  const activeCount = counts ? counts.new + counts.accepted + counts.shipping : null;

  return (
    <div className="px-4">
      <div className="flex items-center gap-2">
        <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
          {FILTERS.map((f) => {
            const active = f.id === filter;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  haptic.selection();
                  loadOrders(f.id);
                }}
                className={cn(
                  'h-9 shrink-0 rounded-full px-4 text-[14px] font-semibold transition-colors',
                  active ? 'bg-accent text-accent-fg' : 'glass text-fg'
                )}
              >
                {f.label}
                {f.id === 'active' && activeCount !== null && ` · ${activeCount}`}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label="Yangilash"
          onClick={() => {
            haptic.impact('light');
            loadOrders(filter);
          }}
          className="glass grid h-9 w-9 shrink-0 place-items-center rounded-full text-accent"
        >
          <RefreshIcon size={18} className={status === 'loading' ? 'animate-spin' : undefined} />
        </button>
      </div>

      <div className="flex flex-col gap-3 pt-3">
        {status === 'error' && <GlassCard className="text-[14px] text-danger">{error}</GlassCard>}
        {status === 'loading' && orders.length === 0 &&
          Array.from({ length: 2 }, (_, i) => <div key={i} className="skeleton h-[220px] rounded-[22px]" />)}
        {status === 'ready' && orders.length === 0 && (
          <GlassCard className="py-8 text-center text-[15px] text-hint">
            {filter === 'active' ? "Hozircha faol buyurtma yo'q" : "Buyurtmalar yo'q"}
          </GlassCard>
        )}
        {orders.map((order) => (
          <AdminOrderCard key={order.id} order={order} />
        ))}
      </div>
    </div>
  );
}

type Action = { status: OrderStatus; label: string; variant: 'primary' | 'glass' };

function actionsFor(order: AdminOrder): Action[] {
  const pickup = order.deliveryType === 'pickup';
  switch (order.status) {
    case 'new':
      return [{ status: 'accepted', label: 'Qabul qilish', variant: 'primary' }];
    case 'accepted':
      return [
        { status: 'shipping', label: pickup ? 'Tayyor' : "Yo'lga chiqdi", variant: 'primary' },
        { status: 'done', label: 'Yakunlandi', variant: 'glass' },
      ];
    case 'shipping':
      return [{ status: 'done', label: 'Yakunlandi', variant: 'primary' }];
    default:
      return [];
  }
}

function AdminOrderCard({ order }: { order: AdminOrder }) {
  const changeStatus = useAdminStore((s) => s.changeStatus);
  const currency = useShopStore((s) => s.config?.currency) ?? "so'm";
  const { haptic, showAlert, showConfirm, openTelegramLink } = useTelegram();
  const [busy, setBusy] = useState<OrderStatus | null>(null);

  const actions = actionsFor(order);
  const canCancel = order.status === 'new' || order.status === 'accepted' || order.status === 'shipping';
  const tone = ORDER_STATUS[order.status].tone;

  const update = async (status: OrderStatus) => {
    if (busy) return;
    if (status === 'cancelled') {
      const ok = await showConfirm(`#${order.id} buyurtma bekor qilinsinmi? Mijozga xabar boradi.`);
      if (!ok) return;
    }
    setBusy(status);
    try {
      await changeStatus(order.id, status);
      haptic.notify('success');
    } catch (err) {
      haptic.notify('error');
      showAlert(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setBusy(null);
    }
  };

  return (
    <GlassCard className={cn(order.status === 'new' && 'ring-2 ring-accent/50')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[18px] font-bold tracking-tight">#{order.id}</span>
            <span className={cn('rounded-full px-2.5 py-0.5 text-[12px] font-semibold', tone)}>
              {orderStatusLabel(order.status, order.deliveryType)}
            </span>
          </div>
          <p className="mt-0.5 text-[12.5px] text-hint">{formatDate(order.createdAt)}</p>
        </div>
        <p className="shrink-0 text-[17px] font-bold tracking-tight">{formatPrice(order.total, currency)}</p>
      </div>

      <div className="mt-3 space-y-2 text-[14.5px]">
        <InfoRow icon={<UserIcon size={17} />}>
          {order.customerName}
          {order.customer.username && <span className="text-hint"> · @{order.customer.username}</span>}
        </InfoRow>
        <InfoRow icon={<CallIcon size={17} />}>
          <a href={`tel:${order.phone}`} className="font-semibold text-accent">
            {order.phone}
          </a>
        </InfoRow>
        <InfoRow icon={order.deliveryType === 'pickup' ? <StoreIcon size={17} /> : <TruckIcon size={17} />}>
          {order.deliveryType === 'pickup' ? "Do'kondan olib ketadi" : 'Yetkazib berish'}
        </InfoRow>
        {order.address && <InfoRow icon={<PinIcon size={17} />}>{order.address}</InfoRow>}
        {order.comment && <InfoRow icon={<ChatIcon size={17} />}>{order.comment}</InfoRow>}
      </div>

      <ul className="media-bg mt-3 space-y-1.5 rounded-2xl p-3 text-[14px]">
        {order.items.map((item, i) => (
          <li key={`${item.productId}-${i}`} className="flex justify-between gap-3">
            <span className="min-w-0">
              {item.name} <span className="text-hint">× {item.qty}</span>
            </span>
            <span className="shrink-0 font-medium">{formatPrice(item.price * item.qty, currency)}</span>
          </li>
        ))}
        {order.bump && (
          <li className="flex justify-between gap-3">
            <span className="min-w-0">{order.bump.title}</span>
            <span className="shrink-0 font-medium">+{formatPrice(order.bump.price, currency)}</span>
          </li>
        )}
      </ul>

      {(actions.length > 0 || canCancel || order.customer.username) && (
        <div className="mt-3 flex flex-col gap-2">
          {actions.length > 0 && (
            <div className="flex gap-2">
              {actions.map((action) => (
                <Button
                  key={action.status}
                  variant={action.variant}
                  className="flex-1"
                  loading={busy === action.status}
                  disabled={busy !== null && busy !== action.status}
                  onClick={() => update(action.status)}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            {order.customer.username && (
              <Button
                size="sm"
                variant="glass"
                className="flex-1"
                onClick={() => openTelegramLink(`https://t.me/${order.customer.username}`)}
              >
                <ChatIcon size={16} /> Mijozga yozish
              </Button>
            )}
            {canCancel && (
              <Button
                size="sm"
                variant="danger"
                className="flex-1"
                loading={busy === 'cancelled'}
                disabled={busy !== null && busy !== 'cancelled'}
                onClick={() => update('cancelled')}
              >
                Bekor qilish
              </Button>
            )}
          </div>
        </div>
      )}
    </GlassCard>
  );
}

function InfoRow({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-[2px] shrink-0 text-hint">{icon}</span>
      <span className="min-w-0 break-words leading-snug">{children}</span>
    </div>
  );
}
