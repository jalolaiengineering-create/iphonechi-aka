'use client';

import { useMemo } from 'react';
import { ProductCard, ProductCardSkeleton } from '@/components/features/ProductCard';
import { CloseIcon, SearchIcon } from '@/components/ui/Icons';
import { useTelegram } from '@/hooks/useTelegram';
import { cn } from '@/lib/utils';
import { useShopStore } from '@/store/shopStore';
import { ALL_CATEGORY, SALE_CATEGORY, useUiStore } from '@/store/uiStore';

export function CatalogScreen() {
  const products = useShopStore((s) => s.products);
  const status = useShopStore((s) => s.status);
  const category = useUiStore((s) => s.category);
  const setCategory = useUiStore((s) => s.setCategory);
  const query = useUiStore((s) => s.query);
  const setQuery = useUiStore((s) => s.setQuery);
  const { haptic } = useTelegram();

  const chips = useMemo(() => {
    const list = [{ id: ALL_CATEGORY, label: 'Barchasi' }];
    if (products.some((p) => p.oldPrice && p.inStock)) list.push({ id: SALE_CATEGORY, label: 'Chegirmada' });
    for (const c of new Set(products.map((p) => p.category))) list.push({ id: c, label: c });
    return list;
  }, [products]);

  const filtered = useMemo(() => {
    let list = products;
    if (category === SALE_CATEGORY) list = list.filter((p) => p.oldPrice);
    else if (category !== ALL_CATEGORY) list = list.filter((p) => p.category === category);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.specs.some((s) => s.toLowerCase().includes(q))
      );
    }
    return list;
  }, [products, category, query]);

  const loading = status === 'loading' || status === 'idle';

  return (
    <div className="pb-4">
      <h1 className="px-4 pt-[calc(var(--safe-top)+16px)] text-[30px] font-bold tracking-tight">Katalog</h1>

      <div className="sticky top-0 z-20 -mt-1 bg-bg/70 pb-2.5 pt-3 backdrop-blur-xl">
        <div className="px-4">
          <label className="glass-field flex h-11 items-center gap-2 rounded-2xl px-3.5">
            <SearchIcon size={18} className="shrink-0 text-hint" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Model yoki xususiyat bo'yicha qidirish"
              aria-label="Qidirish"
              className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-hint/70 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button type="button" aria-label="Tozalash" onClick={() => setQuery('')} className="text-hint">
                <CloseIcon size={18} />
              </button>
            )}
          </label>
        </div>

        <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Kategoriyalar">
          {chips.map((chip) => {
            const active = chip.id === category;
            return (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  haptic.selection();
                  setCategory(chip.id);
                }}
                className={cn(
                  'h-9 shrink-0 rounded-full px-4 text-[14px] font-semibold transition-colors',
                  active ? 'bg-accent text-accent-fg shadow-[0_6px_16px_-8px_var(--app-accent)]' : 'glass text-fg'
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 px-4 pt-2">
        {loading
          ? Array.from({ length: 6 }, (_, i) => <ProductCardSkeleton key={i} />)
          : filtered.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>

      {!loading && filtered.length === 0 && (
        <div className="flex flex-col items-center px-8 pt-14 text-center">
          <span className="glass grid h-16 w-16 place-items-center rounded-full text-hint">
            <SearchIcon size={28} />
          </span>
          <p className="mt-4 text-[17px] font-semibold">
            {products.length ? 'Hech narsa topilmadi' : "Katalog hozircha bo'sh"}
          </p>
          <p className="mt-1 text-[14px] text-hint">
            {products.length ? "Boshqa so'z bilan qidirib ko'ring yoki kategoriyani almashtiring." : "Mahsulotlar tez orada qo'shiladi."}
          </p>
          {(query || category !== ALL_CATEGORY) && products.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory(ALL_CATEGORY);
              }}
              className="mt-4 text-[15px] font-semibold text-accent"
            >
              Filtrlarni tozalash
            </button>
          )}
        </div>
      )}
    </div>
  );
}
