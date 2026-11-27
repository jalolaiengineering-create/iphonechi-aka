'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { BagIcon, CallIcon, CheckIcon, PhoneIcon, SearchIcon, SparkleIcon, TagIcon, UserIcon } from '@/components/ui/Icons';
import { useTelegram } from '@/hooks/useTelegram';
import { content, customersText } from '@/lib/content';
import { cn } from '@/lib/utils';

const slides = content.onboarding.slides;

/** Birinchi kirishda bir marta ko'rsatiladigan 3 ta slayd. */
export function Onboarding({ onFinish }: { onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const { haptic } = useTelegram();
  const isLast = index === slides.length - 1;

  const go = (next: number) => {
    if (next < 0 || next >= slides.length || next === index) return;
    setDirection(next > index ? 1 : -1);
    setIndex(next);
    haptic.selection();
  };

  const finish = () => {
    haptic.impact('medium');
    onFinish();
  };

  const slide = slides[index];
  const text = index === 2 ? customersText() : slide.text;

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[480px] flex-col overflow-hidden px-6 pb-[calc(var(--safe-bottom)+20px)] pt-[calc(var(--safe-top)+12px)]">
      <div className="flex h-10 justify-end">
        {!isLast && (
          <button type="button" onClick={finish} className="px-2 text-[15px] font-medium text-hint">
            {content.onboarding.skip}
          </button>
        )}
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col justify-center">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={index}
            custom={direction}
            variants={{
              enter: (d: number) => ({ x: d * 80, opacity: 0 }),
              center: { x: 0, opacity: 1 },
              exit: (d: number) => ({ x: d * -80, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60 || info.velocity.x < -400) go(index + 1);
              else if (info.offset.x > 60 || info.velocity.x > 400) go(index - 1);
            }}
            className="flex touch-pan-y flex-col items-center text-center"
          >
            <div className="flex h-[300px] w-full items-center justify-center">
              {index === 0 && <ArtCatalog />}
              {index === 1 && <ArtSteps />}
              {index === 2 && <ArtCommunity />}
            </div>
            <h1 className="mt-6 text-balance text-[28px] font-bold leading-[1.15] tracking-tight">{slide.title}</h1>
            <p className="mt-3 max-w-[320px] text-balance text-[16px] leading-relaxed text-hint">{text}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex flex-col items-center gap-6">
        <div className="flex gap-2" role="tablist" aria-label="Slaydlar">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`${i + 1}-slayd`}
              onClick={() => go(i)}
              className={cn('h-2 rounded-full transition-all duration-300', i === index ? 'w-6 bg-accent' : 'w-2 bg-hint/35')}
            />
          ))}
        </div>
        <Button size="lg" fullWidth onClick={isLast ? finish : () => go(index + 1)}>
          {isLast ? content.onboarding.start : content.onboarding.next}
        </Button>
      </div>
    </div>
  );
}

/* ---------------- Illyustratsiyalar ---------------- */

function FloatingChip({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={cn('glass-strong absolute flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold', className)}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: [0, -6, 0] }}
      transition={{ opacity: { delay, duration: 0.4 }, y: { delay, duration: 4, repeat: Infinity, ease: 'easeInOut' } }}
    >
      {children}
    </motion.div>
  );
}

function ArtCatalog() {
  return (
    <div className="relative h-[280px] w-[280px]">
      <div className="absolute inset-8 rounded-full bg-accent/25 blur-3xl" />
      <motion.div
        className="glass-strong sheen absolute left-1/2 top-1/2 h-[240px] w-[124px] -translate-x-1/2 -translate-y-1/2 rounded-[30px] p-2"
        initial={{ rotate: -14, scale: 0.9 }}
        animate={{ rotate: -8, scale: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 14 }}
      >
        <div className="h-full w-full rounded-[23px] bg-[linear-gradient(160deg,var(--app-accent),#8b5cf6_55%,#ec4899)] p-3">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-black/25" />
          <div className="mt-5 space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-2 rounded-xl bg-white/25 p-1.5">
                <div className="h-7 w-7 rounded-lg bg-white/50" />
                <div className="flex-1 space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-white/60" />
                  <div className="h-1.5 w-2/3 rounded-full bg-white/40" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
      <FloatingChip className="left-0 top-10" delay={0.15}>
        <PhoneIcon size={16} className="text-accent" /> Modellar
      </FloatingChip>
      <FloatingChip className="right-0 top-24" delay={0.3}>
        <TagIcon size={16} className="text-danger" /> Narxlar
      </FloatingChip>
      <FloatingChip className="bottom-10 left-4" delay={0.45}>
        <SparkleIcon size={16} className="text-warning" /> Xususiyatlar
      </FloatingChip>
    </div>
  );
}

function ArtSteps() {
  const icons = [SearchIcon, BagIcon, CallIcon];
  return (
    <div className="relative flex w-full max-w-[300px] flex-col gap-3">
      <div className="absolute inset-x-10 inset-y-6 rounded-full bg-accent/20 blur-3xl" />
      {content.steps.map((step, i) => {
        const Icon = icons[i];
        return (
          <motion.div
            key={step.title}
            className="glass-strong sheen relative flex items-center gap-3.5 rounded-[22px] p-3.5 text-left"
            style={{ marginLeft: i * 18, marginRight: (2 - i) * 18 }}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.12, type: 'spring', stiffness: 220, damping: 22 }}
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent text-accent-fg">
              <Icon size={21} />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-accent">{i + 1}-qadam</p>
              <p className="text-[15px] font-semibold leading-tight">{step.title}</p>
              <p className="text-[13px] text-hint">{step.text}</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function ArtCommunity() {
  const positions = [
    'left-[18%] top-[14%] h-16 w-16',
    'right-[16%] top-[8%] h-14 w-14',
    'left-[6%] bottom-[24%] h-14 w-14',
    'right-[8%] bottom-[20%] h-16 w-16',
    'left-[40%] bottom-[4%] h-12 w-12',
  ];
  return (
    <div className="relative h-[280px] w-[280px]">
      <div className="absolute inset-10 rounded-full bg-[#a855f7]/25 blur-3xl" />
      {positions.map((pos, i) => (
        <motion.div
          key={pos}
          className={cn('glass-strong absolute grid place-items-center rounded-full text-hint', pos)}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1, y: [0, -5, 0] }}
          transition={{
            opacity: { delay: 0.08 * i },
            scale: { delay: 0.08 * i, type: 'spring', stiffness: 260, damping: 16 },
            y: { delay: 0.5 + i * 0.3, duration: 3.5, repeat: Infinity, ease: 'easeInOut' },
          }}
        >
          <UserIcon size={22} />
        </motion.div>
      ))}
      <motion.div
        className="absolute left-1/2 top-1/2 grid h-24 w-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[30px] bg-accent text-accent-fg shadow-[0_18px_40px_-12px_var(--app-accent)]"
        initial={{ scale: 0.5, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.2 }}
      >
        <CheckIcon size={44} strokeWidth={2.4} />
      </motion.div>
    </div>
  );
}
