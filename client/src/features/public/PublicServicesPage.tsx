import { useQuery } from "@tanstack/react-query";
import { CalendarPlus, Clock, Scissors, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../lib/api.ts";
import {
    DAY_LABELS,
    formatDuration,
    formatMoney,
    formatTimeLabel,
} from "../../lib/dateFormat.ts";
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
        <PublicLayout salonName={data?.salonName}>
            <div className="space-y-8">
                {/* Hero Banner */}
                <section className="rounded-3xl bg-teal-800 px-6 py-8 text-white shadow-sm sm:px-10">
                    <div className="max-w-2xl space-y-3">
                        <p className="inline-flex items-center gap-1.5 rounded-full bg-teal-700/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-100">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Walk-ins &amp; Online Booking</span>
                        </p>
                        <h1 className="text-2xl font-bold leading-tight sm:text-3xl">
                            Book your next salon visit in under a minute
                        </h1>
                        <p className="text-sm text-teal-100 sm:text-base">
                            Browse our services, pick a stylist and open time slot, and
                            reserve your spot right away.
                        </p>
                        <div className="pt-2">
                            <Link
                                to="/book"
                                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-teal-900 shadow-xs hover:bg-teal-50"
                            >
                                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                                <span>Book an Appointment</span>
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Services Menu */}
                <section aria-labelledby="public-services-heading" className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2
                                id="public-services-heading"
                                className="text-xl font-bold text-slate-900"
                            >
                                Services &amp; Pricing
                            </h2>
                            <p className="text-sm text-slate-600">
                                Tap any service to start booking it directly
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                aria-pressed={activeCategoryId === "all"}
                                onClick={() => setActiveCategoryId("all")}
                                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                                    activeCategoryId === "all"
                                        ? "border-slate-900 bg-slate-900 text-white"
                                        : "border-slate-200 bg-white text-slate-700"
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
                                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                                        activeCategoryId === cat.id
                                            ? "border-slate-900 bg-slate-900 text-white"
                                            : "border-slate-200 bg-white text-slate-700"
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    {isLoading && (
                        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                            Loading services menu...
                        </p>
                    )}

                    {isError && (
                        <p className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
                            Unable to load services right now. Please try again in a
                            moment.
                        </p>
                    )}

                    {!isLoading && !isError && (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredServices.map((svc) => (
                                <div
                                    key={svc.id}
                                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                                >
                                    <div>
                                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                            {svc.categoryName}
                                        </span>
                                        <h3 className="mt-2 text-base font-bold text-slate-900">
                                            {svc.name}
                                        </h3>
                                        <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                                            <span className="font-bold text-teal-800">
                                                {formatMoney(svc.price)}
                                            </span>
                                            <span>•</span>
                                            <span className="inline-flex items-center gap-1">
                                                <Clock
                                                    className="h-3.5 w-3.5"
                                                    aria-hidden="true"
                                                />
                                                {formatDuration(svc.durationMinutes)}
                                            </span>
                                        </p>
                                    </div>

                                    <div className="mt-4 border-t border-slate-100 pt-3">
                                        <Link
                                            to={`/book?serviceId=${svc.id}`}
                                            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-100"
                                        >
                                            <Scissors
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                            <span>Book {svc.name}</span>
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Stylists & Hours */}
                {stylists.length > 0 && (
                    <section aria-labelledby="public-stylists-heading" className="space-y-4">
                        <h2
                            id="public-stylists-heading"
                            className="text-xl font-bold text-slate-900"
                        >
                            Our Stylists &amp; Hours
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            {stylists.map((stylist) => (
                                <div
                                    key={stylist.id}
                                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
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
                                            <h3 className="text-base font-bold text-slate-900">
                                                {stylist.name}
                                            </h3>
                                        </div>
                                        <Link
                                            to={`/book?staffId=${stylist.id}`}
                                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                                        >
                                            Book with {stylist.name}
                                        </Link>
                                    </div>

                                    <p className="mt-2 text-xs text-slate-600">
                                        <span className="font-semibold text-slate-800">
                                            Services:{" "}
                                        </span>
                                        {stylist.serviceIds
                                            .map((id) => serviceNameById.get(id))
                                            .filter(Boolean)
                                            .join(", ")}
                                    </p>

                                    <p className="mt-1.5 text-xs text-slate-600">
                                        <span className="font-semibold text-slate-800">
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
