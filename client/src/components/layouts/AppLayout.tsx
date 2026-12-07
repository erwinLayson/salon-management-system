import { Scissors } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { cn } from '@/utils/cn';

interface AppLayoutProps {
  children: ReactNode;
}

const navItems = [
  { to: '/', label: 'Overview', end: true },
  { to: '/architecture', label: 'Architecture', end: false },
];

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <a
        href="#main-heading"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-md bg-[var(--brand)] px-3 py-2 text-sm font-medium text-[var(--brand-ink)]"
      >
        Skip to main content
      </a>

      <header className="border-b border-[var(--border-color)] bg-[var(--surface-card)]">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-[var(--ink)] no-underline"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand)] text-[var(--brand-ink)]">
              <Scissors className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="text-lg">SalonEase</span>
          </Link>

          <nav aria-label="Primary">
            <ul className="m-0 flex list-none flex-wrap items-center gap-2 p-0">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex min-h-9 items-center rounded-lg border px-3 py-1.5 text-sm font-medium no-underline transition-colors',
                        isActive
                          ? 'border-[var(--brand)] bg-[var(--surface-subtle)] font-semibold text-[var(--brand)]'
                          : 'border-transparent text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]',
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-[var(--border-color)] bg-[var(--surface-card)]">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-[var(--ink-muted)] sm:px-6">
          <span>SalonEase &mdash; Web-Based Salon Management System</span>
          <span>Phase 1 Foundation &bull; React + Express + MySQL</span>
        </div>
      </footer>
    </div>
  );
}
