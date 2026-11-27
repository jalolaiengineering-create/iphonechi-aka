export {};

declare global {
  interface TelegramWebAppUser {
    id: number;
    first_name: string;
    last_name?: string;
    username?: string;
    language_code?: string;
    photo_url?: string;
    is_premium?: boolean;
  }

  interface TelegramThemeParams {
    bg_color?: string;
    text_color?: string;
    hint_color?: string;
    link_color?: string;
    button_color?: string;
    button_text_color?: string;
    secondary_bg_color?: string;
    header_bg_color?: string;
    accent_text_color?: string;
    section_bg_color?: string;
    destructive_text_color?: string;
  }

  interface TelegramBottomButton {
    text: string;
    isVisible: boolean;
    isActive: boolean;
    isProgressVisible: boolean;
    setText(text: string): TelegramBottomButton;
    show(): TelegramBottomButton;
    hide(): TelegramBottomButton;
    enable(): TelegramBottomButton;
    disable(): TelegramBottomButton;
    showProgress(leaveActive?: boolean): TelegramBottomButton;
    hideProgress(): TelegramBottomButton;
    onClick(callback: () => void): TelegramBottomButton;
    offClick(callback: () => void): TelegramBottomButton;
    setParams(params: {
      text?: string;
      color?: string;
      text_color?: string;
      is_active?: boolean;
      is_visible?: boolean;
      has_shine_effect?: boolean;
    }): TelegramBottomButton;
  }

  interface TelegramBackButton {
    isVisible: boolean;
    show(): TelegramBackButton;
    hide(): TelegramBackButton;
    onClick(callback: () => void): TelegramBackButton;
    offClick(callback: () => void): TelegramBackButton;
  }

  interface TelegramHapticFeedback {
    impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): TelegramHapticFeedback;
    notificationOccurred(type: 'error' | 'success' | 'warning'): TelegramHapticFeedback;
    selectionChanged(): TelegramHapticFeedback;
  }

  interface TelegramCloudStorage {
    setItem(key: string, value: string, callback?: (error: string | null, stored?: boolean) => void): void;
    getItem(key: string, callback: (error: string | null, value?: string) => void): void;
    removeItem(key: string, callback?: (error: string | null, removed?: boolean) => void): void;
  }

  interface TelegramContactResponse {
    responseUnsafe?: {
      contact?: { phone_number: string; first_name?: string; last_name?: string; user_id?: number };
    };
  }

  interface TelegramWebApp {
    initData: string;
    initDataUnsafe: {
      user?: TelegramWebAppUser;
      start_param?: string;
      auth_date?: number;
      hash?: string;
    };
    version: string;
    platform: string;
    colorScheme: 'light' | 'dark';
    themeParams: TelegramThemeParams;
    isExpanded: boolean;
    viewportHeight: number;
    viewportStableHeight: number;
    MainButton: TelegramBottomButton;
    BackButton: TelegramBackButton;
    HapticFeedback: TelegramHapticFeedback;
    CloudStorage: TelegramCloudStorage;
    ready(): void;
    expand(): void;
    close(): void;
    isVersionAtLeast(version: string): boolean;
    setHeaderColor(color: string): void;
    setBackgroundColor(color: string): void;
    setBottomBarColor?(color: string): void;
    disableVerticalSwipes?(): void;
    onEvent(event: string, callback: (...args: unknown[]) => void): void;
    offEvent(event: string, callback: (...args: unknown[]) => void): void;
    showAlert(message: string, callback?: () => void): void;
    showConfirm(message: string, callback?: (confirmed: boolean) => void): void;
    openLink(url: string): void;
    openTelegramLink(url: string): void;
    requestContact?(callback?: (shared: boolean, response?: TelegramContactResponse) => void): void;
  }

  interface Window {
    Telegram?: { WebApp: TelegramWebApp };
  }
}
