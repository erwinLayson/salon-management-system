import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral:
    'border-[var(--border-color)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]',
  success:
    'border-emerald-700/25 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/30 dark:text-emerald-300',
  warning:
    'border-amber-700/25 bg-amber-500/12 text-amber-800 dark:border-amber-400/30 dark:text-amber-300',
  danger:
    'border-rose-700/25 bg-rose-500/12 text-rose-800 dark:border-rose-400/30 dark:text-rose-300',
};

export function Badge({ variant = 'neutral', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
