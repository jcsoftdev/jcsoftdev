import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger';
type Size = 'sm' | 'md';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-action text-on-action hover:bg-action-strong',
  secondary: 'border border-line-strong text-ink hover:border-ink-muted hover:bg-rail',
  quiet: 'text-ink-soft hover:bg-rail hover:text-ink',
  danger: 'bg-danger text-canvas hover:opacity-90',
};

const SIZES: Record<Size, string> = {
  sm: 'min-h-8 px-2.5 text-sm',
  md: 'min-h-10 px-4 text-base',
};

export function buttonClass(variant: Variant = 'primary', size: Size = 'md'): string {
  return [
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap',
    'transition-colors duration-150 disabled:pointer-events-none disabled:opacity-55',
    VARIANTS[variant],
    SIZES[size],
  ].join(' ');
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function Button({ variant, size, className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}
