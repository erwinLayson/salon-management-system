import { useQuery } from "@tanstack/react-query";
import {
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    Plus,
    Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useI18n } from "../../i18n/useI18n.ts";
import { apiRequest } from "../../lib/api.ts";
import {
    formatMoney,
    formatReadableDate,
    formatShortDayHeader,
    formatTimeLabel,
    getWeekDates,
    shiftDateStr,
    todayDateStr,
} from "../../lib/dateFormat.ts";
import type { Appointment, StaffMember } from "../../types/salon.ts";
import { useAuth } from "../auth/useAuth.ts";
import type { BookingSeedOptions } from "./BookingModal.tsx";

interface CalendarPageProps {
    onOpenBooking: (seed: BookingSeedOptions) => void;
    onSelectAppointment: (appointment: Appointment) => void;
}

const HOUR_SLOTS = [
    "09:00",
    "10:00",
    "11:00",
    "12:00",
    "13:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00",
    "18:00",
];

export function CalendarPage({
    onOpenBooking,
    onSelectAppointment,
}: CalendarPageProps) {
    const { user } = useAuth();
    const { t } = useI18n();
    const isOwner = user?.role === "owner";

    const [view, setView] = useState<"day" | "week">("day");
    const [anchorDate, setAnchorDate] = useState<string>(() => todayDateStr());
    const [selectedStaffFilter, setSelectedStaffFilter] = useState<
        number | "all"
    >("all");

    const { data: staffData } = useQuery({
        queryKey: ["staff", false],
        queryFn: () => apiRequest<{ staff: StaffMember[] }>("/staff"),
    });

    const staffList = useMemo(() => {
        const list = staffData?.staff ?? [];
        if (!isOwner && user) {
            return list.filter((m) => m.id === user.id);
        }
        return list;
    }, [staffData, isOwner, user]);

    const queryStaffParam =
        isOwner && selectedStaffFilter !== "all"
            ? `&staffId=${selectedStaffFilter}`
            : "";

    const {
        data: apptData,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ["appointments", view, anchorDate, selectedStaffFilter],
        queryFn: () =>
            apiRequest<{
                view: "day" | "week";
                anchorDate: string;
                startDate: string;
                endDate: string;
                appointments: Appointment[];
            }>(`/appointments?view=${view}&date=${anchorDate}${queryStaffParam}`),
    });

    const appointments = apptData?.appointments ?? [];

    const visibleStylists = useMemo(() => {
        if (selectedStaffFilter === "all") {
            return staffList;
        }
        return staffList.filter((m) => m.id === selectedStaffFilter);
    }, [staffList, selectedStaffFilter]);

    const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);

    const statusBadge: Record<Appointment["status"], string> = {
        booked: "bg-sky-100 text-sky-900",
        completed: "bg-emerald-100 text-emerald-900",
        cancelled: "bg-slate-200 text-slate-600 line-through",
        no_show: "bg-rose-100 text-rose-900",
    };

    const stepDate = (direction: -1 | 1) => {
        const delta = view === "week" ? direction * 7 : direction;
        setAnchorDate((prev) => shiftDateStr(prev, delta));
    };

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            {t.nav.calendar}
                        </h1>
                        <p className="text-sm text-slate-600">
                            {view === "day"
                                ? formatReadableDate(anchorDate)
                                : `${formatReadableDate(weekDates[0]!)} – ${formatReadableDate(weekDates[6]!)}`}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
                            <button
                                type="button"
                                aria-pressed={view === "day"}
                                onClick={() => setView("day")}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                    view === "day"
                                        ? "bg-white text-slate-900 shadow-xs"
                                        : "text-slate-600"
                                }`}
                            >
                                {t.actions.day}
                            </button>
                            <button
                                type="button"
                                aria-pressed={view === "week"}
                                onClick={() => setView("week")}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                    view === "week"
                                        ? "bg-white text-slate-900 shadow-xs"
                                        : "text-slate-600"
                                }`}
                            >
                                {t.actions.week}
                            </button>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                aria-label="Previous"
                                onClick={() => stepDate(-1)}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                            >
                                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setAnchorDate(todayDateStr())}
                                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                            >
                                {t.actions.today}
                            </button>
                            <button
                                type="button"
                                aria-label="Next"
                                onClick={() => stepDate(1)}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                            >
                                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <label className="sr-only" htmlFor="calendar-jump-date">
                            Jump to date
                        </label>
                        <input
                            id="calendar-jump-date"
                            type="date"
                            value={anchorDate}
                            onChange={(e) => {
                                if (e.target.value) setAnchorDate(e.target.value);
                            }}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
                        />
                    </div>
                </div>

                {/* Stylist filter pills */}
                {isOwner && staffList.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                        <button
                            type="button"
                            aria-pressed={selectedStaffFilter === "all"}
                            onClick={() => setSelectedStaffFilter("all")}
                            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                                selectedStaffFilter === "all"
                                    ? "border-slate-900 bg-slate-900 text-white"
                                    : "border-slate-200 bg-white text-slate-700"
                            }`}
                        >
                            {t.actions.allStylists}
                        </button>
                        {staffList.map((member) => {
                            const active = selectedStaffFilter === member.id;
                            return (
                                <button
                                    key={member.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setSelectedStaffFilter(member.id)}
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                                        active
                                            ? "border-slate-900 bg-slate-900 text-white"
                                            : "border-slate-200 bg-white text-slate-700"
                                    }`}
                                >
                                    <span
                                        className="h-2.5 w-2.5 rounded-full"
                                        style={{ backgroundColor: member.colorHex }}
                                        aria-hidden="true"
                                    />
                                    <span>{member.name}</span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {isLoading && (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    Loading schedule...
                </div>
            )}

            {isError && appointments.length === 0 && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
                    Could not load schedule right now. Check connection and try again.
                </div>
            )}

            {/* DAY VIEW */}
            {!isLoading && view === "day" && (
                <>
                    {/* Mobile Agenda List + Quick Slot Bar */}
                    <div className="space-y-3 md:hidden">
                        {appointments.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
                                <CalendarIcon
                                    className="mx-auto h-8 w-8 text-slate-400"
                                    aria-hidden="true"
                                />
                                <p className="mt-2 text-sm font-medium text-slate-700">
                                    No bookings for this day yet.
                                </p>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onOpenBooking({
                                            mode: "create",
                                            initialDate: anchorDate,
                                            initialTime: "10:00",
                                        })
                                    }
                                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white"
                                >
                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                    <span>{t.actions.book}</span>
                                </button>
                            </div>
                        ) : (
                            appointments.map((appt) => (
                                <button
                                    key={appt.id}
                                    type="button"
                                    onClick={() => onSelectAppointment(appt)}
                                    style={{ borderLeftColor: appt.staffColorHex }}
                                    className="flex w-full flex-col gap-1.5 rounded-2xl border border-slate-200 border-l-4 bg-white p-4 text-left shadow-xs"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-slate-900">
                                            {formatTimeLabel(appt.startAt)} –{" "}
                                            {formatTimeLabel(appt.endAt)}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            {appt.isWalkIn && (
                                                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                                                    <Zap className="h-3 w-3" aria-hidden="true" />
                                                    Walk-in
                                                </span>
                                            )}
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                    statusBadge[appt.status]
                                                }`}
                                            >
                                                {t.status[appt.status]}
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-base font-semibold text-slate-900">
                                        {appt.clientName ?? "Walk-in Client"}
                                    </p>
                                    <p className="text-xs text-slate-600">
                                        {appt.services.map((s) => s.name).join(", ")} •{" "}
                                        {appt.staffName}
                                    </p>
                                    <div className="flex items-center justify-between pt-1 text-xs font-semibold text-slate-700">
                                        <span>{formatMoney(appt.totalPrice)}</span>
                                        {appt.payment && (
                                            <span className="text-emerald-700">
                                                {t.status.paid} ({t.paymentMethods[appt.payment.method]})
                                            </span>
                                        )}
                                    </div>
                                </button>
                            ))
                        )}
                    </div>

                    {/* Tablet/Desktop Stylist Columns */}
                    <div
                        className="hidden gap-4 md:grid"
                        style={{
                            gridTemplateColumns: `repeat(${Math.max(visibleStylists.length, 1)}, minmax(0, 1fr))`,
                        }}
                    >
                        {visibleStylists.map((stylist) => {
                            const stylistAppts = appointments.filter(
                                (a) => a.staffId === stylist.id,
                            );
                            return (
                                <section
                                    key={stylist.id}
                                    className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs"
                                >
                                    <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <span
                                                className="h-3.5 w-3.5 rounded-full"
                                                style={{
                                                    backgroundColor: stylist.colorHex,
                                                }}
                                                aria-hidden="true"
                                            />
                                            <h2 className="text-sm font-bold text-slate-900">
                                                {stylist.name}
                                            </h2>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={`Book with ${stylist.name}`}
                                            onClick={() =>
                                                onOpenBooking({
                                                    mode: "create",
                                                    initialDate: anchorDate,
                                                    initialStaffId: stylist.id,
                                                    initialTime: "10:00",
                                                })
                                            }
                                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
                                        >
                                            <Plus className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>

                                    <div className="flex-1 space-y-2.5 p-3">
                                        {stylistAppts.length === 0 ? (
                                            <p className="rounded-xl bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
                                                No bookings yet
                                            </p>
                                        ) : (
                                            stylistAppts.map((appt) => (
                                                <button
                                                    key={appt.id}
                                                    type="button"
                                                    onClick={() =>
                                                        onSelectAppointment(appt)
                                                    }
                                                    style={{
                                                        borderLeftColor:
                                                            stylist.colorHex,
                                                    }}
                                                    className="w-full rounded-xl border border-slate-200 border-l-4 bg-white p-3 text-left transition hover:bg-slate-50"
                                                >
                                                    <div className="flex items-center justify-between gap-1">
                                                        <span className="text-xs font-bold text-slate-800">
                                                            {formatTimeLabel(
                                                                appt.startAt,
                                                            )}{" "}
                                                            –{" "}
                                                            {formatTimeLabel(appt.endAt)}
                                                        </span>
                                                        <span
                                                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                                                statusBadge[appt.status]
                                                            }`}
                                                        >
                                                            {t.status[appt.status]}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 text-sm font-semibold text-slate-900">
                                                        {appt.clientName ??
                                                            "Walk-in Client"}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-slate-600">
                                                        {appt.services
                                                            .map((s) => s.name)
                                                            .join(", ")}
                                                    </p>
                                                    <div className="mt-2 flex items-center justify-between text-xs">
                                                        <span className="font-semibold text-slate-800">
                                                            {formatMoney(appt.totalPrice)}
                                                        </span>
                                                        <div className="flex items-center gap-1.5">
                                                            {appt.isWalkIn && (
                                                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                                                                    Walk-in
                                                                </span>
                                                            )}
                                                            {appt.payment && (
                                                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900">
                                                                    Paid
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </button>
                                            ))
                                        )}

                                        {/* Quick Hour Tap Slots */}
                                        <div className="border-t border-slate-100 pt-2">
                                            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                                                Quick Add Slot
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {HOUR_SLOTS.map((slot) => (
                                                    <button
                                                        key={slot}
                                                        type="button"
                                                        onClick={() =>
                                                            onOpenBooking({
                                                                mode: "create",
                                                                initialDate: anchorDate,
                                                                initialStaffId:
                                                                    stylist.id,
                                                                initialTime: slot,
                                                            })
                                                        }
                                                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-teal-600 hover:bg-teal-50 hover:text-teal-900"
                                                    >
                                                        {formatTimeLabel(slot)}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                </>
            )}

            {/* WEEK VIEW */}
            {!isLoading && view === "week" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
                    {weekDates.map((dayStr) => {
                        const { dayName, dayNum } = formatShortDayHeader(dayStr);
                        const isToday = dayStr === todayDateStr();
                        const dayAppts = appointments.filter((a) =>
                            a.startAt.startsWith(dayStr),
                        );

                        return (
                            <section
                                key={dayStr}
                                className={`flex flex-col rounded-2xl border bg-white p-3 shadow-xs ${
                                    isToday
                                        ? "border-teal-600 ring-1 ring-teal-600"
                                        : "border-slate-200"
                                }`}
                            >
                                <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAnchorDate(dayStr);
                                            setView("day");
                                        }}
                                        className="text-left hover:text-teal-700"
                                    >
                                        <span className="block text-xs font-semibold uppercase text-slate-500">
                                            {dayName}
                                        </span>
                                        <span className="text-base font-bold text-slate-900">
                                            {dayNum}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`New booking on ${dayStr}`}
                                        onClick={() =>
                                            onOpenBooking({
                                                mode: "create",
                                                initialDate: dayStr,
                                                initialTime: "10:00",
                                            })
                                        }
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                                    >
                                        <Plus className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </div>

                                <div className="space-y-1.5">
                                    {dayAppts.length === 0 ? (
                                        <p className="py-3 text-center text-xs text-slate-400">
                                            Open
                                        </p>
                                    ) : (
                                        dayAppts.map((appt) => (
                                            <button
                                                key={appt.id}
                                                type="button"
                                                onClick={() =>
                                                    onSelectAppointment(appt)
                                                }
                                                style={{
                                                    borderLeftColor:
                                                        appt.staffColorHex,
                                                }}
                                                className="w-full rounded-lg border border-slate-200 border-l-4 bg-slate-50 p-2 text-left text-xs hover:bg-slate-100"
                                            >
                                                <p className="font-bold text-slate-800">
                                                    {formatTimeLabel(appt.startAt)}
                                                </p>
                                                <p className="truncate font-semibold text-slate-900">
                                                    {appt.clientName ?? "Walk-in"}
                                                </p>
                                                <p className="truncate text-[11px] text-slate-600">
                                                    {appt.staffName}
                                                </p>
                                            </button>
                                        ))
                                    )}
                                </div>
                            </section>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
