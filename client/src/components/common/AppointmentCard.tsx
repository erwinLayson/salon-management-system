import { AlertTriangle, Zap } from "lucide-react";
import { useI18n } from "../../i18n/useI18n.ts";
import { formatMoney, formatTimeLabel } from "../../lib/dateFormat.ts";
import type { Appointment } from "../../types/salon.ts";
import { AppointmentStatusBadge, PaymentStatusBadge } from "./StatusBadge.tsx";

interface AppointmentCardProps {
    appointment: Appointment;
    onClick: () => void;
    hasConflict?: boolean;
    showDate?: boolean;
    compact?: boolean;
}

export function AppointmentCard({
    appointment,
    onClick,
    hasConflict = false,
    showDate = false,
    compact = false,
}: AppointmentCardProps) {
    const { t } = useI18n();

    return (
        <button
            type="button"
            onClick={onClick}
            style={{ borderLeftColor: appointment.staffColorHex }}
            className={`w-full rounded-xl border border-salon-beige/70 border-l-4 bg-white text-left transition-colors hover:border-salon-teal/60 hover:bg-salon-cream/55 ${
                compact ? "p-2.5 text-xs" : "p-3.5"
            }`}
        >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                    <span
                        className={`font-bold text-salon-charcoal ${
                            compact ? "text-xs" : "text-sm"
                        }`}
                    >
                        {showDate ? `${appointment.startAt.slice(0, 10)} · ` : ""}
                        {formatTimeLabel(appointment.startAt)} –{" "}
                        {formatTimeLabel(appointment.endAt)}
                    </span>
                    <span className="text-[10px] font-semibold text-salon-charcoal/50">
                        {appointment.referenceCode}
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                    {hasConflict && (
                        <span
                            title="Time overlap detected"
                            className="inline-flex items-center gap-0.5 rounded-full border border-salon-error-border bg-salon-error-bg px-2 py-0.5 text-[10px] font-semibold text-salon-error"
                        >
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            <span>Overlap</span>
                        </span>
                    )}
                    {appointment.isWalkIn && (
                        <span className="inline-flex items-center gap-0.5 rounded-full border border-salon-beige bg-salon-cream px-2 py-0.5 text-[10px] font-semibold text-salon-charcoal">
                            <Zap className="h-3 w-3 text-salon-teal" aria-hidden="true" />
                            <span>{t.status.walkIn}</span>
                        </span>
                    )}
                    <AppointmentStatusBadge status={appointment.status} />
                </div>
            </div>

            <p
                className={`mt-1 truncate font-semibold text-salon-charcoal ${
                    compact ? "text-xs" : "text-sm"
                }`}
            >
                {appointment.clientName ?? "Walk-in Client"}
            </p>

            <p className="mt-0.5 truncate text-xs text-salon-charcoal/70">
                {appointment.services.map((s) => s.name).join(", ")}
                {!compact ? ` · ${appointment.staffName}` : ""}
            </p>

            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-salon-charcoal">
                    {formatMoney(appointment.totalPrice)}
                </span>
                <PaymentStatusBadge isPaid={appointment.payment !== null} />
            </div>
        </button>
    );
}
