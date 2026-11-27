'use client';

import { Field, Input, Textarea } from '@/components/ui/Input';
import { CallIcon, StoreIcon, TruckIcon } from '@/components/ui/Icons';
import { GlassCard } from '@/components/ui/GlassCard';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useTelegram } from '@/hooks/useTelegram';
import { formatPhoneInput } from '@/lib/utils';
import { useCartStore } from '@/store/cartStore';
import { useShopStore } from '@/store/shopStore';
import type { DeliveryType } from '@/types/shop';

export type CheckoutErrors = Partial<Record<'customerName' | 'phone' | 'address', string>>;

export function CheckoutForm({ errors }: { errors: CheckoutErrors }) {
  const checkout = useCartStore((s) => s.checkout);
  const updateCheckout = useCartStore((s) => s.updateCheckout);
  const config = useShopStore((s) => s.config);
  const { webApp, isTelegram, haptic, showAlert } = useTelegram();

  let canRequestContact = false;
  try {
    canRequestContact = Boolean(isTelegram && webApp?.requestContact && webApp.isVersionAtLeast('6.9'));
  } catch {
    canRequestContact = false;
  }

  const requestContact = () => {
    haptic.impact('light');
    webApp?.requestContact?.((shared, response) => {
      if (!shared) return;
      const phone = response?.responseUnsafe?.contact?.phone_number;
      if (phone) updateCheckout({ phone: formatPhoneInput(phone) });
      else showAlert('Raqamingiz botga yuborildi. Iltimos, uni shu maydonga ham yozing.');
    });
  };

  return (
    <GlassCard className="flex flex-col gap-4">
      <h2 className="text-[17px] font-semibold">Ma&apos;lumotlaringiz</h2>

      <Field label="Ismingiz" htmlFor="field-customerName" error={errors.customerName}>
        <Input
          id="field-customerName"
          value={checkout.customerName}
          onChange={(e) => updateCheckout({ customerName: e.target.value })}
          placeholder="Ism Familiya"
          autoComplete="name"
          maxLength={80}
          invalid={Boolean(errors.customerName)}
        />
      </Field>

      <Field label="Telefon raqam" htmlFor="field-phone" error={errors.phone}>
        <div className="flex gap-2">
          <Input
            id="field-phone"
            type="tel"
            inputMode="tel"
            value={checkout.phone}
            onChange={(e) => updateCheckout({ phone: formatPhoneInput(e.target.value) })}
            placeholder="+998 90 123 45 67"
            autoComplete="tel"
            invalid={Boolean(errors.phone)}
          />
          {canRequestContact && (
            <button
              type="button"
              onClick={requestContact}
              aria-label="Telegram raqamini ulashish"
              className="glass grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-accent"
            >
              <CallIcon size={20} />
            </button>
          )}
        </div>
      </Field>

      <div className="flex flex-col gap-1.5">
        <span className="px-1 text-[13px] font-medium text-hint">Qabul qilish usuli</span>
        <SegmentedControl<DeliveryType>
          label="Qabul qilish usuli"
          value={checkout.deliveryType}
          onChange={(value) => {
            haptic.selection();
            updateCheckout({ deliveryType: value });
          }}
          options={[
            { value: 'delivery', label: 'Yetkazib berish', icon: <TruckIcon size={17} /> },
            { value: 'pickup', label: 'Olib ketish', icon: <StoreIcon size={17} /> },
          ]}
        />
        {checkout.deliveryType === 'delivery' && config?.deliveryNote && (
          <p className="px-1 text-[12.5px] text-hint">{config.deliveryNote}</p>
        )}
        {checkout.deliveryType === 'pickup' && config?.address && (
          <p className="px-1 text-[12.5px] text-hint">Do&apos;kon manzili: {config.address}</p>
        )}
      </div>

      {checkout.deliveryType === 'delivery' && (
        <Field label="Manzil" htmlFor="field-address" error={errors.address}>
          <Textarea
            id="field-address"
            value={checkout.address}
            onChange={(e) => updateCheckout({ address: e.target.value })}
            placeholder="Shahar, tuman, ko'cha, uy"
            autoComplete="street-address"
            maxLength={300}
            invalid={Boolean(errors.address)}
          />
        </Field>
      )}

      <Field label="Izoh (ixtiyoriy)" htmlFor="field-comment">
        <Textarea
          id="field-comment"
          value={checkout.comment}
          onChange={(e) => updateCheckout({ comment: e.target.value })}
          placeholder="Rang, qo'ng'iroq qilish vaqti va h.k."
          maxLength={500}
          className="min-h-[72px]"
        />
      </Field>
    </GlassCard>
  );
}
