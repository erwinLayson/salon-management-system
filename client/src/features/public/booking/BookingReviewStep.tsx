import {
    AlertTriangle,
    ArrowLeft,
    CalendarCheck,
    Loader2,
} from "lucide-react";
import {
    formatDuration,
    formatMoney,
    formatReadableDate,
    formatTimeLabel,
} from "../../../lib/dateFormat.ts";
import type { PublicCatalogResponse } from "../PublicServicesPage.tsx";

interface BookingReviewStepProps {
    selectedServices: PublicCatalogResponse["services"];
    totalPrice: number;
    totalDurationMinutes: number;
    selectedStylist: PublicCatalogResponse["stylists"][number] | null;
    selectedDate: string;
    selectedTime: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    notes: string;
    isSubmitting: boolean;
    errorMsg: string | null;
    slotUnavailableError: boolean;
    onBack: () => void;
    onChangeTimeSlot: () => void;
    onConfirm: () => void;
}

export function BookingReviewStep({
    selectedServices,
    totalPrice,
    totalDurationMinutes,
    selectedStylist,
    selectedDate,
    selectedTime,
    customerName,
    customerPhone,
    customerEmail,
    notes,
    isSubmitting,
    errorMsg,
    slotUnavailableError,
    onBack,
    onChangeTimeSlot,
    onConfirm,
}: BookingReviewStepProps) {
    return (
        <section
            aria-labelledby="step-review-heading"
            className="salon-fade-up space-y-6 rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs sm:p-6"
        >
            <div className="space-y-1.5 border-b border-salon-beige/40 pb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                    Step 4 of 4
                </p>
                <h2
                    id="step-review-heading"
                    className="font-serif text-2xl font-semibold text-salon-charcoal"
                >
                    Review and Confirm
                </h2>
                <p className="text-sm text-salon-charcoal/75">
                    Please verify your treatments, schedule, and contact details
                    before confirming.
                </p>
            </div>

            {errorMsg && (
                <div
                    role="alert"
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-salon-error-border bg-salon-error-bg px-4 py-3 text-sm text-salon-error"
                >
                    <div className="flex items-start gap-2">
                        <AlertTriangle
                            className="mt-0.5 h-4 w-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{errorMsg}</span>
                    </div>
                    {slotUnavailableError && (
                        <button
                            type="button"
                            onClick={onChangeTimeSlot}
                            className="rounded-lg bg-salon-error px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                        >
                            Pick Another Time
                        </button>
                    )}
                </div>
            )}

            {/* Appointment Details */}
            <div className="space-y-3 rounded-xl border border-salon-beige/55 bg-salon-cream/60 p-4 sm:p-5">
                <h3 className="font-serif text-lg font-semibold text-salon-charcoal">
                    Appointment Details
                </h3>

                <ul className="space-y-2 border-b border-salon-beige/45 pb-3 text-sm">
                    {selectedServices.map((svc) => (
                        <li
                            key={svc.id}
                            className="flex items-center justify-between gap-3"
                        >
                            <div>
                                <span className="font-medium text-salon-charcoal">
                                    {svc.name}
                                </span>
                                <span className="ml-2 text-xs text-salon-charcoal/60">
                                    ({formatDuration(svc.durationMinutes)})
                                </span>
                            </div>
                            <span className="font-semibold text-salon-charcoal">
                                {formatMoney(svc.price)}
                            </span>
                        </li>
                    ))}
                </ul>

                <dl className="grid gap-2.5 text-sm sm:grid-cols-2">
                    <div>
                        <dt className="text-xs text-salon-charcoal/60">Stylist</dt>
                        <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-salon-charcoal">
                            {selectedStylist ? (
                                <>
                                    <span
                                        className="h-2.5 w-2.5 rounded-full"
                                        style={{
                                            backgroundColor:
                                                selectedStylist.colorHex,
                                        }}
                                        aria-hidden="true"
                                    />
                                    <span>{selectedStylist.name}</span>
                                </>
                            ) : (
                                <span>Any Available Stylist</span>
                            )}
                        </dd>
                    </div>

                    <div>
                        <dt className="text-xs text-salon-charcoal/60">
                            Date &amp; Time
                        </dt>
                        <dd className="mt-0.5 font-semibold text-salon-charcoal">
                            {formatReadableDate(selectedDate)} at{" "}
                            {formatTimeLabel(selectedTime)}
                        </dd>
                    </div>

                    <div>
                        <dt className="text-xs text-salon-charcoal/60">
                            Estimated Duration
                        </dt>
                        <dd className="mt-0.5 font-semibold text-salon-charcoal">
                            {formatDuration(totalDurationMinutes)}
                        </dd>
                    </div>

                    <div>
                        <dt className="text-xs text-salon-charcoal/60">
                            Estimated Total
                        </dt>
                        <dd className="mt-0.5 font-serif text-xl font-semibold text-salon-teal">
                            {formatMoney(totalPrice)}
                        </dd>
                    </div>
                </dl>
            </div>

            {/* Customer Details */}
            <div className="space-y-3 rounded-xl border border-salon-beige/55 bg-white p-4 sm:p-5">
                <h3 className="font-serif text-lg font-semibold text-salon-charcoal">
                    Customer Details
                </h3>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                        <dt className="text-xs text-salon-charcoal/60">Full Name</dt>
                        <dd className="mt-0.5 font-semibold text-salon-charcoal">
                            {customerName}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-xs text-salon-charcoal/60">
                            Phone Number
                        </dt>
                        <dd className="mt-0.5 font-semibold text-salon-charcoal">
                            {customerPhone}
                        </dd>
                    </div>
                    {customerEmail.trim() && (
                        <div className="sm:col-span-2">
                            <dt className="text-xs text-salon-charcoal/60">Email</dt>
                            <dd className="mt-0.5 font-medium text-salon-charcoal">
                                {customerEmail}
                            </dd>
                        </div>
                    )}
                    {notes.trim() && (
                        <div className="sm:col-span-2">
                            <dt className="text-xs text-salon-charcoal/60">
                                Notes or Allergies
                            </dt>
                            <dd className="mt-0.5 rounded-lg bg-salon-cream p-2.5 text-sm text-salon-charcoal">
                                {notes}
                            </dd>
                        </div>
                    )}
                </dl>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-salon-beige/40 pt-4 sm:flex-row sm:justify-between">
                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onBack}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-salon-beige bg-white px-6 py-3 text-sm font-semibold text-salon-charcoal transition-colors hover:bg-salon-cream disabled:opacity-60"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back / Edit Booking</span>
                </button>
                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onConfirm}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-salon-teal px-8 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-salon-teal-dark disabled:opacity-60"
                >
                    {isSubmitting ? (
                        <>
                            <Loader2
                                className="h-4 w-4 animate-spin"
                                aria-hidden="true"
                            />
                            <span>Confirming Booking...</span>
                        </>
                    ) : (
                        <>
                            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                            <span>Confirm Booking</span>
                        </>
                    )}
                </button>
            </div>
        </section>
    );
}
