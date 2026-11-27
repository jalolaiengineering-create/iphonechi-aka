'use client';

import { Header } from '@/components/layout/Header';
import { ProductCard, ProductCardSkeleton } from '@/components/features/ProductCard';
import { ShopInfoCard } from '@/components/features/ShopInfoCard';
import { StoriesBar } from '@/components/features/StoriesBar';
import { Button } from '@/components/ui/Button';
import { GlassCard, SectionTitle } from '@/components/ui/GlassCard';
import { BagIcon, BoxIcon, CallIcon, ChevronRightIcon, SearchIcon, SparkleIcon } from '@/components/ui/Icons';
import { content } from '@/lib/content';
import { useShopStore } from '@/store/shopStore';
import { ALL_CATEGORY, SALE_CATEGORY, useUiStore } from '@/store/uiStore';

export function HomeScreen() {
  const products = useShopStore((s) => s.products);
  const status = useShopStore((s) => s.status);
  const setTab = useUiStore((s) => s.setTab);
  const setCategory = useUiStore((s) => s.setCategory);

  const latest = products.filter((p) => p.inStock).slice(0, 8);
  const onSale = products.filter((p) => p.inStock && p.oldPrice).slice(0, 8);
  const loading = status === 'loading' || status === 'idle';

  const openCatalog = (category = ALL_CATEGORY) => {
    setCategory(category);
    setTab('catalog');
  };

  return (
    <div className="pb-4">
      <Header />
      <StoriesBar />

      {/* Asosiy vidjet */}
      <div className="px-4 pt-3">
        <GlassCard className="relative overflow-hidden p-5">
          <div aria-hidden="true" className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-accent/30 blur-3xl" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-accent/12 px-2.5 py-1 text-[12px] font-semibold text-accent">
                <SparkleIcon size={14} />
                {products.length ? `${products.length} ta model` : content.hero.eyebrow}
              </span>
              <h2 className="mt-3 whitespace-pre-line text-[24px] font-bold leading-[1.15] tracking-tight">
                {content.hero.title}
              </h2>
              <p className="mt-2 text-[14px] leading-snug text-hint">{content.hero.text}</p>
              <Button className="mt-4" onClick={() => openCatalog()}>
                {content.hero.cta}
                <ChevronRightIcon size={18} />
              </Button>
            </div>
            <HeroPhone />
          </div>
        </GlassCard>
      </div>

      {/* Qanday ishlaydi */}
      <div className="grid grid-cols-3 gap-2.5 px-4 pt-3">
        {content.steps.map((step, i) => {
          const Icon = [SearchIcon, BagIcon, CallIcon][i];
          return (
            <GlassCard key={step.title} padded={false} className="flex flex-col gap-2 p-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent/12 text-accent">
                <Icon size={19} />
              </span>
              <div>
                <p className="text-[13px] font-semibold leading-tight">{step.title}</p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-hint">{step.text}</p>
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* Yangi kelganlar */}
      {(loading || latest.length > 0) && (
        <section className="pt-6">
          <SectionTitle
            title="Yangi kelganlar"
            action={
              <button type="button" onClick={() => openCatalog()} className="text-[15px] font-medium text-accent">
                Barchasi
              </button>
            }
          />
          <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-2 scroll-px-4">
            {loading
              ? Array.from({ length: 3 }, (_, i) => <ProductCardSkeleton key={i} variant="compact" />)
              : latest.map((p) => <ProductCard key={p.id} product={p} variant="compact" />)}
          </div>
        </section>
      )}

      {/* Chegirmadagilar (faqat haqiqiy eski narx kiritilganda) */}
      {onSale.length > 0 && (
        <section className="pt-4">
          <SectionTitle
            title="Chegirmada"
            action={
              <button type="button" onClick={() => openCatalog(SALE_CATEGORY)} className="text-[15px] font-medium text-accent">
                Barchasi
              </button>
            }
          />
          <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-2 scroll-px-4">
            {onSale.map((p) => (
              <ProductCard key={p.id} product={p} variant="compact" />
            ))}
          </div>
        </section>
      )}

      {status === 'ready' && products.length === 0 && (
        <div className="px-4 pt-6">
          <GlassCard className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent/12 text-accent">
              <BoxIcon size={22} />
            </span>
            <div>
              <p className="text-[15px] font-semibold">Mahsulotlar tez orada qo&apos;shiladi</p>
              <p className="text-[13px] text-hint">Biroz vaqtdan so&apos;ng qayta kiring.</p>
            </div>
          </GlassCard>
        </div>
      )}

      <ShopInfoCard className="px-4 pt-6" />
    </div>
  );
}

function HeroPhone() {
  return (
    <div aria-hidden="true" className="relative mr-1 shrink-0">
      <div className="glass-strong sheen h-[150px] w-[78px] rotate-[8deg] rounded-[22px] p-[5px]">
        <div className="h-full w-full rounded-[17px] bg-[linear-gradient(165deg,var(--app-accent),#8b5cf6_60%,#ec4899)]">
          <div className="mx-auto h-1 w-7 translate-y-2 rounded-full bg-black/25" />
        </div>
      </div>
    </div>
  );
}
