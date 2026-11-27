import type {
  AdminOrder,
  AdminOrderFilter,
  AdminProduct,
  CreateOrderPayload,
  Order,
  OrderCounts,
  OrderStatus,
  Product,
  ProductInput,
  ShopConfig,
  Story,
} from '@/types/shop';

/**
 * Backend (bot) manzili: .env.local dagi NEXT_PUBLIC_API_URL.
 * "/" bo'lsa, so'rovlar shu saytning o'ziga ketadi (next.config.mjs dagi API_PROXY_TARGET orqali proksi).
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  details: Record<string, unknown>;

  constructor(status: number, message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function telegramInitData(): string {
  if (typeof window === 'undefined') return '';
  return window.Telegram?.WebApp?.initData || '';
}

type RequestOptions = RequestInit & { auth?: boolean };

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth, ...init } = options;
  const headers = new Headers(init.headers);
  if (init.body instanceof Blob) headers.set('Content-Type', init.body.type || 'application/octet-stream');
  else if (init.body) headers.set('Content-Type', 'application/json');
  if (auth) {
    const initData = telegramInitData();
    if (initData) headers.set('Authorization', `tma ${initData}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Serverga ulanib bo'lmadi. Internet aloqasini tekshiring.");
  }

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const message = typeof data.error === 'string' ? data.error : "Xatolik yuz berdi. Qayta urinib ko'ring.";
    throw new ApiError(response.status, message, data);
  }
  return data as T;
}

/** Backend nisbiy manzil qaytarsa (Telegram'dagi rasm), to'liq manzilga aylantiradi. */
export function resolveImage(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.startsWith('/') ? `${API_URL}${url}` : url;
}

export const api = {
  getConfig: () => request<ShopConfig>('/config'),
  getProducts: () => request<{ products: Product[] }>('/products').then((r) => r.products),
  getStories: () => request<{ stories: Story[] }>('/stories').then((r) => r.stories),
  createOrder: (payload: CreateOrderPayload) =>
    request<{ order: Order }>('/orders', { method: 'POST', body: JSON.stringify(payload), auth: true }).then(
      (r) => r.order
    ),
  getMyOrders: () => request<{ orders: Order[] }>('/orders/my', { auth: true }).then((r) => r.orders),
  me: () => request<{ isAdmin: boolean }>('/me', { auth: true }),
};

const json = (method: string, body: unknown): RequestOptions => ({ method, body: JSON.stringify(body), auth: true });

/** Mini App admin paneli (server admin ID'ni tekshiradi). */
export const adminApi = {
  orders: (filter: AdminOrderFilter) =>
    request<{ orders: AdminOrder[]; counts: OrderCounts }>(`/admin/orders?filter=${filter}`, { auth: true }),
  setOrderStatus: (id: number, status: OrderStatus) =>
    request<{ order: AdminOrder }>(`/admin/orders/${id}/status`, json('POST', { status })).then((r) => r.order),

  products: () => request<{ products: AdminProduct[] }>('/admin/products', { auth: true }).then((r) => r.products),
  createProduct: (input: ProductInput) =>
    request<{ product: AdminProduct }>('/admin/products', json('POST', input)).then((r) => r.product),
  updateProduct: (id: number, input: Partial<ProductInput>) =>
    request<{ product: AdminProduct }>(`/admin/products/${id}`, json('PATCH', input)).then((r) => r.product),
  deleteProduct: (id: number) => request<{ ok: true }>(`/admin/products/${id}`, { method: 'DELETE', auth: true }),

  uploadImage: (blob: Blob, folder: 'products' | 'stories') =>
    request<{ ref: string; url: string }>(`/admin/media?folder=${folder}`, { method: 'POST', body: blob, auth: true }),

  stories: () => request<{ stories: Story[] }>('/admin/stories', { auth: true }).then((r) => r.stories),
  createStory: (input: { title: string; image: string }) =>
    request<{ story: Story }>('/admin/stories', json('POST', input)).then((r) => r.story),
  deleteStory: (id: number) => request<{ ok: true }>(`/admin/stories/${id}`, { method: 'DELETE', auth: true }),
};
