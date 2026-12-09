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
                        className="h-4 w-4 text-[#076B61]"
                        aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-[#202A29]">
                        Choose a Date
                    </span>
                    <span className="text-xs text-[#202A29]/65">
                        ({formatReadableDate(selectedDate)})
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <label
                        htmlFor="booking-calendar-picker"
                        className="text-xs font-medium text-[#202A29]/75"
                    >
                        Calendar:
                    </label>
                    <input
                        id="booking-calendar-picker"
                        type="date"
                        min={today}
                        value={selectedDate}
                        onChange={(e) => handleCalendarChange(e.target.value)}
                        className="rounded-xl border border-[#D9BFA8] bg-white px-3 py-1.5 text-sm text-[#202A29]"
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
                                    ? "cursor-not-allowed border-[#D9BFA8]/35 bg-[#F8F5EF] text-[#202A29]/35 line-through"
                                    : isSelected
                                      ? "border-[#076B61] bg-[#076B61] text-white shadow-xs"
                                      : "border-[#D9BFA8]/65 bg-white text-[#202A29] hover:border-[#076B61] hover:bg-[#D8EDE6]/40"
                            }`}
                        >
                            <span
                                className={`text-[11px] font-medium ${
                                    isSelected
                                        ? "text-[#D8EDE6]"
                                        : "text-[#202A29]/65"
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
                <p className="rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
                    No working shifts are scheduled on this date for your selected
                    stylist. Please pick another date or choose &ldquo;Any
                    Available Stylist&rdquo;.
                </p>
            )}
        </div>
    );
}
