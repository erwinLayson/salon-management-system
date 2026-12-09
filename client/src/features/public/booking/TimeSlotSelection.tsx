import { Clock, Loader2 } from "lucide-react";
import { useMemo } from "react";
import { formatTimeLabel } from "../../../lib/dateFormat.ts";
import type { PublicCatalogResponse } from "../PublicServicesPage.tsx";
import type { AvailabilityResponse } from "./types.ts";

interface TimeSlotSelectionProps {
    selectedDate: string;
    selectedTime: string | null;
    selectedStaffId: number | null;
    eligibleStylists: PublicCatalogResponse["stylists"];
    availability: AvailabilityResponse | undefined;
    isLoading: boolean;
    isError: boolean;
    onSelectTime: (timeStr: string) => void;
}

function toMinutes(hhmm: string): number {
    const [h = "0", m = "0"] = hhmm.split(":");
    return Number(h) * 60 + Number(m);
}

function fromMinutes(total: number): string {
    const hh = String(Math.floor(total / 60)).padStart(2, "0");
    const mm = String(total % 60).padStart(2, "0");
    return `${hh}:${mm}`;
}

export function TimeSlotSelection({
    selectedDate,
    selectedTime,
    selectedStaffId,
    eligibleStylists,
    availability,
    isLoading,
    isError,
    onSelectTime,
}: TimeSlotSelectionProps) {
    const availableTimeSet = useMemo(
        () => new Set((availability?.slots ?? []).map((s) => s.time)),
        [availability],
    );

    // Derive the shift window from real backend stylist schedules so we can show
    // open vs unavailable shift times without ever marking unavailable slots clickable.
    const candidateTimes = useMemo(() => {
        const [y = 1970, m = 1, d = 1] = selectedDate.split("-").map(Number);
        const dow = new Date(y, m - 1, d).getDay();
        const stylistsToCheck =
            selectedStaffId === null
                ? eligibleStylists
                : eligibleStylists.filter((s) => s.id === selectedStaffId);

        let earliest = Number.POSITIVE_INFINITY;
        let latest = 0;

        for (const st of stylistsToCheck) {
            const day = st.schedules.find((sch) => sch.dayOfWeek === dow);
            if (!day || !day.isWorking) continue;
            earliest = Math.min(earliest, toMinutes(day.startTime));
            latest = Math.max(latest, toMinutes(day.endTime));
        }

        const slotTimes = new Set<string>();
        if (Number.isFinite(earliest) && latest > earliest) {
            for (let t = earliest; t < latest; t += 30) {
                slotTimes.add(fromMinutes(t));
            }
        }
        for (const s of availability?.slots ?? []) {
            slotTimes.add(s.time);
        }

        return Array.from(slotTimes).sort((a, b) => a.localeCompare(b));
    }, [selectedDate, selectedStaffId, eligibleStylists, availability]);

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-salon-teal" aria-hidden="true" />
                    <span className="text-sm font-semibold text-salon-charcoal">
                        Choose an Available Time
                    </span>
                </div>
                {isLoading && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-salon-teal">
                        <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                        />
                        Checking live availability...
                    </span>
                )}
            </div>

            {isLoading && candidateTimes.length === 0 && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {Array.from({ length: 8 }, (_, idx) => (
                        <div
                            key={idx}
                            className="h-11 animate-pulse rounded-xl bg-salon-cream"
                        />
                    ))}
                </div>
            )}

            {!isLoading && isError && (
                <p className="rounded-xl border border-salon-error-border bg-salon-error-bg px-4 py-3 text-sm text-salon-error">
                    Unable to check time availability right now. Please try again.
                </p>
            )}

            {!isLoading && !isError && (availability?.slots ?? []).length === 0 && (
                <div className="rounded-xl bg-salon-cream px-4 py-4 text-sm text-salon-charcoal/80">
                    No open time slots match this date and stylist. Try picking
                    another day or choosing &ldquo;Any Available Stylist&rdquo;.
                </div>
            )}

            {!isError && candidateTimes.length > 0 && (
                <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                        {candidateTimes.map((timeStr) => {
                            const isAvailable =
                                !isLoading && availableTimeSet.has(timeStr);
                            const isSelected = selectedTime === timeStr && isAvailable;
                            const label = formatTimeLabel(timeStr);

                            return (
                                <button
                                    key={timeStr}
                                    type="button"
                                    disabled={!isAvailable}
                                    aria-pressed={isSelected}
                                    aria-label={
                                        isAvailable
                                            ? label
                                            : `${label} unavailable`
                                    }
                                    onClick={() => onSelectTime(timeStr)}
                                    className={`min-h-11 rounded-xl border px-2.5 py-2 text-sm font-semibold transition-all ${
                                        isSelected
                                            ? "border-salon-teal bg-salon-teal text-white shadow-xs"
                                            : isAvailable
                                              ? "border-salon-beige/70 bg-white text-salon-charcoal hover:border-salon-teal hover:bg-salon-mint/45"
                                              : "cursor-not-allowed border-salon-beige/30 bg-salon-cream text-salon-charcoal/35 line-through"
                                    }`}
                                >
                                    {label}
                                </button>
                            );
                        })}
                    </div>

                    <p className="text-[11px] text-salon-charcoal/60">
                        Crossed-out times are already booked, past, or outside
                        working hours.
                    </p>
                </div>
            )}
        </div>
    );
}
