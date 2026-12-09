import { formatMoney } from "../../lib/dateFormat.ts";
import type { RevenueTrendPoint } from "../../types/salon.ts";

interface RevenueChartProps {
    data: RevenueTrendPoint[];
    periodLabel: string;
}

export function RevenueChart({ data, periodLabel }: RevenueChartProps) {
    const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);

    if (data.length === 0) {
        return (
            <div className="flex h-52 items-center justify-center rounded-xl bg-salon-cream/60 text-sm text-salon-charcoal/65">
                No payment records available for this period yet.
            </div>
        );
    }

    return (
        <div
            role="region"
            aria-label={`Revenue trend chart (${periodLabel})`}
            className="space-y-3"
        >
            <div className="overflow-x-auto pb-1">
                <div
                    className="grid min-w-[420px] items-end gap-2 pt-6"
                    style={{
                        gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
                    }}
                >
                    {data.map((point) => {
                        const heightPct =
                            point.revenue > 0
                                ? Math.max(
                                      Math.round((point.revenue / maxRevenue) * 100),
                                      8,
                                  )
                                : 3;
                        return (
                            <div
                                key={point.key}
                                className="group flex flex-col items-center gap-1.5"
                            >
                                <div className="relative flex h-40 w-full items-end justify-center rounded-t-lg bg-salon-cream/55 px-1">
                                    <span className="pointer-events-none absolute -top-6 z-10 hidden whitespace-nowrap rounded-md bg-salon-charcoal px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs group-hover:block">
                                        {formatMoney(point.revenue)} (
                                        {point.transactions})
                                    </span>
                                    <div
                                        title={`${point.label}: ${formatMoney(point.revenue)} (${point.transactions} payments)`}
                                        className={`w-full max-w-8 rounded-t-md transition-all ${
                                            point.revenue > 0
                                                ? "bg-salon-teal group-hover:bg-salon-teal-dark"
                                                : "bg-salon-beige/40"
                                        }`}
                                        style={{ height: `${heightPct}%` }}
                                    />
                                </div>
                                <span className="max-w-full truncate text-[10px] font-medium text-salon-charcoal/70">
                                    {point.label}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
