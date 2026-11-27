import { create } from 'zustand';
import { api } from '@/lib/api';
import { useCartStore } from '@/store/cartStore';
import type { Product, ShopConfig, Story } from '@/types/shop';

type Status = 'idle' | 'loading' | 'ready' | 'error';

type ShopState = {
  config: ShopConfig | null;
  products: Product[];
  stories: Story[];
  status: Status;
  error: string | null;
  load: () => Promise<void>;
  refreshProducts: () => Promise<void>;
  refreshStories: () => Promise<void>;
};

export const useShopStore = create<ShopState>((set, get) => ({
  config: null,
  products: [],
  stories: [],
  status: 'idle',
  error: null,

  load: async () => {
    if (get().status === 'loading') return;
    set({ status: 'loading', error: null });
    try {
      const [config, products, stories] = await Promise.all([
        api.getConfig(),
        api.getProducts(),
        api.getStories().catch(() => [] as Story[]),
      ]);
      set({ config, products, stories, status: 'ready' });
      // O'chirilgan mahsulotlar savatchadan ham olib tashlanadi
      useCartStore.getState().prune(products.map((p) => p.id));
    } catch (err) {
      set({ status: 'error', error: err instanceof Error ? err.message : 'Xatolik yuz berdi' });
    }
  },

  refreshProducts: async () => {
    try {
      const products = await api.getProducts();
      set({ products });
      useCartStore.getState().prune(products.map((p) => p.id));
    } catch {
      // eski ro'yxat qoladi
    }
  },

  refreshStories: async () => {
    try {
      set({ stories: await api.getStories() });
    } catch {
      // eski ro'yxat qoladi
    }
  },
}));
