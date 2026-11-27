'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { TrashIcon } from '@/components/ui/Icons';
import { ProductImage } from '@/components/ui/ProductImage';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { useCart } from '@/hooks/useCart';
import { formatPrice } from '@/lib/utils';
import { useUiStore } from '@/store/uiStore';

/** Order Stack: tanlangan mahsulotlar, miqdor va o'chirish. */
export function CartList() {
  const { lines, add, decrement, remove, currency } = useCart();
  const openProduct = useUiStore((s) => s.openProduct);

  return (
    <ul className="flex flex-col gap-2.5">
      <AnimatePresence initial={false}>
        {lines.map(({ product, qty }) => (
          <motion.li
            key={product.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }}
            className="glass sheen flex gap-3 rounded-[22px] p-2.5"
          >
            <button
              type="button"
              onClick={() => openProduct(product.id)}
              aria-label={product.name}
              className="media-bg h-[78px] w-[78px] shrink-0 overflow-hidden rounded-2xl"
            >
              <ProductImage src={product.image} alt="" className="p-1.5" iconSize={28} />
            </button>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start gap-1">
                <p className="line-clamp-2 flex-1 pt-0.5 text-[14.5px] font-medium leading-snug">{product.name}</p>
                <button
                  type="button"
                  aria-label={`${product.name} — o'chirish`}
                  onClick={() => remove(product.id)}
                  className="-mr-1 -mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-hint"
                >
                  <TrashIcon size={18} />
                </button>
              </div>
              <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
                {product.inStock ? (
                  <div className="min-w-0">
                    {qty > 1 && (
                      <p className="text-[12px] leading-tight text-hint">
                        {formatPrice(product.price, currency)} × {qty}
                      </p>
                    )}
                    <p className="text-[15px] font-bold tracking-tight">{formatPrice(product.price * qty, currency)}</p>
                  </div>
                ) : (
                  <p className="text-[13px] font-semibold text-danger">Hozir mavjud emas</p>
                )}
                {product.inStock && (
                  <QuantityStepper
                    size="sm"
                    qty={qty}
                    onIncrement={() => add(product.id)}
                    onDecrement={() => decrement(product.id)}
                  />
                )}
              </div>
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
