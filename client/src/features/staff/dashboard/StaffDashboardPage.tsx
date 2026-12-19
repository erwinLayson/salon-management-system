import { useQuery } from "@tanstack/react-query";
import {
    ArrowRight,
    Award,
    CalendarCheck2,
    CalendarClock,
    CheckCircle2,
    Clock,
    FileText,
    Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AppointmentCard } from "../../../components/common/AppointmentCard.tsx";
import { StatCard } from "../../../components/common/StatCard.tsx";
import { apiRequest } from "../../../lib/api.ts";
import {
    formatDateTimeLabel,
    formatReadableDate,
    formatTimeLabel,
    todayDateStr,
} from "../../../lib/dateFormat.ts";
import type { Appointment, StaffDashboardData } from "../../../types/salon.ts";
import { useAuth } from "../../auth/useAuth.ts";

interface StaffDashboardPageProps {
    onSelectAppointment: (appointment: Appointment) => void;
}

export function StaffDashboardPage({
    onSelectAppointment,
}: StaffDashboardPageProps) {
    const { user } = useAuth();
    const today = todayDateStr();

    const { data, isLoading, isError } = useQuery({
        queryKey: ["dashboard", "staff", today],
        queryFn: () =>
            apiRequest<StaffDashboardData>(`/dashboard/staff?date=${today}`),
    });

    const shift = data?.stats.workingHoursToday;
    const shiftLabel = shift?.isWorking
        ? `${formatTimeLabel(shift.startTime)} – ${formatTimeLabel(shift.endTime)}`
        : "Day Off";

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                        Stylist Workspace
                    </p>
                    <h1 className="mt-0.5 font-serif text-2xl font-semibold text-salon-charcoal sm:text-3xl">
                        Welcome, {user?.name}
                    </h1>
                    <p className="mt-0.5 text-sm text-salon-charcoal/70">
                        Your personal schedule and client notes for{" "}
                        {formatReadableDate(today)}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        to="/staff/hours"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-salon-beige bg-salon-cream px-4 py-2 text-xs font-semibold text-salon-charcoal transition-colors hover:bg-salon-mint/60"
                    >
                        <Clock className="h-3.5 w-3.5 text-salon-teal" aria-hidden="true" />
                        <span>My Hours</span>
                    </Link>
                    <Link
                        to="/staff/calendar"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-salon-teal px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-salon-teal-dark"
                    >
                        <span>My Calendar</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                </div>
            </div>

            {isLoading && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {Array.from({ length: 5 }, (_, idx) => (
                        <div
                            key={idx}
                            className="h-28 animate-pulse rounded-xl border border-salon-beige/40 bg-white"
                        />
                    ))}
                </div>
            )}

            {isError && (
<<<<<<< HEAD
                <div className="rounded-xl border border-salon-beige bg-white p-5 text-sm text-salon-charcoal/80">
=======
                <div
                    role="alert"
                    className="rounded-xl border border-salon-error-border bg-salon-error-bg p-5 text-sm text-salon-error"
                >
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                    Unable to load your dashboard right now. Please try again.
                </div>
            )}

            {data && (
                <>
                    {/* Personal Overview Stats */}
                    <section
                        aria-label="Personal statistics"
                        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
                    >
                        <StatCard
                            label="Today's Appointments"
                            value={data.stats.todayAppointments}
                            hint="Assigned to you today"
                            icon={CalendarCheck2}
                        />
                        <StatCard
                            label="Completed Today"
                            value={data.stats.completedToday}
                            hint={`${data.stats.todayCompletedServices} services finished`}
                            icon={CheckCircle2}
                            highlight
                        />
                        <StatCard
                            label="Upcoming"
                            value={data.stats.upcomingCount}
                            hint="Remaining booked visits"
                            icon={CalendarClock}
                        />
                        <StatCard
                            label="Working Hours Today"
                            value={shiftLabel}
                            icon={Clock}
                        />
                        <StatCard
                            label="My Earnings"
                            value="Not Configured"
                            hint="Commission tracking is a Phase 2 setup"
                            icon={Wallet}
                        />
                    </section>

                    <div className="grid gap-5 lg:grid-cols-12">
                        {/* Today's Schedule */}
                        <section className="rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs lg:col-span-7">
                            <div className="flex items-center justify-between gap-2 border-b border-salon-beige/45 pb-3">
                                <div>
                                    <h2 className="font-serif text-xl font-semibold text-salon-charcoal">
                                        Today&apos;s Schedule
                                    </h2>
                                    <p className="text-xs text-salon-charcoal/65">
                                        Tap an appointment to start, complete, or
                                        view client notes
                                    </p>
                                </div>
                                <Link
                                    to="/staff/calendar"
                                    className="text-xs font-semibold text-salon-teal hover:underline"
                                >
                                    Full Calendar
                                </Link>
                            </div>

                            {data.todaySchedule.length === 0 ? (
                                <p className="py-8 text-center text-sm text-salon-charcoal/65">
                                    No appointments assigned to you today.
                                </p>
                            ) : (
                                <div className="mt-4 space-y-2.5">
                                    {data.todaySchedule.map((appt) => (
                                        <AppointmentCard
                                            key={appt.id}
                                            appointment={appt}
                                            onClick={() =>
                                                onSelectAppointment(appt)
                                            }
                                        />
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* Upcoming Clients & Personal Performance */}
                        <div className="space-y-5 lg:col-span-5">
                            <section className="rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs">
                                <div className="flex items-center justify-between gap-2 border-b border-salon-beige/45 pb-3">
                                    <div>
                                        <h2 className="font-serif text-xl font-semibold text-salon-charcoal">
                                            Upcoming Clients
                                        </h2>
                                        <p className="text-xs text-salon-charcoal/65">
                                            Visit history &amp; allergy notes before
                                            they arrive
                                        </p>
                                    </div>
                                    <Link
                                        to="/staff/clients"
                                        className="text-xs font-semibold text-salon-teal hover:underline"
                                    >
                                        My Clients
                                    </Link>
                                </div>

                                {data.upcomingClients.length === 0 ? (
                                    <p className="py-6 text-center text-sm text-salon-charcoal/65">
                                        No upcoming client bookings scheduled.
                                    </p>
                                ) : (
                                    <ul className="mt-3 space-y-3">
                                        {data.upcomingClients
                                            .slice(0, 5)
                                            .map(
                                                ({
                                                    appointment,
                                                    clientPreviousVisits,
                                                }) => (
                                                    <li
                                                        key={appointment.id}
                                                        className="rounded-xl border border-salon-beige/55 bg-salon-cream/55 p-3.5"
                                                    >
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div>
                                                                <p className="font-semibold text-salon-charcoal">
                                                                    {appointment.clientName ??
                                                                        "Walk-in Client"}
                                                                </p>
                                                                <p className="text-xs text-salon-teal font-medium">
                                                                    {formatDateTimeLabel(
                                                                        appointment.startAt,
                                                                    )}
                                                                </p>
                                                            </div>
                                                            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-salon-charcoal/75">
                                                                {
                                                                    clientPreviousVisits
                                                                }{" "}
                                                                prior visits
                                                            </span>
                                                        </div>
                                                        <p className="mt-1.5 text-xs text-salon-charcoal/80">
                                                            {appointment.services
                                                                .map(
                                                                    (s) => s.name,
                                                                )
                                                                .join(", ")}
                                                        </p>
                                                        {appointment.clientNotes && (
                                                            <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-salon-beige bg-white px-2.5 py-1.5 text-xs text-salon-charcoal">
                                                                <FileText
                                                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-salon-teal"
                                                                    aria-hidden="true"
                                                                />
                                                                <span>
                                                                    {
                                                                        appointment.clientNotes
                                                                    }
                                                                </span>
                                                            </p>
                                                        )}
                                                    </li>
                                                ),
                                            )}
                                    </ul>
                                )}
                            </section>

                            <section className="rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs">
                                <div className="flex items-center gap-2 border-b border-salon-beige/45 pb-3">
                                    <Award
                                        className="h-4 w-4 text-salon-teal"
                                        aria-hidden="true"
                                    />
                                    <h2 className="font-serif text-xl font-semibold text-salon-charcoal">
                                        Personal Activity
                                    </h2>
                                </div>

                                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                                    <div className="rounded-xl bg-salon-cream/75 p-2.5">
                                        <p className="font-serif text-xl font-semibold text-salon-charcoal">
                                            {
                                                data.personalPerformance
                                                    .completedThisWeek
                                            }
                                        </p>
                                        <p className="text-[11px] text-salon-charcoal/65">
                                            Done this week
                                        </p>
                                    </div>
                                    <div className="rounded-xl bg-salon-cream/75 p-2.5">
                                        <p className="font-serif text-xl font-semibold text-salon-charcoal">
                                            {
                                                data.personalPerformance
                                                    .completedThisMonth
                                            }
                                        </p>
                                        <p className="text-[11px] text-salon-charcoal/65">
                                            Done this month
                                        </p>
                                    </div>
                                    <div className="rounded-xl bg-salon-mint/55 p-2.5">
                                        <p className="font-serif text-xl font-semibold text-salon-teal">
                                            {
                                                data.personalPerformance
                                                    .servicesPerformedThisMonth
                                            }
                                        </p>
                                        <p className="text-[11px] text-salon-charcoal/70">
                                            Services / mo
                                        </p>
                                    </div>
                                </div>

                                {data.personalPerformance.topPersonalServices
                                    .length > 0 && (
                                    <div className="mt-4">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-salon-charcoal/60">
                                            Your Top Services This Month
                                        </p>
                                        <ul className="mt-2 space-y-1.5 text-xs">
                                            {data.personalPerformance.topPersonalServices.map(
                                                (svc) => (
                                                    <li
                                                        key={svc.serviceId}
                                                        className="flex items-center justify-between rounded-lg bg-salon-cream/55 px-3 py-1.5"
                                                    >
                                                        <span className="font-medium text-salon-charcoal">
                                                            {svc.name}
                                                        </span>
                                                        <span className="font-semibold text-salon-teal">
                                                            {svc.count} done
                                                        </span>
                                                    </li>
                                                ),
                                            )}
                                        </ul>
                                    </div>
                                )}
                            </section>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
