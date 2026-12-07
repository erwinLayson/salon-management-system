import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

const layers = [
  {
    layer: 'Routes',
    responsibility: 'Defines versioned REST endpoints and applies auth/validation middleware.',
  },
  {
    layer: 'Controllers',
    responsibility: 'Parses HTTP requests and returns standardized JSON responses.',
  },
  {
    layer: 'Services',
    responsibility: 'Encapsulates salon business rules, scheduling checks, and transactions.',
  },
  {
    layer: 'Repositories',
    responsibility: 'Executes parameterized native SQL queries via mysql2/promise.',
  },
];

export function ArchitecturePage() {
  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <Badge>Architecture &amp; Conventions</Badge>
        <h1 id="main-heading" tabIndex={-1} className="text-3xl font-bold tracking-tight">
          System Architecture
        </h1>
        <p className="max-w-2xl text-sm text-[var(--ink-muted)] sm:text-base">
          SalonEase separates backend responsibilities into MVC + Service + Repository layers and
          organizes the frontend by business feature.
        </p>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold">Backend Layer Responsibilities</h2>
          <dl className="space-y-3 text-sm">
            {layers.map((item) => (
              <div
                key={item.layer}
                className="rounded-lg border border-[var(--border-color)] bg-[var(--surface-subtle)] p-3"
              >
                <dt className="font-semibold">{item.layer}</dt>
                <dd className="mt-1 text-[var(--ink-muted)]">{item.responsibility}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-lg font-semibold">REST API Response Contract</h2>
          <p className="text-sm text-[var(--ink-muted)]">
            Every endpoint returns a predictable JSON envelope with explicit HTTP status codes.
          </p>
          <pre className="overflow-x-auto rounded-lg border border-[var(--border-color)] bg-[var(--surface-subtle)] p-4 text-xs leading-relaxed">
            <code>{`{
  "success": true,
  "message": "SalonEase API and database are operational",
  "data": {
    "status": "ok",
    "database": {
      "status": "connected",
      "name": "salonease_v2"
    }
  }
}`}</code>
          </pre>
        </Card>
      </div>
    </div>
  );
}
