'use client';

import { AdminOrders } from '@/components/features/admin/AdminOrders';
import { AdminProducts } from '@/components/features/admin/AdminProducts';
import { AdminStories } from '@/components/features/admin/AdminStories';
import { CloseIcon } from '@/components/ui/Icons';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useTelegram } from '@/hooks/useTelegram';
import { useAdminStore } from '@/store/adminStore';
import { useShopStore } from '@/store/shopStore';
import { useUiStore, type AdminSection } from '@/store/uiStore';

/** Mini App ichidagi admin panel: buyurtmalar, mahsulotlar, storislar. */
export function AdminPanel() {
  const section = useUiStore((s) => s.adminSection);
  const setSection = useUiStore((s) => s.setAdminSection);
  const closeAdmin = useUiStore((s) => s.closeAdmin);
  const newCount = useAdminStore((s) => s.counts?.new ?? 0);
  const shopName = useShopStore((s) => s.config?.shopName) ?? 'IPHONECHI AKA';
  const { haptic } = useTelegram();

  return (
    <div className="pb-[calc(var(--safe-bottom)+28px)]">
      <div className="flex items-end justify-between gap-3 px-4 pt-[calc(var(--safe-top)+16px)]">
        <div className="min-w-0">
          <p className="text-[13px] font-medium uppercase tracking-[0.08em] text-hint">{shopName}</p>
          <h1 className="text-[30px] font-bold leading-tight tracking-tight">Admin panel</h1>
        </div>
        <button
          type="button"
          onClick={closeAdmin}
          aria-label="Admin paneldan chiqish"
          className="glass mb-1 grid h-10 w-10 shrink-0 place-items-center rounded-full text-hint"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      <div className="sticky top-0 z-20 bg-bg/70 px-4 pb-3 pt-3 backdrop-blur-xl">
        <SegmentedControl<AdminSection>
          label="Admin bo'limlari"
          value={section}
          onChange={(value) => {
            haptic.selection();
            setSection(value);
          }}
          options={[
            {
              value: 'orders',
              label: (
                <span className="flex items-center gap-1.5">
                  Buyurtmalar
                  {newCount > 0 && (
                    <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[11px] font-bold text-white">
                      {newCount}
                    </span>
                  )}
                </span>
              ),
            },
            { value: 'products', label: 'Mahsulotlar' },
            { value: 'stories', label: 'Storislar' },
          ]}
        />
      </div>

      {section === 'orders' && <AdminOrders />}
      {section === 'products' && <AdminProducts />}
      {section === 'stories' && <AdminStories />}
    </div>
  );
}
