import { Calendar } from "lucide-react";
import { useMemo } from "react";
import {
    formatReadableDate,
    formatShortDayHeader,
    shiftDateStr,
    todayDateStr,
} from "../../../lib/dateFormat.ts";
import type { PublicCatalogResponse } from "../PublicServicesPage.tsx";

interface DateSelectionProps {
    selectedDate: string;
    eligibleStylists: PublicCatalogResponse["stylists"];
    selectedStaffId: number | null;
    onSelectDate: (dateStr: string) => void;
}

function getDayOfWeekFromDateStr(dateStr: string): number {
    const [y = 1970, m = 1, d = 1] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d).getDay();
}

export function DateSelection({
    selectedDate,
    eligibleStylists,
    selectedStaffId,
    onSelectDate,
}: DateSelectionProps) {
    const today = todayDateStr();

    const activeStylists = useMemo(() => {
        if (selectedStaffId === null) return eligibleStylists;
        return eligibleStylists.filter((s) => s.id === selectedStaffId);
    }, [eligibleStylists, selectedStaffId]);

    const workingDaysSet = useMemo(() => {
        const set = new Set<number>();
        for (const st of activeStylists) {
            for (const sch of st.schedules) {
                if (sch.isWorking) {
                    set.add(sch.dayOfWeek);
                }
            }
        }
        return set;
    }, [activeStylists]);

    const dateStrip = useMemo(() => {
        return Array.from({ length: 14 }, (_, idx) => {
            const dateStr = shiftDateStr(today, idx);
            const dow = getDayOfWeekFromDateStr(dateStr);
            const isAvailableDay =
                workingDaysSet.size === 0 || workingDaysSet.has(dow);
            return {
                dateStr,
                isToday: idx === 0,
                isAvailableDay,
                ...formatShortDayHeader(dateStr),
            };
        });
    }, [today, workingDaysSet]);

    const selectedDow = getDayOfWeekFromDateStr(selectedDate);
    const selectedDayOff =
        workingDaysSet.size > 0 && !workingDaysSet.has(selectedDow);

    const handleCalendarChange = (nextDate: string) => {
        if (!nextDate || nextDate < today) {
            return;
        }
        onSelectDate(nextDate);
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Calendar
                        className="h-4 w-4 text-salon-teal"
                        aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-salon-charcoal">
                        Choose a Date
                    </span>
                    <span className="text-xs text-salon-charcoal/65">
                        ({formatReadableDate(selectedDate)})
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <label
                        htmlFor="booking-calendar-picker"
                        className="text-xs font-medium text-salon-charcoal/75"
                    >
                        Calendar:
                    </label>
                    <input
                        id="booking-calendar-picker"
                        type="date"
                        min={today}
                        value={selectedDate}
                        onChange={(e) => handleCalendarChange(e.target.value)}
                        className="rounded-xl border border-salon-beige bg-white px-3 py-1.5 text-sm text-salon-charcoal focus:border-salon-teal"
                    />
                </div>
            </div>

            {/* Horizontal Scrollable Date Strip */}
            <div
                role="region"
                aria-label="Upcoming dates"
                className="flex gap-2 overflow-x-auto pb-1.5"
            >
                {dateStrip.map((day) => {
                    const isSelected = selectedDate === day.dateStr;
                    return (
                        <button
                            key={day.dateStr}
                            type="button"
                            disabled={!day.isAvailableDay}
                            aria-pressed={isSelected}
                            onClick={() => onSelectDate(day.dateStr)}
                            className={`flex min-w-17 shrink-0 flex-col items-center rounded-xl border px-3 py-2.5 text-xs transition-all ${
                                !day.isAvailableDay
                                    ? "cursor-not-allowed border-salon-beige/35 bg-salon-cream text-salon-charcoal/35 line-through"
                                    : isSelected
                                      ? "border-salon-teal bg-salon-teal text-white shadow-xs"
                                      : "border-salon-beige/65 bg-white text-salon-charcoal hover:border-salon-teal hover:bg-salon-mint/40"
                            }`}
                        >
                            <span
                                className={`text-[11px] font-medium ${
                                    isSelected
                                        ? "text-salon-mint"
                                        : "text-salon-charcoal/65"
                                }`}
                            >
                                {day.isToday ? "Today" : day.dayName}
                            </span>
                            <span className="mt-0.5 font-serif text-base font-semibold">
                                {day.dayNum}
                            </span>
                            {!day.isAvailableDay && (
                                <span className="mt-0.5 text-[10px]">Off</span>
                            )}
                        </button>
                    );
                })}
            </div>

            {selectedDayOff && (
                <p className="rounded-xl border border-salon-beige bg-salon-cream px-3.5 py-2 text-xs font-medium text-salon-charcoal">
                    No working shifts are scheduled on this date for your selected
                    stylist. Please pick another date or choose &ldquo;Any
                    Available Stylist&rdquo;.
                </p>
            )}
        </div>
    );
}
