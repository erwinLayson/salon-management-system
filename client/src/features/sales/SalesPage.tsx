import { useQuery } from "@tanstack/react-query";
import {
    AlertCircle,
    Banknote,
    CreditCard,
    Receipt as ReceiptIcon,
    Smartphone,
} from "lucide-react";
import { useMemo, useState } from "react";
import { StatCard } from "../../components/common/StatCard.tsx";
import {
    AppointmentStatusBadge,
    PaymentStatusBadge,
} from "../../components/common/StatusBadge.tsx";
import { useI18n } from "../../i18n/useI18n.ts";
import { apiRequest } from "../../lib/api.ts";
import {
    formatDateTimeLabel,
    formatMoney,
    formatReadableDate,
    getWeekDates,
    todayDateStr,
} from "../../lib/dateFormat.ts";
import type {
    Appointment,
    Receipt,
    SalesRangeSummary,
} from "../../types/salon.ts";

interface SalesPageProps {
    onOpenReceipt: (receipt: Receipt) => void;
    onSelectAppointment: (appointment: Appointment) => void;
}

type RangePreset = "today" | "week" | "month" | "custom";

function getMonthBounds(todayStr: string): { start: string; end: string } {
    const [year = 1970, month = 1] = todayStr.split("-").map(Number);
    const pad = (n: number) => String(n).padStart(2, "0");
    const lastDay = new Date(year, month, 0).getDate();
    return {
        start: `${year}-${pad(month)}-01`,
        end: `${year}-${pad(month)}-${pad(lastDay)}`,
    };
}

export function SalesPage({
    onOpenReceipt,
    onSelectAppointment,
}: SalesPageProps) {
    const { t } = useI18n();
    const today = todayDateStr();
    const [preset, setPreset] = useState<RangePreset>("today");
    const [customStart, setCustomStart] = useState(today);
    const [customEnd, setCustomEnd] = useState(today);

    const range = useMemo(() => {
        if (preset === "today") {
            return { startDate: today, endDate: today };
        }
        if (preset === "week") {
            const dates = getWeekDates(today);
            return { startDate: dates[0]!, endDate: dates[6]! };
        }
        if (preset === "month") {
            const m = getMonthBounds(today);
            return { startDate: m.start, endDate: m.end };
        }
        return {
            startDate: customStart <= customEnd ? customStart : customEnd,
            endDate: customStart <= customEnd ? customEnd : customStart,
        };
    }, [preset, today, customStart, customEnd]);

    const { data, isLoading, isError } = useQuery({
        queryKey: ["sales", "summary", range.startDate, range.endDate],
        queryFn: () =>
            apiRequest<SalesRangeSummary>(
                `/sales/summary?startDate=${range.startDate}&endDate=${range.endDate}`,
            ),
    });

    return (
        <div className="space-y-5">
            {/* Toolbar + Period Filter */}
            <div className="flex flex-col gap-3 rounded-2xl border border-salon-beige/65 bg-white p-4 shadow-xs sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                            Financial Records
                        </p>
                        <h1 className="font-serif text-2xl font-semibold text-salon-charcoal">
                            {t.nav.sales}
                        </h1>
                        <p className="text-sm text-salon-charcoal/70">
                            {range.startDate === range.endDate
                                ? `Showing ${formatReadableDate(range.startDate)}`
                                : `Showing ${formatReadableDate(range.startDate)} – ${formatReadableDate(range.endDate)}`}
                        </p>
                    </div>

                    <div
                        role="group"
                        aria-label="Sales period filter"
                        className="inline-flex flex-wrap rounded-full border border-salon-beige/65 bg-salon-cream p-1"
                    >
                        {(
                            [
                                { id: "today", label: "Today" },
                                { id: "week", label: "This Week" },
                                { id: "month", label: "This Month" },
                                { id: "custom", label: "Custom Range" },
                            ] as const
                        ).map((opt) => (
                            <button
                                key={opt.id}
                                type="button"
                                aria-pressed={preset === opt.id}
                                onClick={() => setPreset(opt.id)}
                                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                    preset === opt.id
                                        ? "bg-salon-teal text-white"
                                        : "text-salon-charcoal/75 hover:text-salon-teal"
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {preset === "custom" && (
                    <div className="flex flex-wrap items-center gap-3 border-t border-salon-beige/40 pt-3 text-xs">
                        <div className="flex items-center gap-2">
                            <label
                                htmlFor="sales-start-date"
                                className="font-semibold text-salon-charcoal"
                            >
                                From
                            </label>
                            <input
                                id="sales-start-date"
                                type="date"
                                value={customStart}
                                onChange={(e) => {
                                    if (e.target.value) setCustomStart(e.target.value);
                                }}
                                className="rounded-xl border border-salon-beige bg-white px-3 py-1.5 text-sm text-salon-charcoal"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <label
                                htmlFor="sales-end-date"
                                className="font-semibold text-salon-charcoal"
                            >
                                To
                            </label>
                            <input
                                id="sales-end-date"
                                type="date"
                                value={customEnd}
                                onChange={(e) => {
                                    if (e.target.value) setCustomEnd(e.target.value);
                                }}
                                className="rounded-xl border border-salon-beige bg-white px-3 py-1.5 text-sm text-salon-charcoal"
                            />
                        </div>
                    </div>
                )}
            </div>

            {isLoading && (
                <p className="rounded-2xl border border-salon-beige/65 bg-white p-6 text-sm text-salon-charcoal/65">
                    Loading financial summary...
                </p>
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
                    Unable to load sales records right now.
                </div>
            )}

            {data && (
                <>
                    {/* Summary KPI Cards */}
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                        <StatCard
                            label="Payments Received"
                            value={formatMoney(data.totalPaymentsReceived)}
                            hint={`${data.transactionCount} paid visits`}
                            icon={Banknote}
                            highlight
                        />
                        <StatCard
                            label="Outstanding Balance"
                            value={formatMoney(data.outstandingBalance)}
                            hint={`${data.unpaidAppointmentCount} unpaid appointments`}
                            icon={AlertCircle}
                        />
                        <StatCard
                            label={t.paymentMethods.cash}
                            value={formatMoney(data.byMethod.cash)}
                            icon={Banknote}
                        />
                        <StatCard
                            label={t.paymentMethods.card}
                            value={formatMoney(data.byMethod.card)}
                            icon={CreditCard}
                        />
                        <StatCard
                            label={t.paymentMethods.e_wallet}
                            value={formatMoney(data.byMethod.e_wallet)}
                            icon={Smartphone}
                        />
                    </div>

                    {/* Visit Breakdown Pills */}
                    <div className="flex flex-wrap gap-2 rounded-2xl border border-salon-beige/65 bg-white px-4 py-3 text-xs font-semibold text-salon-charcoal">
                        <span className="rounded-full bg-salon-mint px-3 py-1 text-salon-teal">
                            Done: {data.appointmentCounts.completed}
                        </span>
                        <span className="rounded-full bg-salon-teal px-3 py-1 text-white">
                            In Progress: {data.appointmentCounts.in_progress}
                        </span>
                        <span className="rounded-full bg-salon-cream px-3 py-1 text-salon-charcoal">
                            Booked: {data.appointmentCounts.booked}
                        </span>
                        <span className="rounded-full border border-salon-beige bg-white px-3 py-1 text-salon-charcoal">
                            Walk-ins: {data.appointmentCounts.walkIn}
                        </span>
                        <span className="rounded-full bg-salon-cream/65 px-3 py-1 text-salon-charcoal/70">
                            Cancelled: {data.appointmentCounts.cancelled}
                        </span>
                        <span className="rounded-full border border-salon-error-border bg-salon-error-bg px-3 py-1 text-salon-error">
                            Didn&apos;t Show: {data.appointmentCounts.no_show}
                        </span>
                    </div>

                    {/* Unpaid / Outstanding Balances (keeps Appointment Status separate from Payment Status) */}
                    {data.unpaidAppointments.length > 0 && (
                        <section className="rounded-2xl border border-salon-beige bg-white p-4 shadow-xs sm:p-5">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h2 className="font-serif text-lg font-semibold text-salon-charcoal">
                                        Outstanding Balances (
                                        {data.unpaidAppointments.length})
                                    </h2>
                                    <p className="text-xs text-salon-charcoal/65">
                                        Completed or scheduled appointments still
                                        awaiting payment settlement
                                    </p>
                                </div>
                            </div>

                            <div className="table-wrapper">
                                <table className="responsive-table text-left text-sm">
                                    <thead>
                                        <tr className="text-xs font-semibold uppercase text-salon-charcoal/65">
                                            <th scope="col" className="px-3 py-2">
                                                Reference
                                            </th>
                                            <th scope="col" className="px-3 py-2">
                                                Date &amp; Time
                                            </th>
                                            <th scope="col" className="px-3 py-2">
                                                Client
                                            </th>
                                            <th scope="col" className="px-3 py-2">
                                                Stylist
                                            </th>
                                            <th scope="col" className="px-3 py-2">
                                                Appt Status
                                            </th>
                                            <th scope="col" className="px-3 py-2">
                                                Payment
                                            </th>
                                            <th scope="col" className="px-3 py-2">
                                                Balance Due
                                            </th>
                                            <th scope="col" className="px-3 py-2">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-salon-beige/35">
                                        {data.unpaidAppointments.map((appt) => (
                                            <tr key={appt.id}>
                                                <th
                                                    scope="row"
                                                    className="px-3 py-2.5 font-semibold text-salon-charcoal"
                                                >
                                                    {appt.referenceCode}
                                                </th>
                                                <td
                                                    data-label="Date & Time"
                                                    className="px-3 py-2.5 text-salon-charcoal/75"
                                                >
                                                    {formatDateTimeLabel(
                                                        appt.startAt,
                                                    )}
                                                </td>
                                                <td
                                                    data-label="Client"
                                                    className="px-3 py-2.5 text-salon-charcoal"
                                                >
                                                    {appt.clientName ??
                                                        "Walk-in Client"}
                                                </td>
                                                <td
                                                    data-label="Stylist"
                                                    className="px-3 py-2.5 text-salon-charcoal/75"
                                                >
                                                    {appt.staffName}
                                                </td>
                                                <td
                                                    data-label="Appt Status"
                                                    className="px-3 py-2.5"
                                                >
                                                    <AppointmentStatusBadge
                                                        status={appt.status}
                                                    />
                                                </td>
                                                <td
                                                    data-label="Payment"
                                                    className="px-3 py-2.5"
                                                >
                                                    <PaymentStatusBadge
                                                        isPaid={false}
                                                    />
                                                </td>
                                                <td
                                                    data-label="Balance Due"
                                                    className="px-3 py-2.5 font-semibold text-salon-charcoal"
                                                >
                                                    {formatMoney(appt.totalPrice)}
                                                </td>
                                                <td
                                                    data-label="Action"
                                                    className="px-3 py-2.5"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onSelectAppointment(
                                                                appt,
                                                            )
                                                        }
                                                        className="rounded-full bg-salon-teal px-3 py-1 text-xs font-semibold text-white hover:bg-salon-teal-dark"
                                                    >
                                                        Settle / View
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}

                    {/* Receipts Table */}
                    <section className="rounded-2xl border border-salon-beige/65 bg-white p-4 shadow-xs sm:p-5">
                        <h2
                            id="receipts-table-title"
                            className="mb-3 font-serif text-lg font-semibold text-salon-charcoal"
                        >
                            Payment History ({data.receipts.length})
                        </h2>

                        {data.receipts.length === 0 ? (
                            <p className="py-6 text-center text-sm text-salon-charcoal/60">
                                No payments recorded for this period yet.
                            </p>
                        ) : (
                            <div
                                tabIndex={0}
                                role="region"
                                aria-labelledby="receipts-table-title"
                                className="table-wrapper"
                            >
                                <table className="responsive-table text-left text-sm">
                                    <thead>
                                        <tr className="text-xs font-semibold uppercase text-salon-charcoal/65">
                                            <th scope="col" className="px-3 py-2.5">
                                                Receipt #
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Appointment
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Paid At
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Client
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Stylist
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
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-salon-beige/35">
                                        {data.receipts.map((r) => (
                                            <tr key={r.paymentId}>
                                                <th
                                                    scope="row"
                                                    className="px-3 py-2.5 font-semibold text-salon-charcoal"
                                                >
                                                    {r.receiptNumber}
                                                </th>
                                                <td
                                                    data-label="Appointment"
                                                    className="px-3 py-2.5 text-xs font-semibold text-salon-charcoal/70"
                                                >
                                                    BK-
                                                    {String(
                                                        r.appointmentId,
                                                    ).padStart(5, "0")}
                                                </td>
                                                <td
                                                    data-label="Paid At"
                                                    className="px-3 py-2.5 text-salon-charcoal/75"
                                                >
                                                    {formatDateTimeLabel(
                                                        r.paidAt,
                                                    )}
                                                </td>
                                                <td
                                                    data-label="Client"
                                                    className="px-3 py-2.5 text-salon-charcoal"
                                                >
                                                    {r.clientName}
                                                </td>
                                                <td
                                                    data-label="Stylist"
                                                    className="px-3 py-2.5 text-salon-charcoal/75"
                                                >
                                                    {r.staffName}
                                                </td>
                                                <td
                                                    data-label="Method"
                                                    className="px-3 py-2.5 text-salon-charcoal"
                                                >
                                                    {t.paymentMethods[r.method]}
                                                </td>
                                                <td
                                                    data-label="Status"
                                                    className="px-3 py-2.5"
                                                >
                                                    <PaymentStatusBadge isPaid />
                                                </td>
                                                <td
                                                    data-label="Amount"
                                                    className="px-3 py-2.5 font-bold text-salon-teal"
                                                >
                                                    {formatMoney(r.amount)}
                                                </td>
                                                <td
                                                    data-label="Action"
                                                    className="px-3 py-2.5"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onOpenReceipt(r)
                                                        }
                                                        className="inline-flex items-center gap-1 rounded-full border border-salon-beige bg-white px-3 py-1 text-xs font-semibold text-salon-teal hover:bg-salon-mint/50"
                                                    >
                                                        <ReceiptIcon
                                                            className="h-3.5 w-3.5"
                                                            aria-hidden="true"
                                                        />
                                                        <span>
                                                            {
                                                                t.actions
                                                                    .viewReceipt
                                                            }
                                                        </span>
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
