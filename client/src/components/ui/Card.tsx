import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

export function Card({ className, children, ...props }: CardProps) {
  return (
    <section
      className={cn(
        'rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] p-5 shadow-xs',
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}
