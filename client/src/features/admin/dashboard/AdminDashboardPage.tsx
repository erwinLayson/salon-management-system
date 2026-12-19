import { useQuery } from "@tanstack/react-query";
import {
    ArrowRight,
    Banknote,
    CalendarCheck2,
    CalendarClock,
    CheckCircle2,
    CreditCard,
    Receipt as ReceiptIcon,
    Scissors,
    Smartphone,
    Users,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { AppointmentCard } from "../../../components/common/AppointmentCard.tsx";
import { RevenueChart } from "../../../components/common/RevenueChart.tsx";
import { StatCard } from "../../../components/common/StatCard.tsx";
import { useI18n } from "../../../i18n/useI18n.ts";
import { apiRequest } from "../../../lib/api.ts";
import {
    formatDateTimeLabel,
    formatMoney,
    formatReadableDate,
    todayDateStr,
} from "../../../lib/dateFormat.ts";
import type {
    AdminDashboardData,
    Appointment,
    Receipt,
} from "../../../types/salon.ts";

interface AdminDashboardPageProps {
    onSelectAppointment: (appointment: Appointment) => void;
    onOpenReceipt: (receipt: Receipt) => void;
}

export function AdminDashboardPage({
    onSelectAppointment,
    onOpenReceipt,
}: AdminDashboardPageProps) {
    const { t } = useI18n();
    const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">(
        "daily",
    );
    const today = todayDateStr();

    const { data, isLoading, isError } = useQuery({
        queryKey: ["dashboard", "admin", period, today],
        queryFn: () =>
            apiRequest<AdminDashboardData>(
                `/dashboard/admin?period=${period}&date=${today}`,
            ),
    });

    const analytics = data?.revenueAnalytics;
    const totalPeriodMethod =
        (analytics?.byMethod.cash ?? 0) +
        (analytics?.byMethod.card ?? 0) +
        (analytics?.byMethod.e_wallet ?? 0);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                        Owner Overview
                    </p>
                    <h1 className="mt-0.5 font-serif text-2xl font-semibold text-salon-charcoal sm:text-3xl">
                        Salon Dashboard
                    </h1>
                    <p className="mt-0.5 text-sm text-salon-charcoal/70">
                        Live operations summary for {formatReadableDate(today)}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        to="/admin/calendar"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-salon-beige bg-salon-cream px-4 py-2 text-xs font-semibold text-salon-charcoal transition-colors hover:bg-salon-mint/60"
                    >
                        <span>Open Calendar</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                        to="/admin/sales"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-salon-teal px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-salon-teal-dark"
                    >
                        <span>Sales &amp; Payments</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                </div>
            </div>

            {isLoading && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {Array.from({ length: 5 }, (_, idx) => (
                        <div
                            key={idx}
                            className="h-28 animate-pulse rounded-xl border border-salon-beige/40 bg-white"
                        />
                    ))}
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
                    Unable to load dashboard metrics right now. Please check your
                    connection.
                </div>
            )}

            {data && (
                <>
                    {/* 5 Overview Statistic Cards */}
                    <section
                        aria-label="Today's statistics"
                        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
                    >
                        <StatCard
                            label="Today's Appointments"
                            value={data.stats.todayAppointments}
                            hint="Active visits scheduled today"
                            icon={CalendarCheck2}
                        />
                        <StatCard
                            label="Today's Revenue"
                            value={formatMoney(data.stats.todayRevenue)}
                            hint="Payments received today"
                            icon={Banknote}
                            highlight
                        />
                        <StatCard
                            label="Pending Appointments"
                            value={data.stats.pendingAppointments}
                            hint="Booked & in-progress ahead"
                            icon={CalendarClock}
                        />
                        <StatCard
                            label="Total Clients"
                            value={data.stats.totalClients}
                            hint="Registered profiles"
                            icon={Users}
                        />
                        <StatCard
                            label="Completed Today"
                            value={data.stats.completedServicesToday}
                            hint="Appointments finished today"
                            icon={CheckCircle2}
                        />
                    </section>

                    {/* Revenue Analytics & Payment Breakdown */}
                    <section
                        aria-labelledby="admin-revenue-heading"
                        className="grid gap-5 lg:grid-cols-12"
                    >
                        <div className="rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs lg:col-span-8">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-salon-beige/45 pb-4">
                                <div>
                                    <h2
                                        id="admin-revenue-heading"
                                        className="font-serif text-xl font-semibold text-salon-charcoal"
                                    >
                                        Revenue Analytics
                                    </h2>
                                    <p className="text-xs text-salon-charcoal/65">
                                        Calculated strictly from recorded payment
                                        transactions
                                    </p>
                                </div>

                                <div
                                    role="group"
                                    aria-label="Reporting period"
                                    className="inline-flex rounded-full border border-salon-beige/65 bg-salon-cream p-1"
                                >
                                    {(
                                        [
                                            { id: "daily", label: "Daily" },
                                            { id: "weekly", label: "Weekly" },
                                            { id: "monthly", label: "Monthly" },
                                        ] as const
                                    ).map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            aria-pressed={period === opt.id}
                                            onClick={() => setPeriod(opt.id)}
                                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                                period === opt.id
                                                    ? "bg-salon-teal text-white"
                                                    : "text-salon-charcoal/75 hover:text-salon-teal"
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div className="rounded-xl bg-salon-cream/75 p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-salon-charcoal/60">
                                        Daily Revenue
                                    </p>
                                    <p className="mt-0.5 font-serif text-lg font-semibold text-salon-charcoal">
                                        {formatMoney(
                                            analytics?.dailyRevenue ?? 0,
                                        )}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-salon-cream/75 p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-salon-charcoal/60">
                                        This Week
                                    </p>
                                    <p className="mt-0.5 font-serif text-lg font-semibold text-salon-charcoal">
                                        {formatMoney(
                                            analytics?.weeklyRevenue ?? 0,
                                        )}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-salon-cream/75 p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-salon-charcoal/60">
                                        This Month
                                    </p>
                                    <p className="mt-0.5 font-serif text-lg font-semibold text-salon-teal">
                                        {formatMoney(
                                            analytics?.monthlyRevenue ?? 0,
                                        )}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-salon-beige/65 bg-white p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-salon-charcoal/60">
                                        Unpaid Balance
                                    </p>
                                    <p className="mt-0.5 font-serif text-lg font-semibold text-salon-charcoal">
                                        {formatMoney(
                                            analytics?.outstandingBalance ?? 0,
                                        )}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5">
                                <RevenueChart
                                    data={analytics?.trends ?? []}
                                    periodLabel={period}
                                />
                            </div>
                        </div>

                        {/* Payment Method Breakdown */}
                        <div className="flex flex-col justify-between rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs lg:col-span-4">
                            <div>
                                <h3 className="font-serif text-xl font-semibold text-salon-charcoal">
                                    Payment Methods
                                </h3>
                                <p className="mt-0.5 text-xs text-salon-charcoal/65">
                                    {analytics?.periodTransactions ?? 0} payments
                                    recorded ({analytics?.periodStart} to{" "}
                                    {analytics?.periodEnd})
                                </p>

                                <div className="mt-5 space-y-4">
                                    {(
                                        [
                                            {
                                                key: "cash",
                                                label: t.paymentMethods.cash,
                                                amount:
                                                    analytics?.byMethod.cash ?? 0,
                                                icon: Banknote,
                                            },
                                            {
                                                key: "card",
                                                label: t.paymentMethods.card,
                                                amount:
                                                    analytics?.byMethod.card ?? 0,
                                                icon: CreditCard,
                                            },
                                            {
                                                key: "e_wallet",
                                                label: t.paymentMethods.e_wallet,
                                                amount:
                                                    analytics?.byMethod
                                                        .e_wallet ?? 0,
                                                icon: Smartphone,
                                            },
                                        ] as const
                                    ).map((item) => {
                                        const Icon = item.icon;
                                        const pct =
                                            totalPeriodMethod > 0
                                                ? Math.round(
                                                      (item.amount /
                                                          totalPeriodMethod) *
                                                          100,
                                                  )
                                                : 0;
                                        return (
                                            <div key={item.key} className="space-y-1.5">
                                                <div className="flex items-center justify-between text-sm">
                                                    <span className="inline-flex items-center gap-2 font-medium text-salon-charcoal">
                                                        <Icon
                                                            className="h-4 w-4 text-salon-teal"
                                                            aria-hidden="true"
                                                        />
                                                        <span>{item.label}</span>
                                                    </span>
                                                    <span className="font-semibold text-salon-charcoal">
                                                        {formatMoney(item.amount)}{" "}
                                                        <span className="text-xs font-normal text-salon-charcoal/60">
                                                            ({pct}%)
                                                        </span>
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full overflow-hidden rounded-full bg-salon-cream">
                                                    <div
                                                        className="h-full rounded-full bg-salon-teal transition-all"
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="mt-6 rounded-xl border border-salon-beige/55 bg-salon-mint/45 p-3.5 text-xs text-salon-charcoal">
                                <p className="font-semibold text-salon-teal">
                                    Period Total Received
                                </p>
                                <p className="mt-1 font-serif text-2xl font-semibold text-salon-charcoal">
                                    {formatMoney(analytics?.periodRevenue ?? 0)}
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Upcoming Appointments & Popular Services */}
                    <section className="grid gap-5 lg:grid-cols-12">
                        <div className="rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs lg:col-span-7">
                            <div className="flex items-center justify-between gap-2 border-b border-salon-beige/45 pb-3">
                                <div>
                                    <h2 className="font-serif text-xl font-semibold text-salon-charcoal">
                                        Upcoming Appointments
                                    </h2>
                                    <p className="text-xs text-salon-charcoal/65">
                                        Click any booking to view details or take
                                        payment
                                    </p>
                                </div>
                                <Link
                                    to="/admin/calendar"
                                    className="text-xs font-semibold text-salon-teal hover:underline"
                                >
                                    View Calendar
                                </Link>
                            </div>

                            {data.upcomingAppointments.length === 0 ? (
                                <p className="py-8 text-center text-sm text-salon-charcoal/65">
                                    No upcoming booked appointments right now.
                                </p>
                            ) : (
                                <div className="mt-4 space-y-2.5">
                                    {data.upcomingAppointments.map((appt) => (
                                        <AppointmentCard
                                            key={appt.id}
                                            appointment={appt}
                                            showDate
                                            onClick={() =>
                                                onSelectAppointment(appt)
                                            }
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs lg:col-span-5">
                            <div className="flex items-center justify-between gap-2 border-b border-salon-beige/45 pb-3">
                                <div>
                                    <h2 className="font-serif text-xl font-semibold text-salon-charcoal">
                                        Popular Services
                                    </h2>
                                    <p className="text-xs text-salon-charcoal/65">
                                        Ranked by active &amp; completed bookings
                                    </p>
                                </div>
                                <Link
                                    to="/admin/services"
                                    className="text-xs font-semibold text-salon-teal hover:underline"
                                >
                                    Manage Services
                                </Link>
                            </div>

                            {data.popularServices.length === 0 ? (
                                <p className="py-8 text-center text-sm text-salon-charcoal/65">
                                    No service bookings recorded yet.
                                </p>
                            ) : (
                                <ul className="mt-3 divide-y divide-salon-beige/40">
                                    {data.popularServices.map((svc, idx) => (
                                        <li
                                            key={svc.serviceId}
                                            className="flex items-center justify-between gap-3 py-3"
                                        >
                                            <div className="flex min-w-0 items-center gap-3">
                                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-salon-cream font-serif text-xs font-semibold text-salon-teal">
                                                    {idx + 1}
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold text-salon-charcoal">
                                                        {svc.name}
                                                    </p>
                                                    <p className="inline-flex items-center gap-1 text-xs text-salon-charcoal/60">
                                                        <Scissors
                                                            className="h-3 w-3 text-salon-teal"
                                                            aria-hidden="true"
                                                        />
                                                        <span>
                                                            {svc.categoryName} ·{" "}
                                                            {svc.bookingCount}{" "}
                                                            bookings
                                                        </span>
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="shrink-0 font-serif text-sm font-semibold text-salon-teal">
                                                {formatMoney(svc.paidRevenue)}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </section>

                    {/* Recent Transactions */}
                    <section className="rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs">
                        <div className="flex items-center justify-between gap-2 border-b border-salon-beige/45 pb-3">
                            <div>
                                <h2 className="font-serif text-xl font-semibold text-salon-charcoal">
                                    Recent Transactions
                                </h2>
                                <p className="text-xs text-salon-charcoal/65">
                                    Latest settled payments across all stylists
                                </p>
                            </div>
                            <Link
                                to="/admin/sales"
                                className="text-xs font-semibold text-salon-teal hover:underline"
                            >
                                All Sales
                            </Link>
                        </div>

                        {data.recentTransactions.length === 0 ? (
                            <p className="py-8 text-center text-sm text-salon-charcoal/65">
                                No payment transactions recorded yet.
                            </p>
                        ) : (
                            <div className="table-wrapper mt-3">
                                <table className="responsive-table text-left text-sm">
                                    <thead>
                                        <tr className="text-xs font-semibold uppercase tracking-wider text-salon-charcoal/70">
                                            <th scope="col" className="px-3 py-2.5">
                                                Date
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Client
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Reference
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Method
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Status
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Amount
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Receipt
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-salon-beige/35">
                                        {data.recentTransactions.map((tx) => (
                                            <tr key={tx.paymentId}>
                                                <td
                                                    data-label="Date"
                                                    className="px-3 py-2.5 text-salon-charcoal/75"
                                                >
                                                    {formatDateTimeLabel(
                                                        tx.paidAt,
                                                    )}
                                                </td>
                                                <td
                                                    data-label="Client"
                                                    className="px-3 py-2.5 font-medium text-salon-charcoal"
                                                >
                                                    {tx.clientName}
                                                </td>
                                                <td
                                                    data-label="Reference"
                                                    className="px-3 py-2.5 text-xs font-semibold text-salon-charcoal/75"
                                                >
                                                    {tx.receiptNumber} · BK-
                                                    {String(
                                                        tx.appointmentId,
                                                    ).padStart(5, "0")}
                                                </td>
                                                <td
                                                    data-label="Method"
                                                    className="px-3 py-2.5 text-salon-charcoal/80"
                                                >
                                                    {t.paymentMethods[tx.method]}
                                                </td>
                                                <td
                                                    data-label="Status"
                                                    className="px-3 py-2.5"
                                                >
                                                    <span className="inline-flex rounded-full border border-salon-teal/30 bg-salon-mint px-2.5 py-0.5 text-[11px] font-semibold text-salon-teal">
                                                        {t.status.paid}
                                                    </span>
                                                </td>
                                                <td
                                                    data-label="Amount"
                                                    className="px-3 py-2.5 font-semibold text-salon-charcoal"
                                                >
                                                    {formatMoney(tx.amount)}
                                                </td>
                                                <td
                                                    data-label="Receipt"
                                                    className="px-3 py-2.5"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onOpenReceipt(tx)
                                                        }
                                                        className="inline-flex items-center gap-1 rounded-full border border-salon-beige px-3 py-1 text-xs font-semibold text-salon-teal hover:bg-salon-mint/50"
                                                    >
                                                        <ReceiptIcon
                                                            className="h-3.5 w-3.5"
                                                            aria-hidden="true"
                                                        />
                                                        <span>View</span>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}
