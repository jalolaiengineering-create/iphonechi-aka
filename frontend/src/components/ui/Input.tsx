import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

type FieldProps = {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  htmlFor: string;
};

export function Field({ label, error, hint, children, htmlFor }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="px-1 text-[13px] font-medium text-hint">
        {label}
      </label>
      {children}
      {error ? (
        <p className="px-1 text-[13px] text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="px-1 text-[12px] text-hint">{hint}</p>
      ) : null}
    </div>
  );
}

const fieldClass =
  'glass-field w-full rounded-2xl px-4 text-[16px] text-fg placeholder:text-hint/70 outline-none transition-[border-color,box-shadow] focus:border-accent focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--app-accent)_22%,transparent)]';

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ invalid, className, ...props }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(fieldClass, 'h-12', invalid && 'border-danger', className)}
      {...props}
    />
  );
});

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean };

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { invalid, className, ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(fieldClass, 'min-h-[84px] resize-none py-3', invalid && 'border-danger', className)}
      {...props}
    />
  );
});
