import { useQuery } from "@tanstack/react-query";
import {
    AlertTriangle,
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    Clock,
    Plus,
    Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AppointmentCard } from "../../components/common/AppointmentCard.tsx";
import { useI18n } from "../../i18n/useI18n.ts";
import { apiRequest } from "../../lib/api.ts";
import {
    formatReadableDate,
    formatShortDayHeader,
    formatTimeLabel,
    getWeekDates,
    shiftDateStr,
    todayDateStr,
} from "../../lib/dateFormat.ts";
import type {
    Appointment,
    AppointmentStatus,
    StaffMember,
} from "../../types/salon.ts";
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

function getNowClockStr(): string {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
}

function detectConflictingAppointmentIds(
    appointments: Appointment[],
): Set<number> {
    const conflicts = new Set<number>();
    const active = appointments.filter(
        (a) => a.status === "booked" || a.status === "in_progress",
    );
    for (let i = 0; i < active.length; i += 1) {
        const a = active[i]!;
        for (let j = i + 1; j < active.length; j += 1) {
            const b = active[j]!;
            if (
                a.staffId === b.staffId &&
                a.startAt < b.endAt &&
                a.endAt > b.startAt
            ) {
                conflicts.add(a.id);
                conflicts.add(b.id);
            }
        }
    }
    return conflicts;
}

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
    const [statusFilter, setStatusFilter] = useState<AppointmentStatus | "all">(
        "all",
    );
    const [paymentFilter, setPaymentFilter] = useState<"all" | "paid" | "unpaid">(
        "all",
    );
    const [searchText, setSearchText] = useState("");
    const [nowClock, setNowClock] = useState<string>(() => getNowClockStr());

    useEffect(() => {
        const id = window.setInterval(() => {
            setNowClock(getNowClockStr());
        }, 60_000);
        return () => window.clearInterval(id);
    }, []);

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

    const rawAppointments = useMemo(
        () => apptData?.appointments ?? [],
        [apptData],
    );

    const conflictIds = useMemo(
        () => detectConflictingAppointmentIds(rawAppointments),
        [rawAppointments],
    );

    const appointments = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return rawAppointments.filter((a) => {
            if (statusFilter !== "all" && a.status !== statusFilter) {
                return false;
            }
            if (paymentFilter === "paid" && a.payment === null) {
                return false;
            }
            if (paymentFilter === "unpaid" && a.payment !== null) {
                return false;
            }
            if (q.length > 0) {
                const haystack = [
                    a.clientName ?? "",
                    a.clientPhone ?? "",
                    a.referenceCode,
                    a.staffName,
                    ...a.services.map((s) => s.name),
                ]
                    .join(" ")
                    .toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
    }, [rawAppointments, statusFilter, paymentFilter, searchText]);

    const visibleStylists = useMemo(() => {
        if (selectedStaffFilter === "all") {
            return staffList;
        }
        return staffList.filter((m) => m.id === selectedStaffFilter);
    }, [staffList, selectedStaffFilter]);

    const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);
    const isViewingToday = anchorDate === todayDateStr();

    const stepDate = (direction: -1 | 1) => {
        const delta = view === "week" ? direction * 7 : direction;
        setAnchorDate((prev) => shiftDateStr(prev, delta));
    };

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-col gap-3 rounded-2xl border border-salon-beige/65 bg-white p-4 shadow-xs sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                            {isOwner ? "Salon Schedule" : "Personal Schedule"}
                        </p>
                        <h1 className="font-serif text-2xl font-semibold text-salon-charcoal">
                            {t.nav.calendar}
                        </h1>
                        <p className="text-sm text-salon-charcoal/70">
                            {view === "day"
                                ? formatReadableDate(anchorDate)
                                : `${formatReadableDate(weekDates[0]!)} – ${formatReadableDate(weekDates[6]!)}`}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-full border border-salon-beige/65 bg-salon-cream p-1">
                            <button
                                type="button"
                                aria-pressed={view === "day"}
                                onClick={() => setView("day")}
                                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                    view === "day"
                                        ? "bg-salon-teal text-white shadow-xs"
                                        : "text-salon-charcoal/75 hover:text-salon-teal"
                                }`}
                            >
                                {t.actions.day}
                            </button>
                            <button
                                type="button"
                                aria-pressed={view === "week"}
                                onClick={() => setView("week")}
                                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                    view === "week"
                                        ? "bg-salon-teal text-white shadow-xs"
                                        : "text-salon-charcoal/75 hover:text-salon-teal"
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
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-salon-beige/70 bg-white text-salon-charcoal hover:bg-salon-cream"
                            >
                                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setAnchorDate(todayDateStr())}
                                className="rounded-xl border border-salon-beige/70 bg-white px-3 py-2 text-xs font-semibold text-salon-charcoal hover:bg-salon-cream"
                            >
                                {t.actions.today}
                            </button>
                            <button
                                type="button"
                                aria-label="Next"
                                onClick={() => stepDate(1)}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-salon-beige/70 bg-white text-salon-charcoal hover:bg-salon-cream"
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
                            className="rounded-xl border border-salon-beige bg-white px-3 py-1.5 text-sm text-salon-charcoal focus:border-salon-teal"
                        />
                    </div>
                </div>

                {/* Search + Status + Payment Filters */}
                <div className="grid gap-2.5 border-t border-salon-beige/40 pt-3 md:grid-cols-12">
                    <div className="relative md:col-span-5">
                        <Search
                            className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-salon-charcoal/45"
                            aria-hidden="true"
                        />
                        <label htmlFor="calendar-search" className="sr-only">
                            Search appointments
                        </label>
                        <input
                            id="calendar-search"
                            type="search"
                            placeholder="Search client, phone, BK ref, service..."
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            className="w-full rounded-xl border border-salon-beige/80 bg-white py-2 pl-9 pr-3 text-xs text-salon-charcoal focus:border-salon-teal sm:text-sm"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 md:col-span-7">
                        {(
                            [
                                { id: "all", label: "All Status" },
                                { id: "booked", label: t.status.booked },
                                { id: "in_progress", label: t.status.in_progress },
                                { id: "completed", label: t.status.completed },
                                { id: "cancelled", label: t.status.cancelled },
                                { id: "no_show", label: t.status.no_show },
                            ] as const
                        ).map((opt) => (
                            <button
                                key={opt.id}
                                type="button"
                                aria-pressed={statusFilter === opt.id}
                                onClick={() => setStatusFilter(opt.id)}
                                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                                    statusFilter === opt.id
                                        ? "bg-salon-teal text-white"
                                        : "bg-salon-cream text-salon-charcoal/80 hover:bg-salon-mint/60"
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}

                        <select
                            aria-label="Filter by payment status"
                            value={paymentFilter}
                            onChange={(e) =>
                                setPaymentFilter(
                                    e.target.value as "all" | "paid" | "unpaid",
                                )
                            }
                            className="ml-auto rounded-full border border-salon-beige/80 bg-white px-3 py-1 text-xs font-semibold text-salon-charcoal focus:border-salon-teal"
                        >
                            <option value="all">All Payments</option>
                            <option value="paid">Paid Only</option>
                            <option value="unpaid">Unpaid Only</option>
                        </select>
                    </div>
                </div>

                {/* Stylist filter pills */}
                {isOwner && staffList.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-salon-beige/40 pt-3">
                        <button
                            type="button"
                            aria-pressed={selectedStaffFilter === "all"}
                            onClick={() => setSelectedStaffFilter("all")}
                            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                selectedStaffFilter === "all"
                                    ? "border-salon-charcoal bg-salon-charcoal text-white"
                                    : "border-salon-beige bg-white text-salon-charcoal hover:bg-salon-cream"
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
                                    onClick={() =>
                                        setSelectedStaffFilter(member.id)
                                    }
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                        active
                                            ? "border-salon-charcoal bg-salon-charcoal text-white"
                                            : "border-salon-beige bg-white text-salon-charcoal hover:bg-salon-cream"
                                    }`}
                                >
                                    <span
                                        className="h-2.5 w-2.5 rounded-full"
                                        style={{
                                            backgroundColor: member.colorHex,
                                        }}
                                        aria-hidden="true"
                                    />
                                    <span>{member.name}</span>
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Current Time & Conflict Notices */}
                {(isViewingToday || conflictIds.size > 0) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-salon-beige/40 pt-2.5 text-xs">
                        {isViewingToday && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-salon-mint/70 px-3 py-1 font-semibold text-salon-teal">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                    Current time: {formatTimeLabel(nowClock)}
                                </span>
                            </span>
                        )}
                        {conflictIds.size > 0 && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-salon-error-border bg-salon-error-bg px-3 py-1 font-semibold text-salon-error">
                                <AlertTriangle
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                <span>
                                    Overlapping booking detected — review cards
                                    marked Overlap
                                </span>
                            </span>
                        )}
                    </div>
                )}
            </div>

            {isLoading && (
                <div className="rounded-2xl border border-salon-beige/65 bg-white p-8 text-center text-sm text-salon-charcoal/65">
                    Loading schedule...
                </div>
            )}

            {isError && rawAppointments.length === 0 && (
<<<<<<< HEAD
                <div className="rounded-2xl border border-salon-beige bg-white p-6 text-sm text-salon-charcoal/80">
=======
                <div className="rounded-2xl border border-salon-error-border bg-salon-error-bg p-6 text-sm text-salon-error">
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                    Could not load schedule right now. Check connection and try
                    again.
                </div>
            )}

            {/* DAY VIEW */}
            {!isLoading && view === "day" && (
                <>
                    {/* Mobile Agenda List */}
                    <div className="space-y-3 md:hidden">
                        {appointments.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-salon-beige bg-white p-6 text-center">
                                <CalendarIcon
                                    className="mx-auto h-8 w-8 text-salon-teal/60"
                                    aria-hidden="true"
                                />
                                <p className="mt-2 text-sm font-medium text-salon-charcoal">
                                    No matching bookings for this day yet.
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
                                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-salon-teal px-4 py-2 text-sm font-semibold text-white hover:bg-salon-teal-dark"
                                >
                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                    <span>{t.actions.book}</span>
                                </button>
                            </div>
                        ) : (
                            appointments.map((appt) => (
                                <AppointmentCard
                                    key={appt.id}
                                    appointment={appt}
                                    hasConflict={conflictIds.has(appt.id)}
                                    onClick={() => onSelectAppointment(appt)}
                                />
                            ))
                        )}
                    </div>

                    {/* Tablet/Desktop Multi-Stylist Columns (horizontally scrollable when many stylists) */}
                    <div className="hidden overflow-x-auto pb-2 md:block">
                        <div
                            className="grid gap-4"
                            style={{
                                gridTemplateColumns: `repeat(${Math.max(visibleStylists.length, 1)}, minmax(260px, 1fr))`,
                            }}
                        >
                            {visibleStylists.map((stylist) => {
                                const stylistAppts = appointments.filter(
                                    (a) => a.staffId === stylist.id,
                                );
                                return (
                                    <section
                                        key={stylist.id}
                                        className="flex flex-col rounded-2xl border border-salon-beige/65 bg-white shadow-xs"
                                    >
                                        <div className="flex items-center justify-between border-b border-salon-beige/45 px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className="h-3.5 w-3.5 rounded-full"
                                                    style={{
                                                        backgroundColor:
                                                            stylist.colorHex,
                                                    }}
                                                    aria-hidden="true"
                                                />
                                                <h2 className="font-serif text-base font-semibold text-salon-charcoal">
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
                                                        initialStaffId:
                                                            stylist.id,
                                                        initialTime: "10:00",
                                                    })
                                                }
                                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-salon-beige/70 text-salon-charcoal hover:bg-salon-cream"
                                            >
                                                <Plus
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        </div>

                                        <div className="flex-1 space-y-2.5 p-3">
                                            {stylistAppts.length === 0 ? (
                                                <p className="rounded-xl bg-salon-cream/70 px-3 py-4 text-center text-xs text-salon-charcoal/60">
                                                    No matching bookings
                                                </p>
                                            ) : (
                                                stylistAppts.map((appt) => (
                                                    <AppointmentCard
                                                        key={appt.id}
                                                        appointment={appt}
                                                        hasConflict={conflictIds.has(
                                                            appt.id,
                                                        )}
                                                        compact
                                                        onClick={() =>
                                                            onSelectAppointment(
                                                                appt,
                                                            )
                                                        }
                                                    />
                                                ))
                                            )}

                                            {/* Quick Hour Tap Slots */}
                                            <div className="border-t border-salon-beige/40 pt-2">
                                                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-salon-charcoal/55">
                                                    Quick Add Slot
                                                </p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {HOUR_SLOTS.map((slot) => {
                                                        const isCurrentHourSlot =
                                                            isViewingToday &&
                                                            nowClock.slice(0, 2) ===
                                                                slot.slice(0, 2);
                                                        return (
                                                            <button
                                                                key={slot}
                                                                type="button"
                                                                onClick={() =>
                                                                    onOpenBooking(
                                                                        {
                                                                            mode: "create",
                                                                            initialDate:
                                                                                anchorDate,
                                                                            initialStaffId:
                                                                                stylist.id,
                                                                            initialTime:
                                                                                slot,
                                                                        },
                                                                    )
                                                                }
                                                                className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                                                                    isCurrentHourSlot
                                                                        ? "border-salon-teal bg-salon-mint/70 text-salon-teal font-semibold"
                                                                        : "border-salon-beige/70 bg-salon-cream/65 text-salon-charcoal hover:border-salon-teal hover:bg-salon-mint/50"
                                                                }`}
                                                            >
                                                                {formatTimeLabel(
                                                                    slot,
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    </section>
                                );
                            })}
                        </div>
                    </div>
                </>
            )}

            {/* WEEK VIEW */}
            {!isLoading && view === "week" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
                    {weekDates.map((dayStr) => {
                        const { dayName, dayNum } =
                            formatShortDayHeader(dayStr);
                        const isToday = dayStr === todayDateStr();
                        const dayAppts = appointments.filter((a) =>
                            a.startAt.startsWith(dayStr),
                        );

                        return (
                            <section
                                key={dayStr}
                                className={`flex flex-col rounded-2xl border bg-white p-3 shadow-xs ${
                                    isToday
                                        ? "border-salon-teal ring-1 ring-salon-teal"
                                        : "border-salon-beige/65"
                                }`}
                            >
                                <div className="mb-2 flex items-center justify-between border-b border-salon-beige/40 pb-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAnchorDate(dayStr);
                                            setView("day");
                                        }}
                                        className="text-left hover:text-salon-teal"
                                    >
                                        <span className="block text-xs font-semibold uppercase text-salon-charcoal/60">
                                            {dayName}
                                        </span>
                                        <span className="font-serif text-lg font-semibold text-salon-charcoal">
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
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-salon-beige/70 text-salon-charcoal hover:bg-salon-cream"
                                    >
                                        <Plus
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                    </button>
                                </div>

                                <div className="space-y-1.5">
                                    {dayAppts.length === 0 ? (
                                        <p className="py-3 text-center text-xs text-salon-charcoal/45">
                                            Open
                                        </p>
                                    ) : (
                                        dayAppts.map((appt) => (
                                            <AppointmentCard
                                                key={appt.id}
                                                appointment={appt}
                                                hasConflict={conflictIds.has(
                                                    appt.id,
                                                )}
                                                compact
                                                onClick={() =>
                                                    onSelectAppointment(appt)
                                                }
                                            />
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
