import { useI18n } from "../../i18n/useI18n.ts";
import type { AppointmentStatus } from "../../types/salon.ts";

const STATUS_STYLE: Record<AppointmentStatus, string> = {
    booked: "border-salon-teal/25 bg-salon-mint/70 text-salon-teal",
    in_progress: "border-salon-teal bg-salon-teal text-white",
    completed: "border-salon-beige bg-salon-cream text-salon-charcoal",
    cancelled:
        "border-salon-charcoal/15 bg-salon-cream/60 text-salon-charcoal/55 line-through",
    no_show: "border-salon-error-border bg-salon-error-bg text-salon-error",
};

export function AppointmentStatusBadge({
    status,
}: {
    status: AppointmentStatus;
}) {
    const { t } = useI18n();
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${STATUS_STYLE[status]}`}
        >
            {t.status[status]}
        </span>
    );
}

export function PaymentStatusBadge({ isPaid }: { isPaid: boolean }) {
    const { t } = useI18n();
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                isPaid
                    ? "border-salon-teal/30 bg-salon-mint text-salon-teal"
                    : "border-salon-beige bg-salon-cream text-salon-charcoal/80"
            }`}
        >
            {isPaid ? t.status.paid : t.status.unpaid}
        </span>
    );
}
