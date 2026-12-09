import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarPlus, Clock, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../lib/api.ts";
import {
    DAY_LABELS,
    formatDuration,
    formatMoney,
    formatTimeLabel,
} from "../../lib/dateFormat.ts";
import { getServiceImage } from "./components/salonAssets.ts";
import { PublicLayout } from "./PublicLayout.tsx";

export interface PublicCatalogResponse {
    salonName: string;
    categories: Array<{ id: number; name: string; sortOrder: number }>;
    services: Array<{
        id: number;
        categoryId: number;
        categoryName: string;
        name: string;
        price: number;
        durationMinutes: number;
    }>;
    stylists: Array<{
        id: number;
        name: string;
        colorHex: string;
        serviceIds: number[];
        schedules: Array<{
            dayOfWeek: number;
            startTime: string;
            endTime: string;
            isWorking: boolean;
        }>;
    }>;
}

export function PublicServicesPage() {
    const [activeCategoryId, setActiveCategoryId] = useState<number | "all">(
        "all",
    );

    const { data, isLoading, isError } = useQuery({
        queryKey: ["public", "catalog"],
        queryFn: () => apiRequest<PublicCatalogResponse>("/public/catalog"),
    });

    const categories = data?.categories ?? [];
    const stylists = data?.stylists ?? [];

    const filteredServices = useMemo(() => {
        const services = data?.services ?? [];
        if (activeCategoryId === "all") return services;
        return services.filter((s) => s.categoryId === activeCategoryId);
    }, [data, activeCategoryId]);

    const serviceNameById = useMemo(
        () => new Map((data?.services ?? []).map((s) => [s.id, s.name])),
        [data],
    );

    return (
        <PublicLayout salonName={data?.salonName} stylists={stylists}>
            <div className="space-y-10">
                {/* Hero Banner */}
                <section className="rounded-2xl bg-salon-teal px-6 py-9 text-white shadow-sm sm:px-10">
                    <div className="max-w-2xl space-y-3">
                        <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-salon-mint">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Salon Treatment Menu</span>
                        </p>
                        <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">
                            Discover Our Services &amp; Pricing
                        </h1>
                        <p className="text-sm text-salon-mint sm:text-base">
                            Browse our full salon menu, pick a stylist and open time
                            slot, and book your visit effortlessly.
                        </p>
                        <div className="pt-2">
                            <Link
                                to="/book"
                                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-salon-cream px-6 py-3 text-sm font-semibold text-salon-charcoal hover:bg-white"
                            >
                                <CalendarPlus className="h-4 w-4 text-salon-teal" aria-hidden="true" />
                                <span>Book an Appointment</span>
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Services Menu */}
                <section aria-labelledby="public-services-heading" className="space-y-6">
                    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-salon-beige/50 pb-4">
                        <div>
                            <h2
                                id="public-services-heading"
                                className="font-serif text-2xl font-semibold text-salon-charcoal"
                            >
                                Full Service List
                            </h2>
                            <p className="text-sm text-salon-charcoal/75">
                                Tap any treatment to pre-select it for booking
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                aria-pressed={activeCategoryId === "all"}
                                onClick={() => setActiveCategoryId("all")}
                                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                                    activeCategoryId === "all"
                                        ? "bg-salon-teal text-white"
                                        : "bg-white text-salon-charcoal hover:bg-salon-mint"
                                }`}
                            >
                                All
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    aria-pressed={activeCategoryId === cat.id}
                                    onClick={() => setActiveCategoryId(cat.id)}
                                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                                        activeCategoryId === cat.id
                                            ? "bg-salon-teal text-white"
                                            : "bg-white text-salon-charcoal hover:bg-salon-mint"
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    {isLoading && (
                        <p className="rounded-xl bg-white p-6 text-sm text-salon-charcoal/60">
                            Loading services menu...
                        </p>
                    )}

                    {isError && (
                        <p className="rounded-xl border border-salon-error-border bg-salon-error-bg p-6 text-sm text-salon-error">
                            Unable to load services right now. Please try again in a
                            moment.
                        </p>
                    )}

                    {!isLoading && !isError && (
                        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredServices.map((svc) => {
                                const image = getServiceImage(
                                    svc.categoryName,
                                    svc.name,
                                );
                                return (
                                    <article
                                        key={svc.id}
                                        className="group flex flex-col justify-between border-b border-salon-beige/50 pb-5"
                                    >
                                        <div>
                                            <div className="overflow-hidden rounded-lg bg-white">
                                                <img
                                                    src={image.src}
                                                    alt={image.alt}
                                                    loading="lazy"
                                                    width={800}
                                                    height={600}
                                                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                                />
                                            </div>
                                            <div className="mt-3 flex items-baseline justify-between gap-2">
                                                <span className="text-xs font-semibold uppercase tracking-wider text-salon-teal">
                                                    {svc.categoryName}
                                                </span>
                                                <span className="font-serif text-lg font-semibold text-salon-charcoal">
                                                    {formatMoney(svc.price)}
                                                </span>
                                            </div>
                                            <h3 className="mt-1 font-serif text-xl font-semibold text-salon-charcoal">
                                                {svc.name}
                                            </h3>
                                        </div>

                                        <div className="mt-3 flex items-center justify-between pt-2">
                                            <span className="inline-flex items-center gap-1 text-xs text-salon-charcoal/70">
                                                <Clock
                                                    className="h-3.5 w-3.5 text-salon-teal"
                                                    aria-hidden="true"
                                                />
                                                {formatDuration(svc.durationMinutes)}
                                            </span>
                                            <Link
                                                to={`/book?serviceId=${svc.id}`}
                                                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-salon-teal hover:text-salon-teal-dark"
                                            >
                                                <span>Book Now</span>
                                                <ArrowRight
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                            </Link>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Stylists & Hours */}
                {stylists.length > 0 && (
                    <section aria-labelledby="public-stylists-heading" className="space-y-4">
                        <h2
                            id="public-stylists-heading"
                            className="font-serif text-2xl font-semibold text-salon-charcoal"
                        >
                            Our Stylists &amp; Hours
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            {stylists.map((stylist) => (
                                <div
                                    key={stylist.id}
                                    className="rounded-xl border border-salon-beige/50 bg-white p-5"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5">
                                            <span
                                                className="h-3.5 w-3.5 rounded-full"
                                                style={{
                                                    backgroundColor: stylist.colorHex,
                                                }}
                                                aria-hidden="true"
                                            />
                                            <h3 className="font-serif text-lg font-semibold text-salon-charcoal">
                                                {stylist.name}
                                            </h3>
                                        </div>
                                        <Link
                                            to={`/book?staffId=${stylist.id}`}
                                            className="rounded-full border border-salon-teal/30 px-3.5 py-1.5 text-xs font-semibold text-salon-teal hover:bg-salon-mint"
                                        >
                                            Book with {stylist.name}
                                        </Link>
                                    </div>

                                    <p className="mt-2.5 text-xs text-salon-charcoal/75">
                                        <span className="font-semibold text-salon-charcoal">
                                            Services:{" "}
                                        </span>
                                        {stylist.serviceIds
                                            .map((id) => serviceNameById.get(id))
                                            .filter(Boolean)
                                            .join(", ")}
                                    </p>

                                    <p className="mt-1.5 text-xs text-salon-charcoal/75">
                                        <span className="font-semibold text-salon-charcoal">
                                            Schedule:{" "}
                                        </span>
                                        {stylist.schedules
                                            .filter((s) => s.isWorking)
                                            .map(
                                                (s) =>
                                                    `${DAY_LABELS[s.dayOfWeek]?.slice(0, 3)} ${formatTimeLabel(s.startTime)}–${formatTimeLabel(s.endTime)}`,
                                            )
                                            .join(" • ") || "Ask for availability"}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </PublicLayout>
    );
}
