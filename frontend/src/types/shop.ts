export type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  oldPrice: number | null;
  image: string | null;
  specs: string[];
  description: string | null;
  inStock: boolean;
  createdAt: string;
};

export type Story = {
  id: number;
  title: string;
  image: string | null;
  createdAt: string;
};

export type OrderBumpOffer = {
  title: string;
  description: string;
  price: number;
};

export type ShopConfig = {
  shopName: string;
  currency: string;
  botUsername: string | null;
  supportUsername: string | null;
  phone: string | null;
  address: string | null;
  workingHours: string | null;
  guaranteeText: string | null;
  deliveryNote: string | null;
  paymentNote: string;
  orderBump: OrderBumpOffer | null;
  acceptingOrders: boolean;
};

export type DeliveryType = 'delivery' | 'pickup';

export type OrderStatus = 'new' | 'accepted' | 'shipping' | 'done' | 'cancelled';

export type OrderItem = {
  productId: number | null;
  name: string;
  price: number;
  qty: number;
};

export type Order = {
  id: number;
  status: OrderStatus;
  customerName: string;
  phone: string;
  deliveryType: DeliveryType;
  address: string | null;
  comment: string | null;
  bump: { title: string; price: number } | null;
  subtotal: number;
  total: number;
  createdAt: string;
  items: OrderItem[];
};

export type CheckoutDraft = {
  customerName: string;
  phone: string;
  deliveryType: DeliveryType;
  address: string;
  comment: string;
};

/* ---------- Admin panel ---------- */

export type AdminProduct = Product & { imageRef: string | null; isDemo: boolean };

export type AdminOrder = Order & { customer: { telegramId: number; username: string | null } };

export type OrderCounts = Record<OrderStatus, number>;

export type AdminOrderFilter = 'active' | 'done' | 'all';

export type ProductInput = {
  name: string;
  category: string;
  price: number;
  oldPrice: number | null;
  specs: string[];
  description: string;
  inStock: boolean;
  image: string | null;
};

export type CreateOrderPayload = CheckoutDraft & {
  items: { productId: number; qty: number }[];
  orderBump: boolean;
};
