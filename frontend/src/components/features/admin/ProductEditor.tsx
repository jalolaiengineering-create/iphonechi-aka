'use client';

import { useEffect, useMemo, useState } from 'react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ImagePicker } from '@/components/ui/ImagePicker';
import { Field, Input, Textarea } from '@/components/ui/Input';
import { StickyCTA } from '@/components/ui/StickyCTA';
import { Switch } from '@/components/ui/Switch';
import { useImageUpload } from '@/hooks/useImageUpload';
import { useTelegram } from '@/hooks/useTelegram';
import { adminApi, resolveImage } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAdminStore } from '@/store/adminStore';
import { useShopStore } from '@/store/shopStore';
import { useUiStore } from '@/store/uiStore';
import type { ProductInput } from '@/types/shop';

type FormState = {
  name: string;
  category: string;
  price: string;
  oldPrice: string;
  specs: string;
  description: string;
  inStock: boolean;
};

type FormErrors = Partial<Record<'name' | 'price' | 'oldPrice', string>>;

const EMPTY: FormState = { name: '', category: '', price: '', oldPrice: '', specs: '', description: '', inStock: true };

const groupDigits = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const onlyDigits = (value: string) => value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12);

/** Mahsulot qo'shish / tahrirlash oynasi (admin). */
export function ProductEditor() {
  const editor = useUiStore((s) => s.editor);
  const closeEditor = useUiStore((s) => s.closeEditor);
  const products = useAdminStore((s) => s.products);
  const upsertProduct = useAdminStore((s) => s.upsertProduct);
  const removeProduct = useAdminStore((s) => s.removeProduct);
  const refreshShop = useShopStore((s) => s.refreshProducts);
  const currency = useShopStore((s) => s.config?.currency) ?? "so'm";
  const { isTelegram, haptic, showAlert, showConfirm } = useTelegram();
  const image = useImageUpload('products');
  const { reset: resetImage } = image;

  const open = editor?.kind === 'product';
  const productId = editor?.kind === 'product' ? editor.id : null;
  const isNew = productId === null;

  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  // Oyna ochilganda formani to'ldiramiz
  useEffect(() => {
    if (!open) return;
    const product = productId !== null ? useAdminStore.getState().products.find((p) => p.id === productId) : null;
    setErrors({});
    if (product) {
      setForm({
        name: product.name,
        category: product.category,
        price: String(product.price),
        oldPrice: product.oldPrice ? String(product.oldPrice) : '',
        specs: product.specs.join('\n'),
        description: product.description ?? '',
        inStock: product.inStock,
      });
      resetImage(resolveImage(product.image), product.imageRef);
    } else {
      setForm(EMPTY);
      resetImage(null, null);
    }
  }, [open, productId, resetImage]);

  const categories = useMemo(() => [...new Set(products.map((p) => p.category))].slice(0, 10), [products]);

  const update = (patch: Partial<FormState>) => setForm((prev) => ({ ...prev, ...patch }));

  const save = async () => {
    if (saving || image.uploading) return;
    const price = Number(form.price);
    const oldPrice = form.oldPrice ? Number(form.oldPrice) : null;
    const found: FormErrors = {};
    if (form.name.trim().length < 2) found.name = 'Mahsulot nomini kiriting';
    if (!price) found.price = 'Narxni kiriting';
    if (oldPrice !== null && oldPrice <= price) found.oldPrice = "Eski narx joriy narxdan katta bo'lishi kerak";
    setErrors(found);
    if (Object.keys(found).length) {
      haptic.notify('error');
      return;
    }

    const input: ProductInput = {
      name: form.name.trim(),
      category: form.category.trim() || 'Boshqa',
      price,
      oldPrice,
      specs: form.specs
        .split('\n')
        .map((s) => s.replace(/^[•\-*\s]+/, '').trim())
        .filter(Boolean),
      description: form.description.trim(),
      inStock: form.inStock,
      image: image.ref,
    };

    setSaving(true);
    try {
      const saved =
        productId === null ? await adminApi.createProduct(input) : await adminApi.updateProduct(productId, input);
      upsertProduct(saved);
      refreshShop();
      haptic.notify('success');
      closeEditor();
    } catch (err) {
      haptic.notify('error');
      showAlert(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (productId === null) return;
    const ok = await showConfirm(`«${form.name}» o'chirilsinmi? U katalogdan yo'qoladi.`);
    if (!ok) return;
    try {
      await adminApi.deleteProduct(productId);
      removeProduct(productId);
      refreshShop();
      haptic.notify('success');
      closeEditor();
    } catch (err) {
      showAlert(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    }
  };

  const cta = (
    <StickyCTA
      text={isNew ? "Mahsulotni qo'shish" : 'Saqlash'}
      onClick={save}
      active={open}
      loading={saving}
      disabled={image.uploading}
    />
  );

  return (
    <>
      {isTelegram && cta}
      <BottomSheet
        open={open}
        onClose={closeEditor}
        label={isNew ? 'Yangi mahsulot' : 'Mahsulotni tahrirlash'}
        footer={isTelegram ? undefined : cta}
      >
        <div className="flex flex-col gap-4 px-4 pb-6">
          <h2 className="pr-10 text-[22px] font-bold tracking-tight">
            {isNew ? 'Yangi mahsulot' : 'Mahsulotni tahrirlash'}
          </h2>

          <ImagePicker
            label="Mahsulot rasmi"
            preview={image.preview}
            uploading={image.uploading}
            onPick={image.pick}
            onRemove={image.clear}
          />

          <Field label="Nomi" htmlFor="pe-name" error={errors.name}>
            <Input
              id="pe-name"
              value={form.name}
              onChange={(e) => update({ name: e.target.value })}
              placeholder="iPhone 15 Pro 256GB Natural Titanium"
              maxLength={120}
              invalid={Boolean(errors.name)}
            />
          </Field>

          <Field label="Kategoriya" htmlFor="pe-category">
            <Input
              id="pe-category"
              value={form.category}
              onChange={(e) => update({ category: e.target.value })}
              placeholder="iPhone, Samsung, Aksessuarlar..."
              maxLength={40}
            />
          </Field>
          {categories.length > 0 && (
            <div className="no-scrollbar -mt-2 flex gap-2 overflow-x-auto">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => update({ category: c })}
                  className={cn(
                    'h-8 shrink-0 rounded-full px-3 text-[13px] font-semibold',
                    form.category === c ? 'bg-accent text-accent-fg' : 'glass'
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label={`Narx (${currency})`} htmlFor="pe-price" error={errors.price}>
              <Input
                id="pe-price"
                inputMode="numeric"
                value={groupDigits(form.price)}
                onChange={(e) => update({ price: onlyDigits(e.target.value) })}
                placeholder="12 500 000"
                invalid={Boolean(errors.price)}
              />
            </Field>
            <Field label="Eski narx" htmlFor="pe-old" error={errors.oldPrice}>
              <Input
                id="pe-old"
                inputMode="numeric"
                value={groupDigits(form.oldPrice)}
                onChange={(e) => update({ oldPrice: onlyDigits(e.target.value) })}
                placeholder="Ixtiyoriy"
                invalid={Boolean(errors.oldPrice)}
              />
            </Field>
          </div>
          <p className="-mt-2 px-1 text-[12px] leading-snug text-hint">
            Eski narxni faqat mahsulot haqiqatan avval shu narxda sotilgan bo&apos;lsa kiriting — katalogda ustidan
            chizilib, chegirma foizi ko&apos;rsatiladi.
          </p>

          <Field label="Xususiyatlar (har biri yangi qatorda)" htmlFor="pe-specs">
            <Textarea
              id="pe-specs"
              value={form.specs}
              onChange={(e) => update({ specs: e.target.value })}
              placeholder={'256 GB xotira\n6.1" OLED ekran\nRasmiy kafolat'}
              className="min-h-[108px]"
            />
          </Field>

          <Field label="Tavsif (ixtiyoriy)" htmlFor="pe-desc">
            <Textarea
              id="pe-desc"
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              placeholder="Qisqa tavsif"
              maxLength={1000}
            />
          </Field>

          <div className="glass flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
            <div>
              <p className="text-[15px] font-semibold">Sotuvda bor</p>
              <p className="text-[12.5px] text-hint">O&apos;chirilsa katalogda «Tugagan» bo&apos;lib turadi</p>
            </div>
            <Switch checked={form.inStock} onChange={(value) => update({ inStock: value })} label="Sotuvda bor" />
          </div>

          {!isNew && (
            <Button variant="danger" fullWidth onClick={remove}>
              Mahsulotni o&apos;chirish
            </Button>
          )}
        </div>
      </BottomSheet>
    </>
  );
}
