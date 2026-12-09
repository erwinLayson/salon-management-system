import { Clock } from "lucide-react";
import { DAY_LABELS, formatTimeLabel } from "../../lib/dateFormat.ts";
import { useAuth } from "../auth/useAuth.ts";

export function MyHoursPage() {
    const { user, schedules } = useAuth();
    const byDay = new Map(schedules.map((s) => [s.dayOfWeek, s]));

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <h1 className="text-xl font-bold text-slate-900">My Working Hours</h1>
                <p className="text-sm text-slate-600">
                    Weekly shift schedule for {user?.name}
                </p>
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-xs">
                {DAY_LABELS.map((dayName, idx) => {
                    const entry = byDay.get(idx);
                    return (
                        <div
                            key={dayName}
                            className="flex items-center justify-between px-4 py-3.5"
                        >
                            <span className="text-sm font-semibold text-slate-900">
                                {dayName}
                            </span>
                            {entry?.isWorking ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">
                                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                    {formatTimeLabel(entry.startTime)} –{" "}
                                    {formatTimeLabel(entry.endTime)}
                                </span>
                            ) : (
                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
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
