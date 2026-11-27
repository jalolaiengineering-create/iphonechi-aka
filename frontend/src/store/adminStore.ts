import { create } from 'zustand';
import { adminApi, api } from '@/lib/api';
import type { AdminOrder, AdminOrderFilter, AdminProduct, OrderCounts, OrderStatus, Story } from '@/types/shop';

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

type AdminState = {
  isAdmin: boolean;
  checked: boolean;

  orders: AdminOrder[];
  counts: OrderCounts | null;
  filter: AdminOrderFilter;
  ordersStatus: LoadStatus;
  ordersError: string | null;

  products: AdminProduct[];
  productsStatus: LoadStatus;

  stories: Story[];
  storiesStatus: LoadStatus;

  check: () => Promise<void>;
  loadOrders: (filter?: AdminOrderFilter, silent?: boolean) => Promise<void>;
  changeStatus: (id: number, status: OrderStatus) => Promise<void>;
  loadProducts: (silent?: boolean) => Promise<void>;
  upsertProduct: (product: AdminProduct) => void;
  removeProduct: (id: number) => void;
  loadStories: () => Promise<void>;
  addStory: (story: Story) => void;
  removeStory: (id: number) => void;
};

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : 'Xatolik yuz berdi');

export const useAdminStore = create<AdminState>((set, get) => ({
  isAdmin: false,
  checked: false,

  orders: [],
  counts: null,
  filter: 'active',
  ordersStatus: 'idle',
  ordersError: null,

  products: [],
  productsStatus: 'idle',

  stories: [],
  storiesStatus: 'idle',

  check: async () => {
    if (get().checked) return;
    try {
      const me = await api.me();
      set({ isAdmin: me.isAdmin, checked: true });
      if (me.isAdmin) get().loadOrders('active', true);
    } catch {
      set({ isAdmin: false, checked: true });
    }
  },

  loadOrders: async (filter = get().filter, silent = false) => {
    set({ filter, ...(silent ? {} : { ordersStatus: 'loading' as const }), ordersError: null });
    try {
      const { orders, counts } = await adminApi.orders(filter);
      // Javob kelguncha filtr almashgan bo'lsa, eski javobni tashlaymiz
      if (get().filter !== filter) return;
      set({ orders, counts, ordersStatus: 'ready' });
    } catch (err) {
      if (!silent) set({ ordersStatus: 'error', ordersError: errorMessage(err) });
    }
  },

  changeStatus: async (id, status) => {
    const order = await adminApi.setOrderStatus(id, status);
    set((state) => ({ orders: state.orders.map((o) => (o.id === id ? order : o)) }));
    get().loadOrders(get().filter, true);
  },

  loadProducts: async (silent = false) => {
    if (!silent) set({ productsStatus: 'loading' });
    try {
      set({ products: await adminApi.products(), productsStatus: 'ready' });
    } catch {
      if (!silent) set({ productsStatus: 'error' });
    }
  },

  upsertProduct: (product) =>
    set((state) => {
      const exists = state.products.some((p) => p.id === product.id);
      return {
        products: exists
          ? state.products.map((p) => (p.id === product.id ? product : p))
          : [product, ...state.products],
      };
    }),

  removeProduct: (id) => set((state) => ({ products: state.products.filter((p) => p.id !== id) })),

  loadStories: async () => {
    set({ storiesStatus: 'loading' });
    try {
      set({ stories: await adminApi.stories(), storiesStatus: 'ready' });
    } catch {
      set({ storiesStatus: 'error' });
    }
  },

  addStory: (story) => set((state) => ({ stories: [story, ...state.stories] })),
  removeStory: (id) => set((state) => ({ stories: state.stories.filter((s) => s.id !== id) })),
}));
