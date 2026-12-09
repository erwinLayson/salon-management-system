import { ArrowRight, Clock } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatDuration, formatMoney } from "../../../lib/dateFormat.ts";
import type { PublicCatalogResponse } from "../PublicServicesPage.tsx";
import { getServiceImage } from "./salonAssets.ts";

interface FeaturedServicesProps {
    catalog: PublicCatalogResponse | undefined;
    isLoading: boolean;
    isError: boolean;
}

export function FeaturedServices({
    catalog,
    isLoading,
    isError,
}: FeaturedServicesProps) {
    const [activeCategoryId, setActiveCategoryId] = useState<number | "all">(
        "all",
    );

    const categories = catalog?.categories ?? [];

    const displayedServices = useMemo(() => {
        const services = catalog?.services ?? [];
        const filtered =
            activeCategoryId === "all"
                ? services
                : services.filter((s) => s.categoryId === activeCategoryId);
        return filtered.slice(0, 6);
    }, [catalog, activeCategoryId]);

    const totalFilteredCount = useMemo(() => {
        const services = catalog?.services ?? [];
        return activeCategoryId === "all"
            ? services.length
            : services.filter((s) => s.categoryId === activeCategoryId).length;
    }, [catalog, activeCategoryId]);

    return (
        <section id="services" className="bg-white py-14 sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                {/* Header & Category Tabs */}
                <div className="flex flex-col justify-between gap-6 border-b border-[#D9BFA8]/50 pb-6 md:flex-row md:items-end">
                    <div className="max-w-xl space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#076B61]">
                            Curated Menu
                        </p>
                        <h2 className="font-serif text-3xl font-semibold text-[#202A29] sm:text-4xl">
                            Discover Our Services
                        </h2>
                        <p className="text-sm text-[#202A29]/75 sm:text-base">
                            From everyday beauty essentials to a complete
                            transformation, find the perfect treatment for you.
                        </p>
                    </div>

                    {categories.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                aria-pressed={activeCategoryId === "all"}
                                onClick={() => setActiveCategoryId("all")}
                                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                                    activeCategoryId === "all"
                                        ? "bg-[#076B61] text-white"
                                        : "bg-[#F8F5EF] text-[#202A29] hover:bg-[#D8EDE6]"
                                }`}
                            >
                                All Treatments
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    aria-pressed={activeCategoryId === cat.id}
                                    onClick={() => setActiveCategoryId(cat.id)}
                                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                                        activeCategoryId === cat.id
                                            ? "bg-[#076B61] text-white"
                                            : "bg-[#F8F5EF] text-[#202A29] hover:bg-[#D8EDE6]"
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Loading State */}
                {isLoading && (
                    <div
                        aria-label="Loading salon services"
                        className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3"
                    >
                        {Array.from({ length: 3 }, (_, idx) => (
                            <div key={idx} className="animate-pulse space-y-3">
                                <div className="aspect-[4/3] w-full rounded-lg bg-[#F8F5EF]" />
                                <div className="h-5 w-2/3 rounded bg-[#F8F5EF]" />
                                <div className="h-4 w-full rounded bg-[#F8F5EF]" />
                            </div>
                        ))}
                    </div>
                )}

                {/* Error State */}
                {!isLoading && isError && (
                    <div className="mt-10 rounded-xl bg-[#F8F5EF] p-8 text-center">
                        <p className="text-sm font-medium text-[#202A29]">
                            We couldn&apos;t load the live service menu right now.
                        </p>
                        <Link
                            to="/book"
                            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#076B61] px-5 py-2.5 text-sm font-semibold text-white"
                        >
                            <span>Continue to Booking Page</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                )}

                {/* Empty State */}
                {!isLoading && !isError && displayedServices.length === 0 && (
                    <div className="mt-10 rounded-xl bg-[#F8F5EF] p-8 text-center">
                        <p className="text-sm text-[#202A29]/80">
                            No services are available in this category yet.
                        </p>
                    </div>
                )}

                {/* Services Image Grid */}
                {!isLoading && !isError && displayedServices.length > 0 && (
                    <div className="mt-10 grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                        {displayedServices.map((svc) => {
                            const image = getServiceImage(svc.categoryName, svc.name);
                            return (
                                <article
                                    key={svc.id}
                                    className="group flex flex-col justify-between border-b border-[#D9BFA8]/45 pb-6"
                                >
                                    <div>
                                        <div className="overflow-hidden rounded-lg bg-[#F8F5EF]">
                                            <img
                                                src={image.src}
                                                alt={image.alt}
                                                loading="lazy"
                                                width={800}
                                                height={600}
                                                className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                                            />
                                        </div>

                                        <div className="mt-4 flex items-baseline justify-between gap-3">
                                            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#076B61]">
                                                {svc.categoryName}
                                            </span>
                                            <span className="font-serif text-lg font-semibold text-[#202A29]">
                                                {formatMoney(svc.price)}
                                            </span>
                                        </div>

                                        <h3 className="mt-1 font-serif text-xl font-semibold text-[#202A29]">
                                            {svc.name}
                                        </h3>

                                        <p className="mt-1.5 text-sm text-[#202A29]/70">
                                            Personalized {svc.categoryName.toLowerCase()} care
                                            performed by our dedicated salon stylists.
                                        </p>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between gap-3 pt-2">
                                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#202A29]/70">
                                            <Clock
                                                className="h-3.5 w-3.5 text-[#076B61]"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                Est. {formatDuration(svc.durationMinutes)}
                                            </span>
                                        </span>

                                        <Link
                                            to={`/book?serviceId=${svc.id}`}
                                            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#076B61] transition-colors hover:text-[#05524A]"
                                        >
                                            <span>Book Now</span>
                                            <ArrowRight
                                                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                                                aria-hidden="true"
                                            />
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}

                {totalFilteredCount > 6 && (
                    <div className="mt-10 text-center">
                        <Link
                            to="/salon"
                            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#076B61] px-6 py-2.5 text-sm font-semibold text-[#076B61] transition-colors hover:bg-[#076B61] hover:text-white"
                        >
                            <span>View All {totalFilteredCount} Services</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                )}
            </div>
        </section>
    );
}
