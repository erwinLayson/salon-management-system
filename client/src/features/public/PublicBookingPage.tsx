import { useMutation, useQuery } from "@tanstack/react-query";
import {
    AlertTriangle,
    Calendar,
    CheckCircle2,
    Clock,
    Sparkles,
    UserRound,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    ApiError,
    apiRequest,
    generateClientRequestId,
} from "../../lib/api.ts";
import {
    formatDateTimeLabel,
    formatDuration,
    formatMoney,
    formatReadableDate,
    formatShortDayHeader,
    formatTimeLabel,
    shiftDateStr,
    todayDateStr,
} from "../../lib/dateFormat.ts";
import { queryClient } from "../../lib/queryClient.ts";
import { PublicLayout } from "./PublicLayout.tsx";
import type { PublicCatalogResponse } from "./PublicServicesPage.tsx";

interface AvailabilityResponse {
    date: string;
    totalDurationMinutes: number;
    slots: Array<{
        time: string;
        stylistIds: number[];
    }>;
}

interface PublicBookingConfirmation {
    bookingId: number;
    referenceCode: string;
    salonName: string;
    customerName: string;
    stylistId: number;
    stylistName: string;
    stylistColorHex: string;
    startAt: string;
    endAt: string;
    totalPrice: number;
    totalDurationMinutes: number;
    services: Array<{
        name: string;
        price: number;
        durationMinutes: number;
    }>;
}

export function PublicBookingPage() {
    const [searchParams] = useSearchParams();
    const initialServiceId = Number(searchParams.get("serviceId"));
    const initialStaffId = Number(searchParams.get("staffId"));

    const [activeCategoryId, setActiveCategoryId] = useState<number | "all">(
        "all",
    );
    const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(() =>
        Number.isInteger(initialServiceId) && initialServiceId > 0
            ? [initialServiceId]
            : [],
    );
    const [selectedStaffId, setSelectedStaffId] = useState<number | null>(() =>
        Number.isInteger(initialStaffId) && initialStaffId > 0
            ? initialStaffId
            : null,
    );
    const [selectedDate, setSelectedDate] = useState<string>(() => todayDateStr());
    const [selectedTime, setSelectedTime] = useState<string | null>(null);

    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [customerEmail, setCustomerEmail] = useState("");
    const [notes, setNotes] = useState("");
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [requestId, setRequestId] = useState<string>(() =>
        generateClientRequestId(),
    );
    const [confirmation, setConfirmation] =
        useState<PublicBookingConfirmation | null>(null);

    const { data: catalog, isLoading: catalogLoading } = useQuery({
        queryKey: ["public", "catalog"],
        queryFn: () => apiRequest<PublicCatalogResponse>("/public/catalog"),
    });

    const categories = catalog?.categories ?? [];
    const stylists = useMemo(() => catalog?.stylists ?? [], [catalog]);

    const filteredServices = useMemo(() => {
        const services = catalog?.services ?? [];
        if (activeCategoryId === "all") return services;
        return services.filter((s) => s.categoryId === activeCategoryId);
    }, [catalog, activeCategoryId]);

    const selectedSummary = useMemo(() => {
        const services = catalog?.services ?? [];
        const chosen = services.filter((s) =>
            selectedServiceIds.includes(s.id),
        );
        return {
            chosen,
            totalPrice: chosen.reduce((sum, s) => sum + s.price, 0),
            totalMinutes: chosen.reduce((sum, s) => sum + s.durationMinutes, 0),
        };
    }, [catalog, selectedServiceIds]);

    const eligibleStylists = useMemo(() => {
        if (selectedServiceIds.length === 0) return stylists;
        return stylists.filter((st) =>
            selectedServiceIds.every((id) => st.serviceIds.includes(id)),
        );
    }, [stylists, selectedServiceIds]);

    const effectiveStaffId =
        selectedStaffId !== null &&
        eligibleStylists.some((s) => s.id === selectedStaffId)
            ? selectedStaffId
            : null;

    const serviceIdsParam = selectedServiceIds.join(",");
    const availabilityQueryKey = [
        "public",
        "availability",
        selectedDate,
        serviceIdsParam,
        effectiveStaffId,
    ] as const;

    const {
        data: availabilityData,
        isLoading: slotsLoading,
    } = useQuery({
        queryKey: availabilityQueryKey,
        queryFn: () => {
            const staffParam =
                effectiveStaffId !== null ? `&staffId=${effectiveStaffId}` : "";
            return apiRequest<AvailabilityResponse>(
                `/public/availability?date=${selectedDate}&serviceIds=${serviceIdsParam}${staffParam}`,
            );
        },
        enabled: selectedServiceIds.length > 0 && Boolean(selectedDate),
    });

    const quickDays = useMemo(() => {
        const base = todayDateStr();
        return Array.from({ length: 7 }, (_, i) => shiftDateStr(base, i));
    }, []);

    const toggleService = (id: number) => {
        setSelectedTime(null);
        setSelectedServiceIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    };

    const bookMutation = useMutation({
        mutationFn: () =>
            apiRequest<{ booking: PublicBookingConfirmation }>(
                "/public/bookings",
                {
                    method: "POST",
                    body: JSON.stringify({
                        name: customerName.trim(),
                        phone: customerPhone.trim(),
                        email: customerEmail.trim(),
                        notes: notes.trim(),
                        staffId: effectiveStaffId,
                        serviceIds: selectedServiceIds,
                        startAt: `${selectedDate} ${selectedTime}:00`,
                        clientRequestId: requestId,
                    }),
                },
            ),
        onSuccess: async (res) => {
            setConfirmation(res.booking);
            await queryClient.invalidateQueries({
                queryKey: ["public", "availability"],
            });
        },
        onError: async (err) => {
            if (err instanceof ApiError) {
                setErrorMsg(err.message);
                if (err.code === "SLOT_UNAVAILABLE") {
                    setSelectedTime(null);
                    await queryClient.invalidateQueries({
                        queryKey: availabilityQueryKey,
                    });
                }
                return;
            }
            setErrorMsg("Unable to complete booking. Please check your connection.");
        },
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);
        if (selectedServiceIds.length === 0) {
            setErrorMsg("Please choose at least one service first.");
            return;
        }
        if (!selectedTime) {
            setErrorMsg("Please tap an available time slot.");
            return;
        }
        if (!customerName.trim() || !customerPhone.trim()) {
            setErrorMsg("Please enter your name and phone number.");
            return;
        }
        bookMutation.mutate();
    };

    const resetBookingForm = () => {
        setConfirmation(null);
        setSelectedTime(null);
        setNotes("");
        setErrorMsg(null);
        setRequestId(generateClientRequestId());
    };

    if (confirmation) {
        return (
            <PublicLayout salonName={confirmation.salonName}>
                <section className="mx-auto max-w-lg rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex items-center gap-3 text-emerald-700">
                        <CheckCircle2 className="h-8 w-8 shrink-0" aria-hidden="true" />
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wide">
                                Booking Confirmed
                            </p>
                            <h1 className="text-2xl font-bold text-slate-900">
                                See you soon, {confirmation.customerName}!
                            </h1>
                        </div>
                    </div>

                    <div className="mt-5 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
                        <div className="flex justify-between">
                            <span className="text-slate-500">Reference</span>
                            <span className="font-bold text-slate-900">
                                {confirmation.referenceCode}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">When</span>
                            <span className="font-semibold text-slate-900">
                                {formatDateTimeLabel(confirmation.startAt)} –{" "}
                                {formatTimeLabel(confirmation.endAt)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Stylist</span>
                            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                                <span
                                    className="h-2.5 w-2.5 rounded-full"
                                    style={{
                                        backgroundColor:
                                            confirmation.stylistColorHex,
                                    }}
                                    aria-hidden="true"
                                />
                                {confirmation.stylistName}
                            </span>
                        </div>

                        <ul className="space-y-1 border-t border-slate-200 pt-2.5">
                            {confirmation.services.map((s, idx) => (
                                <li
                                    key={`${s.name}-${idx}`}
                                    className="flex justify-between"
                                >
                                    <span>
                                        {s.name} ({s.durationMinutes}m)
                                    </span>
                                    <span className="font-medium">
                                        {formatMoney(s.price)}
                                    </span>
                                </li>
                            ))}
                        </ul>

                        <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                            <span>Estimated Total</span>
                            <span>{formatMoney(confirmation.totalPrice)}</span>
                        </div>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={resetBookingForm}
                            className="flex-1 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800"
                        >
                            Book Another Visit
                        </button>
                        <Link
                            to="/salon"
                            className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                        >
                            View Services Menu
                        </Link>
                    </div>
                </section>
            </PublicLayout>
        );
    }

    const availableSlots = availabilityData?.slots ?? [];

    return (
        <PublicLayout salonName={catalog?.salonName} stylists={catalog?.stylists}>
            <div className="mx-auto max-w-3xl space-y-6">
                <div>
                    <h1 className="font-serif text-3xl font-semibold text-[#202A29]">
                        Book an Appointment
                    </h1>
                    <p className="mt-1 text-sm text-[#202A29]/75">
                        Choose your services, pick an open time slot, and enter your
                        contact info.
                    </p>
                </div>

                {errorMsg && (
                    <div
                        role="alert"
                        className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
                    >
                        <AlertTriangle
                            className="mt-0.5 h-4 w-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{errorMsg}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Step 1: Services */}
                    <fieldset className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
                        <legend className="px-1 text-base font-bold text-slate-900">
                            1. Select Services
                        </legend>

                        <div className="flex flex-wrap gap-1.5">
                            <button
                                type="button"
                                onClick={() => setActiveCategoryId("all")}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                    activeCategoryId === "all"
                                        ? "bg-slate-900 text-white"
                                        : "bg-slate-100 text-slate-700"
                                }`}
                            >
                                All
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setActiveCategoryId(cat.id)}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                        activeCategoryId === cat.id
                                            ? "bg-slate-900 text-white"
                                            : "bg-slate-100 text-slate-700"
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>

                        {catalogLoading ? (
                            <p className="text-sm text-slate-500">
                                Loading services...
                            </p>
                        ) : (
                            <div className="grid gap-2.5 sm:grid-cols-2">
                                {filteredServices.map((svc) => {
                                    const active = selectedServiceIds.includes(
                                        svc.id,
                                    );
                                    return (
                                        <button
                                            key={svc.id}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => toggleService(svc.id)}
                                            className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${
                                                active
                                                    ? "border-teal-700 bg-teal-50 text-teal-950"
                                                    : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                                            }`}
                                        >
                                            <div className="min-w-0 pr-2">
                                                <p className="truncate text-sm font-semibold">
                                                    {svc.name}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {formatDuration(
                                                        svc.durationMinutes,
                                                    )}
                                                </p>
                                            </div>
                                            <span className="shrink-0 text-sm font-bold">
                                                {formatMoney(svc.price)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {selectedSummary.chosen.length > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-950">
                                <span className="inline-flex items-center gap-1.5">
                                    <Sparkles
                                        className="h-4 w-4 text-teal-700"
                                        aria-hidden="true"
                                    />
                                    {selectedSummary.chosen.length} selected •{" "}
                                    {formatDuration(selectedSummary.totalMinutes)}
                                </span>
                                <span className="text-sm font-bold">
                                    {formatMoney(selectedSummary.totalPrice)}
                                </span>
                            </div>
                        )}
                    </fieldset>

                    {/* Step 2: Stylist, Date & Available Time */}
                    <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
                        <legend className="px-1 text-base font-bold text-slate-900">
                            2. Pick Stylist, Date &amp; Time
                        </legend>

                        <div>
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Stylist
                            </p>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    aria-pressed={effectiveStaffId === null}
                                    onClick={() => {
                                        setSelectedStaffId(null);
                                        setSelectedTime(null);
                                    }}
                                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold ${
                                        effectiveStaffId === null
                                            ? "border-slate-900 bg-slate-900 text-white"
                                            : "border-slate-200 bg-white text-slate-800"
                                    }`}
                                >
                                    <UserRound
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    <span>Any available stylist</span>
                                </button>

                                {eligibleStylists.map((member) => {
                                    const active = effectiveStaffId === member.id;
                                    return (
                                        <button
                                            key={member.id}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => {
                                                setSelectedStaffId(member.id);
                                                setSelectedTime(null);
                                            }}
                                            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold ${
                                                active
                                                    ? "border-slate-900 bg-slate-900 text-white"
                                                    : "border-slate-200 bg-white text-slate-800"
                                            }`}
                                        >
                                            <span
                                                className="h-3 w-3 rounded-full"
                                                style={{
                                                    backgroundColor:
                                                        member.colorHex,
                                                }}
                                                aria-hidden="true"
                                            />
                                            <span>{member.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    <Calendar
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        Date ({formatReadableDate(selectedDate)})
                                    </span>
                                </span>
                                <label
                                    htmlFor="public-booking-date"
                                    className="sr-only"
                                >
                                    Choose appointment date
                                </label>
                                <input
                                    id="public-booking-date"
                                    type="date"
                                    min={todayDateStr()}
                                    value={selectedDate}
                                    onChange={(e) => {
                                        if (e.target.value) {
                                            setSelectedDate(e.target.value);
                                            setSelectedTime(null);
                                        }
                                    }}
                                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm"
                                />
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                                {quickDays.map((dayStr, idx) => {
                                    const { dayName, dayNum } =
                                        formatShortDayHeader(dayStr);
                                    const active = selectedDate === dayStr;
                                    return (
                                        <button
                                            key={dayStr}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => {
                                                setSelectedDate(dayStr);
                                                setSelectedTime(null);
                                            }}
                                            className={`flex min-w-16 flex-col items-center rounded-xl border px-3 py-2 text-xs font-semibold ${
                                                active
                                                    ? "border-teal-700 bg-teal-700 text-white"
                                                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                            }`}
                                        >
                                            <span>
                                                {idx === 0 ? "Today" : dayName}
                                            </span>
                                            <span className="text-sm font-bold">
                                                {dayNum}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Available Times</span>
                            </p>

                            {selectedServiceIds.length === 0 ? (
                                <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-500">
                                    Select at least one service above to see open
                                    time slots.
                                </p>
                            ) : slotsLoading ? (
                                <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-500">
                                    Checking open slots...
                                </p>
                            ) : availableSlots.length === 0 ? (
                                <p className="rounded-xl bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
                                    No open time slots match that stylist and date.
                                    Try another day or choose &ldquo;Any available
                                    stylist&rdquo;.
                                </p>
                            ) : (
                                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                                    {availableSlots.map((slot) => {
                                        const active = selectedTime === slot.time;
                                        return (
                                            <button
                                                key={slot.time}
                                                type="button"
                                                aria-pressed={active}
                                                onClick={() =>
                                                    setSelectedTime(slot.time)
                                                }
                                                className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                                                    active
                                                        ? "border-teal-700 bg-teal-700 text-white"
                                                        : "border-slate-200 bg-white text-slate-800 hover:border-teal-600 hover:bg-teal-50"
                                                }`}
                                            >
                                                {formatTimeLabel(slot.time)}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </fieldset>

                    {/* Step 3: Contact Info */}
                    <fieldset className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
                        <legend className="px-1 text-base font-bold text-slate-900">
                            3. Your Contact Details
                        </legend>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="cust-name"
                                    className="block text-sm font-semibold text-slate-800"
                                >
                                    Full Name *
                                </label>
                                <input
                                    id="cust-name"
                                    name="name"
                                    type="text"
                                    autoComplete="name"
                                    required
                                    value={customerName}
                                    onChange={(e) =>
                                        setCustomerName(e.target.value)
                                    }
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                                />
                            </div>
                            <div>
                                <label
                                    htmlFor="cust-phone"
                                    className="block text-sm font-semibold text-slate-800"
                                >
                                    Phone Number *
                                </label>
                                <input
                                    id="cust-phone"
                                    name="phone"
                                    type="tel"
                                    inputMode="tel"
                                    autoComplete="tel"
                                    required
                                    value={customerPhone}
                                    onChange={(e) =>
                                        setCustomerPhone(e.target.value)
                                    }
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="cust-email"
                                className="block text-sm font-semibold text-slate-800"
                            >
                                Email (optional)
                            </label>
                            <input
                                id="cust-email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                value={customerEmail}
                                onChange={(e) => setCustomerEmail(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="cust-notes"
                                className="block text-sm font-semibold text-slate-800"
                            >
                                Notes or Allergies (optional)
                            </label>
                            <textarea
                                id="cust-notes"
                                name="notes"
                                rows={2}
                                placeholder="Any style preferences or product sensitivities..."
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                            />
                        </div>
                    </fieldset>

                    <button
                        type="submit"
                        disabled={bookMutation.isPending}
                        className="w-full rounded-full bg-[#076B61] px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-[#05524A] disabled:opacity-60"
                    >
                        {bookMutation.isPending
                            ? "Confirming booking..."
                            : selectedTime
                              ? `Confirm Booking (${formatTimeLabel(selectedTime)})`
                              : "Confirm Booking"}
                    </button>
                </form>
            </div>
        </PublicLayout>
    );
}
