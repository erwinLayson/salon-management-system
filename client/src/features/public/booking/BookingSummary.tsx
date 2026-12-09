import {
    Calendar,
    ChevronDown,
    ChevronUp,
    Clock,
    Scissors,
    UserRound,
} from "lucide-react";
import { useState } from "react";
import {
    formatDuration,
    formatMoney,
    formatReadableDate,
    formatTimeLabel,
} from "../../../lib/dateFormat.ts";
import type { PublicCatalogResponse } from "../PublicServicesPage.tsx";

interface BookingSummaryProps {
    selectedServices: PublicCatalogResponse["services"];
    totalPrice: number;
    totalDurationMinutes: number;
    selectedStylist: PublicCatalogResponse["stylists"][number] | null;
    selectedDate: string;
    selectedTime: string | null;
}

export function BookingSummary({
    selectedServices,
    totalPrice,
    totalDurationMinutes,
    selectedStylist,
    selectedDate,
    selectedTime,
}: BookingSummaryProps) {
    const [mobileExpanded, setMobileExpanded] = useState(false);

    const summaryContent = (
        <div className="space-y-4 text-sm">
            {/* Services */}
            <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#076B61]">
                    <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Selected Services</span>
                </p>
                {selectedServices.length === 0 ? (
                    <p className="mt-2 text-xs text-[#202A29]/60">
                        No services selected yet.
                    </p>
                ) : (
                    <ul className="mt-2.5 space-y-2 border-b border-[#D9BFA8]/45 pb-3">
                        {selectedServices.map((svc) => (
                            <li
                                key={svc.id}
                                className="flex items-start justify-between gap-3"
                            >
                                <div className="min-w-0">
                                    <p className="font-medium text-[#202A29]">
                                        {svc.name}
                                    </p>
                                    <p className="text-xs text-[#202A29]/60">
                                        {formatDuration(svc.durationMinutes)}
                                    </p>
                                </div>
                                <span className="shrink-0 font-semibold text-[#202A29]">
                                    {formatMoney(svc.price)}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Stylist & Schedule */}
            <dl className="space-y-2.5 border-b border-[#D9BFA8]/45 pb-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-[#202A29]/65">
                        <UserRound className="h-3.5 w-3.5 text-[#076B61]" aria-hidden="true" />
                        <span>Stylist</span>
                    </dt>
                    <dd className="flex items-center gap-1.5 font-semibold text-[#202A29]">
                        {selectedStylist ? (
                            <>
                                <span
                                    className="h-2.5 w-2.5 rounded-full"
                                    style={{
                                        backgroundColor: selectedStylist.colorHex,
                                    }}
                                    aria-hidden="true"
                                />
                                <span>{selectedStylist.name}</span>
                            </>
                        ) : (
                            <span>Any available stylist</span>
                        )}
                    </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-[#202A29]/65">
                        <Calendar className="h-3.5 w-3.5 text-[#076B61]" aria-hidden="true" />
                        <span>Date</span>
                    </dt>
                    <dd className="font-semibold text-[#202A29]">
                        {selectedDate ? formatReadableDate(selectedDate) : "Not selected"}
                    </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-[#202A29]/65">
                        <Clock className="h-3.5 w-3.5 text-[#076B61]" aria-hidden="true" />
                        <span>Time</span>
                    </dt>
                    <dd className="font-semibold text-[#202A29]">
                        {selectedTime ? formatTimeLabel(selectedTime) : "Not selected"}
                    </dd>
                </div>
            </dl>

            {/* Totals */}
            <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#202A29]/70">
                    <span>Estimated Duration</span>
                    <span className="font-semibold text-[#202A29]">
                        {totalDurationMinutes > 0
                            ? formatDuration(totalDurationMinutes)
                            : "0 min"}
                    </span>
                </div>
                <div className="flex items-baseline justify-between pt-1">
                    <span className="text-sm font-semibold text-[#202A29]">
                        Estimated Total
                    </span>
                    <span className="font-serif text-2xl font-semibold text-[#076B61]">
                        {formatMoney(totalPrice)}
                    </span>
                </div>
            </div>
        </div>
    );

    return (
        <>
            {/* Mobile / Tablet Compact Collapsible Summary */}
            <div className="rounded-2xl border border-[#D9BFA8]/65 bg-white shadow-xs lg:hidden">
                <button
                    type="button"
                    aria-expanded={mobileExpanded}
                    aria-controls="mobile-booking-summary-panel"
                    onClick={() => setMobileExpanded((prev) => !prev)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                >
                    <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#076B61]">
                            Booking Summary
                        </p>
                        <p className="truncate text-sm font-medium text-[#202A29]">
                            {selectedServices.length === 0
                                ? "No services chosen"
                                : `${selectedServices.length} service${selectedServices.length > 1 ? "s" : ""} • ${formatDuration(totalDurationMinutes)}`}
                            {selectedTime ? ` • ${formatTimeLabel(selectedTime)}` : ""}
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <span className="font-serif text-lg font-semibold text-[#076B61]">
                            {formatMoney(totalPrice)}
                        </span>
                        {mobileExpanded ? (
                            <ChevronUp
                                className="h-4 w-4 text-[#202A29]/70"
                                aria-hidden="true"
                            />
                        ) : (
                            <ChevronDown
                                className="h-4 w-4 text-[#202A29]/70"
                                aria-hidden="true"
                            />
                        )}
                    </div>
                </button>

                {mobileExpanded && (
                    <div
                        id="mobile-booking-summary-panel"
                        className="border-t border-[#D9BFA8]/45 px-4 py-4"
                    >
                        {summaryContent}
                    </div>
                )}
            </div>

            {/* Desktop Sticky Sidebar Summary */}
            <aside
                aria-label="Booking summary"
                className="hidden lg:sticky lg:top-24 lg:block"
            >
                <div className="rounded-2xl border border-[#D9BFA8]/65 bg-white p-6 shadow-xs">
                    <h2 className="border-b border-[#D9BFA8]/45 pb-3 font-serif text-xl font-semibold text-[#202A29]">
                        Booking Summary
                    </h2>
                    <div className="mt-4">{summaryContent}</div>
                </div>
            </aside>
        </>
    );
}
