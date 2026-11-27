import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CheckoutDraft } from '@/types/shop';

export const MAX_QTY = 10;

type CartState = {
  /** productId -> miqdor */
  items: Record<number, number>;
  /** Order bump: standart holatda o'chiq va saqlanmaydi */
  orderBump: boolean;
  checkout: CheckoutDraft;
  add: (id: number) => void;
  decrement: (id: number) => void;
  remove: (id: number) => void;
  clear: () => void;
  prune: (validIds: number[]) => void;
  setOrderBump: (value: boolean) => void;
  updateCheckout: (patch: Partial<CheckoutDraft>) => void;
};

const emptyCheckout: CheckoutDraft = {
  customerName: '',
  phone: '',
  deliveryType: 'delivery',
  address: '',
  comment: '',
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: {},
      orderBump: false,
      checkout: emptyCheckout,

      add: (id) =>
        set((state) => ({
          items: { ...state.items, [id]: Math.min((state.items[id] || 0) + 1, MAX_QTY) },
        })),

      decrement: (id) =>
        set((state) => {
          const qty = (state.items[id] || 0) - 1;
          const items = { ...state.items };
          if (qty <= 0) delete items[id];
          else items[id] = qty;
          return { items };
        }),

      remove: (id) =>
        set((state) => {
          const items = { ...state.items };
          delete items[id];
          return { items };
        }),

      clear: () => set((state) => ({ items: {}, orderBump: false, checkout: { ...state.checkout, comment: '' } })),

      prune: (validIds) =>
        set((state) => {
          const valid = new Set(validIds);
          const items = Object.fromEntries(Object.entries(state.items).filter(([id]) => valid.has(Number(id))));
          return { items };
        }),

      setOrderBump: (value) => set({ orderBump: value }),

      updateCheckout: (patch) => set((state) => ({ checkout: { ...state.checkout, ...patch } })),
    }),
    {
      name: 'phone-shop-cart',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items, checkout: state.checkout }),
    }
  )
);
