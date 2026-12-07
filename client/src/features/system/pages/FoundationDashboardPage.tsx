import { Activity, Database, Layers, RefreshCw, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusIndicator } from '@/components/shared/StatusIndicator';
import { useHealthCheck } from '@/hooks/useHealthCheck';
import { getApiErrorMessage } from '@/lib/axios';

const plannedModules = [
  { name: 'Auth & RBAC', phase: 'Phase 2', status: 'Pending' },
  { name: 'Employees', phase: 'Phase 3', status: 'Pending' },
  { name: 'Customers', phase: 'Phase 4', status: 'Pending' },
  { name: 'Services', phase: 'Phase 5', status: 'Pending' },
  { name: 'Appointments', phase: 'Phase 6', status: 'Pending' },
  { name: 'Transactions (POS)', phase: 'Phase 7', status: 'Pending' },
  { name: 'Inventory', phase: 'Phase 8', status: 'Pending' },
  { name: 'Analytics & Reports', phase: 'Phase 9', status: 'Pending' },
];

export function FoundationDashboardPage() {
  const { data, isLoading, isFetching, isError, error, refetch } = useHealthCheck();

  const handleRefresh = async () => {
    const result = await refetch();
    if (result.isError) {
      toast.error(getApiErrorMessage(result.error, 'Failed to reach SalonEase API'));
      return;
    }
    if (result.data?.status === 'ok') {
      toast.success('API and MySQL connection verified');
    } else {
      toast.error('API responded, but MySQL connection is degraded');
    }
  };

  const apiState = isLoading ? 'loading' : isError || data?.status !== 'ok' ? 'error' : 'healthy';
  const apiLabel = isLoading
    ? 'Checking API...'
    : isError
      ? 'API Unreachable'
      : data?.status === 'ok'
        ? 'API Operational'
        : 'API Degraded';

  const dbState = isLoading
    ? 'loading'
    : isError || data?.database.status !== 'connected'
      ? 'error'
      : 'healthy';
  const dbLabel = isLoading
    ? 'Checking MySQL...'
    : data?.database.status === 'connected'
      ? `MySQL Connected (${data.database.name})`
      : 'MySQL Disconnected';

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Badge>Phase 1 &bull; Project Initialization</Badge>
          <h1 id="main-heading" tabIndex={-1} className="text-3xl font-bold tracking-tight">
            SalonEase System Foundation
          </h1>
          <p className="max-w-2xl text-sm text-[var(--ink-muted)] sm:text-base">
            Core React + TypeScript frontend, Express REST API, and MySQL connection pool are
            initialized for incremental module development.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={() => void handleRefresh()}
          disabled={isFetching}
        >
          <RefreshCw
            className={isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
            aria-hidden="true"
          />
          <span>{isFetching ? 'Checking...' : 'Verify Connection'}</span>
        </Button>
      </section>

      <section aria-labelledby="health-heading" className="grid gap-4 md:grid-cols-3">
        <h2 id="health-heading" className="sr-only">
          Live Infrastructure Status
        </h2>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              <Activity className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              Express REST API
            </span>
            <StatusIndicator state={apiState} label={apiLabel} />
          </div>
          <p className="text-sm text-[var(--ink-muted)]">
            {isError
              ? getApiErrorMessage(error, 'Start the backend server on port 5000 to verify.')
              : data
                ? `Environment: ${data.environment} • Uptime: ${data.uptimeSeconds}s`
                : 'Connecting to /api/health endpoint...'}
          </p>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              <Database className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              MySQL Connection Pool
            </span>
            <StatusIndicator state={dbState} label={dbLabel} />
          </div>
          <p className="text-sm text-[var(--ink-muted)]">
            {data?.database.status === 'connected'
              ? `Server version: ${data.database.version ?? 'Available'}`
              : (data?.database.error ?? 'Waiting for database ping via mysql2/promise...')}
          </p>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              Security &amp; Validation
            </span>
            <Badge variant="success">Configured</Badge>
          </div>
          <p className="text-sm text-[var(--ink-muted)]">
            Helmet, CORS credentials, rate limiting, Zod validation, and JWT/RBAC middleware
            scaffolding are active.
          </p>
        </Card>
      </section>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
            <h2 className="text-lg font-semibold">Module Delivery Roadmap</h2>
          </div>
          <span className="text-xs text-[var(--ink-muted)]">Phases 2&ndash;9 ready to build</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">SalonEase development phases and module status</caption>
            <thead>
              <tr className="border-b border-[var(--border-color)] text-xs uppercase tracking-wide text-[var(--ink-muted)]">
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Module
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Target Phase
                </th>
                <th scope="col" className="py-2.5 font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {plannedModules.map((module) => (
                <tr
                  key={module.name}
                  className="border-b border-[var(--border-color)] last:border-b-0"
                >
                  <td className="py-2.5 pr-4 font-medium">{module.name}</td>
                  <td className="py-2.5 pr-4 text-[var(--ink-muted)]">{module.phase}</td>
                  <td className="py-2.5">
                    <Badge>{module.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
