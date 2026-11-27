/**
 * Kichik qiymatlarni saqlash: Telegram CloudStorage (6.9+), bo'lmasa localStorage.
 * localStorage bloklangan bo'lishi mumkin, shuning uchun har bir murojaat try/catch ichida.
 */

function localGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function localSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // saqlab bo'lmasa ham ilova ishlashda davom etadi
  }
}

function cloudStorage(): TelegramCloudStorage | null {
  const tg = window.Telegram?.WebApp;
  try {
    if (tg?.initData && tg.isVersionAtLeast('6.9')) return tg.CloudStorage;
  } catch {
    // eski versiya
  }
  return null;
}

export function storageGet(key: string): Promise<string | null> {
  const cloud = cloudStorage();
  if (!cloud) return Promise.resolve(localGet(key));
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(localGet(key)), 1500);
    try {
      cloud.getItem(key, (error, value) => {
        window.clearTimeout(timer);
        resolve(error ? localGet(key) : value || localGet(key));
      });
    } catch {
      window.clearTimeout(timer);
      resolve(localGet(key));
    }
  });
}

export function storageSet(key: string, value: string) {
  localSet(key, value);
  const cloud = cloudStorage();
  if (!cloud) return;
  try {
    cloud.setItem(key, value);
  } catch {
    // localStorage'da saqlandi
  }
}
