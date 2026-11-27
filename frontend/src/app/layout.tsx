import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Inter } from 'next/font/google';
import '@/styles/globals.css';
import { TelegramProvider } from '@/providers/TelegramProvider';

const inter = Inter({ subsets: ['latin', 'cyrillic'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  title: 'IPHONECHI AKA',
  description: "Telefonlar do'koni — Telegram Mini App",
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

/**
 * Birinchi chizishdan oldin kunduzgi/tungi rejimni aniqlaydi (oq "miltillash" bo'lmasin):
 * Telegram URL'dagi tgWebAppThemeParams fon rangidan, bo'lmasa tizim sozlamasidan.
 */
const themeBootstrap = `(function(){try{var s;var h=decodeURIComponent(location.hash.slice(1));var m=h.match(/tgWebAppThemeParams=(\\{[^}]*\\})/);if(m){var p=JSON.parse(m[1]);var c=(p.bg_color||'').replace('#','');if(c.length===6){var r=parseInt(c.substr(0,2),16),g=parseInt(c.substr(2,2),16),b=parseInt(c.substr(4,2),16);s=(0.299*r+0.587*g+0.114*b)<120?'dark':'light';}}if(!s){s=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=s;}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>
        <TelegramProvider>{children}</TelegramProvider>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </body>
    </html>
  );
}
