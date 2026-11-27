'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTelegramContext } from '@/providers/TelegramProvider';

type ImpactStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';

function safely(fn: () => void) {
  try {
    fn();
  } catch {
    // eski Telegram versiyasida metod bo'lmasligi mumkin
  }
}

/** window.Telegram.WebApp bilan ishlashning yagona nuqtasi. */
export function useTelegram() {
  const { webApp, isTelegram, user, colorScheme, ready } = useTelegramContext();

  const haptic = useMemo(() => {
    const hf = isTelegram ? webApp?.HapticFeedback : undefined;
    return {
      impact: (style: ImpactStyle = 'light') => {
        if (hf) safely(() => hf.impactOccurred(style));
      },
      notify: (type: 'success' | 'error' | 'warning') => {
        if (hf) safely(() => hf.notificationOccurred(type));
      },
      selection: () => {
        if (hf) safely(() => hf.selectionChanged());
      },
    };
  }, [webApp, isTelegram]);

  const showAlert = useCallback(
    (message: string) => {
      if (isTelegram && webApp) safely(() => webApp.showAlert(message));
      else window.alert(message);
    },
    [isTelegram, webApp]
  );

  /** Tasdiqlash oynasi: Telegram'da native popup, brauzerda window.confirm. */
  const showConfirm = useCallback(
    (message: string) =>
      new Promise<boolean>((resolve) => {
        if (isTelegram && webApp) {
          try {
            webApp.showConfirm(message, (confirmed) => resolve(Boolean(confirmed)));
            return;
          } catch {
            // eski versiya: brauzer oynasiga tushamiz
          }
        }
        resolve(window.confirm(message));
      }),
    [isTelegram, webApp]
  );

  const openTelegramLink = useCallback(
    (url: string) => {
      if (isTelegram && webApp) safely(() => webApp.openTelegramLink(url));
      else window.open(url, '_blank', 'noopener');
    },
    [isTelegram, webApp]
  );

  const openLink = useCallback(
    (url: string) => {
      if (isTelegram && webApp) safely(() => webApp.openLink(url));
      else window.open(url, '_blank', 'noopener');
    },
    [isTelegram, webApp]
  );

  const firstName = user?.first_name?.trim() || 'Mehmon';
  const fullName = user ? [user.first_name, user.last_name].filter(Boolean).join(' ').trim() : '';

  return {
    webApp,
    isTelegram,
    user,
    firstName,
    fullName,
    colorScheme,
    ready,
    haptic,
    showAlert,
    showConfirm,
    openTelegramLink,
    openLink,
  };
}

type MainButtonOptions = {
  text: string;
  onClick: () => void;
  active: boolean;
  loading?: boolean;
  disabled?: boolean;
  shine?: boolean;
};

/**
 * Telegram'ning pastki asosiy tugmasi (MainButton). Telegram ichida true qaytaradi:
 * unda HTML tugma chizilmaydi. Brauzerda false: komponent o'zi HTML tugma chizadi.
 */
export function useMainButton({ text, onClick, active, loading = false, disabled = false, shine = false }: MainButtonOptions) {
  const { webApp, isTelegram } = useTelegramContext();
  const handlerRef = useRef(onClick);

  useEffect(() => {
    handlerRef.current = onClick;
  }, [onClick]);

  const button = isTelegram ? webApp?.MainButton : undefined;

  // Matn va holat (ko'rsatishdan oldin o'rnatiladi)
  useEffect(() => {
    if (!button || !active) return;
    safely(() => {
      // hideProgress() tugmani qayta faollashtiradi, shuning uchun avval progress, keyin holat
      if (loading) button.showProgress(false);
      else if (button.isProgressVisible) button.hideProgress();
      button.setParams({ text, is_active: !disabled && !loading, has_shine_effect: shine });
    });
  }, [button, active, text, disabled, loading, shine]);

  // Ko'rsatish va bosish hodisasi
  useEffect(() => {
    if (!button || !active) return;
    const handler = () => handlerRef.current();
    safely(() => {
      button.onClick(handler);
      button.show();
    });
    return () => {
      safely(() => {
        button.offClick(handler);
        button.hideProgress();
        button.hide();
      });
    };
  }, [button, active]);

  return Boolean(button);
}

/** Telegram BackButton: ichki ekran va bottom sheet'larda ko'rsatiladi. */
export function useBackButton(visible: boolean, onClick: () => void) {
  const { webApp, isTelegram } = useTelegramContext();
  const handlerRef = useRef(onClick);

  useEffect(() => {
    handlerRef.current = onClick;
  }, [onClick]);

  useEffect(() => {
    const button = isTelegram ? webApp?.BackButton : undefined;
    if (!button || !visible) return;
    const handler = () => handlerRef.current();
    safely(() => {
      button.onClick(handler);
      button.show();
    });
    return () => {
      safely(() => {
        button.offClick(handler);
        button.hide();
      });
    };
  }, [webApp, isTelegram, visible]);
}
