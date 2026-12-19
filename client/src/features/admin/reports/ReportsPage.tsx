import { useQuery } from "@tanstack/react-query";
import { Banknote, BarChart3, Scissors, TrendingUp } from "lucide-react";
import { useState } from "react";
import { RevenueChart } from "../../../components/common/RevenueChart.tsx";
import { StatCard } from "../../../components/common/StatCard.tsx";
import { useI18n } from "../../../i18n/useI18n.ts";
import { apiRequest } from "../../../lib/api.ts";
import { formatMoney, todayDateStr } from "../../../lib/dateFormat.ts";
import type { AdminDashboardData } from "../../../types/salon.ts";

export function ReportsPage() {
    const { t } = useI18n();
    const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">(
        "monthly",
    );
    const [anchorDate, setAnchorDate] = useState(() => todayDateStr());

    const { data, isLoading, isError } = useQuery({
        queryKey: ["dashboard", "admin", "reports", period, anchorDate],
        queryFn: () =>
            apiRequest<AdminDashboardData>(
                `/dashboard/admin?period=${period}&date=${anchorDate}`,
            ),
    });

    const analytics = data?.revenueAnalytics;

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                        Owner Financial Intelligence
                    </p>
                    <h1 className="mt-0.5 font-serif text-2xl font-semibold text-salon-charcoal">
                        {t.nav.reports}
                    </h1>
                    <p className="text-sm text-salon-charcoal/70">
                        Revenue trends, payment channel mix, and top-performing
                        treatments
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div
                        role="group"
                        aria-label="Report period"
                        className="inline-flex rounded-full border border-salon-beige/65 bg-salon-cream p-1"
                    >
                        {(["daily", "weekly", "monthly"] as const).map((p) => (
                            <button
                                key={p}
                                type="button"
                                aria-pressed={period === p}
                                onClick={() => setPeriod(p)}
                                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                                    period === p
                                        ? "bg-salon-teal text-white"
                                        : "text-salon-charcoal/75 hover:text-salon-teal"
                                }`}
                            >
                                {p}
                            </button>
                        ))}
                    </div>
                    <label htmlFor="reports-anchor-date" className="sr-only">
                        Report reference date
                    </label>
                    <input
                        id="reports-anchor-date"
                        type="date"
                        value={anchorDate}
                        onChange={(e) => {
                            if (e.target.value) setAnchorDate(e.target.value);
                        }}
                        className="rounded-xl border border-salon-beige bg-white px-3 py-2 text-sm text-salon-charcoal focus:border-salon-teal"
                    />
                </div>
            </div>

            {isLoading && (
                <div className="rounded-2xl border border-salon-beige/65 bg-white p-8 text-center text-sm text-salon-charcoal/65">
                    Generating salon report...
                </div>
            )}

            {isError && (
<<<<<<< HEAD
                <div className="rounded-xl border border-salon-beige bg-white p-5 text-sm text-salon-charcoal/80">
=======
                <div
                    role="alert"
                    className="rounded-xl border border-salon-error-border bg-salon-error-bg p-5 text-sm text-salon-error"
                >
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                    Unable to load report data right now.
                </div>
            )}

            {data && analytics && (
                <>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <StatCard
                            label="Period Payments Received"
                            value={formatMoney(analytics.periodRevenue)}
                            hint={`${analytics.periodTransactions} recorded transactions`}
                            icon={Banknote}
                            highlight
                        />
                        <StatCard
                            label="This Week Revenue"
                            value={formatMoney(analytics.weeklyRevenue)}
                            icon={TrendingUp}
                        />
                        <StatCard
                            label="This Month Revenue"
                            value={formatMoney(analytics.monthlyRevenue)}
                            icon={BarChart3}
                        />
                        <StatCard
                            label="Open Unpaid Balance"
                            value={formatMoney(analytics.outstandingBalance)}
                            hint="Scheduled / completed without payment"
                            icon={Scissors}
                        />
                    </div>

                    <div className="rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs">
                        <h2 className="font-serif text-xl font-semibold text-salon-charcoal">
                            Payment Trend ({analytics.periodStart} to{" "}
                            {analytics.periodEnd})
                        </h2>
                        <div className="mt-4">
                            <RevenueChart
                                data={analytics.trends}
                                periodLabel={period}
                            />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs">
                        <h2 className="font-serif text-xl font-semibold text-salon-charcoal">
                            Service Performance Breakdown
                        </h2>
                        <div className="table-wrapper mt-3">
                            <table className="responsive-table text-left text-sm">
                                <thead>
                                    <tr className="text-xs font-semibold uppercase tracking-wider text-salon-charcoal/70">
                                        <th scope="col" className="px-3 py-2.5">
                                            Service
                                        </th>
                                        <th scope="col" className="px-3 py-2.5">
                                            Category
                                        </th>
                                        <th scope="col" className="px-3 py-2.5">
                                            Bookings
                                        </th>
                                        <th scope="col" className="px-3 py-2.5">
                                            Paid Revenue
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-salon-beige/35">
                                    {data.popularServices.map((svc) => (
                                        <tr key={svc.serviceId}>
                                            <th
                                                scope="row"
                                                className="px-3 py-2.5 font-semibold text-salon-charcoal"
                                            >
                                                {svc.name}
                                            </th>
                                            <td
                                                data-label="Category"
                                                className="px-3 py-2.5 text-salon-charcoal/75"
                                            >
                                                {svc.categoryName}
                                            </td>
                                            <td
                                                data-label="Bookings"
                                                className="px-3 py-2.5 font-medium text-salon-charcoal"
                                            >
                                                {svc.bookingCount}
                                            </td>
                                            <td
                                                data-label="Paid Revenue"
                                                className="px-3 py-2.5 font-semibold text-salon-teal"
                                            >
                                                {formatMoney(svc.paidRevenue)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
