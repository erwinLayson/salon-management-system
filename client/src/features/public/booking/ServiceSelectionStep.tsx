import { AlertCircle, ArrowRight, Check, Clock } from "lucide-react";
import { useMemo, useState } from "react";
import { formatDuration, formatMoney } from "../../../lib/dateFormat.ts";
import type { PublicCatalogResponse } from "../PublicServicesPage.tsx";
import { getServiceImage } from "../components/salonAssets.ts";

interface ServiceSelectionStepProps {
    categories: PublicCatalogResponse["categories"];
    services: PublicCatalogResponse["services"];
    selectedServiceIds: number[];
    isLoading: boolean;
    isError: boolean;
    onToggleService: (serviceId: number) => void;
    onNext: () => void;
}

export function ServiceSelectionStep({
    categories,
    services,
    selectedServiceIds,
    isLoading,
    isError,
    onToggleService,
    onNext,
}: ServiceSelectionStepProps) {
    const [activeCategoryId, setActiveCategoryId] = useState<number | "all">(
        "all",
    );
    const [stepError, setStepError] = useState<string | null>(null);

    const filteredServices = useMemo(() => {
        if (activeCategoryId === "all") return services;
        return services.filter((s) => s.categoryId === activeCategoryId);
    }, [services, activeCategoryId]);

    const handleContinue = () => {
        if (selectedServiceIds.length === 0) {
            setStepError("Please choose at least one service to continue.");
            return;
        }
        setStepError(null);
        onNext();
    };

    return (
        <section
            aria-labelledby="step-services-heading"
            className="salon-fade-up space-y-6 rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs sm:p-6"
        >
            <div className="space-y-1.5 border-b border-salon-beige/40 pb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                    Step 1 of 4
                </p>
                <h2
                    id="step-services-heading"
                    className="font-serif text-2xl font-semibold text-salon-charcoal"
                >
                    Select Your Services
                </h2>
                <p className="text-sm text-salon-charcoal/75">
                    Pick one or more treatments. Duration and estimated total update
                    automatically.
                </p>
            </div>

            {/* Category Filter Segmented Controls */}
            {categories.length > 0 && (
                <div
                    role="group"
                    aria-label="Filter services by category"
                    className="flex flex-wrap gap-2"
                >
                    <button
                        type="button"
                        aria-pressed={activeCategoryId === "all"}
                        onClick={() => setActiveCategoryId("all")}
                        className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                            activeCategoryId === "all"
                                ? "bg-salon-teal text-white"
                                : "bg-salon-cream text-salon-charcoal hover:bg-salon-mint"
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
                            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                                activeCategoryId === cat.id
                                    ? "bg-salon-teal text-white"
                                    : "bg-salon-cream text-salon-charcoal hover:bg-salon-mint"
                            }`}
                        >
                            {cat.name}
                        </button>
                    ))}
                </div>
            )}

            {stepError && selectedServiceIds.length === 0 && (
                <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-salon-error-border bg-salon-error-bg px-4 py-3 text-sm text-salon-error"
                >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{stepError}</span>
                </div>
            )}

            {isLoading && (
                <div
                    aria-label="Loading services"
                    className="grid gap-3 sm:grid-cols-2"
                >
                    {Array.from({ length: 4 }, (_, idx) => (
                        <div
                            key={idx}
                            className="h-28 animate-pulse rounded-xl bg-salon-cream"
                        />
                    ))}
                </div>
            )}

            {!isLoading && isError && (
                <div
                    role="alert"
                    className="rounded-xl border border-salon-error-border bg-salon-error-bg p-5 text-sm text-salon-error"
                >
                    Unable to load the salon services right now. Please refresh or
                    try again shortly.
                </div>
            )}

            {!isLoading && !isError && filteredServices.length === 0 && (
                <div className="rounded-xl bg-salon-cream p-6 text-center text-sm text-salon-charcoal/75">
                    No active services found in this category.
                </div>
            )}

            {!isLoading && !isError && filteredServices.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                    {filteredServices.map((svc) => {
                        const selected = selectedServiceIds.includes(svc.id);
                        const img = getServiceImage(svc.categoryName, svc.name);
                        return (
                            <button
                                key={svc.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => {
                                    setStepError(null);
                                    onToggleService(svc.id);
                                }}
                                className={`group flex items-stretch gap-3 rounded-xl border p-3 text-left transition-all ${
                                    selected
                                        ? "border-salon-teal bg-salon-mint/45 ring-1 ring-salon-teal"
                                        : "border-salon-beige/65 bg-white hover:border-salon-teal/55 hover:bg-salon-cream/70"
                                }`}
                            >
                                <img
                                    src={img.src}
                                    alt=""
                                    loading="lazy"
                                    width={80}
                                    height={80}
                                    className="h-20 w-20 shrink-0 rounded-lg object-cover"
                                />

                                <div className="flex min-w-0 flex-1 flex-col justify-between">
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            <span className="text-[11px] font-semibold uppercase tracking-wider text-salon-teal">
                                                {svc.categoryName}
                                            </span>
                                            <span
                                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                                    selected
                                                        ? "border-salon-teal bg-salon-teal text-white"
                                                        : "border-salon-beige bg-white"
                                                }`}
                                                aria-hidden="true"
                                            >
                                                {selected && (
                                                    <Check className="h-3 w-3" />
                                                )}
                                            </span>
                                        </div>
                                        <p className="mt-0.5 font-serif text-base font-semibold leading-snug text-salon-charcoal">
                                            {svc.name}
                                        </p>
                                    </div>

                                    <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                                        <span className="inline-flex items-center gap-1 text-salon-charcoal/65">
                                            <Clock
                                                className="h-3.5 w-3.5 text-salon-teal"
                                                aria-hidden="true"
                                            />
                                            {formatDuration(svc.durationMinutes)}
                                        </span>
                                        <span className="font-semibold text-salon-charcoal">
                                            {formatMoney(svc.price)}
                                        </span>
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            <div className="flex justify-end border-t border-salon-beige/40 pt-4">
                <button
                    type="button"
                    onClick={handleContinue}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-salon-teal px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-salon-teal-dark sm:w-auto"
                >
                    <span>Continue to Date &amp; Time</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
            </div>
        </section>
    );
}
