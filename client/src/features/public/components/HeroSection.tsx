import { ArrowRight, CalendarPlus, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { SALON_IMAGES } from "./salonAssets.ts";

interface HeroSectionProps {
    salonName?: string;
    serviceCount?: number;
    stylistCount?: number;
}

export function HeroSection({
    salonName = "SalonEase Studio",
    serviceCount = 0,
    stylistCount = 0,
}: HeroSectionProps) {
    return (
        <section className="relative overflow-hidden bg-salon-cream py-10 sm:py-16 lg:py-20">
            {/* Subtle background botanical wash */}
            <div
                className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-salon-mint/60 blur-3xl"
                aria-hidden="true"
            />
            <div
                className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-salon-beige/30 blur-3xl"
                aria-hidden="true"
            />

            <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
                {/* Editorial Copy Column */}
                <div className="salon-fade-up space-y-6 lg:col-span-6">
                    <div className="inline-flex items-center gap-2 border-b border-salon-teal/30 pb-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-salon-teal">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{salonName}</span>
                    </div>

                    <h1 className="font-serif text-[clamp(2.35rem,1.4rem+3vw,4rem)] font-semibold leading-[1.08] tracking-tight text-salon-charcoal">
                        Your Beauty,{" "}
                        <span className="italic text-salon-teal">Our Passion.</span>
                    </h1>

                    <p className="max-w-xl text-base leading-relaxed text-salon-charcoal/80 sm:text-lg">
                        Experience personalized salon services with professional
                        stylists. Discover your next look and book your appointment
                        effortlessly.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Link
                            to="/book"
                            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-salon-teal px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-salon-teal-dark"
                        >
                            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                            <span>Book an Appointment</span>
                        </Link>
                        <a
                            href="#services"
                            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-salon-charcoal/25 bg-white/70 px-6 py-3.5 text-sm font-semibold text-salon-charcoal transition-colors hover:border-salon-teal hover:text-salon-teal"
                        >
                            <span>Explore Our Services</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                    </div>

                    {(serviceCount > 0 || stylistCount > 0) && (
                        <dl className="flex flex-wrap gap-x-8 gap-y-3 border-t border-salon-beige/50 pt-5 text-sm">
                            {serviceCount > 0 && (
                                <div>
                                    <dt className="text-xs uppercase tracking-wider text-salon-charcoal/60">
                                        Curated Treatments
                                    </dt>
                                    <dd className="font-serif text-xl font-semibold text-salon-charcoal">
                                        {serviceCount} Services
                                    </dd>
                                </div>
                            )}
                            {stylistCount > 0 && (
                                <div>
                                    <dt className="text-xs uppercase tracking-wider text-salon-charcoal/60">
                                        Salon Specialists
                                    </dt>
                                    <dd className="font-serif text-xl font-semibold text-salon-charcoal">
                                        {stylistCount} Stylists
                                    </dd>
                                </div>
                            )}
                            <div>
                                <dt className="text-xs uppercase tracking-wider text-salon-charcoal/60">
                                    Reservation
                                </dt>
                                <dd className="font-serif text-xl font-semibold text-salon-teal">
                                    Instant Slot Check
                                </dd>
                            </div>
                        </dl>
                    )}
                </div>

                {/* Hero Salon Photography Column */}
                <div className="salon-fade-up salon-fade-up-delay-1 relative lg:col-span-6">
                    <div
                        className="absolute -bottom-4 -right-4 hidden h-full w-full rounded-2xl bg-salon-beige/45 sm:block"
                        aria-hidden="true"
                    />
                    <div className="relative overflow-hidden rounded-2xl bg-salon-mint shadow-lg">
                        <img
                            src={SALON_IMAGES.heroSalon}
                            alt="Sunlit interior of SalonEase Studio featuring deep teal chairs, brass mirrors, and warm cream walls"
                            fetchPriority="high"
                            width={1200}
                            height={800}
                            className="aspect-[4/3] w-full object-cover"
                        />
                        <div
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-salon-charcoal/45 via-transparent to-transparent"
                            aria-hidden="true"
                        />
                        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-white">
                            <div>
                                <p className="text-xs font-medium uppercase tracking-[0.18em] text-salon-mint">
                                    Tailored Care
                                </p>
                                <p className="font-serif text-lg font-medium">
                                    Hair • Nails • Skin Studio
                                </p>
                            </div>
                            <span className="rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-salon-charcoal">
                                Walk-ins &amp; Bookings
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
