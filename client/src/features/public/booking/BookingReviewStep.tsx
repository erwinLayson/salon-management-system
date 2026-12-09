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
            className="salon-fade-up space-y-6 rounded-2xl border border-[#D9BFA8]/65 bg-white p-5 shadow-xs sm:p-6"
        >
            <div className="space-y-1.5 border-b border-[#D9BFA8]/40 pb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#076B61]">
                    Step 4 of 4
                </p>
                <h2
                    id="step-review-heading"
                    className="font-serif text-2xl font-semibold text-[#202A29]"
                >
                    Review and Confirm
                </h2>
                <p className="text-sm text-[#202A29]/75">
                    Please verify your treatments, schedule, and contact details
                    before confirming.
                </p>
            </div>

            {errorMsg && (
                <div
                    role="alert"
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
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
                            className="rounded-lg bg-rose-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-900"
                        >
                            Pick Another Time
                        </button>
                    )}
                </div>
            )}

            {/* Appointment Details */}
            <div className="space-y-3 rounded-xl border border-[#D9BFA8]/55 bg-[#F8F5EF]/60 p-4 sm:p-5">
                <h3 className="font-serif text-lg font-semibold text-[#202A29]">
                    Appointment Details
                </h3>

                <ul className="space-y-2 border-b border-[#D9BFA8]/45 pb-3 text-sm">
                    {selectedServices.map((svc) => (
                        <li
                            key={svc.id}
                            className="flex items-center justify-between gap-3"
                        >
                            <div>
                                <span className="font-medium text-[#202A29]">
                                    {svc.name}
                                </span>
                                <span className="ml-2 text-xs text-[#202A29]/60">
                                    ({formatDuration(svc.durationMinutes)})
                                </span>
                            </div>
                            <span className="font-semibold text-[#202A29]">
                                {formatMoney(svc.price)}
                            </span>
                        </li>
                    ))}
                </ul>

                <dl className="grid gap-2.5 text-sm sm:grid-cols-2">
                    <div>
                        <dt className="text-xs text-[#202A29]/60">Stylist</dt>
                        <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#202A29]">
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
                        <dt className="text-xs text-[#202A29]/60">
                            Date &amp; Time
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#202A29]">
                            {formatReadableDate(selectedDate)} at{" "}
                            {formatTimeLabel(selectedTime)}
                        </dd>
                    </div>

                    <div>
                        <dt className="text-xs text-[#202A29]/60">
                            Estimated Duration
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#202A29]">
                            {formatDuration(totalDurationMinutes)}
                        </dd>
                    </div>

                    <div>
                        <dt className="text-xs text-[#202A29]/60">
                            Estimated Total
                        </dt>
                        <dd className="mt-0.5 font-serif text-xl font-semibold text-[#076B61]">
                            {formatMoney(totalPrice)}
                        </dd>
                    </div>
                </dl>
            </div>

            {/* Customer Details */}
            <div className="space-y-3 rounded-xl border border-[#D9BFA8]/55 bg-white p-4 sm:p-5">
                <h3 className="font-serif text-lg font-semibold text-[#202A29]">
                    Customer Details
                </h3>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                        <dt className="text-xs text-[#202A29]/60">Full Name</dt>
                        <dd className="mt-0.5 font-semibold text-[#202A29]">
                            {customerName}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-xs text-[#202A29]/60">
                            Phone Number
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#202A29]">
                            {customerPhone}
                        </dd>
                    </div>
                    {customerEmail.trim() && (
                        <div className="sm:col-span-2">
                            <dt className="text-xs text-[#202A29]/60">Email</dt>
                            <dd className="mt-0.5 font-medium text-[#202A29]">
                                {customerEmail}
                            </dd>
                        </div>
                    )}
                    {notes.trim() && (
                        <div className="sm:col-span-2">
                            <dt className="text-xs text-[#202A29]/60">
                                Notes or Allergies
                            </dt>
                            <dd className="mt-0.5 rounded-lg bg-[#F8F5EF] p-2.5 text-sm text-[#202A29]">
                                {notes}
                            </dd>
                        </div>
                    )}
                </dl>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-[#D9BFA8]/40 pt-4 sm:flex-row sm:justify-between">
                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onBack}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#D9BFA8] bg-white px-6 py-3 text-sm font-semibold text-[#202A29] transition-colors hover:bg-[#F8F5EF] disabled:opacity-60"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back / Edit Booking</span>
                </button>
                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onConfirm}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#076B61] px-8 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#05524A] disabled:opacity-60"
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
