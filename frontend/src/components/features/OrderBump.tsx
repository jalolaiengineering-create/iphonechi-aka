'use client';

import { GlassCard } from '@/components/ui/GlassCard';
import { SparkleIcon } from '@/components/ui/Icons';
import { Switch } from '@/components/ui/Switch';
import { useCart } from '@/hooks/useCart';
import { formatPrice } from '@/lib/utils';
import { useShopStore } from '@/store/shopStore';

/** Qo'shimcha taklif: standart holatda o'chiq, mijoz o'zi yoqadi. */
export function OrderBump() {
  const offer = useShopStore((s) => s.config?.orderBump);
  const { orderBump, toggleBump, currency } = useCart();
  if (!offer) return null;

  return (
    <GlassCard className="flex items-center gap-3 border-dashed">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent/12 text-accent">
        <SparkleIcon size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-accent">Qo&apos;shimcha taklif</p>
        <p className="mt-0.5 text-[15px] font-semibold leading-snug">{offer.title}</p>
        {offer.description && <p className="mt-0.5 text-[13px] leading-snug text-hint">{offer.description}</p>}
        <p className="mt-1 text-[14px] font-semibold">Atigi +{formatPrice(offer.price, currency)}</p>
      </div>
      <Switch checked={orderBump} onChange={toggleBump} label={`${offer.title} qo'shish`} />
    </GlassCard>
  );
}
