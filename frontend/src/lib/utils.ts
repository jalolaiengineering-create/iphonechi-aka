import type { DeliveryType, OrderStatus } from '@/types/shop';

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/** 12500000 -> "12 500 000 so'm" (bo'linmaydigan bo'shliqlar bilan) */
export function formatPrice(amount: number, currency = "so'm"): string {
  const grouped = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${grouped} ${currency}`;
}

export function discountPercent(price: number, oldPrice: number | null): number {
  if (!oldPrice || oldPrice <= price) return 0;
  return Math.round((1 - price / oldPrice) * 100);
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso)).replace(',', '');
}

/** Kiritilayotgan raqamni "+998 90 123 45 67" ko'rinishiga keltiradi. */
export function formatPhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length <= 3 && '998'.startsWith(digits)) return `+${digits}`;
  if (!digits.startsWith('998') && digits.length > 9) return `+${digits.slice(0, 15)}`; // xorijiy raqam
  if (!digits.startsWith('998')) digits = `998${digits}`;
  const d = digits.slice(3, 12);
  let out = '+998';
  if (d.length) out += ` ${d.slice(0, 2)}`;
  if (d.length > 2) out += ` ${d.slice(2, 5)}`;
  if (d.length > 5) out += ` ${d.slice(5, 7)}`;
  if (d.length > 7) out += ` ${d.slice(7, 9)}`;
  return out;
}

export function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('998')) return digits.length === 12;
  return digits.length >= 10 && digits.length <= 15;
}

export const ORDER_STATUS: Record<OrderStatus, { label: string; pickupLabel?: string; tone: string }> = {
  new: { label: 'Yangi', tone: 'bg-accent/15 text-accent' },
  accepted: { label: 'Qabul qilindi', tone: 'bg-accent/15 text-accent' },
  shipping: { label: "Yo'lda", pickupLabel: 'Olib ketishga tayyor', tone: 'bg-warning/15 text-warning' },
  done: { label: 'Yakunlandi', tone: 'bg-success/15 text-success' },
  cancelled: { label: 'Bekor qilindi', tone: 'bg-danger/15 text-danger' },
};

export function orderStatusLabel(status: OrderStatus, deliveryType: DeliveryType): string {
  const meta = ORDER_STATUS[status];
  return deliveryType === 'pickup' && meta.pickupLabel ? meta.pickupLabel : meta.label;
}
