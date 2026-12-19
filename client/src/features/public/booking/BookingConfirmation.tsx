import { CalendarPlus, CheckCircle2, Scissors } from "lucide-react";
import { Link } from "react-router-dom";
import {
    formatDateTimeLabel,
    formatDuration,
    formatMoney,
    formatTimeLabel,
} from "../../../lib/dateFormat.ts";
import { BookingReceipt } from "./BookingReceipt.tsx";
import type { PublicBookingConfirmation } from "./types.ts";

interface BookingConfirmationProps {
    confirmation: PublicBookingConfirmation;
    onBookAnother: () => void;
}

export function BookingConfirmation({
    confirmation,
    onBookAnother,
}: BookingConfirmationProps) {
    return (
        <section className="salon-fade-up mx-auto max-w-xl rounded-2xl border border-salon-beige/65 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-start gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-salon-mint text-salon-teal">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                        Booking Confirmed
                    </p>
                    <h1 className="mt-0.5 font-serif text-2xl font-semibold text-salon-charcoal sm:text-3xl">
                        See you soon, {confirmation.customerName}!
                    </h1>
                    <p className="mt-1 text-sm text-salon-charcoal/75">
                        Your appointment has been reserved at{" "}
                        {confirmation.salonName}.
                    </p>
                </div>
            </div>

            <div className="mt-6 space-y-3 rounded-xl border border-salon-beige/55 bg-salon-cream/70 p-4 text-sm sm:p-5">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-salon-charcoal/65">Booking Reference</span>
                    <span className="rounded-full bg-salon-mint px-3 py-1 text-xs font-bold tracking-wide text-salon-teal">
                        {confirmation.referenceCode}
                    </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                    <span className="text-salon-charcoal/65">Date &amp; Time</span>
                    <span className="font-semibold text-salon-charcoal">
                        {formatDateTimeLabel(confirmation.startAt)} –{" "}
                        {formatTimeLabel(confirmation.endAt)}
                    </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                    <span className="text-salon-charcoal/65">Stylist</span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-salon-charcoal">
                        <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                                backgroundColor: confirmation.stylistColorHex,
                            }}
                            aria-hidden="true"
                        />
                        {confirmation.stylistName}
                    </span>
                </div>

                <ul className="space-y-2 border-y border-salon-beige/45 py-3">
                    {confirmation.services.map((s, idx) => (
                        <li
                            key={`${s.name}-${idx}`}
                            className="flex justify-between gap-3"
                        >
                            <span>
                                {s.name}{" "}
                                <span className="text-xs text-salon-charcoal/60">
                                    ({formatDuration(s.durationMinutes)})
                                </span>
                            </span>
                            <span className="font-semibold text-salon-charcoal">
                                {formatMoney(s.price)}
                            </span>
                        </li>
                    ))}
                </ul>

                <div className="flex items-baseline justify-between pt-1">
                    <span className="font-semibold text-salon-charcoal">
                        Estimated Total ({formatDuration(confirmation.totalDurationMinutes)})
                    </span>
                    <span className="font-serif text-2xl font-semibold text-salon-teal">
                        {formatMoney(confirmation.totalPrice)}
                    </span>
                </div>
            </div>

            <BookingReceipt confirmation={confirmation} />

            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <button
                    type="button"
                    onClick={onBookAnother}
                    className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-salon-teal px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-salon-teal-dark"
                >
                    <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Book Another Visit</span>
                </button>
                <Link
                    to="/salon"
                    className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-salon-beige bg-white px-5 py-3 text-sm font-semibold text-salon-charcoal transition-colors hover:bg-salon-cream"
                >
                    <Scissors className="h-4 w-4 text-salon-teal" aria-hidden="true" />
                    <span>Explore Services</span>
                </Link>
            </div>
        </section>
    );
}
