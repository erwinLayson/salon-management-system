import { useMutation, useQuery } from "@tanstack/react-query";
import {
    Banknote,
    CheckCircle2,
    CreditCard,
    Edit3,
    History,
    Mail,
    Phone,
    PlayCircle,
    Receipt as ReceiptIcon,
    Smartphone,
    UserX,
    XCircle,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { ModalDialog } from "../../components/ModalDialog.tsx";
<<<<<<< HEAD
import { useTransactionDialog } from "../../components/feedback/useTransactionDialog.ts";
=======
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
import {
    AppointmentStatusBadge,
    PaymentStatusBadge,
} from "../../components/common/StatusBadge.tsx";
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
    ClientProfile,
    ClientVisit,
    PaymentMethod,
    Receipt,
} from "../../types/salon.ts";
import { useAuth } from "../auth/useAuth.ts";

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
    const { user } = useAuth();
    const { t } = useI18n();
<<<<<<< HEAD
    const { showSuccess, showError, showInfo } = useTransactionDialog();
=======
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
    const isOwner = user?.role === "owner";
    const canModifyAppointment =
        isOwner || (user !== null && appointment.staffId === user.id);

    const [showCheckout, setShowCheckout] = useState(false);
    const [method, setMethod] = useState<PaymentMethod>("cash");
    const [amount, setAmount] = useState(() => String(appointment.totalPrice));
    const [paymentNotes, setPaymentNotes] = useState("");
    const [payRequestId] = useState(() => generateClientRequestId());

    const { data: clientHistoryData } = useQuery({
        queryKey: ["client-history", appointment.clientId],
        queryFn: () =>
            apiRequest<{ client: ClientProfile; visits: ClientVisit[] }>(
                `/clients/${appointment.clientId}/history`,
            ),
        enabled: appointment.clientId !== null,
    });

    const previousVisits = (clientHistoryData?.visits ?? [])
        .filter((v) => v.appointmentId !== appointment.id)
        .slice(0, 3);

    const statusMutation = useMutation({
        mutationFn: async (nextStatus: AppointmentStatus) =>
            apiRequest<{ appointment: Appointment }>(
                `/appointments/${appointment.id}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ status: nextStatus }),
                },
            ),
        onSuccess: async (_res, nextStatus) => {
            await queryClient.invalidateQueries({ queryKey: ["appointments"] });
            await queryClient.invalidateQueries({ queryKey: ["sales"] });
            await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            onClose();
            showSuccess(
                "Appointment Updated",
                `${appointment.referenceCode} is now marked as ${t.status[nextStatus]}.`,
            );
        },
        onError: (err) => {
            showError(
                "Status Update Failed",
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
            await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            await queryClient.invalidateQueries({ queryKey: ["clients"] });
            onClose();
            showSuccess(
                "Payment Recorded",
                `Receipt ${data.receipt.receiptNumber} recorded for ${formatMoney(data.receipt.amount)}.`,
                {
                    actionLabel: t.actions.viewReceipt,
                    onAction: () => onOpenReceipt(data.receipt),
                },
            );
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
                showInfo("Payment Saved Offline", t.offline.queuedNotice);
                return;
            }
            showError(
                "Payment Failed",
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
<<<<<<< HEAD
            showError(
                "Receipt Unavailable",
=======
            setErrorMsg(
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                err instanceof ApiError
                    ? err.message
                    : "Could not load receipt.",
            );
        },
    });

    const handlePaymentSubmit = (e: FormEvent) => {
        e.preventDefault();
        const numericAmount = Number(amount);
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            showError(
                "Invalid Amount",
                "Enter a valid payment amount above zero.",
            );
            return;
        }
        paymentMutation.mutate();
    };

    const isPaid = appointment.payment !== null;
    const paidAmount = appointment.payment?.amount ?? 0;
    const outstandingBalance =
        isPaid ||
        appointment.status === "cancelled" ||
        appointment.status === "no_show"
            ? 0
            : appointment.totalPrice;

    const canEditBooking =
        canModifyAppointment &&
        (appointment.status === "booked" || appointment.status === "in_progress");

    return (
        <div className="space-y-4">
<<<<<<< HEAD
=======
            {errorMsg && (
                <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-salon-error-border bg-salon-error-bg px-3.5 py-2.5 text-sm text-salon-error"
                >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errorMsg}</span>
                </div>
            )}

>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
            {/* Status, Reference, Stylist */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-salon-cream px-3 py-1 text-xs font-bold tracking-wide text-salon-charcoal">
                    {appointment.referenceCode}
                </span>
                <AppointmentStatusBadge status={appointment.status} />
                <PaymentStatusBadge isPaid={isPaid} />
                {appointment.isWalkIn && (
                    <span className="rounded-full border border-salon-beige bg-salon-cream px-2.5 py-0.5 text-xs font-semibold text-salon-charcoal">
                        {t.status.walkIn}
                    </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-salon-beige/70 bg-white px-3 py-1 text-xs font-semibold text-salon-charcoal">
                    <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: appointment.staffColorHex }}
                        aria-hidden="true"
                    />
                    {appointment.staffName}
                </span>
            </div>

            {/* Client Information */}
            <div className="space-y-1.5 rounded-xl border border-salon-beige/55 bg-white p-3.5 text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-salon-teal">
                    Client Information
                </p>
                <div className="flex flex-wrap items-center gap-3">
                    {appointment.clientPhone && (
                        <a
                            href={`tel:${appointment.clientPhone}`}
                            className="inline-flex items-center gap-1.5 font-medium text-salon-teal hover:underline"
                        >
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{appointment.clientPhone}</span>
                        </a>
                    )}
                    {appointment.clientEmail && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-salon-charcoal/75">
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{appointment.clientEmail}</span>
                        </span>
                    )}
                </div>

                {appointment.clientNotes && (
                    <div className="mt-2 rounded-lg border border-salon-beige bg-salon-cream px-3 py-2 text-xs text-salon-charcoal">
                        <p className="font-bold uppercase tracking-wide text-salon-teal">
                            Notes, Allergies &amp; Color Formulas
                        </p>
                        <p className="mt-0.5">{appointment.clientNotes}</p>
                    </div>
                )}

                {previousVisits.length > 0 && (
                    <div className="mt-2 border-t border-salon-beige/40 pt-2">
                        <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-salon-charcoal/65">
                            <History className="h-3.5 w-3.5 text-salon-teal" aria-hidden="true" />
                            <span>Recent Previous Visits</span>
                        </p>
                        <ul className="mt-1 space-y-1 text-xs text-salon-charcoal/80">
                            {previousVisits.map((v) => (
                                <li
                                    key={v.appointmentId}
                                    className="flex items-center justify-between gap-2"
                                >
                                    <span className="truncate">
                                        {formatDateTimeLabel(v.startAt)} ·{" "}
                                        {v.services
                                            .map((s) => s.name)
                                            .join(", ")}
                                    </span>
                                    <span className="shrink-0 text-[11px] text-salon-charcoal/60">
                                        {t.status[v.status]}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            {/* Service Information */}
            <div className="rounded-xl border border-salon-beige/55 bg-salon-cream/65 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-salon-charcoal/65">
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
                                <span className="text-xs text-salon-charcoal/60">
                                    ({svc.durationMinutes}m)
                                </span>
                            </span>
                            <span className="font-semibold text-salon-charcoal">
                                {formatMoney(svc.price)}
                            </span>
                        </li>
                    ))}
                </ul>
                <div className="mt-2.5 flex justify-between border-t border-salon-beige/50 pt-2 text-base font-bold text-salon-charcoal">
                    <span>Total Price</span>
                    <span>{formatMoney(appointment.totalPrice)}</span>
                </div>
            </div>

            {/* Payment Information */}
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-salon-beige/55 bg-white p-3.5 text-xs sm:grid-cols-4">
                <div>
                    <p className="text-salon-charcoal/60">Amount Paid</p>
                    <p className="mt-0.5 font-semibold text-salon-teal">
                        {formatMoney(paidAmount)}
                    </p>
                </div>
                <div>
                    <p className="text-salon-charcoal/60">Balance Due</p>
                    <p className="mt-0.5 font-semibold text-salon-charcoal">
                        {formatMoney(outstandingBalance)}
                    </p>
                </div>
                <div>
                    <p className="text-salon-charcoal/60">Method</p>
                    <p className="mt-0.5 font-semibold text-salon-charcoal">
                        {appointment.payment
                            ? t.paymentMethods[appointment.payment.method]
                            : "—"}
                    </p>
                </div>
                <div>
                    <p className="text-salon-charcoal/60">Payment Status</p>
                    <p className="mt-0.5 font-semibold text-salon-charcoal">
                        {isPaid ? t.status.paid : t.status.unpaid}
                    </p>
                </div>
            </div>

            {appointment.notes && (
                <p className="text-sm text-salon-charcoal/75">
                    Visit note: {appointment.notes}
                </p>
            )}

            {/* Checkout Form */}
            {showCheckout && !appointment.payment && (
                <form
                    onSubmit={handlePaymentSubmit}
                    className="space-y-3 rounded-xl border border-salon-teal/35 bg-salon-mint/45 p-4"
                >
                    <h2 className="font-serif text-base font-semibold text-salon-charcoal">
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
                                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                                        active
                                            ? "border-salon-teal bg-salon-teal text-white"
                                            : "border-salon-beige bg-white text-salon-charcoal"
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
                            className="block text-xs font-semibold text-salon-charcoal"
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
                            className="mt-1 w-full rounded-xl border border-salon-beige bg-white px-3 py-2 font-semibold text-salon-charcoal focus:border-salon-teal"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="checkout-notes"
                            className="block text-xs font-semibold text-salon-charcoal"
                        >
                            Payment Note (optional)
                        </label>
                        <input
                            id="checkout-notes"
                            type="text"
                            placeholder="e.g., GCash ref #..."
                            value={paymentNotes}
                            onChange={(e) => setPaymentNotes(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-salon-beige bg-white px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                        />
                    </div>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setShowCheckout(false)}
                            className="flex-1 rounded-full border border-salon-beige bg-white px-3 py-2.5 text-sm font-semibold text-salon-charcoal"
                        >
                            Back
                        </button>
                        <button
                            type="submit"
                            disabled={paymentMutation.isPending}
                            className="flex-1 rounded-full bg-salon-teal px-4 py-2.5 text-sm font-semibold text-white hover:bg-salon-teal-dark disabled:opacity-60"
                        >
                            {paymentMutation.isPending
                                ? "Saving..."
                                : `Confirm ${formatMoney(Number(amount || 0))}`}
                        </button>
                    </div>
                </form>
            )}

            {/* Role & Status Gated Actions */}
            {!showCheckout && canModifyAppointment && (
                <div className="space-y-2 border-t border-salon-beige/45 pt-3">
                    {appointment.payment ? (
                        <button
                            type="button"
                            onClick={() =>
                                viewReceiptMutation.mutate(appointment.payment!.id)
                            }
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-salon-teal px-4 py-3 text-sm font-semibold text-white hover:bg-salon-teal-dark"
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
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-salon-teal px-4 py-3 text-sm font-semibold text-white hover:bg-salon-teal-dark"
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
                                {canEditBooking && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onClose();
                                            onEdit(appointment);
                                        }}
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-salon-beige bg-white px-3 py-2.5 text-xs font-semibold text-salon-charcoal hover:bg-salon-cream sm:text-sm"
                                    >
                                        <Edit3
                                            className="h-4 w-4 text-salon-teal"
                                            aria-hidden="true"
                                        />
                                        <span>
                                            {isOwner
                                                ? "Edit / Reassign"
                                                : t.actions.reschedule}
                                        </span>
                                    </button>
                                )}

                                {appointment.status === "booked" && (
                                    <button
                                        type="button"
                                        disabled={statusMutation.isPending}
                                        onClick={() =>
                                            statusMutation.mutate("in_progress")
                                        }
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-salon-teal/35 bg-salon-mint/60 px-3 py-2.5 text-xs font-semibold text-salon-teal hover:bg-salon-mint sm:text-sm"
                                    >
                                        <PlayCircle
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        <span>Start Service</span>
                                    </button>
                                )}

                                {(appointment.status === "booked" ||
                                    appointment.status === "in_progress") && (
                                    <button
                                        type="button"
                                        disabled={statusMutation.isPending}
                                        onClick={() =>
                                            statusMutation.mutate("completed")
                                        }
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-salon-teal bg-salon-teal/10 px-3 py-2.5 text-xs font-semibold text-salon-teal hover:bg-salon-mint sm:text-sm"
                                    >
                                        <CheckCircle2
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        <span>Mark Completed</span>
                                    </button>
                                )}

                                {appointment.status === "booked" && (
                                    <button
                                        type="button"
                                        disabled={statusMutation.isPending}
                                        onClick={() =>
                                            statusMutation.mutate("no_show")
                                        }
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-salon-error-border bg-salon-error-bg px-3 py-2.5 text-xs font-semibold text-salon-error sm:text-sm"
                                    >
                                        <UserX
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        <span>{t.status.no_show}</span>
                                    </button>
                                )}

                                {(appointment.status === "booked" ||
                                    appointment.status === "in_progress") && (
                                    <button
                                        type="button"
                                        disabled={statusMutation.isPending}
                                        onClick={() =>
                                            statusMutation.mutate("cancelled")
                                        }
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-salon-beige bg-salon-cream px-3 py-2.5 text-xs font-semibold text-salon-charcoal/80 hover:bg-salon-beige/30 sm:text-sm"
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
                    ? `${appointment.referenceCode} · ${formatDateTimeLabel(appointment.startAt)} – ${formatTimeLabel(appointment.endAt)}`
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
