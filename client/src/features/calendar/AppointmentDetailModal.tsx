import { useMutation } from "@tanstack/react-query";
import {
    AlertCircle,
    Banknote,
    CheckCircle2,
    CreditCard,
    Edit3,
    Phone,
    Receipt as ReceiptIcon,
    Smartphone,
    UserX,
    XCircle,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { ModalDialog } from "../../components/ModalDialog.tsx";
import { useI18n } from "../../i18n/useI18n.ts";
import {
    ApiError,
    apiRequest,
    generateClientRequestId,
    isNetworkOfflineError,
} from "../../lib/api.ts";
import {
    formatDateTimeLabel,
    formatDuration,
    formatMoney,
    formatTimeLabel,
} from "../../lib/dateFormat.ts";
import { enqueueOfflineMutation } from "../../lib/offlineQueue.ts";
import { queryClient } from "../../lib/queryClient.ts";
import type {
    Appointment,
    AppointmentStatus,
    PaymentMethod,
    Receipt,
} from "../../types/salon.ts";

interface AppointmentDetailModalProps {
    appointment: Appointment | null;
    onClose: () => void;
    onEdit: (appointment: Appointment) => void;
    onOpenReceipt: (receipt: Receipt) => void;
}

interface BodyProps {
    appointment: Appointment;
    onClose: () => void;
    onEdit: (appointment: Appointment) => void;
    onOpenReceipt: (receipt: Receipt) => void;
}

function AppointmentDetailBody({
    appointment,
    onClose,
    onEdit,
    onOpenReceipt,
}: BodyProps) {
    const { t } = useI18n();
    const [showCheckout, setShowCheckout] = useState(false);
    const [method, setMethod] = useState<PaymentMethod>("cash");
    const [amount, setAmount] = useState(() => String(appointment.totalPrice));
    const [paymentNotes, setPaymentNotes] = useState("");
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [payRequestId] = useState(() => generateClientRequestId());

    const statusMutation = useMutation({
        mutationFn: async (nextStatus: AppointmentStatus) =>
            apiRequest<{ appointment: Appointment }>(
                `/appointments/${appointment.id}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ status: nextStatus }),
                },
            ),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["appointments"] });
            await queryClient.invalidateQueries({ queryKey: ["sales"] });
            onClose();
        },
        onError: (err) => {
            setErrorMsg(
                err instanceof ApiError
                    ? err.message
                    : "Could not update status.",
            );
        },
    });

    const paymentMutation = useMutation({
        mutationFn: async () =>
            apiRequest<{ receipt: Receipt }>(
                `/appointments/${appointment.id}/payments`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        method,
                        amount: Number(amount),
                        notes: paymentNotes,
                        clientRequestId: payRequestId,
                    }),
                },
            ),
        onSuccess: async (data) => {
            await queryClient.invalidateQueries({ queryKey: ["appointments"] });
            await queryClient.invalidateQueries({ queryKey: ["sales"] });
            await queryClient.invalidateQueries({ queryKey: ["clients"] });
            onClose();
            onOpenReceipt(data.receipt);
        },
        onError: (err) => {
            if (isNetworkOfflineError(err)) {
                enqueueOfflineMutation({
                    id: payRequestId,
                    label: `Payment for ${appointment.clientName ?? "Walk-in"}`,
                    path: `/appointments/${appointment.id}/payments`,
                    method: "POST",
                    body: {
                        method,
                        amount: Number(amount),
                        notes: paymentNotes,
                        clientRequestId: payRequestId,
                    },
                    createdAt: new Date().toISOString(),
                });
                onClose();
                return;
            }
            setErrorMsg(
                err instanceof ApiError
                    ? err.message
                    : "Could not record payment.",
            );
        },
    });

    const viewReceiptMutation = useMutation({
        mutationFn: async (paymentId: number) =>
            apiRequest<{ receipt: Receipt }>(`/payments/${paymentId}/receipt`),
        onSuccess: (data) => {
            onClose();
            onOpenReceipt(data.receipt);
        },
        onError: (err) => {
            setErrorMsg(
                err instanceof ApiError ? err.message : "Could not load receipt.",
            );
        },
    });

    const handlePaymentSubmit = (e: FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);
        const numericAmount = Number(amount);
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            setErrorMsg("Enter a valid payment amount above zero.");
            return;
        }
        paymentMutation.mutate();
    };

    const statusBadgeClass: Record<AppointmentStatus, string> = {
        booked: "bg-sky-100 text-sky-900",
        completed: "bg-emerald-100 text-emerald-900",
        cancelled: "bg-slate-200 text-slate-700",
        no_show: "bg-rose-100 text-rose-900",
    };

    return (
        <div className="space-y-4">
            {errorMsg && (
                <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
                >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errorMsg}</span>
                </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
                <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        statusBadgeClass[appointment.status]
                    }`}
                >
                    {t.status[appointment.status]}
                </span>
                {appointment.isWalkIn && (
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                        {t.status.walkIn}
                    </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-800">
                    <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: appointment.staffColorHex }}
                        aria-hidden="true"
                    />
                    {appointment.staffName}
                </span>
            </div>

            {appointment.clientPhone && (
                <a
                    href={`tel:${appointment.clientPhone}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-800 hover:underline"
                >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span>{appointment.clientPhone}</span>
                </a>
            )}

            {appointment.clientNotes && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-950">
                    <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                        Client Notes (Allergies &amp; Formulas)
                    </p>
                    <p className="mt-0.5">{appointment.clientNotes}</p>
                </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Services ({formatDuration(appointment.totalDurationMinutes)})
                </p>
                <ul className="mt-2 space-y-1.5 text-sm">
                    {appointment.services.map((svc) => (
                        <li
                            key={svc.id}
                            className="flex items-center justify-between"
                        >
                            <span>
                                {svc.name}{" "}
                                <span className="text-xs text-slate-500">
                                    ({svc.durationMinutes}m)
                                </span>
                            </span>
                            <span className="font-semibold">
                                {formatMoney(svc.price)}
                            </span>
                        </li>
                    ))}
                </ul>
                <div className="mt-2.5 flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
                    <span>Total</span>
                    <span>{formatMoney(appointment.totalPrice)}</span>
                </div>
            </div>

            {appointment.notes && (
                <p className="text-sm text-slate-600">
                    Visit note: {appointment.notes}
                </p>
            )}

            {showCheckout && !appointment.payment && (
                <form
                    onSubmit={handlePaymentSubmit}
                    className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/60 p-4"
                >
                    <h2 className="text-sm font-bold text-slate-900">
                        Record Payment
                    </h2>
                    <div className="grid grid-cols-3 gap-2">
                        {(
                            [
                                {
                                    id: "cash",
                                    label: t.paymentMethods.cash,
                                    icon: Banknote,
                                },
                                {
                                    id: "card",
                                    label: t.paymentMethods.card,
                                    icon: CreditCard,
                                },
                                {
                                    id: "e_wallet",
                                    label: t.paymentMethods.e_wallet,
                                    icon: Smartphone,
                                },
                            ] as const
                        ).map((opt) => {
                            const Icon = opt.icon;
                            const active = method === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setMethod(opt.id)}
                                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-semibold ${
                                        active
                                            ? "border-teal-700 bg-teal-700 text-white"
                                            : "border-slate-200 bg-white text-slate-700"
                                    }`}
                                >
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                    <span>{opt.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div>
                        <label
                            htmlFor="checkout-amount"
                            className="block text-xs font-semibold text-slate-700"
                        >
                            Amount Received
                        </label>
                        <input
                            id="checkout-amount"
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            min="1"
                            required
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="checkout-notes"
                            className="block text-xs font-semibold text-slate-700"
                        >
                            Payment Note (optional)
                        </label>
                        <input
                            id="checkout-notes"
                            type="text"
                            placeholder="e.g., GCash ref #..."
                            value={paymentNotes}
                            onChange={(e) => setPaymentNotes(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                        />
                    </div>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setShowCheckout(false)}
                            className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700"
                        >
                            Back
                        </button>
                        <button
                            type="submit"
                            disabled={paymentMutation.isPending}
                            className="flex-1 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                        >
                            {paymentMutation.isPending
                                ? "Saving..."
                                : `Confirm ${formatMoney(Number(amount || 0))}`}
                        </button>
                    </div>
                </form>
            )}

            {!showCheckout && (
                <div className="space-y-2 border-t border-slate-200 pt-3">
                    {appointment.payment ? (
                        <button
                            type="button"
                            onClick={() =>
                                viewReceiptMutation.mutate(appointment.payment!.id)
                            }
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800"
                        >
                            <ReceiptIcon className="h-4 w-4" aria-hidden="true" />
                            <span>
                                {t.actions.viewReceipt} (
                                {appointment.payment.receiptNumber})
                            </span>
                        </button>
                    ) : (
                        <>
                            {appointment.status !== "cancelled" &&
                                appointment.status !== "no_show" && (
                                    <button
                                        type="button"
                                        onClick={() => setShowCheckout(true)}
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800"
                                    >
                                        <Banknote
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        <span>
                                            {t.actions.payNow} (
                                            {formatMoney(appointment.totalPrice)})
                                        </span>
                                    </button>
                                )}

                            <div className="grid grid-cols-2 gap-2">
                                {appointment.status === "booked" && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onClose();
                                            onEdit(appointment);
                                        }}
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                                    >
                                        <Edit3
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        <span>{t.actions.reschedule}</span>
                                    </button>
                                )}
                                {appointment.status === "booked" && (
                                    <button
                                        type="button"
                                        disabled={statusMutation.isPending}
                                        onClick={() =>
                                            statusMutation.mutate("completed")
                                        }
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
                                    >
                                        <CheckCircle2
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        <span>Mark Done</span>
                                    </button>
                                )}
                                {appointment.status === "booked" && (
                                    <button
                                        type="button"
                                        disabled={statusMutation.isPending}
                                        onClick={() =>
                                            statusMutation.mutate("no_show")
                                        }
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-800 hover:bg-rose-100"
                                    >
                                        <UserX
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        <span>{t.status.no_show}</span>
                                    </button>
                                )}
                                {appointment.status === "booked" && (
                                    <button
                                        type="button"
                                        disabled={statusMutation.isPending}
                                        onClick={() =>
                                            statusMutation.mutate("cancelled")
                                        }
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                                    >
                                        <XCircle
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        <span>{t.actions.cancel}</span>
                                    </button>
                                )}
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

export function AppointmentDetailModal({
    appointment,
    onClose,
    onEdit,
    onOpenReceipt,
}: AppointmentDetailModalProps) {
    return (
        <ModalDialog
            open={appointment !== null}
            onClose={onClose}
            title={appointment?.clientName ?? "Walk-in Client"}
            subtitle={
                appointment
                    ? `${formatDateTimeLabel(appointment.startAt)} – ${formatTimeLabel(appointment.endAt)}`
                    : undefined
            }
        >
            {appointment && (
                <AppointmentDetailBody
                    key={`${appointment.id}-${appointment.status}-${appointment.startAt}`}
                    appointment={appointment}
                    onClose={onClose}
                    onEdit={onEdit}
                    onOpenReceipt={onOpenReceipt}
                />
            )}
        </ModalDialog>
    );
}
