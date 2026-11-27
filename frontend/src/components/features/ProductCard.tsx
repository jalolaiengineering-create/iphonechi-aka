'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { PlusIcon } from '@/components/ui/Icons';
import { ProductImage } from '@/components/ui/ProductImage';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { useCart } from '@/hooks/useCart';
import { cn, discountPercent, formatPrice } from '@/lib/utils';
import { useUiStore } from '@/store/uiStore';
import type { Product } from '@/types/shop';

type ProductCardProps = {
  product: Product;
  variant?: 'grid' | 'compact';
};

export function ProductCard({ product, variant = 'grid' }: ProductCardProps) {
  const { qtyOf, add, decrement, currency } = useCart();
  const openProduct = useUiStore((s) => s.openProduct);
  const qty = qtyOf(product.id);
  const discount = discountPercent(product.price, product.oldPrice);

  return (
    <motion.article
      whileTap={{ scale: 0.98 }}
      onClick={() => openProduct(product.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProduct(product.id);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={product.name}
      className={cn(
        'glass sheen flex flex-col rounded-[22px] p-2',
        variant === 'compact' && 'w-[160px] shrink-0 snap-start'
      )}
    >
      <div className="media-bg relative aspect-square overflow-hidden rounded-[16px]">
        <ProductImage src={product.image} alt={product.name} className="p-2.5" />

        {discount > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-danger px-2 py-[3px] text-[11px] font-bold text-white">
            −{discount}%
          </span>
        )}

        {!product.inStock && (
          <div className="absolute inset-0 grid place-items-center bg-black/25">
            <span className="glass-strong rounded-full px-3 py-1 text-[12px] font-semibold">Tugagan</span>
          </div>
        )}

        {product.inStock && (
          <div className="absolute bottom-1.5 right-1.5">
            <AnimatePresence mode="popLayout" initial={false}>
              {qty > 0 ? (
                <motion.div
                  key="stepper"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                >
                  <QuantityStepper
                    size="sm"
                    qty={qty}
                    onIncrement={() => add(product.id)}
                    onDecrement={() => decrement(product.id)}
                  />
                </motion.div>
              ) : (
                <motion.button
                  key="add"
                  type="button"
                  aria-label={`${product.name} — savatchaga qo'shish`}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  whileTap={{ scale: 0.88 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    add(product.id);
                  }}
                  className="grid h-9 w-9 place-items-center rounded-full bg-accent text-accent-fg shadow-[0_6px_16px_-6px_var(--app-accent)]"
                >
                  <PlusIcon size={19} strokeWidth={2.4} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1 pb-0.5 pt-2.5">
        <h3 className="line-clamp-2 min-h-[2.6em] text-[13.5px] font-medium leading-[1.3]">{product.name}</h3>
        <div className="mt-1.5">
          {discount > 0 && product.oldPrice && (
            <p className="text-[11.5px] leading-tight text-hint line-through">{formatPrice(product.oldPrice, currency)}</p>
          )}
          <p className={cn('text-[15px] font-bold tracking-tight', discount > 0 && 'text-danger')}>
            {formatPrice(product.price, currency)}
          </p>
        </div>
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton({ variant = 'grid' }: { variant?: 'grid' | 'compact' }) {
  return (
    <div className={cn('glass rounded-[22px] p-2', variant === 'compact' && 'w-[160px] shrink-0')}>
      <div className="skeleton aspect-square rounded-[16px]" />
      <div className="skeleton mt-3 h-3.5 w-4/5 rounded-full" />
      <div className="skeleton mt-2 h-3.5 w-1/2 rounded-full" />
    </div>
  );
}
