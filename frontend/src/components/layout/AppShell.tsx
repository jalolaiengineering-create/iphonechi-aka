'use client';

import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useCallback, useEffect } from 'react';
import { BottomNavigation } from '@/components/layout/BottomNavigation';
import { AdminPanel } from '@/components/features/admin/AdminPanel';
import { ProductEditor } from '@/components/features/admin/ProductEditor';
import { StoryEditor } from '@/components/features/admin/StoryEditor';
import { CartScreen } from '@/components/features/CartScreen';
import { CatalogScreen } from '@/components/features/CatalogScreen';
import { HomeScreen } from '@/components/features/HomeScreen';
import { OrderSuccess } from '@/components/features/OrderSuccess';
import { ProductSheet } from '@/components/features/ProductSheet';
import { ProfileScreen } from '@/components/features/ProfileScreen';
import { StoryViewer } from '@/components/features/StoryViewer';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { useBackButton, useTelegram } from '@/hooks/useTelegram';
import { useAdminStore } from '@/store/adminStore';
import { useShopStore } from '@/store/shopStore';
import { useUiStore, type Tab } from '@/store/uiStore';

const SCREENS: Record<Tab, () => React.ReactElement> = {
  home: HomeScreen,
  catalog: CatalogScreen,
  cart: CartScreen,
  profile: ProfileScreen,
};

export function AppShell() {
  const tab = useUiStore((s) => s.tab);
  const productId = useUiStore((s) => s.productId);
  const storyIndex = useUiStore((s) => s.storyIndex);
  const successOrder = useUiStore((s) => s.successOrder);
  const adminOpen = useUiStore((s) => s.adminOpen);
  const editor = useUiStore((s) => s.editor);
  const isAdmin = useAdminStore((s) => s.isAdmin);
  const status = useShopStore((s) => s.status);
  const error = useShopStore((s) => s.error);
  const load = useShopStore((s) => s.load);
  const { isTelegram } = useTelegram();

  // Foydalanuvchi admin ekanini server tekshiradi (faqat Telegram ichida)
  useEffect(() => {
    if (isTelegram) useAdminStore.getState().check();
  }, [isTelegram]);

  // Admin bo'lmasa panel ochilmaydi
  const showAdmin = adminOpen && isAdmin;

  // Telegram BackButton: eng ustki qatlamni yopadi, oxirida bosh sahifaga qaytaradi
  const backVisible =
    productId !== null || storyIndex !== null || successOrder !== null || editor !== null || showAdmin || tab !== 'home';
  const handleBack = useCallback(() => {
    const ui = useUiStore.getState();
    if (ui.storyIndex !== null) ui.closeStory();
    else if (ui.successOrder) ui.closeSuccess();
    else if (ui.editor) ui.closeEditor();
    else if (ui.productId !== null) ui.closeProduct();
    else if (ui.adminOpen) ui.closeAdmin();
    else ui.setTab('home');
  }, []);
  useBackButton(backVisible, handleBack);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab, showAdmin]);

  const view = showAdmin ? 'admin' : tab;
  const Screen = showAdmin ? AdminPanel : SCREENS[tab];

  return (
    <MotionConfig reducedMotion="user">
      <main
        className={
          showAdmin
            ? 'mx-auto min-h-[var(--tg-viewport-stable-height,100dvh)] max-w-[480px]'
            : 'mx-auto min-h-[var(--tg-viewport-stable-height,100dvh)] max-w-[480px] pb-[var(--nav-space)]'
        }
      >
        {status === 'error' && !showAdmin ? (
          <div className="px-4 pt-[calc(var(--safe-top)+40px)]">
            <GlassCard className="p-6 text-center">
              <p className="text-[17px] font-semibold">Ma&apos;lumotlarni yuklab bo&apos;lmadi</p>
              <p className="mt-1.5 text-[14px] text-hint">{error}</p>
              <Button className="mt-5" onClick={load}>
                Qayta urinish
              </Button>
            </GlassCard>
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              <Screen />
            </motion.div>
          </AnimatePresence>
        )}
      </main>
      {!showAdmin && <BottomNavigation />}
      <ProductSheet />
      <StoryViewer />
      <OrderSuccess />
      {isAdmin && (
        <>
          <ProductEditor />
          <StoryEditor />
        </>
      )}
    </MotionConfig>
  );
}
