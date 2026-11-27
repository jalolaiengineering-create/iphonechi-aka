'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { AppBackground } from '@/components/layout/AppBackground';
import { Onboarding } from '@/components/features/Onboarding';
import { useTelegram } from '@/hooks/useTelegram';
import { storageGet, storageSet } from '@/lib/storage';
import { useShopStore } from '@/store/shopStore';

const ONBOARDING_KEY = 'onboarding_done';

type OnboardingState = 'checking' | 'show' | 'done';

/** Bosh sahifa: onboarding (faqat birinchi marta) yoki asosiy ilova. */
export default function Page() {
  const { ready } = useTelegram();
  const load = useShopStore((s) => s.load);
  const [onboarding, setOnboarding] = useState<OnboardingState>('checking');

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    storageGet(ONBOARDING_KEY).then((value) => {
      if (!cancelled) setOnboarding(value === '1' ? 'done' : 'show');
    });
    return () => {
      cancelled = true;
    };
  }, [ready]);

  const finishOnboarding = () => {
    storageSet(ONBOARDING_KEY, '1');
    setOnboarding('done');
  };

  return (
    <>
      <AppBackground />
      {onboarding === 'show' && <Onboarding onFinish={finishOnboarding} />}
      {onboarding === 'done' && <AppShell />}
    </>
  );
}
