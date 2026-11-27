'use client';

import { Avatar } from '@/components/ui/Avatar';
import { SlidersIcon } from '@/components/ui/Icons';
import { useTelegram } from '@/hooks/useTelegram';
import { useAdminStore } from '@/store/adminStore';
import { useShopStore } from '@/store/shopStore';
import { useUiStore } from '@/store/uiStore';

export function Header() {
  const { user, firstName, haptic } = useTelegram();
  const shopName = useShopStore((s) => s.config?.shopName) ?? 'IPHONECHI AKA';
  const isAdmin = useAdminStore((s) => s.isAdmin);
  const newOrders = useAdminStore((s) => s.counts?.new ?? 0);
  const openAdmin = useUiStore((s) => s.openAdmin);

  return (
    <header className="flex items-center gap-3 px-4 pb-2 pt-[calc(var(--safe-top)+16px)]">
      <Avatar photoUrl={user?.photo_url} name={firstName} size={46} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium uppercase tracking-[0.08em] text-hint">{shopName}</p>
        <h1 className="truncate text-[23px] font-bold leading-tight tracking-tight">Salom, {firstName} 👋</h1>
      </div>
      {isAdmin && (
        <button
          type="button"
          onClick={() => {
            haptic.impact('light');
            openAdmin('orders');
          }}
          aria-label={newOrders ? `Admin panel, ${newOrders} ta yangi buyurtma` : 'Admin panel'}
          className="glass relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-accent"
        >
          <SlidersIcon size={21} />
          {newOrders > 0 && (
            <span className="absolute -right-1 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-bold text-white shadow-[0_0_0_2px_var(--app-bg)]">
              {newOrders}
            </span>
          )}
        </button>
      )}
    </header>
  );
}
