'use client';

import { GlassCard } from '@/components/ui/GlassCard';
import { CallIcon, ChatIcon, ChevronRightIcon, ClockIcon, PinIcon, ShieldIcon, TruckIcon } from '@/components/ui/Icons';
import { useTelegram } from '@/hooks/useTelegram';
import { useShopStore } from '@/store/shopStore';

/** Do'kon ma'lumotlari: faqat .env da to'ldirilgan qatorlar ko'rsatiladi. */
export function ShopInfoCard({ className }: { className?: string }) {
  const config = useShopStore((s) => s.config);
  const { openTelegramLink } = useTelegram();
  if (!config) return null;

  const rows: { icon: React.ReactNode; text: string }[] = [];
  if (config.guaranteeText) rows.push({ icon: <ShieldIcon size={19} />, text: config.guaranteeText });
  if (config.deliveryNote) rows.push({ icon: <TruckIcon size={19} />, text: config.deliveryNote });
  if (config.address) rows.push({ icon: <PinIcon size={19} />, text: config.address });
  if (config.workingHours) rows.push({ icon: <ClockIcon size={19} />, text: config.workingHours });

  if (!rows.length && !config.phone && !config.supportUsername) return null;

  return (
    <div className={className}>
      <GlassCard padded={false} className="divide-y divide-hint/15 overflow-hidden">
        {rows.map((row) => (
          <div key={row.text} className="flex items-start gap-3 px-4 py-3.5">
            <span className="mt-px text-accent">{row.icon}</span>
            <p className="text-[14.5px] leading-snug">{row.text}</p>
          </div>
        ))}
        {config.phone && (
          <a href={`tel:${config.phone.replace(/[^\d+]/g, '')}`} className="flex items-center gap-3 px-4 py-3.5">
            <span className="text-accent">
              <CallIcon size={19} />
            </span>
            <span className="flex-1 text-[14.5px]">{config.phone}</span>
            <ChevronRightIcon size={18} className="text-hint" />
          </a>
        )}
        {config.supportUsername && (
          <button
            type="button"
            onClick={() => openTelegramLink(`https://t.me/${config.supportUsername}`)}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
          >
            <span className="text-accent">
              <ChatIcon size={19} />
            </span>
            <span className="flex-1 text-[14.5px]">Menejerga yozish</span>
            <ChevronRightIcon size={18} className="text-hint" />
          </button>
        )}
      </GlassCard>
    </div>
  );
}
