import { CalendarPlus } from "lucide-react";
import { Link } from "react-router-dom";

export function BookingCTA() {
    return (
        <section className="relative overflow-hidden bg-salon-teal py-16 text-white sm:py-20">
            {/* Decorative subtle ring accents */}
            <div
                className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-salon-mint/20"
                aria-hidden="true"
            />
            <div
                className="pointer-events-none absolute -bottom-20 -left-12 h-72 w-72 rounded-full border border-salon-beige/20"
                aria-hidden="true"
            />

            <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-salon-mint">
                    Reserve Your Visit
                </p>
                <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl">
                    Ready for a Fresh New Look?
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-salon-mint sm:text-base">
                    Your next salon experience is just a few clicks away. Book your
                    appointment today.
                </p>

                <div className="mt-8">
                    <Link
                        to="/book"
                        className="inline-flex min-h-12 items-center gap-2 rounded-full bg-salon-cream px-8 py-3.5 text-sm font-semibold text-salon-charcoal shadow-sm transition-colors hover:bg-white"
                    >
                        <CalendarPlus
                            className="h-4 w-4 text-salon-teal"
                            aria-hidden="true"
                        />
                        <span>Book Your Appointment</span>
                    </Link>
                </div>
            </div>
        </section>
    );
}
