'use client';

import { useCallback, useMemo } from 'react';
import { useTelegram } from '@/hooks/useTelegram';
import { MAX_QTY, useCartStore } from '@/store/cartStore';
import { useShopStore } from '@/store/shopStore';
import type { Product } from '@/types/shop';

export type CartLine = { product: Product; qty: number };

/** Savat logikasi: mahsulotlar ma'lumoti har doim serverdan kelgan ro'yxatdan olinadi. */
export function useCart() {
  const items = useCartStore((s) => s.items);
  const orderBump = useCartStore((s) => s.orderBump);
  const addItem = useCartStore((s) => s.add);
  const decrementItem = useCartStore((s) => s.decrement);
  const removeItem = useCartStore((s) => s.remove);
  const clear = useCartStore((s) => s.clear);
  const setOrderBump = useCartStore((s) => s.setOrderBump);
  const products = useShopStore((s) => s.products);
  const config = useShopStore((s) => s.config);
  const { haptic } = useTelegram();

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const lines = useMemo<CartLine[]>(
    () =>
      Object.entries(items)
        .map(([id, qty]) => ({ product: productMap.get(Number(id)), qty }))
        .filter((line): line is CartLine => Boolean(line.product)),
    [items, productMap]
  );

  const availableLines = useMemo(() => lines.filter((l) => l.product.inStock), [lines]);
  const count = useMemo(() => lines.reduce((sum, l) => sum + l.qty, 0), [lines]);
  const subtotal = useMemo(
    () => availableLines.reduce((sum, l) => sum + l.product.price * l.qty, 0),
    [availableLines]
  );
  const bump = config?.orderBump && orderBump ? config.orderBump : null;
  const total = subtotal + (bump?.price ?? 0);

  const add = useCallback(
    (id: number) => {
      if ((items[id] || 0) >= MAX_QTY) {
        haptic.notify('warning');
        return;
      }
      haptic.impact('light');
      addItem(id);
    },
    [items, addItem, haptic]
  );

  const decrement = useCallback(
    (id: number) => {
      haptic.impact('light');
      decrementItem(id);
    },
    [decrementItem, haptic]
  );

  const remove = useCallback(
    (id: number) => {
      haptic.impact('medium');
      removeItem(id);
    },
    [removeItem, haptic]
  );

  const toggleBump = useCallback(
    (value: boolean) => {
      haptic.impact('light');
      setOrderBump(value);
    },
    [setOrderBump, haptic]
  );

  const qtyOf = useCallback((id: number) => items[id] || 0, [items]);

  return {
    lines,
    availableLines,
    count,
    subtotal,
    bump,
    orderBump,
    total,
    currency: config?.currency ?? "so'm",
    add,
    decrement,
    remove,
    clear,
    toggleBump,
    qtyOf,
  };
}
