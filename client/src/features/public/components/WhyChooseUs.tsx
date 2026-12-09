import {
    CalendarCheck,
    Clock,
    HeartHandshake,
    Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { PublicCatalogResponse } from "../PublicServicesPage.tsx";
import { SALON_IMAGES } from "./salonAssets.ts";

interface WhyChooseUsProps {
    stylists?: PublicCatalogResponse["stylists"];
}

const BENEFITS = [
    {
        number: "01",
        title: "Professional Stylists",
        description:
            "Receive personalized treatments from experienced salon professionals.",
        icon: Sparkles,
    },
    {
        number: "02",
        title: "Convenient Online Booking",
        description:
            "Reserve your preferred appointment without unnecessary waiting.",
        icon: Clock,
    },
    {
        number: "03",
        title: "Personalized Experience",
        description:
            "Enjoy services tailored to your preferences and needs.",
        icon: HeartHandshake,
    },
    {
        number: "04",
        title: "Easy Appointment Management",
        description:
            "Keep track of your bookings and salon visits conveniently.",
        icon: CalendarCheck,
    },
] as const;

export function WhyChooseUs({ stylists = [] }: WhyChooseUsProps) {
    return (
        <section id="about" className="bg-salon-cream py-14 sm:py-20">
            <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
                {/* Editorial Portrait */}
                <div className="relative mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
                    <div
                        className="absolute -left-4 -top-4 hidden h-full w-full rounded-2xl bg-salon-mint sm:block"
                        aria-hidden="true"
                    />
                    <div className="relative overflow-hidden rounded-2xl bg-salon-beige/30 shadow-md">
                        <img
                            src={SALON_IMAGES.stylistPortrait}
                            alt="Stylist consulting warmly with a client beside a sunlit salon mirror"
                            loading="lazy"
                            width={900}
                            height={1200}
                            className="aspect-[3/4] w-full object-cover"
                        />
                    </div>
                </div>

                {/* Narrative & Numbered Editorial List */}
                <div className="space-y-8 lg:col-span-7">
                    <div className="space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-salon-teal">
                            Why Choose SalonEase Studio
                        </p>
                        <h2 className="font-serif text-3xl font-semibold text-salon-charcoal sm:text-4xl">
                            Your Beauty Deserves the Best.
                        </h2>
                    </div>

                    <ol className="divide-y divide-salon-beige/55 border-y border-salon-beige/55">
                        {BENEFITS.map((item) => {
                            const Icon = item.icon;
                            return (
                                <li
                                    key={item.number}
                                    className="flex items-start gap-4 py-5"
                                >
                                    <span className="mt-0.5 font-serif text-lg font-semibold text-salon-teal">
                                        {item.number}
                                    </span>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <Icon
                                                className="h-4 w-4 text-salon-teal"
                                                aria-hidden="true"
                                            />
                                            <h3 className="font-serif text-lg font-semibold text-salon-charcoal">
                                                {item.title}
                                            </h3>
                                        </div>
                                        <p className="mt-1 text-sm leading-relaxed text-salon-charcoal/75">
                                            {item.description}
                                        </p>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>

                    {stylists.length > 0 && (
                        <div className="space-y-2.5">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-salon-charcoal/70">
                                Available Salon Stylists
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {stylists.map((stylist) => (
                                    <Link
                                        key={stylist.id}
                                        to={`/book?staffId=${stylist.id}`}
                                        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-salon-beige/70 bg-white px-4 py-1.5 text-xs font-semibold text-salon-charcoal transition-colors hover:border-salon-teal hover:text-salon-teal"
                                    >
                                        <span
                                            className="h-2.5 w-2.5 rounded-full"
                                            style={{
                                                backgroundColor: stylist.colorHex,
                                            }}
                                            aria-hidden="true"
                                        />
                                        <span>Book with {stylist.name}</span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
