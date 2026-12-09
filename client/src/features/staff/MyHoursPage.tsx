import { Clock } from "lucide-react";
import { DAY_LABELS, formatTimeLabel } from "../../lib/dateFormat.ts";
import { useAuth } from "../auth/useAuth.ts";

export function MyHoursPage() {
    const { user, schedules } = useAuth();
    const byDay = new Map(schedules.map((s) => [s.dayOfWeek, s]));

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                    Personal Schedule
                </p>
                <h1 className="font-serif text-2xl font-semibold text-salon-charcoal">
                    My Working Hours
                </h1>
                <p className="text-sm text-salon-charcoal/70">
                    Weekly shift schedule for {user?.name}
                </p>
            </div>

            <div className="divide-y divide-salon-beige/35 rounded-2xl border border-salon-beige/65 bg-white shadow-xs">
                {DAY_LABELS.map((dayName, idx) => {
                    const entry = byDay.get(idx);
                    return (
                        <div
                            key={dayName}
                            className="flex items-center justify-between px-5 py-3.5"
                        >
                            <span className="text-sm font-semibold text-salon-charcoal">
                                {dayName}
                            </span>
                            {entry?.isWorking ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-salon-mint px-3 py-1 text-xs font-semibold text-salon-teal">
                                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                    {formatTimeLabel(entry.startTime)} –{" "}
                                    {formatTimeLabel(entry.endTime)}
                                </span>
                            ) : (
                                <span className="rounded-full bg-salon-cream px-3 py-1 text-xs font-medium text-salon-charcoal/55">
                                    Day off
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
