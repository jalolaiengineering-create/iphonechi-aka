'use client';

import { useCallback, useEffect, useState } from 'react';
import { CartList } from '@/components/features/CartList';
import { CheckoutForm, type CheckoutErrors } from '@/components/features/CheckoutForm';
import { OrderBump } from '@/components/features/OrderBump';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { BagIcon, InfoIcon } from '@/components/ui/Icons';
import { StickyCTA } from '@/components/ui/StickyCTA';
import { useCart } from '@/hooks/useCart';
import { useTelegram } from '@/hooks/useTelegram';
import { ApiError, api } from '@/lib/api';
import { formatPrice, isValidPhone } from '@/lib/utils';
import { useCartStore } from '@/store/cartStore';
import { useShopStore } from '@/store/shopStore';
import { useUiStore } from '@/store/uiStore';
import type { CheckoutDraft } from '@/types/shop';

function validate(checkout: CheckoutDraft): CheckoutErrors {
  const errors: CheckoutErrors = {};
  if (checkout.customerName.trim().length < 2) errors.customerName = 'Ismingizni kiriting';
  if (!isValidPhone(checkout.phone)) errors.phone = "Telefon raqamni to'liq kiriting";
  if (checkout.deliveryType === 'delivery' && checkout.address.trim().length < 5) {
    errors.address = 'Yetkazib berish manzilini kiriting';
  }
  return errors;
}

export function CartScreen() {
  const { lines, availableLines, subtotal, bump, orderBump, total, currency, clear } = useCart();
  const checkout = useCartStore((s) => s.checkout);
  const updateCheckout = useCartStore((s) => s.updateCheckout);
  const config = useShopStore((s) => s.config);
  const refreshProducts = useShopStore((s) => s.refreshProducts);
  const setTab = useUiStore((s) => s.setTab);
  const productId = useUiStore((s) => s.productId);
  const successOrder = useUiStore((s) => s.successOrder);
  const showSuccess = useUiStore((s) => s.showSuccess);
  const { isTelegram, fullName, haptic, showAlert, openTelegramLink } = useTelegram();

  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submitting, setSubmitting] = useState(false);

  // Ismni Telegram profilidan oldindan to'ldiramiz
  useEffect(() => {
    if (fullName && !useCartStore.getState().checkout.customerName) updateCheckout({ customerName: fullName });
  }, [fullName, updateCheckout]);

  // Foydalanuvchi to'g'rilagan maydondagi xato yo'qolsin
  useEffect(() => {
    setErrors((prev) => {
      if (!Object.keys(prev).length) return prev;
      const current = validate(checkout);
      const next: CheckoutErrors = {};
      for (const key of Object.keys(prev) as (keyof CheckoutErrors)[]) if (current[key]) next[key] = current[key];
      return next;
    });
  }, [checkout]);

  const count = availableLines.reduce((sum, l) => sum + l.qty, 0);
  const acceptingOrders = config?.acceptingOrders ?? true;
  const botLink = config?.botUsername ? `https://t.me/${config.botUsername}` : null;

  const submit = useCallback(async () => {
    if (submitting) return;
    if (!isTelegram) {
      haptic.notify('warning');
      if (botLink) openTelegramLink(botLink);
      else showAlert("Buyurtma berish uchun ilovani Telegram orqali oching.");
      return;
    }

    const state = useCartStore.getState().checkout;
    const found = validate(state);
    setErrors(found);
    const firstError = Object.keys(found)[0];
    if (firstError) {
      haptic.notify('error');
      const el = document.getElementById(`field-${firstError}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus({ preventScroll: true });
      return;
    }

    setSubmitting(true);
    try {
      const order = await api.createOrder({
        ...state,
        customerName: state.customerName.trim(),
        address: state.deliveryType === 'delivery' ? state.address.trim() : '',
        comment: state.comment.trim(),
        items: availableLines.map((l) => ({ productId: l.product.id, qty: l.qty })),
        orderBump,
      });
      haptic.notify('success');
      clear();
      showSuccess(order);
    } catch (err) {
      haptic.notify('error');
      showAlert(err instanceof Error ? err.message : 'Xatolik yuz berdi');
      if (err instanceof ApiError && err.status === 409) refreshProducts();
    } finally {
      setSubmitting(false);
    }
  }, [
    submitting,
    isTelegram,
    botLink,
    availableLines,
    orderBump,
    haptic,
    showAlert,
    openTelegramLink,
    clear,
    showSuccess,
    refreshProducts,
  ]);

  if (!lines.length) {
    return (
      <div className="flex flex-col items-center px-8 pt-[calc(var(--safe-top)+90px)] text-center">
        <span className="glass sheen grid h-24 w-24 place-items-center rounded-full text-accent">
          <BagIcon size={42} />
        </span>
        <h1 className="mt-6 text-[24px] font-bold tracking-tight">Savatchangiz bo&apos;sh</h1>
        <p className="mt-2 text-[15px] text-hint">Katalogdan telefon tanlang va shu yerga qo&apos;shing.</p>
        <Button size="lg" className="mt-6" onClick={() => setTab('catalog')}>
          Katalogga o&apos;tish
        </Button>
      </div>
    );
  }

  const ctaText = !isTelegram
    ? "Telegram'da buyurtma berish"
    : `Buyurtma berish · ${formatPrice(total, currency)}`;

  return (
    <div className={isTelegram ? 'pb-4' : 'pb-24'}>
      <div className="flex items-end justify-between px-4 pt-[calc(var(--safe-top)+16px)]">
        <h1 className="text-[30px] font-bold tracking-tight">Savatcha</h1>
        <button
          type="button"
          onClick={() => {
            haptic.impact('medium');
            clear();
          }}
          className="pb-1.5 text-[15px] font-medium text-danger"
        >
          Tozalash
        </button>
      </div>

      <div className="flex flex-col gap-3 px-4 pt-3">
        <CartList />
        <OrderBump />
        <CheckoutForm errors={errors} />

        <GlassCard>
          <div className="flex justify-between text-[15px]">
            <span className="text-hint">Mahsulotlar ({count} ta)</span>
            <span className="font-medium">{formatPrice(subtotal, currency)}</span>
          </div>
          {bump && (
            <div className="mt-2 flex justify-between gap-3 text-[15px]">
              <span className="text-hint">{bump.title}</span>
              <span className="shrink-0 font-medium">+{formatPrice(bump.price, currency)}</span>
            </div>
          )}
          <div className="my-3 h-px bg-hint/20" />
          <div className="flex items-baseline justify-between">
            <span className="text-[16px] font-semibold">Jami</span>
            <span className="text-[26px] font-bold tracking-tight">{formatPrice(total, currency)}</span>
          </div>
        </GlassCard>

        {config?.paymentNote && (
          <p className="flex gap-2 px-1 text-[13px] leading-snug text-hint">
            <InfoIcon size={16} className="mt-px shrink-0" />
            {config.paymentNote}
          </p>
        )}

        {!acceptingOrders && (
          <GlassCard className="text-[14px] text-warning">
            Do&apos;kon hozircha onlayn buyurtma qabul qilmayapti. Iltimos, menejerga yozing.
          </GlassCard>
        )}

        {!isTelegram && (
          <GlassCard className="text-[14px] leading-snug">
            Buyurtma berish uchun ilovani <b>Telegram</b> orqali oching: buyurtma xavfsiz tarzda sizning
            profilingizdan yuboriladi.
          </GlassCard>
        )}
      </div>

      <StickyCTA
        text={ctaText}
        onClick={submit}
        active={productId === null && successOrder === null}
        loading={submitting}
        disabled={isTelegram && (!acceptingOrders || count === 0)}
        shine
        className="fixed inset-x-0 bottom-[calc(var(--safe-bottom)+86px)] z-20 mx-auto max-w-[480px] px-4"
      />
    </div>
  );
}
