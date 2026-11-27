import { create } from 'zustand';
import type { Order } from '@/types/shop';

export type Tab = 'home' | 'catalog' | 'cart' | 'profile';

export const SALE_CATEGORY = '__sale';
export const ALL_CATEGORY = '__all';

export type AdminSection = 'orders' | 'products' | 'stories';

export type AdminEditor = { kind: 'product'; id: number | null } | { kind: 'story' };

type UiState = {
  adminOpen: boolean;
  adminSection: AdminSection;
  editor: AdminEditor | null;
  openAdmin: (section?: AdminSection) => void;
  closeAdmin: () => void;
  setAdminSection: (section: AdminSection) => void;
  openEditor: (editor: AdminEditor) => void;
  closeEditor: () => void;

  tab: Tab;
  productId: number | null;
  storyIndex: number | null;
  successOrder: Order | null;
  category: string;
  query: string;
  setTab: (tab: Tab) => void;
  openProduct: (id: number) => void;
  closeProduct: () => void;
  openStory: (index: number) => void;
  closeStory: () => void;
  showSuccess: (order: Order) => void;
  closeSuccess: () => void;
  setCategory: (category: string) => void;
  setQuery: (query: string) => void;
};

export const useUiStore = create<UiState>((set) => ({
  adminOpen: false,
  adminSection: 'orders',
  editor: null,
  openAdmin: (section) => set((s) => ({ adminOpen: true, adminSection: section ?? s.adminSection })),
  closeAdmin: () => set({ adminOpen: false, editor: null }),
  setAdminSection: (section) => set({ adminSection: section }),
  openEditor: (editor) => set({ editor }),
  closeEditor: () => set({ editor: null }),

  tab: 'home',
  productId: null,
  storyIndex: null,
  successOrder: null,
  category: ALL_CATEGORY,
  query: '',
  setTab: (tab) => set({ tab }),
  openProduct: (id) => set({ productId: id }),
  closeProduct: () => set({ productId: null }),
  openStory: (index) => set({ storyIndex: index }),
  closeStory: () => set({ storyIndex: null }),
  showSuccess: (order) => set({ successOrder: order }),
  closeSuccess: () => set({ successOrder: null }),
  setCategory: (category) => set({ category }),
  setQuery: (query) => set({ query }),
}));
