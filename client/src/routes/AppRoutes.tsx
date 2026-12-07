import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { ArchitecturePage } from '@/features/system/pages/ArchitecturePage';
import { FoundationDashboardPage } from '@/features/system/pages/FoundationDashboardPage';

const routeTitles: Record<string, string> = {
  '/': 'Overview | SalonEase',
  '/architecture': 'Architecture | SalonEase',
};

function NotFoundPage() {
  return (
    <Card className="mx-auto max-w-lg space-y-4 text-center">
      <h1 id="main-heading" tabIndex={-1} className="text-2xl font-bold">
        Page Not Found
      </h1>
      <p className="text-sm text-[var(--ink-muted)]">
        The requested view does not exist yet or the URL is incorrect.
      </p>
      <Link
        to="/"
        className="inline-flex min-h-9 items-center justify-center rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-medium text-[var(--brand-ink)] no-underline"
      >
        Return to Overview
      </Link>
    </Card>
  );
}

export function AppRoutes() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = routeTitles[pathname] ?? 'Page Not Found | SalonEase';
  }, [pathname]);

  return (
    <Routes>
      <Route path="/" element={<FoundationDashboardPage />} />
      <Route path="/architecture" element={<ArchitecturePage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
