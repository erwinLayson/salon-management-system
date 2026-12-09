import { useQuery } from "@tanstack/react-query";
import { Banknote, CreditCard, Receipt as ReceiptIcon, Smartphone } from "lucide-react";
import { useState } from "react";
import { useI18n } from "../../i18n/useI18n.ts";
import { apiRequest } from "../../lib/api.ts";
import {
    formatMoney,
    formatReadableDate,
    formatTimeLabel,
    todayDateStr,
} from "../../lib/dateFormat.ts";
import type { DailySalesSummary, Receipt } from "../../types/salon.ts";

interface SalesPageProps {
    onOpenReceipt: (receipt: Receipt) => void;
}

export function SalesPage({ onOpenReceipt }: SalesPageProps) {
    const { t } = useI18n();
    const [dateStr, setDateStr] = useState<string>(() => todayDateStr());

    const { data, isLoading } = useQuery({
        queryKey: ["sales", "daily", dateStr],
        queryFn: () =>
            apiRequest<DailySalesSummary>(`/sales/daily?date=${dateStr}`),
    });

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">
                        {t.nav.sales}
                    </h1>
                    <p className="text-sm text-slate-600">
                        Summary for {formatReadableDate(dateStr)}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <label
                        htmlFor="sales-date"
                        className="text-xs font-semibold text-slate-700"
                    >
                        Date
                    </label>
                    <input
                        id="sales-date"
                        type="date"
                        value={dateStr}
                        onChange={(e) => {
                            if (e.target.value) setDateStr(e.target.value);
                        }}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                </div>
            </div>

            {isLoading || !data ? (
                <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                    Loading daily summary...
                </p>
            ) : (
                <>
                    {/* Big summary cards */}
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <div className="rounded-2xl border border-teal-200 bg-teal-700 p-4 text-white shadow-xs">
                            <p className="text-xs font-semibold uppercase tracking-wide text-teal-100">
                                Total Sales
                            </p>
                            <p className="mt-1 text-2xl font-bold">
                                {formatMoney(data.totalSales)}
                            </p>
                            <p className="mt-1 text-xs text-teal-100">
                                {data.transactionCount} paid visits
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                                <Banknote className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                                <span>{t.paymentMethods.cash}</span>
                            </p>
                            <p className="mt-1 text-2xl font-bold text-slate-900">
                                {formatMoney(data.byMethod.cash)}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                                <CreditCard className="h-4 w-4 text-sky-600" aria-hidden="true" />
                                <span>{t.paymentMethods.card}</span>
                            </p>
                            <p className="mt-1 text-2xl font-bold text-slate-900">
                                {formatMoney(data.byMethod.card)}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                                <Smartphone className="h-4 w-4 text-violet-600" aria-hidden="true" />
                                <span>{t.paymentMethods.e_wallet}</span>
                            </p>
                            <p className="mt-1 text-2xl font-bold text-slate-900">
                                {formatMoney(data.byMethod.e_wallet)}
                            </p>
                        </div>
                    </div>

                    {/* Visit breakdown */}
                    <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-700">
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-900">
                            Done: {data.appointmentCounts.completed}
                        </span>
                        <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-900">
                            Booked: {data.appointmentCounts.booked}
                        </span>
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">
                            Walk-ins: {data.appointmentCounts.walkIn}
                        </span>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
                            Cancelled: {data.appointmentCounts.cancelled}
                        </span>
                        <span className="rounded-full bg-rose-100 px-3 py-1 text-rose-900">
                            Didn&apos;t Show: {data.appointmentCounts.no_show}
                        </span>
                    </div>

                    {/* Receipts Table */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                        <h2
                            id="receipts-table-title"
                            className="mb-3 text-base font-bold text-slate-900"
                        >
                            Receipts ({data.receipts.length})
                        </h2>

                        {data.receipts.length === 0 ? (
                            <p className="py-6 text-center text-sm text-slate-500">
                                No payments recorded for this date yet.
                            </p>
                        ) : (
                            <div
                                tabIndex={0}
                                role="region"
                                aria-labelledby="receipts-table-title"
                                className="table-wrapper"
                            >
                                <table className="responsive-table text-left text-sm">
                                    <caption className="sr-only">
                                        Daily receipts for {formatReadableDate(dateStr)}
                                    </caption>
                                    <thead>
                                        <tr className="text-xs font-semibold uppercase text-slate-600">
                                            <th scope="col" className="px-3 py-2.5">
                                                Receipt #
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Time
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
                                                Amount
                                            </th>
                                            <th scope="col" className="px-3 py-2.5">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {data.receipts.map((r) => (
                                            <tr key={r.paymentId}>
                                                <th
                                                    scope="row"
                                                    className="px-3 py-2.5 font-semibold text-slate-900"
                                                >
                                                    {r.receiptNumber}
                                                </th>
                                                <td
                                                    data-label="Time"
                                                    className="px-3 py-2.5 text-slate-600"
                                                >
                                                    {formatTimeLabel(r.paidAt)}
                                                </td>
                                                <td
                                                    data-label="Client"
                                                    className="px-3 py-2.5 text-slate-900"
                                                >
                                                    {r.clientName}
                                                </td>
                                                <td
                                                    data-label="Stylist"
                                                    className="px-3 py-2.5 text-slate-600"
                                                >
                                                    {r.staffName}
                                                </td>
                                                <td
                                                    data-label="Method"
                                                    className="px-3 py-2.5 text-slate-700"
                                                >
                                                    {t.paymentMethods[r.method]}
                                                </td>
                                                <td
                                                    data-label="Amount"
                                                    className="px-3 py-2.5 font-bold text-slate-900"
                                                >
                                                    {formatMoney(r.amount)}
                                                </td>
                                                <td
                                                    data-label="Action"
                                                    className="px-3 py-2.5"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => onOpenReceipt(r)}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                                                    >
                                                        <ReceiptIcon
                                                            className="h-3.5 w-3.5"
                                                            aria-hidden="true"
                                                        />
                                                        <span>
                                                            {t.actions.viewReceipt}{" "}
                                                            <span className="visually-hidden">
                                                                {r.receiptNumber}
                                                            </span>
                                                        </span>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
