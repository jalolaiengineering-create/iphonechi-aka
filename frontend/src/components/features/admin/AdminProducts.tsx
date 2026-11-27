'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { CloseIcon, PlusIcon, SearchIcon } from '@/components/ui/Icons';
import { ProductImage } from '@/components/ui/ProductImage';
import { Switch } from '@/components/ui/Switch';
import { useTelegram } from '@/hooks/useTelegram';
import { adminApi } from '@/lib/api';
import { formatPrice } from '@/lib/utils';
import { useAdminStore } from '@/store/adminStore';
import { useShopStore } from '@/store/shopStore';
import { useUiStore } from '@/store/uiStore';
import type { AdminProduct } from '@/types/shop';

export function AdminProducts() {
  const products = useAdminStore((s) => s.products);
  const status = useAdminStore((s) => s.productsStatus);
  const loadProducts = useAdminStore((s) => s.loadProducts);
  const upsertProduct = useAdminStore((s) => s.upsertProduct);
  const openEditor = useUiStore((s) => s.openEditor);
  const refreshShop = useShopStore((s) => s.refreshProducts);
  const currency = useShopStore((s) => s.config?.currency) ?? "so'm";
  const { haptic, showAlert } = useTelegram();
  const [query, setQuery] = useState('');

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  }, [products, query]);

  const toggleStock = async (product: AdminProduct, inStock: boolean) => {
    haptic.impact('light');
    upsertProduct({ ...product, inStock });
    try {
      upsertProduct(await adminApi.updateProduct(product.id, { inStock }));
      refreshShop();
    } catch (err) {
      upsertProduct(product);
      showAlert(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    }
  };

  return (
    <div className="px-4">
      <Button size="lg" fullWidth onClick={() => openEditor({ kind: 'product', id: null })}>
        <PlusIcon size={20} strokeWidth={2.2} /> Yangi mahsulot
      </Button>

      {products.length > 5 && (
        <label className="glass-field mt-3 flex h-11 items-center gap-2 rounded-2xl px-3.5">
          <SearchIcon size={18} className="shrink-0 text-hint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Mahsulot qidirish"
            aria-label="Mahsulot qidirish"
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-hint/70 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" aria-label="Tozalash" onClick={() => setQuery('')} className="text-hint">
              <CloseIcon size={18} />
            </button>
          )}
        </label>
      )}

      <p className="px-1 pb-2 pt-4 text-[13px] text-hint">
        {products.length} ta mahsulot · o&apos;ngdagi tugma — sotuvda bor/yo&apos;q
      </p>

      {status === 'loading' && products.length === 0 ? (
        <div className="skeleton h-[220px] rounded-[22px]" />
      ) : filtered.length === 0 ? (
        <GlassCard className="py-8 text-center text-[15px] text-hint">
          {products.length ? 'Hech narsa topilmadi' : "Hali mahsulot yo'q. Birinchisini qo'shing!"}
        </GlassCard>
      ) : (
        <GlassCard padded={false} className="divide-y divide-hint/15 overflow-hidden">
          {filtered.map((product) => (
            <div key={product.id} className="flex items-center gap-3 px-3 py-2.5">
              <button
                type="button"
                onClick={() => openEditor({ kind: 'product', id: product.id })}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span className="media-bg h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                  <ProductImage src={product.image} alt="" className="p-1" iconSize={22} />
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-1 text-[15px] font-medium">{product.name}</span>
                  <span className="block text-[13px] text-hint">
                    {product.category} · {formatPrice(product.price, currency)}
                  </span>
                  {product.isDemo && (
                    <span className="mt-0.5 inline-block rounded-full bg-warning/15 px-2 text-[11px] font-semibold text-warning">
                      Namuna
                    </span>
                  )}
                </span>
              </button>
              <Switch
                checked={product.inStock}
                onChange={(value) => toggleStock(product, value)}
                label={`${product.name}: sotuvda bor`}
              />
            </div>
          ))}
        </GlassCard>
      )}
    </div>
  );
}
