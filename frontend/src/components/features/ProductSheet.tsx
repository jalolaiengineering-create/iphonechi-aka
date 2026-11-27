'use client';

import { useCallback, useEffect, useState } from 'react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { GlassCard } from '@/components/ui/GlassCard';
import { ChatIcon, CheckIcon, ShieldIcon, TruckIcon } from '@/components/ui/Icons';
import { ProductImage } from '@/components/ui/ProductImage';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { StickyCTA } from '@/components/ui/StickyCTA';
import { useCart } from '@/hooks/useCart';
import { useTelegram } from '@/hooks/useTelegram';
import { cn, discountPercent, formatPrice } from '@/lib/utils';
import { useShopStore } from '@/store/shopStore';
import { useUiStore } from '@/store/uiStore';
import type { Product } from '@/types/shop';

/** Mahsulot bosilganda pastdan chiqadigan oyna: rasm, xususiyatlar, ishonch bloki va CTA. */
export function ProductSheet() {
  const productId = useUiStore((s) => s.productId);
  const closeProduct = useUiStore((s) => s.closeProduct);
  const setTab = useUiStore((s) => s.setTab);
  const successOrder = useUiStore((s) => s.successOrder);
  const products = useShopStore((s) => s.products);
  const config = useShopStore((s) => s.config);
  const { qtyOf, add, decrement, currency } = useCart();
  const { isTelegram } = useTelegram();

  const current = productId !== null ? (products.find((p) => p.id === productId) ?? null) : null;
  // Yopilish animatsiyasi davomida oxirgi mahsulot ko'rinib tursin
  const [last, setLast] = useState<Product | null>(null);
  useEffect(() => {
    if (current) setLast(current);
  }, [current]);
  const product = current ?? last;

  const open = current !== null;
  const qty = product ? qtyOf(product.id) : 0;

  const handleCta = useCallback(() => {
    if (!product || !product.inStock) return;
    if (qtyOf(product.id) === 0) {
      add(product.id);
    } else {
      closeProduct();
      setTab('cart');
    }
  }, [product, qtyOf, add, closeProduct, setTab]);

  const ctaText = !product
    ? ''
    : !product.inStock
      ? 'Hozir mavjud emas'
      : qty === 0
        ? `Savatchaga qo'shish — ${formatPrice(product.price, currency)}`
        : `Savatchaga o'tish · ${qty} ta`;

  const cta = (
    <StickyCTA
      text={ctaText}
      onClick={handleCta}
      active={open && successOrder === null}
      disabled={!product?.inStock}
    />
  );

  const trust: { icon: React.ReactNode; text: string }[] = [];
  if (config?.guaranteeText) trust.push({ icon: <ShieldIcon size={20} />, text: config.guaranteeText });
  if (config?.deliveryNote) trust.push({ icon: <TruckIcon size={20} />, text: config.deliveryNote });
  if (config?.supportUsername) {
    trust.push({ icon: <ChatIcon size={20} />, text: "Savollaringiz bo'lsa, menejer Telegram'da javob beradi" });
  }

  const discount = product ? discountPercent(product.price, product.oldPrice) : 0;

  return (
    <>
      {isTelegram && cta}
      <BottomSheet open={open} onClose={closeProduct} label={product?.name ?? 'Mahsulot'} footer={isTelegram ? undefined : cta}>
        {product && (
          <div className="px-4 pb-5">
            <div className="media-bg relative mx-auto aspect-square w-full max-w-[340px] overflow-hidden rounded-[26px]">
              <ProductImage src={product.image} alt={product.name} className="p-6" iconSize={72} />
              {discount > 0 && (
                <span className="absolute left-3 top-3 rounded-full bg-danger px-2.5 py-1 text-[13px] font-bold text-white">
                  −{discount}%
                </span>
              )}
            </div>

            <div className="mt-4 px-1">
              <p className="text-[13px] font-semibold text-accent">{product.category}</p>
              <h2 className="mt-1 text-[24px] font-bold leading-tight tracking-tight">{product.name}</h2>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5">
                <span className={cn('text-[26px] font-bold tracking-tight', discount > 0 && 'text-danger')}>
                  {formatPrice(product.price, currency)}
                </span>
                {discount > 0 && product.oldPrice && (
                  <span className="text-[15px] text-hint line-through">{formatPrice(product.oldPrice, currency)}</span>
                )}
              </div>
              {!product.inStock && (
                <p className="mt-2 inline-block rounded-full bg-danger/12 px-3 py-1 text-[13px] font-semibold text-danger">
                  Hozircha tugagan
                </p>
              )}
            </div>

            {product.inStock && qty > 0 && (
              <div className="glass mt-4 flex items-center justify-between rounded-2xl py-1.5 pl-4 pr-1.5">
                <span className="text-[15px] font-medium">Savatchada</span>
                <QuantityStepper
                  qty={qty}
                  onIncrement={() => add(product.id)}
                  onDecrement={() => decrement(product.id)}
                />
              </div>
            )}

            {product.specs.length > 0 && (
              <GlassCard className="mt-4">
                <h3 className="text-[16px] font-semibold">Xususiyatlari</h3>
                <ul className="mt-3 space-y-2.5">
                  {product.specs.map((spec) => (
                    <li key={spec} className="flex gap-2.5 text-[15px] leading-snug">
                      <span className="mt-[2px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
                        <CheckIcon size={12} strokeWidth={2.8} />
                      </span>
                      {spec}
                    </li>
                  ))}
                </ul>
              </GlassCard>
            )}

            {product.description && (
              <p className="mt-4 whitespace-pre-line px-1 text-[15px] leading-relaxed text-fg/85">{product.description}</p>
            )}

            {trust.length > 0 && (
              <GlassCard padded={false} className="mt-4 divide-y divide-hint/15">
                {trust.map((item) => (
                  <div key={item.text} className="flex items-center gap-3 px-4 py-3">
                    <span className="text-success">{item.icon}</span>
                    <p className="text-[14px] leading-snug">{item.text}</p>
                  </div>
                ))}
              </GlassCard>
            )}
          </div>
        )}
      </BottomSheet>
    </>
  );
}
