import { cn } from '@/lib/utils';

type GlassCardProps = React.HTMLAttributes<HTMLDivElement> & {
  strong?: boolean;
  padded?: boolean;
};

export function GlassCard({ strong = false, padded = true, className, children, ...props }: GlassCardProps) {
  return (
    <div
      className={cn(strong ? 'glass-strong' : 'glass', 'sheen rounded-[22px]', padded && 'p-4', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function SectionTitle({
  title,
  action,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center justify-between px-4 pb-2.5', className)}>
      <h2 className="text-[19px] font-bold tracking-tight">{title}</h2>
      {action}
    </div>
  );
}
