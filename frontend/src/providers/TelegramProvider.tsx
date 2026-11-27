'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type ColorScheme = 'light' | 'dark';

type TelegramContextValue = {
  webApp: TelegramWebApp | null;
  /** Ilova haqiqatan Telegram ichida ochilganmi (initData bor) */
  isTelegram: boolean;
  user: TelegramWebAppUser | null;
  colorScheme: ColorScheme;
  /** Provayder tekshiruvni tugatdi */
  ready: boolean;
};

const TelegramContext = createContext<TelegramContextValue>({
  webApp: null,
  isTelegram: false,
  user: null,
  colorScheme: 'light',
  ready: false,
});

/**
 * Mini App yuklanganini tekshiradi: ready(), expand(), mavzu (kunduzgi/tungi) va rang sozlamalari.
 * Telegram tashqarisida ham ishlaydi (oddiy brauzerda ko'rib chiqish uchun).
 */
export function TelegramProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<TelegramContextValue>({
    webApp: null,
    isTelegram: false,
    user: null,
    colorScheme: 'light',
    ready: false,
  });

  useEffect(() => {
    const tg = window.Telegram?.WebApp ?? null;
    const isTelegram = Boolean(tg?.initData);
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const resolveScheme = (): ColorScheme =>
      isTelegram && tg ? tg.colorScheme : media.matches ? 'dark' : 'light';

    const applyTheme = () => {
      const scheme = resolveScheme();
      document.documentElement.dataset.theme = scheme;
      document.documentElement.style.colorScheme = scheme;
      if (isTelegram && tg) {
        try {
          tg.setHeaderColor('secondary_bg_color');
          tg.setBackgroundColor('secondary_bg_color');
          tg.setBottomBarColor?.('secondary_bg_color');
        } catch {
          // eski Telegram versiyalari
        }
      }
      setValue((prev) => ({ ...prev, colorScheme: scheme }));
    };

    if (isTelegram && tg) {
      tg.ready();
      tg.expand();
      try {
        // Bottom sheet'ni pastga tortganda ilova yopilib qolmasin
        if (tg.isVersionAtLeast('7.7')) tg.disableVerticalSwipes?.();
      } catch {
        // eski versiya
      }
      tg.onEvent('themeChanged', applyTheme);
    } else {
      media.addEventListener('change', applyTheme);
    }

    applyTheme();
    setValue({
      webApp: tg,
      isTelegram,
      user: isTelegram ? (tg?.initDataUnsafe.user ?? null) : null,
      colorScheme: resolveScheme(),
      ready: true,
    });

    return () => {
      tg?.offEvent('themeChanged', applyTheme);
      media.removeEventListener('change', applyTheme);
    };
  }, []);

  return <TelegramContext.Provider value={value}>{children}</TelegramContext.Provider>;
}

export function useTelegramContext() {
  return useContext(TelegramContext);
}
